/**
 * ============================================================================
 * Homework 9: Poisson Process Simulation, Cauchy-Schwarz & Holder Proofs,
 * and Parabolic (Quadratic) Regression R^2 vs. r^2 Engine
 * Pure Vanilla ECMAScript (ES6+) - Zero External Dependencies
 * ============================================================================
 */

(function(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PoissonParabolicEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function() {
  'use strict';

  // Deterministic seeded PRNG (Mulberry32)
  function createRng(seed) {
    let a = (seed >>> 0) || 2026;
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randNormal(rng) {
    let u1 = rng();
    let u2 = rng();
    while (u1 <= 1e-12) u1 = rng();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  function randExp(rng, lambda) {
    let u = rng();
    while (u <= 1e-15) u = rng();
    return -Math.log(u) / lambda;
  }

  function logFactorial(n) {
    let s = 0;
    for (let i = 2; i <= n; i++) s += Math.log(i);
    return s;
  }

  // =========================================================================
  // 1. EXERCISE 1: HOMOGENEOUS POISSON PROCESS SIMULATOR & DISTRIBUTIONS
  // =========================================================================

  function expPdf(t, lambda) {
    if (t < 0 || lambda <= 0) return 0;
    return lambda * Math.exp(-lambda * t);
  }

  function expCdf(t, lambda) {
    if (t <= 0) return 0;
    return 1 - Math.exp(-lambda * t);
  }

  function erlangPdf(t, k, lambda) {
    if (t < 0 || lambda <= 0 || k < 1) return 0;
    if (t === 0) return k === 1 ? lambda : 0;
    const logVal = k * Math.log(lambda) + (k - 1) * Math.log(t) - lambda * t - logFactorial(k - 1);
    return Math.exp(logVal);
  }

  function erlangCdf(t, k, lambda) {
    if (t <= 0) return 0;
    const x = lambda * t;
    let term = Math.exp(-x);
    let sum = term;
    for (let j = 1; j < k; j++) {
      term *= x / j;
      sum += term;
    }
    return Math.max(0, Math.min(1, 1 - sum));
  }

  function poissonPmf(n, mu) {
    if (n < 0 || mu < 0) return 0;
    if (mu === 0) return n === 0 ? 1 : 0;
    return Math.exp(n * Math.log(mu) - mu - logFactorial(n));
  }

  /**
   * Computes empirical vs theoretical Kolmogorov-Smirnov distance D = sup |F_n - F|.
   */
  function computeKsStatistic(sortedSample, cdfFn) {
    const n = sortedSample.length;
    if (n === 0) return 0;
    let maxD = 0;
    for (let i = 0; i < n; i++) {
      const fTheo = cdfFn(sortedSample[i]);
      const dPlus = Math.abs((i + 1) / n - fTheo);
      const dMinus = Math.abs(fTheo - i / n);
      if (dPlus > maxD) maxD = dPlus;
      if (dMinus > maxD) maxD = dMinus;
    }
    return maxD;
  }

  function computeSampleStats(arr) {
    const n = arr.length;
    if (n === 0) return { mean: 0, variance: 0, sd: 0 };
    let mean = 0;
    let m2 = 0;
    for (let i = 0; i < n; i++) {
      const delta = arr[i] - mean;
      mean += delta / (i + 1);
      const delta2 = arr[i] - mean;
      m2 += delta * delta2;
    }
    const variance = n > 1 ? m2 / (n - 1) : 0;
    return { mean, variance, sd: Math.sqrt(variance) };
  }

  /**
   * Simulates M independent Poisson process realizations with rate lambda
   * up to time horizon T and arrival order k.
   * Zero truncation bias: records first max(k, 5) unbiased interarrivals per path
   * AND counts N(T) within [0, T].
   */
  function simulatePoissonProcess(options) {
    const opts = Object.assign({
      lambda: 2.0,
      horizon: 10.0,
      kOrder: 4,
      numPaths: 800,
      seed: 9001
    }, options || {});

    const lambda = Math.max(0.1, Math.min(20, Number(opts.lambda)));
    const horizon = Math.max(1.0, Math.min(100, Number(opts.horizon)));
    const kOrder = Math.max(1, Math.min(25, Math.round(opts.kOrder)));
    const numPaths = Math.max(50, Math.min(3000, Math.round(opts.numPaths)));
    const rng = createRng(opts.seed);

    const previewLimit = 14;
    const samplePaths = [];
    const interarrivals = [];
    const arrivalSk = new Float64Array(numPaths);
    const countsAtT = new Int32Array(numPaths);

    // Record at least kOrder interarrivals per path so T_j are strictly i.i.d. Exp(lambda)
    // without right-censoring bias at horizon T
    const recordInterCount = Math.max(kOrder, 4);

    for (let p = 0; p < numPaths; p++) {
      let t = 0;
      let countInHorizon = 0;
      let stepIdx = 0;
      const eventsInHorizon = [];

      while (stepIdx < recordInterCount || t <= horizon) {
        const dt = randExp(rng, lambda);
        t += dt;
        stepIdx++;

        if (stepIdx <= recordInterCount) {
          interarrivals.push(dt);
        }
        if (stepIdx === kOrder) {
          arrivalSk[p] = t;
        }
        if (t <= horizon) {
          countInHorizon++;
          if (p < previewLimit) {
            eventsInHorizon.push(t);
          }
        }
        // Safety break if horizon is already passed and kOrder reached
        if (t > horizon && stepIdx >= recordInterCount) {
          break;
        }
      }

      countsAtT[p] = countInHorizon;
      if (p < previewLimit) {
        samplePaths.push({
          pathIndex: p,
          eventTimes: eventsInHorizon,
          skTime: arrivalSk[p],
          countT: countInHorizon
        });
      }
    }

    const sortedInter = Float64Array.from(interarrivals).sort();
    const sortedSk = Float64Array.from(arrivalSk).sort();

    const interStats = computeSampleStats(sortedInter);
    const skStats = computeSampleStats(sortedSk);
    const countStats = computeSampleStats(countsAtT);

    const ksInter = computeKsStatistic(sortedInter, (t) => expCdf(t, lambda));
    const ksSk = computeKsStatistic(sortedSk, (t) => erlangCdf(t, kOrder, lambda));

    // Count frequency map for N(T) vs Poisson(lambda * T)
    const maxCountObs = countsAtT.reduce((mx, v) => (v > mx ? v : mx), 0);
    const countHist = [];
    const muPoisson = lambda * horizon;
    const minPlotN = Math.max(0, Math.floor(muPoisson - 4 * Math.sqrt(muPoisson) - 2));
    const maxPlotN = Math.max(maxCountObs, Math.ceil(muPoisson + 4 * Math.sqrt(muPoisson) + 2));

    const freqMap = new Int32Array(maxPlotN + 1);
    for (let p = 0; p < numPaths; p++) {
      if (countsAtT[p] <= maxPlotN) freqMap[countsAtT[p]]++;
    }
    for (let nVal = minPlotN; nVal <= maxPlotN; nVal++) {
      countHist.push({
        n: nVal,
        empiricalProb: freqMap[nVal] / numPaths,
        theoreticalProb: poissonPmf(nVal, muPoisson)
      });
    }

    return {
      lambda,
      horizon,
      kOrder,
      numPaths,
      samplePaths,
      interarrivals: sortedInter,
      arrivalSk: sortedSk,
      countsAtT,
      countHist,
      metrics: {
        interEmpMean: interStats.mean,
        interTheoMean: 1.0 / lambda,
        interEmpVar: interStats.variance,
        interTheoVar: 1.0 / (lambda * lambda),
        interKs: ksInter,
        skEmpMean: skStats.mean,
        skTheoMean: kOrder / lambda,
        skEmpVar: skStats.variance,
        skTheoVar: kOrder / (lambda * lambda),
        skKs: ksSk,
        countEmpMean: countStats.mean,
        countTheoMean: muPoisson,
        countEmpVar: countStats.variance,
        countTheoVar: muPoisson
      }
    };
  }

  // =========================================================================
  // 2. EXERCISE 1.B: CAUCHY-SCHWARZ & HOLDER INEQUALITY VERIFIER
  // =========================================================================

  /**
   * Verifies Cauchy-Schwarz |x . y| <= ||x||_2 ||y||_2 and Holder's inequality
   * sum |x_i y_i| <= ||x||_p ||y||_q for conjugate exponents 1/p + 1/q = 1.
   */
  function verifyCauchySchwarzAndHolder(xVec, yVec, pExp) {
    const n = Math.min(xVec.length, yVec.length);
    const p = Math.max(1.05, Math.min(20, Number(pExp) || 2));
    const q = p / (p - 1);

    let dot = 0;
    let absDot = 0;
    let sumX2 = 0;
    let sumY2 = 0;
    let sumXp = 0;
    let sumYq = 0;

    for (let i = 0; i < n; i++) {
      const x = xVec[i];
      const y = yVec[i];
      dot += x * y;
      absDot += Math.abs(x * y);
      sumX2 += x * x;
      sumY2 += y * y;
      sumXp += Math.pow(Math.abs(x), p);
      sumYq += Math.pow(Math.abs(y), q);
    }

    const normX2 = Math.sqrt(sumX2);
    const normY2 = Math.sqrt(sumY2);
    const csRhs = normX2 * normY2;
    const csRatio = csRhs > 1e-15 ? Math.abs(dot) / csRhs : 0;
    // Discriminant of ||x - t*y||^2 = sumX2 - 2t*dot + t^2*sumY2
    const discriminant = 4 * (dot * dot - sumX2 * sumY2);
    const tOptimal = sumY2 > 1e-15 ? dot / sumY2 : 0;
    const minPolyVal = sumX2 - 2 * tOptimal * dot + tOptimal * tOptimal * sumY2;

    const normXp = Math.pow(sumXp, 1 / p);
    const normYq = Math.pow(sumYq, 1 / q);
    const holderRhs = normXp * normYq;

    // Verify Young's inequality on normalized components: sum (a_i^p / p + b_i^q / q) == 1
    let youngBoundSum = 0;
    if (normXp > 1e-15 && normYq > 1e-15) {
      for (let i = 0; i < n; i++) {
        const a = Math.abs(xVec[i]) / normXp;
        const b = Math.abs(yVec[i]) / normYq;
        youngBoundSum += Math.pow(a, p) / p + Math.pow(b, q) / q;
      }
    }

    return {
      n,
      p,
      q,
      dot,
      absDot,
      normX2,
      normY2,
      csLhs: Math.abs(dot),
      csRhs,
      csRatio,
      csSlack: csRhs - Math.abs(dot),
      csSatisfied: Math.abs(dot) <= csRhs + 1e-12,
      discriminant,
      tOptimal,
      minPolyVal: Math.max(0, minPolyVal),
      sumX2,
      sumY2,
      normXp,
      normYq,
      holderLhs: absDot,
      holderRhs,
      holderRatio: holderRhs > 1e-15 ? absDot / holderRhs : 0,
      holderSlack: holderRhs - absDot,
      holderSatisfied: absDot <= holderRhs + 1e-12,
      youngBoundSum
    };
  }

  // =========================================================================
  // 3. EXERCISE 2: PARABOLIC (QUADRATIC) OLS REGRESSION & R^2 VS r^2
  // =========================================================================

  /**
   * Solves a 3x3 linear system A * c = rhs using partial-pivoted Gaussian elimination.
   */
  function solve3x3(A, rhs) {
    const M = [
      [A[0][0], A[0][1], A[0][2], rhs[0]],
      [A[1][0], A[1][1], A[1][2], rhs[1]],
      [A[2][0], A[2][1], A[2][2], rhs[2]]
    ];

    for (let col = 0; col < 3; col++) {
      let pivotRow = col;
      let maxAbs = Math.abs(M[col][col]);
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(M[r][col]) > maxAbs) {
          maxAbs = Math.abs(M[r][col]);
          pivotRow = r;
        }
      }
      if (maxAbs < 1e-14) {
        return null; // Singular design matrix (fewer than 3 distinct X values)
      }
      if (pivotRow !== col) {
        const tmp = M[col];
        M[col] = M[pivotRow];
        M[pivotRow] = tmp;
      }
      const pivot = M[col][col];
      for (let r = col + 1; r < 3; r++) {
        const factor = M[r][col] / pivot;
        for (let k = col; k < 4; k++) {
          M[r][k] -= factor * M[col][k];
        }
      }
    }

    const x = [0, 0, 0];
    for (let r = 2; r >= 0; r--) {
      let sum = M[r][3];
      for (let k = r + 1; k < 3; k++) {
        sum -= M[r][k] * x[k];
      }
      x[r] = sum / M[r][r];
    }
    return x;
  }

  /**
   * Computes Pearson correlation between two equal-length arrays.
   */
  function pearsonCorrelation(arrA, arrB) {
    const n = Math.min(arrA.length, arrB.length);
    if (n < 2) return 0;
    let mA = 0, mB = 0;
    for (let i = 0; i < n; i++) {
      mA += arrA[i];
      mB += arrB[i];
    }
    mA /= n;
    mB /= n;
    let sAA = 0, sBB = 0, sAB = 0;
    for (let i = 0; i < n; i++) {
      const da = arrA[i] - mA;
      const db = arrB[i] - mB;
      sAA += da * da;
      sBB += db * db;
      sAB += da * db;
    }
    if (sAA <= 1e-15 || sBB <= 1e-15) return 0;
    const r = sAB / Math.sqrt(sAA * sBB);
    return Math.max(-1, Math.min(1, r));
  }

  /**
   * Fits BOTH simple linear OLS (y = a + b*x) and parabolic OLS (y = b0 + b1*x + b2*x^2),
   * decomposes SST = SSR + SSE, compares R^2_quad vs r_{X,Y}^2 vs r_{Y, Yhat}^2,
   * and computes orthogonal curvature increment Delta R^2.
   */
  function analyzeParabolicRegression(points) {
    const valid = (points || []).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    const n = valid.length;
    if (n < 3) {
      return { valid: false, n, error: 'At least 3 valid (x, y) pairs are required for parabolic regression.' };
    }

    let meanX = 0, meanY = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      meanX += valid[i].x;
      meanY += valid[i].y;
      if (valid[i].x < minX) minX = valid[i].x;
      if (valid[i].x > maxX) maxX = valid[i].x;
      if (valid[i].y < minY) minY = valid[i].y;
      if (valid[i].y > maxY) maxY = valid[i].y;
    }
    meanX /= n;
    meanY /= n;

    // Centered moments for numerical conditioning u_i = x_i - meanX
    let su1 = 0, su2 = 0, su3 = 0, su4 = 0;
    let syy = 0, su1y = 0, su2y = 0;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);

    for (let i = 0; i < n; i++) {
      const x = valid[i].x;
      const y = valid[i].y;
      xs[i] = x;
      ys[i] = y;
      const u = x - meanX;
      const u2 = u * u;
      const dy = y - meanY;
      su1 += u;
      su2 += u2;
      su3 += u2 * u;
      su4 += u2 * u2;
      syy += dy * dy;
      su1y += u * dy;
      su2y += u2 * dy;
    }

    // 1. Simple Linear OLS: y = a_lin + b_lin * x
    const b_lin = su2 > 1e-14 ? su1y / su2 : 0;
    const a_lin = meanY - b_lin * meanX;
    const r_xy = pearsonCorrelation(xs, ys);
    const r2_xy = r_xy * r_xy;

    let sse_lin = 0, ssr_lin = 0;
    const yHatLin = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const yh = a_lin + b_lin * xs[i];
      yHatLin[i] = yh;
      const res = ys[i] - yh;
      sse_lin += res * res;
      ssr_lin += (yh - meanY) * (yh - meanY);
    }
    const R2_lin = syy > 1e-15 ? Math.max(0, Math.min(1, 1 - sse_lin / syy)) : 1;
    const adjR2_lin = n > 2 ? 1 - ((1 - R2_lin) * (n - 1)) / (n - 2) : R2_lin;

    // 2. Centered Parabolic OLS: y = c0 + c1*u + c2*u^2
    // Normal matrix on [1, u, u^2]
    let sumU = 0, sumYRaw = 0, sumUYRaw = 0, sumU2YRaw = 0;
    for (let i = 0; i < n; i++) {
      const u = xs[i] - meanX;
      const u2 = u * u;
      sumU += u;
      sumYRaw += ys[i];
      sumUYRaw += u * ys[i];
      sumU2YRaw += u2 * ys[i];
    }

    const XTX = [
      [n, sumU, su2],
      [sumU, su2, su3],
      [su2, su3, su4]
    ];
    const XTy = [sumYRaw, sumUYRaw, sumU2YRaw];

    const cSol = solve3x3(XTX, XTy);
    let beta0 = a_lin, beta1 = b_lin, beta2 = 0;
    let singularQuad = false;

    if (cSol) {
      const c0 = cSol[0], c1 = cSol[1], c2 = cSol[2];
      // Expand c0 + c1*(x - meanX) + c2*(x - meanX)^2 = beta0 + beta1*x + beta2*x^2
      beta2 = c2;
      beta1 = c1 - 2 * c2 * meanX;
      beta0 = c0 - c1 * meanX + c2 * meanX * meanX;
    } else {
      singularQuad = true;
    }

    let sse_quad = 0, ssr_quad = 0;
    const yHatQuad = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const x = xs[i];
      const yh = beta0 + beta1 * x + beta2 * x * x;
      yHatQuad[i] = yh;
      const res = ys[i] - yh;
      sse_quad += res * res;
      ssr_quad += (yh - meanY) * (yh - meanY);
    }

    const R2_quad = syy > 1e-15 ? Math.max(0, Math.min(1, 1 - sse_quad / syy)) : 1;
    const adjR2_quad = n > 3 ? 1 - ((1 - R2_quad) * (n - 1)) / (n - 3) : R2_quad;

    // Correlation between observed Y and fitted Y_hat_quad:
    const r_y_yhatQuad = pearsonCorrelation(ys, yHatQuad);
    const r2_y_yhatQuad = r_y_yhatQuad * r_y_yhatQuad;

    const r_y_yhatLin = pearsonCorrelation(ys, yHatLin);
    const r2_y_yhatLin = r_y_yhatLin * r_y_yhatLin;

    // Residualized quadratic predictor z_perp = (x - meanX)^2 projected orthogonal to {1, x - meanX}
    const alphaU2_intercept = su2 / n;
    const alphaU2_slope = su2 > 1e-14 ? su3 / su2 : 0;
    let sZperpZperp = 0;
    for (let i = 0; i < n; i++) {
      const u = xs[i] - meanX;
      const zp = u * u - alphaU2_intercept - alphaU2_slope * u;
      sZperpZperp += zp * zp;
    }
    const deltaSsrQuad = Math.max(0, sse_lin - sse_quad);
    const deltaR2 = Math.max(0, R2_quad - R2_lin);

    // Turning point (vertex) x_v = -beta1 / (2*beta2)
    const vertexX = Math.abs(beta2) > 1e-12 ? -beta1 / (2 * beta2) : null;
    const vertexY = vertexX !== null ? (beta0 + beta1 * vertexX + beta2 * vertexX * vertexX) : null;

    // Centered vectors for Exercise 1.B Cauchy-Schwarz / Holder live verifier
    const centeredX = new Float64Array(n);
    const centeredY = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      centeredX[i] = xs[i] - meanX;
      centeredY[i] = ys[i] - meanY;
    }

    return {
      valid: true,
      singularQuad,
      n,
      points: valid.map((p, i) => ({
        x: p.x,
        y: p.y,
        yHatLin: yHatLin[i],
        yHatQuad: yHatQuad[i],
        resLin: p.y - yHatLin[i],
        resQuad: p.y - yHatQuad[i]
      })),
      bounds: { minX, maxX, minY, maxY },
      meanX,
      meanY,
      sst: syy,
      // Linear stats
      a_lin,
      b_lin,
      sse_lin,
      ssr_lin,
      R2_lin,
      adjR2_lin,
      r_xy,
      r2_xy,
      r2_y_yhatLin,
      // Parabolic stats
      beta0,
      beta1,
      beta2,
      vertexX,
      vertexY,
      sse_quad,
      ssr_quad,
      R2_quad,
      adjR2_quad,
      r_y_yhatQuad,
      r2_y_yhatQuad,
      deltaSsrQuad,
      deltaR2,
      sZperpZperp,
      centeredX,
      centeredY
    };
  }

  // =========================================================================
  // 4. BENCHMARK PRESETS & CUSTOM PARSER FOR EXERCISE 2
  // =========================================================================

  const REG_PRESETS = {
    symmetric_parabola: {
      id: 'symmetric_parabola',
      title: 'Symmetric Parabola: y = 1.2x² − 1.5 + ε (x ∈ [-3, 3])',
      description: 'Canonical case where R²_quad ≈ 0.96+ while Pearson r²_{X,Y} ≈ 0! Demonstrates complete divergence between R² and r² under symmetric curvature.',
      b0: -1.5,
      b1: 0.0,
      b2: 1.2,
      xMin: -3.0,
      xMax: 3.0,
      noise: 0.7,
      n: 45,
      seed: 101
    },
    ballistic_arc: {
      id: 'ballistic_arc',
      title: 'Ballistic Arc: y = 1.0 + 4.8x − 0.6x² + ε (x ∈ [0, 8])',
      description: 'Non-monotonic inverted parabola: rising then falling creates near-zero linear slope and near-zero r², whereas quadratic OLS captures the trajectory.',
      b0: 1.0,
      b1: 4.8,
      b2: -0.6,
      xMin: 0.0,
      xMax: 8.0,
      noise: 0.85,
      n: 50,
      seed: 202
    },
    monotonic_curve: {
      id: 'monotonic_curve',
      title: 'Monotonic Acceleration: y = 1.0 + 0.5x + 0.45x² + ε (x ∈ [0, 5])',
      description: 'Positively correlated monotonic growth: r²_{X,Y} is high (~0.90), yet adding the quadratic curvature pushes R²_quad strictly higher (~0.99).',
      b0: 1.0,
      b1: 0.5,
      b2: 0.45,
      xMin: 0.0,
      xMax: 5.0,
      noise: 0.65,
      n: 45,
      seed: 303
    },
    pure_linear: {
      id: 'pure_linear',
      title: 'True Linear Model (β₂ = 0): y = 2.0 + 1.6x + ε',
      description: 'Boundary condition: because true curvature β₂ = 0, sample estimate β̂₂ ≈ 0 so R²_quad coincides almost exactly with r²_{X,Y}.',
      b0: 2.0,
      b1: 1.6,
      b2: 0.0,
      xMin: -3.0,
      xMax: 5.0,
      noise: 1.0,
      n: 45,
      seed: 404
    },
    exact_collinear: {
      id: 'exact_collinear',
      title: 'Noise-Free Exact Line (β₂ = 0, ε = 0): y = 1.0 + 2.0x',
      description: 'Exact equality case: β̂₂ = 0 identically, yielding R²_quad = R²_lin = r²_{X,Y} = 1.000000.',
      b0: 1.0,
      b1: 2.0,
      b2: 0.0,
      xMin: -2.0,
      xMax: 4.0,
      noise: 0.0,
      n: 30,
      seed: 505
    },
    orthogonal_cubic: {
      id: 'orthogonal_cubic',
      title: 'Symmetric Cubic Perturbation (β̂₂ = 0 identically!): y = 1.5x + 0.35(x³ − 4x)',
      description: 'Subtle theoretical insight: even on a non-linear odd cubic curve over symmetric X, the best parabola has β̂₂ = 0, so R²_quad = r²_{X,Y} < 1!',
      customMode: 'cubic_odd',
      xMin: -3.0,
      xMax: 3.0,
      noise: 0.0,
      n: 41,
      seed: 606
    }
  };

  function generateRegressionDataset(options) {
    const opts = Object.assign({
      presetId: 'symmetric_parabola',
      n: 45,
      noise: 0.7,
      b2Override: null,
      seed: 101
    }, options || {});

    const preset = REG_PRESETS[opts.presetId] || REG_PRESETS.symmetric_parabola;
    const n = Math.max(5, Math.min(200, Math.round(opts.n)));
    const rng = createRng(opts.seed);
    const points = [];

    if (preset.customMode === 'cubic_odd') {
      // Strictly symmetric x around 0 => sum u^3 == 0 and sum u * y_odd, sum u^2 * y_odd == 0 => beta2 == 0 identically!
      const half = Math.floor(n / 2);
      const exactN = half * 2 + (n % 2);
      for (let i = 0; i < exactN; i++) {
        const frac = exactN > 1 ? (i / (exactN - 1)) : 0.5;
        const x = preset.xMin + frac * (preset.xMax - preset.xMin);
        const y = 1.5 * x + 0.35 * (x * x * x - 4.0 * x) + opts.noise * randNormal(rng);
        points.push({ x, y });
      }
      return points;
    }

    const b0 = preset.b0;
    const b1 = preset.b1;
    const b2 = opts.b2Override !== null && opts.b2Override !== undefined ? Number(opts.b2Override) : preset.b2;

    for (let i = 0; i < n; i++) {
      const frac = n > 1 ? i / (n - 1) : 0.5;
      // Uniform grid with slight symmetric jitter unless noise === 0
      const jitter = opts.noise > 0 ? (rng() - 0.5) * ((preset.xMax - preset.xMin) / n) * 0.45 : 0;
      const x = preset.xMin + frac * (preset.xMax - preset.xMin) + jitter;
      const y = b0 + b1 * x + b2 * x * x + opts.noise * randNormal(rng);
      points.push({ x, y });
    }
    return points;
  }

  function parseCustomPoints(text) {
    if (!text || !text.trim()) {
      return { ok: false, error: 'Input is empty.', points: [] };
    }
    const lines = text.trim().split(/\r?\n/);
    const points = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      const parts = line.split(/[,;\t\s]+/).filter(Boolean);
      if (parts.length < 2) continue;
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        points.push({ x, y });
      }
    }
    if (points.length < 3) {
      return { ok: false, error: 'Please supply at least 3 valid numeric (x, y) pairs.', points };
    }
    return { ok: true, points };
  }

  return {
    expPdf,
    expCdf,
    erlangPdf,
    erlangCdf,
    poissonPmf,
    simulatePoissonProcess,
    verifyCauchySchwarzAndHolder,
    analyzeParabolicRegression,
    REG_PRESETS,
    generateRegressionDataset,
    parseCustomPoints
  };
}));
