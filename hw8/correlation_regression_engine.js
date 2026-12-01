/**
 * ============================================================================
 * Homework 8: Correlation, Linear Regression (Y|X & X|Y), Geometric Average
 * Identity, OLS Optimization & Independence vs. Uncorrelation Engine
 * Pure Vanilla ECMAScript (ES6+) - Zero External Dependencies
 * ============================================================================
 */

(function(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CorrelationRegressionEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function() {
  'use strict';

  // Deterministic seeded PRNG (Mulberry32) for reproducible experiments
  function createRng(seed) {
    let a = (seed >>> 0) || 1337;
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Standard normal generator via Box-Muller transform
  function randNormal(rng) {
    let u1 = rng();
    let u2 = rng();
    while (u1 <= 1e-12) u1 = rng();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  // =========================================================================
  // 1. CORE BIVARIATE DESCRIPTIVE, CORRELATION & DUAL REGRESSION SOLVER
  // =========================================================================

  /**
   * Computes exact bivariate descriptive statistics, Pearson correlation r,
   * both OLS regression lines (Y on X and X on Y), ANOVA decomposition,
   * Hessian strict convexity diagnostics, and verifies the Geometric Average
   * identity: r = sgn(b_yx) * sqrt(b_yx * b_xy).
   *
   * @param {Array<{x: number, y: number}>} points
   * @returns {object} Comprehensive analysis payload
   */
  function analyzeBivariateDataset(points) {
    const valid = (points || []).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    const n = valid.length;

    if (n < 2) {
      return {
        valid: false,
        n,
        error: 'At least 2 valid finite (x, y) pairs are required.'
      };
    }

    // 1. First-pass Welford-safe means
    let meanX = 0;
    let meanY = 0;
    for (let i = 0; i < n; i++) {
      meanX += (valid[i].x - meanX) / (i + 1);
      meanY += (valid[i].y - meanY) / (i + 1);
    }

    // 2. Centered sums of squares and cross-products
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    let sumX = 0;
    let sumX2 = 0;
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (let i = 0; i < n; i++) {
      const dx = valid[i].x - meanX;
      const dy = valid[i].y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
      sumX += valid[i].x;
      sumX2 += valid[i].x * valid[i].x;
      if (valid[i].x < minX) minX = valid[i].x;
      if (valid[i].x > maxX) maxX = valid[i].x;
      if (valid[i].y < minY) minY = valid[i].y;
      if (valid[i].y > maxY) maxY = valid[i].y;
    }

    // Population (1/n) and Sample (1/(n-1)) variances & covariance
    const varX_pop = sxx / n;
    const varY_pop = syy / n;
    const covXY_pop = sxy / n;

    const varX_sample = sxx / (n - 1);
    const varY_sample = syy / (n - 1);
    const covXY_sample = sxy / (n - 1);

    const sdX_pop = Math.sqrt(varX_pop);
    const sdY_pop = Math.sqrt(varY_pop);
    const sdX_sample = Math.sqrt(varX_sample);
    const sdY_sample = Math.sqrt(varY_sample);

    const degenerateX = sxx <= 1e-14;
    const degenerateY = syy <= 1e-14;

    // 3. Pearson linear correlation r = Sxy / sqrt(Sxx * Syy)
    let r = 0;
    if (!degenerateX && !degenerateY) {
      r = sxy / Math.sqrt(sxx * syy);
      // Guard floating point overflow past [-1, 1]
      if (r > 1) r = 1;
      if (r < -1) r = -1;
    }

    // 4. Regression Line 1: Y on X -> y_hat = a_yx + b_yx * x
    // Minimizes sum (y_i - (a + b * x_i))^2
    const b_yx = !degenerateX ? (sxy / sxx) : 0;
    const a_yx = meanY - b_yx * meanX;

    // 5. Regression Line 2: X on Y -> x_hat = a_xy + b_xy * y
    // Minimizes sum (x_i - (a' + b' * y_i))^2
    const b_xy = !degenerateY ? (sxy / syy) : 0;
    const a_xy = meanX - b_xy * meanY;

    // For plotting X on Y inside the same (x, y) plane:
    // x = a_xy + b_xy * y  <=>  y = (x - a_xy) / b_xy  (when b_xy != 0)
    const invSlope_xy = Math.abs(b_xy) > 1e-12 ? (1.0 / b_xy) : null;
    const invIntercept_xy = invSlope_xy !== null ? (-a_xy / b_xy) : null;

    // 6. Geometric Average Verification:
    // b_yx * b_xy = (Sxy / Sxx) * (Sxy / Syy) = Sxy^2 / (Sxx * Syy) = r^2
    const productSlopes = b_yx * b_xy;
    const sign = Math.abs(sxy) <= 1e-15 ? 0 : (sxy > 0 ? 1 : -1);
    const geometricMeanSigned = sign * Math.sqrt(Math.max(0, productSlopes));
    const verificationDiff = Math.abs(r - geometricMeanSigned);

    // 7. Geometric Angles:
    // Vector angle between centered vectors (x - xbar) and (y - ybar): cos(theta) = r
    const vectorAngleRad = Math.acos(r);
    const vectorAngleDeg = (vectorAngleRad * 180) / Math.PI;

    // Acute angle between the two regression lines in the (x, y) plane:
    // Vector 1 direction: (1, b_yx), Vector 2 direction: (b_xy, 1)
    // Dot product = b_xy + b_yx; Norms = sqrt(1 + b_yx^2), sqrt(b_xy^2 + 1)
    let linesAngleDeg = 90;
    if (Math.abs(r) > 1e-12) {
      const cosLines = Math.abs(b_yx + b_xy) / (Math.sqrt(1 + b_yx * b_yx) * Math.sqrt(1 + b_xy * b_xy));
      linesAngleDeg = (Math.acos(Math.min(1, cosLines)) * 180) / Math.PI;
    }

    // 8. ANOVA Decomposition for Y on X: SST = SSR + SSE
    let sse_yx = 0;
    let ssr_yx = 0;
    let sse_xy = 0;
    const enrichedPoints = new Array(n);

    for (let i = 0; i < n; i++) {
      const px = valid[i].x;
      const py = valid[i].y;
      const yHat = a_yx + b_yx * px;
      const xHat = a_xy + b_xy * py;
      const resY = py - yHat;
      const resX = px - xHat;
      sse_yx += resY * resY;
      ssr_yx += (yHat - meanY) * (yHat - meanY);
      sse_xy += resX * resX;
      enrichedPoints[i] = {
        x: px,
        y: py,
        yHat,
        xHat,
        resY,
        resX,
        zx: sdX_sample > 0 ? (px - meanX) / sdX_sample : 0,
        zy: sdY_sample > 0 ? (py - meanY) / sdY_sample : 0
      };
    }

    const rSquared = r * r;
    const residualStdErrYX = n > 2 ? Math.sqrt(sse_yx / (n - 2)) : 0;
    const residualStdErrXY = n > 2 ? Math.sqrt(sse_xy / (n - 2)) : 0;

    // 9. Hessian Matrix of L(a, b) = sum (y_i - a - b*x_i)^2:
    // H = [[2n, 2*sumX], [2*sumX, 2*sumX2]]
    const h00 = 2 * n;
    const h01 = 2 * sumX;
    const h11 = 2 * sumX2;
    const hessianDet = h00 * h11 - h01 * h01; // Equals 4 * n * Sxx > 0
    const hessianTrace = h00 + h11;
    const disc = Math.sqrt(Math.max(0, hessianTrace * hessianTrace - 4 * hessianDet));
    const eig1 = 0.5 * (hessianTrace + disc);
    const eig2 = 0.5 * (hessianTrace - disc);

    // 10. Nonlinear Dependence Metrics (Distance Correlation & Grid Chi-Square)
    const dCor = computeDistanceCorrelation(valid);

    return {
      valid: true,
      n,
      points: enrichedPoints,
      bounds: { minX, maxX, minY, maxY },
      meanX,
      meanY,
      sxx,
      syy,
      sxy,
      varX_pop,
      varY_pop,
      covXY_pop,
      varX_sample,
      varY_sample,
      covXY_sample,
      sdX_pop,
      sdY_pop,
      sdX_sample,
      sdY_sample,
      degenerateX,
      degenerateY,
      r,
      rSquared,
      // Line 1: Y on X
      a_yx,
      b_yx,
      sse_yx,
      ssr_yx,
      sst_yx: syy,
      residualStdErrYX,
      // Line 2: X on Y
      a_xy,
      b_xy,
      invSlope_xy,
      invIntercept_xy,
      sse_xy,
      residualStdErrXY,
      // Geometric Average Verification
      productSlopes,
      geometricMeanSigned,
      verificationDiff,
      // Geometry
      vectorAngleDeg,
      linesAngleDeg,
      // Convexity / Hessian of OLS Loss L(a, b)
      hessian: {
        h00,
        h01,
        h11,
        det: hessianDet,
        eig1,
        eig2,
        strictlyConvex: hessianDet > 0 && h00 > 0
      },
      // Nonlinear association check
      distanceCorrelation: dCor
    };
  }

  /**
   * Computes OLS Loss L(a, b) = sum_{i=1}^n (y_i - a - b * x_i)^2
   */
  function evaluateOlsLoss(points, a, b) {
    let loss = 0;
    for (let i = 0; i < points.length; i++) {
      const e = points[i].y - (a + b * points[i].x);
      loss += e * e;
    }
    return loss;
  }

  // =========================================================================
  // 2. DISTANCE CORRELATION (DETECTS NONLINEAR DEPENDENCE WHEN r = 0)
  // =========================================================================

  /**
   * Computes sample Distance Correlation dCor(X, Y) in [0, 1] (Székely et al., 2007).
   * Crucial insight: dCor(X, Y) = 0 iff X and Y are statistically independent,
   * whereas Pearson r = 0 only implies linear uncorrelation.
   */
  function computeDistanceCorrelation(points) {
    const n = points.length;
    if (n < 3) return 0;
    // Cap complexity for very large user custom sets if needed, else exact O(n^2)
    const sample = n > 300 ? points.slice(0, 300) : points;
    const m = sample.length;

    const a = new Array(m);
    const b = new Array(m);
    const aRowMean = new Float64Array(m);
    const bRowMean = new Float64Array(m);
    let aGrand = 0;
    let bGrand = 0;

    for (let i = 0; i < m; i++) {
      a[i] = new Float64Array(m);
      b[i] = new Float64Array(m);
      let rowA = 0;
      let rowB = 0;
      for (let j = 0; j < m; j++) {
        const dx = Math.abs(sample[i].x - sample[j].x);
        const dy = Math.abs(sample[i].y - sample[j].y);
        a[i][j] = dx;
        b[i][j] = dy;
        rowA += dx;
        rowB += dy;
      }
      aRowMean[i] = rowA / m;
      bRowMean[i] = rowB / m;
      aGrand += rowA;
      bGrand += rowB;
    }
    aGrand /= (m * m);
    bGrand /= (m * m);

    let dCov2 = 0;
    let dVarX2 = 0;
    let dVarY2 = 0;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        const A = a[i][j] - aRowMean[i] - aRowMean[j] + aGrand;
        const B = b[i][j] - bRowMean[i] - bRowMean[j] + bGrand;
        dCov2 += A * B;
        dVarX2 += A * A;
        dVarY2 += B * B;
      }
    }

    if (dVarX2 <= 1e-15 || dVarY2 <= 1e-15) return 0;
    const denom = Math.sqrt(dVarX2 * dVarY2);
    return Math.sqrt(Math.max(0, dCov2) / denom);
  }

  // =========================================================================
  // 3. SYNTHETIC BIVARIATE GENERATOR & BENCHMARK PRESETS
  // =========================================================================

  /**
   * Generates synthetic bivariate data according to chosen structure.
   */
  function generateBivariateDataset(options) {
    const opts = Object.assign({
      mode: 'linear_corr', // linear_corr | independent | quadratic | circular | cyber_latency | cloud_power | galton_heights
      n: 60,
      targetRho: 0.78,
      sigmaX: 2.0,
      sigmaY: 3.0,
      meanX: 10.0,
      meanY: 20.0,
      noiseLevel: 0.15,
      injectOutlier: false,
      seed: 42
    }, options || {});

    const rng = createRng(opts.seed);
    const points = [];
    const n = Math.max(5, Math.min(500, Math.round(opts.n)));

    if (opts.mode === 'linear_corr' || opts.mode === 'cyber_latency' || opts.mode === 'cloud_power' || opts.mode === 'galton_heights') {
      const rho = Math.max(-0.999, Math.min(0.999, opts.targetRho));
      const rootFactor = Math.sqrt(1 - rho * rho);
      for (let i = 0; i < n; i++) {
        const z1 = randNormal(rng);
        const z2 = randNormal(rng);
        const yStd = rho * z1 + rootFactor * z2;
        points.push({
          x: opts.meanX + opts.sigmaX * z1,
          y: opts.meanY + opts.sigmaY * yStd
        });
      }
      if (opts.injectOutlier && points.length > 0) {
        points[points.length - 1] = {
          x: opts.meanX + 4.2 * opts.sigmaX,
          y: opts.meanY - Math.sign(rho || 1) * 4.2 * opts.sigmaY
        };
      }
    } else if (opts.mode === 'independent') {
      for (let i = 0; i < n; i++) {
        points.push({
          x: opts.meanX + opts.sigmaX * randNormal(rng),
          y: opts.meanY + opts.sigmaY * randNormal(rng)
        });
      }
    } else if (opts.mode === 'quadratic') {
      // X ~ Uniform(-2, 2) symmetric around 0 => E[X^3] = 0 => Cov(X, X^2) = 0 (uncorrelated!)
      // Use balanced antithetic sampling option or IID uniform
      for (let i = 0; i < n; i++) {
        const x = (rng() * 4.0) - 2.0;
        const eps = opts.noiseLevel * randNormal(rng);
        const y = x * x + eps;
        points.push({ x, y });
      }
    } else if (opts.mode === 'circular') {
      // (X, Y) = (cos(theta), sin(theta)) + small radial jitter
      for (let i = 0; i < n; i++) {
        const theta = rng() * 2 * Math.PI;
        const rJitter = 1.0 + (opts.noiseLevel * 0.25) * randNormal(rng);
        points.push({
          x: rJitter * Math.cos(theta),
          y: rJitter * Math.sin(theta)
        });
      }
    }

    return points;
  }

  /**
   * Preset metadata definitions
   */
  const PRESET_DEFINITIONS = {
    cloud_power: {
      id: 'cloud_power',
      title: 'Cloud Telemetry: CPU Utilization (%) vs. Server Power (W)',
      xLabel: 'CPU Load (%)',
      yLabel: 'Power Draw (W)',
      mode: 'cloud_power',
      n: 60,
      targetRho: 0.85,
      meanX: 50,
      meanY: 220,
      sigmaX: 16,
      sigmaY: 45,
      seed: 101,
      description: 'Strongly positively correlated hardware telemetry. Both regression slopes are positive and tightly aligned around the centroid.'
    },
    cyber_latency: {
      id: 'cyber_latency',
      title: 'Cybersecurity: Patch Cadence (patches/mo) vs. Breach Window (days)',
      xLabel: 'Security Patch Cadence',
      yLabel: 'Vulnerability Exposure (days)',
      mode: 'cyber_latency',
      n: 65,
      targetRho: -0.78,
      meanX: 12,
      meanY: 38,
      sigmaX: 3.5,
      sigmaY: 11,
      seed: 202,
      description: 'Inverse linear relationship. Negative correlation yields negative slopes b_yx < 0 and b_xy < 0; their geometric mean inherits the minus sign.'
    },
    galton_heights: {
      id: 'galton_heights',
      title: 'Galton Analog: Mid-Parent Height vs. Adult Offspring Height (in)',
      xLabel: 'Mid-Parent Height (in)',
      yLabel: 'Offspring Height (in)',
      mode: 'galton_heights',
      n: 80,
      targetRho: 0.52,
      meanX: 68.5,
      meanY: 68.5,
      sigmaX: 2.0,
      sigmaY: 2.0,
      seed: 303,
      description: 'Demonstrates regression toward the mean: since r ≈ 0.52 < 1, extreme parental deviations shrink by factor r on average, making Y|X and X|Y visibly distinct.'
    },
    independent_noise: {
      id: 'independent_noise',
      title: 'Independent Gaussian Variables (X ⊥ Y)',
      xLabel: 'Variable X ~ N(0, 1)',
      yLabel: 'Variable Y ~ N(0, 1)',
      mode: 'independent',
      n: 90,
      targetRho: 0.0,
      meanX: 0,
      meanY: 0,
      sigmaX: 1.5,
      sigmaY: 1.5,
      seed: 404,
      description: 'True statistical independence: E[XY] = E[X]E[Y] implies Cov(X, Y) -> 0 and r -> 0. The two regression lines approach perpendicular axes at the centroid.'
    },
    uncorrelated_quadratic: {
      id: 'uncorrelated_quadratic',
      title: 'Counterexample 1: Uncorrelated yet Dependent (Y = X² + ε)',
      xLabel: 'Symmetric X ~ U(-2, 2)',
      yLabel: 'Response Y = X² + ε',
      mode: 'quadratic',
      n: 100,
      targetRho: 0.0,
      noiseLevel: 0.12,
      seed: 505,
      description: 'Proves the converse is FALSE: Cov(X, X²) = E[X³] = 0 so r ≈ 0, yet Y is deterministically dependent on X (Distance Correlation dCor >> 0).'
    },
    uncorrelated_circular: {
      id: 'uncorrelated_circular',
      title: 'Counterexample 2: Circular Dependence (X² + Y² ≈ 1)',
      xLabel: 'X = cos(Θ)',
      yLabel: 'Y = sin(Θ)',
      mode: 'circular',
      n: 110,
      targetRho: 0.0,
      noiseLevel: 0.08,
      seed: 606,
      description: 'Points lie along a unit circle. Zero linear correlation (r ≈ 0) masks strict geometric dependence x² + y² = 1 (detected by Distance Correlation dCor).'
    }
  };

  // =========================================================================
  // 4. MONTE CARLO SIMULATOR: INDEPENDENCE VS UNCORRELATION
  // =========================================================================

  /**
   * Runs M trials of size n across a chosen dependence regime to compare the
   * empirical distributions of Pearson r and Distance Correlation dCor.
   */
  function simulateIndependenceExperiment(regime, sampleSize, numTrials, seed) {
    const rng = createRng(seed || 777);
    const n = Math.max(10, Math.min(200, Math.round(sampleSize)));
    const M = Math.max(20, Math.min(300, Math.round(numTrials)));

    const rValues = new Float64Array(M);
    const dCorValues = new Float64Array(M);
    let rSum = 0;
    let rSqSum = 0;
    let dCorSum = 0;

    // Also generate one representative sample cloud of size max(n, 80) for scatter visualization
    const cloudPoints = [];
    const cloudN = Math.max(n, 90);

    function samplePair() {
      if (regime === 'independent') {
        return { x: randNormal(rng), y: randNormal(rng) };
      } else if (regime === 'quadratic') {
        const x = rng() * 4 - 2;
        const y = x * x + 0.15 * randNormal(rng);
        return { x, y };
      } else if (regime === 'circular') {
        const th = rng() * 2 * Math.PI;
        const rad = 1 + 0.05 * randNormal(rng);
        return { x: rad * Math.cos(th), y: rad * Math.sin(th) };
      } else {
        // Bivariate correlated (rho = 0.75)
        const z1 = randNormal(rng);
        const z2 = randNormal(rng);
        return { x: z1, y: 0.75 * z1 + Math.sqrt(1 - 0.75 * 0.75) * z2 };
      }
    }

    for (let i = 0; i < cloudN; i++) {
      cloudPoints.push(samplePair());
    }

    for (let t = 0; t < M; t++) {
      const pts = new Array(n);
      for (let i = 0; i < n; i++) {
        pts[i] = samplePair();
      }
      // Fast compute r and dCor
      let mx = 0, my = 0;
      for (let i = 0; i < n; i++) {
        mx += pts[i].x;
        my += pts[i].y;
      }
      mx /= n;
      my /= n;
      let sxx = 0, syy = 0, sxy = 0;
      for (let i = 0; i < n; i++) {
        const dx = pts[i].x - mx;
        const dy = pts[i].y - my;
        sxx += dx * dx;
        syy += dy * dy;
        sxy += dx * dy;
      }
      const r = (sxx > 1e-14 && syy > 1e-14) ? sxy / Math.sqrt(sxx * syy) : 0;
      const dCor = computeDistanceCorrelation(pts);
      rValues[t] = r;
      dCorValues[t] = dCor;
      rSum += r;
      rSqSum += r * r;
      dCorSum += dCor;
    }

    const rMean = rSum / M;
    const rSd = Math.sqrt(Math.max(0, rSqSum / M - rMean * rMean));
    const dCorMean = dCorSum / M;

    return {
      regime,
      n,
      trials: M,
      cloudPoints,
      rValues,
      dCorValues,
      rMean,
      rSd,
      dCorMean
    };
  }

  // =========================================================================
  // 5. CUSTOM DATASET PARSER
  // =========================================================================

  /**
   * Parses CSV, TSV, semicolon, or space-delimited (x, y) pairs from user text.
   */
  function parseCustomPoints(text) {
    if (!text || !text.trim()) {
      return { ok: false, error: 'Input is empty.', points: [] };
    }
    const lines = text.trim().split(/\r?\n/);
    const points = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      // Split by comma, semicolon, tab, or whitespace
      const parts = line.split(/[,;\t\s]+/).filter(Boolean);
      if (parts.length < 2) continue;
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        points.push({ x, y });
      }
    }

    if (points.length < 2) {
      return {
        ok: false,
        error: 'Could not parse at least 2 numeric (x, y) pairs. Format each line as "x, y".',
        points
      };
    }

    return { ok: true, points };
  }

  return {
    PRESET_DEFINITIONS,
    analyzeBivariateDataset,
    evaluateOlsLoss,
    computeDistanceCorrelation,
    generateBivariateDataset,
    simulateIndependenceExperiment,
    parseCustomPoints
  };
}));
