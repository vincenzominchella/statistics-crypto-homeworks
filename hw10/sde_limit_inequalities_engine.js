/**
 * ============================================================================
 * Homework 10: Geometric Brownian Motion vs. Ornstein-Uhlenbeck SDEs,
 * Multinomial -> Poisson Limiting Law, and Markov / Chebyshev Inequalities
 * Pure Vanilla ECMAScript (ES6+) - Zero External Dependencies
 * ============================================================================
 */

(function(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SdeLimitEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function() {
  'use strict';

  function createRng(seed) {
    let a = (seed >>> 0) || 4096;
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

  // High-precision erf approximation (Abramowitz & Stegun 7.1.26, max err 1.5e-7)
  function erfApprox(x) {
    const sign = x >= 0 ? 1 : -1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return sign * y;
  }

  function normalPdf(x, mu, sigma) {
    if (sigma <= 0) return 0;
    const z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }

  function normalCdf(x, mu, sigma) {
    if (sigma <= 0) return x >= mu ? 1 : 0;
    return 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
  }

  function logNormalPdf(x, muLog, sigmaLog) {
    if (x <= 0 || sigmaLog <= 0) return 0;
    const z = (Math.log(x) - muLog) / sigmaLog;
    return Math.exp(-0.5 * z * z) / (x * sigmaLog * Math.sqrt(2 * Math.PI));
  }

  function logNormalCdf(x, muLog, sigmaLog) {
    if (x <= 0) return 0;
    return normalCdf(Math.log(x), muLog, sigmaLog);
  }

  function logFactorial(n) {
    // Exact loop for small/moderate n, Stirling for large n
    if (n <= 1) return 0;
    if (n <= 1024) {
      let s = 0;
      for (let i = 2; i <= n; i++) s += Math.log(i);
      return s;
    }
    return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n * n * n);
  }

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
      const d1 = arr[i] - mean;
      mean += d1 / (i + 1);
      m2 += d1 * (arr[i] - mean);
    }
    const variance = n > 1 ? m2 / (n - 1) : 0;
    return { mean, variance, sd: Math.sqrt(variance) };
  }

  // =========================================================================
  // 1. PART 1: GEOMETRIC BROWNIAN MOTION (GBM) vs. ORNSTEIN-UHLENBECK (OU)
  // =========================================================================

  /**
   * Simulates M coupled paths of:
   *  (1) Geometric Brownian Motion: dS_t = mu * S_t dt + sigma_gbm * S_t dW_t
   *  (2) Ornstein-Uhlenbeck:        dX_t = theta * (mu_eq - X_t) dt + sigma_ou dW_t
   * using exact analytical transition kernels over N steps on [0, T].
   */
  function simulateGbmVsOu(options) {
    const opts = Object.assign({
      s0: 10.0,
      muGbm: 0.12,
      sigmaGbm: 0.35,
      x0: 16.0,
      muEq: 10.0,
      theta: 1.5,
      sigmaOu: 2.2,
      horizon: 5.0,
      steps: 120,
      numPaths: 600,
      seed: 1001
    }, options || {});

    const s0 = Math.max(0.5, Number(opts.s0));
    const muGbm = Number(opts.muGbm);
    const sigmaGbm = Math.max(0.01, Number(opts.sigmaGbm));
    const x0 = Number(opts.x0);
    const muEq = Number(opts.muEq);
    const theta = Math.max(0.05, Number(opts.theta));
    const sigmaOu = Math.max(0.01, Number(opts.sigmaOu));
    const T = Math.max(0.5, Number(opts.horizon));
    const N = Math.max(20, Math.min(300, Math.round(opts.steps)));
    const M = Math.max(40, Math.min(2000, Math.round(opts.numPaths)));
    const dt = T / N;
    const rng = createRng(opts.seed);

    // Exact transition constants
    const gbmDriftStep = (muGbm - 0.5 * sigmaGbm * sigmaGbm) * dt;
    const gbmVolStep = sigmaGbm * Math.sqrt(dt);

    const ouDecay = Math.exp(-theta * dt);
    const ouMeanOffset = muEq * (1 - ouDecay);
    const ouNoiseSd = sigmaOu * Math.sqrt((1 - Math.exp(-2 * theta * dt)) / (2 * theta));

    const previewLimit = 14;
    const times = new Float64Array(N + 1);
    for (let k = 0; k <= N; k++) times[k] = k * dt;

    const gbmPreview = [];
    const ouPreview = [];
    const terminalGbm = new Float64Array(M);
    const terminalOu = new Float64Array(M);

    // Track cross-sectional empirical mean and variance over time
    const gbmSumT = new Float64Array(N + 1);
    const gbmSqT = new Float64Array(N + 1);
    const ouSumT = new Float64Array(N + 1);
    const ouSqT = new Float64Array(N + 1);

    for (let p = 0; p < M; p++) {
      let s = s0;
      let x = x0;
      const gbmPath = p < previewLimit ? new Float64Array(N + 1) : null;
      const ouPath = p < previewLimit ? new Float64Array(N + 1) : null;
      if (gbmPath) gbmPath[0] = s;
      if (ouPath) ouPath[0] = x;

      gbmSumT[0] += s;
      gbmSqT[0] += s * s;
      ouSumT[0] += x;
      ouSqT[0] += x * x;

      for (let k = 1; k <= N; k++) {
        // Common random number Z1 for GBM and Z2 for OU (or independent)
        const zGbm = randNormal(rng);
        const zOu = randNormal(rng);

        s = s * Math.exp(gbmDriftStep + gbmVolStep * zGbm);
        x = x * ouDecay + ouMeanOffset + ouNoiseSd * zOu;

        if (gbmPath) gbmPath[k] = s;
        if (ouPath) ouPath[k] = x;

        gbmSumT[k] += s;
        gbmSqT[k] += s * s;
        ouSumT[k] += x;
        ouSqT[k] += x * x;
      }

      terminalGbm[p] = s;
      terminalOu[p] = x;
      if (gbmPath) gbmPreview.push(gbmPath);
      if (ouPath) ouPreview.push(ouPath);
    }

    // Build theoretical & empirical trajectory curves across t in [0, T]
    const gbmTheoMean = new Float64Array(N + 1);
    const gbmTheoMedian = new Float64Array(N + 1);
    const gbmTheoVar = new Float64Array(N + 1);
    const gbmEmpMean = new Float64Array(N + 1);
    const gbmEmpVar = new Float64Array(N + 1);

    const ouTheoMean = new Float64Array(N + 1);
    const ouTheoVar = new Float64Array(N + 1);
    const ouEmpMean = new Float64Array(N + 1);
    const ouEmpVar = new Float64Array(N + 1);

    for (let k = 0; k <= N; k++) {
      const t = times[k];
      gbmTheoMean[k] = s0 * Math.exp(muGbm * t);
      gbmTheoMedian[k] = s0 * Math.exp((muGbm - 0.5 * sigmaGbm * sigmaGbm) * t);
      gbmTheoVar[k] = s0 * s0 * Math.exp(2 * muGbm * t) * (Math.exp(sigmaGbm * sigmaGbm * t) - 1);

      const gm = gbmSumT[k] / M;
      gbmEmpMean[k] = gm;
      gbmEmpVar[k] = M > 1 ? Math.max(0, (gbmSqT[k] - M * gm * gm) / (M - 1)) : 0;

      ouTheoMean[k] = x0 * Math.exp(-theta * t) + muEq * (1 - Math.exp(-theta * t));
      ouTheoVar[k] = (sigmaOu * sigmaOu / (2 * theta)) * (1 - Math.exp(-2 * theta * t));

      const om = ouSumT[k] / M;
      ouEmpMean[k] = om;
      ouEmpVar[k] = M > 1 ? Math.max(0, (ouSqT[k] - M * om * om) / (M - 1)) : 0;
    }

    const sortedTermGbm = Float64Array.from(terminalGbm).sort();
    const sortedTermOu = Float64Array.from(terminalOu).sort();

    // Terminal distributional parameters
    const muLogT = Math.log(s0) + (muGbm - 0.5 * sigmaGbm * sigmaGbm) * T;
    const sigmaLogT = sigmaGbm * Math.sqrt(T);
    const ksGbm = computeKsStatistic(sortedTermGbm, (v) => logNormalCdf(v, muLogT, sigmaLogT));

    const ouMeanT = ouTheoMean[N];
    const ouSdT = Math.sqrt(ouTheoVar[N]);
    const ksOu = computeKsStatistic(sortedTermOu, (v) => normalCdf(v, ouMeanT, ouSdT));

    const ouStatVar = (sigmaOu * sigmaOu) / (2 * theta);
    const halfLife = Math.log(2) / theta;

    return {
      params: { s0, muGbm, sigmaGbm, x0, muEq, theta, sigmaOu, T, N, M },
      times,
      gbmPreview,
      ouPreview,
      sortedTermGbm,
      sortedTermOu,
      curves: {
        gbmTheoMean,
        gbmTheoMedian,
        gbmTheoVar,
        gbmEmpMean,
        gbmEmpVar,
        ouTheoMean,
        ouTheoVar,
        ouEmpMean,
        ouEmpVar
      },
      summary: {
        gbmEmpMeanT: gbmEmpMean[N],
        gbmTheoMeanT: gbmTheoMean[N],
        gbmTheoMedianT: gbmTheoMedian[N],
        gbmEmpVarT: gbmEmpVar[N],
        gbmTheoVarT: gbmTheoVar[N],
        muLogT,
        sigmaLogT,
        ksGbm,
        ouEmpMeanT: ouEmpMean[N],
        ouTheoMeanT: ouMeanT,
        ouEmpVarT: ouEmpVar[N],
        ouTheoVarT: ouTheoVar[N],
        ouStatVar,
        ouStatSd: Math.sqrt(ouStatVar),
        ouSdT,
        halfLife,
        ksOu
      }
    };
  }

  // =========================================================================
  // 2. PART 2: MULTINOMIAL -> POISSON LIMITING DISTRIBUTION (n -> inf)
  // =========================================================================

  function binomialPmf(k, n, p) {
    if (k < 0 || k > n) return 0;
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === n ? 1 : 0;
    const logC = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
    return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }

  function poissonPmf(k, lambda) {
    if (k < 0 || lambda < 0) return 0;
    if (lambda === 0) return k === 0 ? 1 : 0;
    return Math.exp(k * Math.log(lambda) - lambda - logFactorial(k));
  }

  /**
   * Computes exact Multinomial marginal PMF vs Poisson(lambda_1), joint 2D
   * Multinomial vs independent Poisson(lambda_1)*Poisson(lambda_2) Total
   * Variation distance, pairwise correlation Corr(N_1, N_2), and scaling O(1/n).
   */
  function analyzeMultinomialToPoisson(options) {
    const opts = Object.assign({
      n: 60,
      lambda1: 2.5,
      lambda2: 1.8,
      mCats: 2
    }, options || {});

    const lambda1 = Math.max(0.2, Math.min(8.0, Number(opts.lambda1)));
    const lambda2 = Math.max(0.2, Math.min(8.0, Number(opts.lambda2)));
    const totalRareLambda = opts.mCats >= 2 ? (lambda1 + lambda2) : lambda1;
    // Ensure n is strictly larger than totalRareLambda so probabilities are valid
    const n = Math.max(Math.ceil(totalRareLambda) + 2, Math.min(5000, Math.round(opts.n)));

    const p1 = lambda1 / n;
    const p2 = opts.mCats >= 2 ? (lambda2 / n) : 0;
    const p0 = 1 - p1 - p2;

    const kMax = Math.min(n, Math.max(12, Math.ceil(lambda1 + 5 * Math.sqrt(lambda1) + 4)));
    const pmfRows = [];
    let tvMarginal = 0;

    for (let k = 0; k <= kMax; k++) {
      const pMult = binomialPmf(k, n, p1);
      const pPois = poissonPmf(k, lambda1);
      tvMarginal += 0.5 * Math.abs(pMult - pPois);
      pmfRows.push({ k, pMult, pPois, diff: Math.abs(pMult - pPois) });
    }

    // Joint 2D Total Variation between Multinomial(n; p1, p2, p0) and independent Poisson(lambda1) x Poisson(lambda2)
    let tvJoint = tvMarginal;
    let theoCorr12 = 0;
    if (opts.mCats >= 2) {
      theoCorr12 = -Math.sqrt((p1 * p2) / ((1 - p1) * (1 - p2)));
      const maxJ1 = Math.min(n, Math.ceil(lambda1 + 4.5 * Math.sqrt(lambda1) + 3));
      const maxJ2 = Math.min(n, Math.ceil(lambda2 + 4.5 * Math.sqrt(lambda2) + 3));
      let l1Joint = 0;
      const logFactN = logFactorial(n);

      for (let k1 = 0; k1 <= maxJ1; k1++) {
        const pois1 = poissonPmf(k1, lambda1);
        for (let k2 = 0; k2 <= maxJ2; k2++) {
          const poisProd = pois1 * poissonPmf(k2, lambda2);
          let multJoint = 0;
          if (k1 + k2 <= n) {
            const k0 = n - k1 - k2;
            const logMult = logFactN - logFactorial(k1) - logFactorial(k2) - logFactorial(k0)
              + (k1 > 0 ? k1 * Math.log(p1) : 0)
              + (k2 > 0 ? k2 * Math.log(p2) : 0)
              + (k0 > 0 && p0 > 0 ? k0 * Math.log(p0) : 0);
            multJoint = Math.exp(logMult);
          }
          l1Joint += Math.abs(multJoint - poisProd);
        }
      }
      tvJoint = 0.5 * l1Joint;
    }

    // Generate TV decay curve across nGrid from max(ceil(Lambda)+2, 10) to 2000
    const nMinGrid = Math.max(10, Math.ceil(totalRareLambda) + 3);
    const nCandidates = [nMinGrid, 15, 25, 40, 60, 100, 160, 250, 400, 700, 1200, 2000]
      .filter((v, idx, arr) => v >= nMinGrid && arr.indexOf(v) === idx);

    const decayCurve = nCandidates.map(nVal => {
      const pv1 = lambda1 / nVal;
      let tv = 0;
      const lim = Math.min(nVal, kMax);
      for (let k = 0; k <= lim; k++) {
        tv += 0.5 * Math.abs(binomialPmf(k, nVal, pv1) - poissonPmf(k, lambda1));
      }
      return {
        n: nVal,
        tvMarginal: tv,
        leCamBound: (lambda1 * lambda1) / nVal // Classic Le Cam inequality: d_TV <= sum p_i^2 * ... <= lambda^2 / n
      };
    });

    return {
      n,
      lambda1,
      lambda2,
      mCats: opts.mCats,
      p1,
      p2,
      p0,
      pmfRows,
      tvMarginal,
      tvJoint,
      theoCorr12,
      leCamBound: (lambda1 * lambda1) / n,
      multVar1: n * p1 * (1 - p1),
      poisVar1: lambda1,
      decayCurve
    };
  }

  // =========================================================================
  // 3. PART 3: MARKOV & CHEBYSHEV INEQUALITIES (CONTINUOUS & DISCRETE)
  // =========================================================================

  /**
   * Evaluates Markov's inequality P(X >= a) <= E[X] / a and
   * Chebyshev's inequality P(|Y - mu| >= k*sigma) <= 1 / k^2
   * across continuous and discrete distributions, including extremal witnesses.
   */
  function evaluateInequalities(options) {
    const opts = Object.assign({
      distId: 'exponential', // exponential | normal | pareto | poisson | extremal_three_point
      kSigma: 2.0,
      markovMult: 2.5
    }, options || {});

    const k = Math.max(1.05, Math.min(5.0, Number(opts.kSigma)));
    const aMult = Math.max(1.05, Math.min(6.0, Number(opts.markovMult)));
    const distId = opts.distId;

    let title = '';
    let kind = 'Continuous';
    let mean = 1;
    let sd = 1;
    let isNonNegative = true;
    let exactChebyshevTail = 0;
    let exactMarkovTail = 0;
    let markovThreshold = aMult * mean;
    const chebBound = 1 / (k * k);
    let markovBound = 1 / aMult;

    // Curve data for plotting density/PMF & tail shading
    const curve = [];
    const decayK = [];

    if (distId === 'exponential') {
      const lam = 1.0;
      title = 'Exponential(λ = 1.0) — Continuous Right-Skewed';
      kind = 'Continuous';
      mean = 1.0 / lam;
      sd = 1.0 / lam;
      isNonNegative = true;
      markovThreshold = aMult * mean;
      exactMarkovTail = Math.exp(-lam * markovThreshold);
      markovBound = Math.min(1, mean / markovThreshold);

      const lo = mean - k * sd;
      const hi = mean + k * sd;
      exactChebyshevTail = (lo > 0 ? (1 - Math.exp(-lam * lo)) : 0) + Math.exp(-lam * hi);

      const xMax = Math.max(5.5, mean + 4.2 * sd, markovThreshold * 1.25);
      for (let i = 0; i <= 140; i++) {
        const x = (i / 140) * xMax;
        curve.push({ x, y: lam * Math.exp(-lam * x) });
      }
      for (let kv = 1.1; kv <= 4.55; kv += 0.15) {
        const l2 = mean - kv * sd;
        const h2 = mean + kv * sd;
        const tail = (l2 > 0 ? (1 - Math.exp(-lam * l2)) : 0) + Math.exp(-lam * h2);
        decayK.push({ k: kv, exactTail: tail, chebBound: 1 / (kv * kv) });
      }
    } else if (distId === 'normal') {
      title = 'Normal N(μ = 0, σ = 1) — Continuous Symmetric Gaussian';
      kind = 'Continuous';
      mean = 0;
      sd = 1;
      isNonNegative = false;
      // For Markov comparison, apply to non-negative Z = |Y| with E[|Y|] = sqrt(2/pi)
      const meanAbsZ = Math.sqrt(2 / Math.PI);
      markovThreshold = aMult * meanAbsZ;
      exactMarkovTail = 2 * (1 - normalCdf(markovThreshold, 0, 1));
      markovBound = Math.min(1, meanAbsZ / markovThreshold);

      exactChebyshevTail = 2 * (1 - normalCdf(k, 0, 1));

      for (let i = 0; i <= 140; i++) {
        const x = -4.5 + (i / 140) * 9.0;
        curve.push({ x, y: normalPdf(x, 0, 1) });
      }
      for (let kv = 1.1; kv <= 4.55; kv += 0.15) {
        decayK.push({ k: kv, exactTail: 2 * (1 - normalCdf(kv, 0, 1)), chebBound: 1 / (kv * kv) });
      }
    } else if (distId === 'pareto') {
      // Pareto(x_m = 1, alpha = 2.6): heavy tail with finite variance!
      const xm = 1.0;
      const alpha = 2.6;
      title = 'Pareto(xₘ = 1, α = 2.6) — Continuous Heavy-Tailed';
      kind = 'Continuous';
      mean = (alpha * xm) / (alpha - 1); // 2.6 / 1.6 = 1.625
      const variance = (xm * xm * alpha) / (Math.pow(alpha - 1, 2) * (alpha - 2));
      sd = Math.sqrt(variance);
      isNonNegative = true;

      markovThreshold = aMult * mean;
      exactMarkovTail = markovThreshold <= xm ? 1 : Math.pow(xm / markovThreshold, alpha);
      markovBound = Math.min(1, mean / markovThreshold);

      const lo = mean - k * sd;
      const hi = mean + k * sd;
      const pLeft = lo > xm ? (1 - Math.pow(xm / lo, alpha)) : 0;
      const pRight = hi > xm ? Math.pow(xm / hi, alpha) : 1;
      exactChebyshevTail = pLeft + pRight;

      const xMax = Math.max(8, mean + 4.0 * sd);
      for (let i = 0; i <= 140; i++) {
        const x = xm + (i / 140) * (xMax - xm);
        const y = alpha * Math.pow(xm, alpha) / Math.pow(x, alpha + 1);
        curve.push({ x, y });
      }
      for (let kv = 1.1; kv <= 4.55; kv += 0.15) {
        const l2 = mean - kv * sd;
        const h2 = mean + kv * sd;
        const pl = l2 > xm ? (1 - Math.pow(xm / l2, alpha)) : 0;
        const pr = h2 > xm ? Math.pow(xm / h2, alpha) : 1;
        decayK.push({ k: kv, exactTail: pl + pr, chebBound: 1 / (kv * kv) });
      }
    } else if (distId === 'poisson') {
      const lam = 6.0;
      title = 'Poisson(λ = 6.0) — Discrete Non-Negative';
      kind = 'Discrete';
      mean = lam;
      sd = Math.sqrt(lam);
      isNonNegative = true;
      markovThreshold = aMult * mean;
      markovBound = Math.min(1, mean / markovThreshold);

      for (let n = 0; n <= 22; n++) {
        const p = poissonPmf(n, lam);
        curve.push({ x: n, y: p });
        if (n >= markovThreshold - 1e-12) exactMarkovTail += p;
        if (Math.abs(n - mean) >= k * sd - 1e-12) exactChebyshevTail += p;
      }
      for (let kv = 1.1; kv <= 4.55; kv += 0.15) {
        let tail = 0;
        for (let n = 0; n <= 35; n++) {
          if (Math.abs(n - mean) >= kv * sd - 1e-12) tail += poissonPmf(n, lam);
        }
        decayK.push({ k: kv, exactTail: tail, chebBound: 1 / (kv * kv) });
      }
    } else {
      // Extremal 3-point distribution achieving exact Chebyshev equality P(|Y| >= k) = 1/k^2!
      // P(Y = -k) = 1/(2k^2), P(Y = +k) = 1/(2k^2), P(Y = 0) = 1 - 1/k^2 => mean=0, var=1!
      title = `Extremal Tightness Witness (3-Point Law Achieving 1/k² Exactly at k=${k.toFixed(2)})`;
      kind = 'Discrete';
      mean = 0;
      sd = 1;
      isNonNegative = false;
      const pTailHalf = 1 / (2 * k * k);
      const pZero = 1 - 2 * pTailHalf;
      exactChebyshevTail = 2 * pTailHalf; // == 1 / k^2 exactly!

      const meanAbs = k * (1 / (k * k)); // E[|Y|] = 1/k
      markovThreshold = aMult * meanAbs;
      exactMarkovTail = markovThreshold <= k ? 2 * pTailHalf : 0;
      markovBound = Math.min(1, meanAbs / markovThreshold);

      curve.push({ x: -k, y: pTailHalf });
      curve.push({ x: 0, y: pZero });
      curve.push({ x: k, y: pTailHalf });

      for (let kv = 1.1; kv <= 4.55; kv += 0.15) {
        // For each kv, show that the extremal law tuned to k hits 1/kv^2 at kv == k
        const tailAtKv = kv <= k + 1e-12 ? exactChebyshevTail : 0;
        decayK.push({ k: kv, exactTail: tailAtKv, chebBound: 1 / (kv * kv) });
      }
    }

    return {
      distId,
      title,
      kind,
      isNonNegative,
      mean,
      sd,
      k,
      aMult,
      markovThreshold,
      exactMarkovTail,
      markovBound,
      markovSatisfied: exactMarkovTail <= markovBound + 1e-12,
      exactChebyshevTail,
      chebBound,
      chebSatisfied: exactChebyshevTail <= chebBound + 1e-12,
      curve,
      decayK
    };
  }

  return {
    normalPdf,
    normalCdf,
    logNormalPdf,
    logNormalCdf,
    binomialPmf,
    poissonPmf,
    simulateGbmVsOu,
    analyzeMultinomialToPoisson,
    evaluateInequalities
  };
}));
