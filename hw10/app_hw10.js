/**
 * ============================================================================
 * Application Controller - Homework 10
 * GBM vs. Ornstein-Uhlenbeck, Multinomial-Poisson Limit & Tail Inequalities
 * ============================================================================
 */

(function() {
  'use strict';

  function getEngine() {
    if (typeof window !== 'undefined' && window.SdeLimitEngine) {
      return window.SdeLimitEngine;
    }
    return typeof SdeLimitEngine !== 'undefined' ? SdeLimitEngine : {};
  }

  const state = {
    // Part 1: SDEs
    muGbm: 0.12,
    sigmaGbm: 0.35,
    theta: 1.50,
    sigmaOu: 2.20,
    x0: 16.0,
    horizon: 5.0,
    sdeSeed: 1001,
    sdeData: null,

    // Part 2: Multinomial -> Poisson
    multN: 60,
    lam1: 2.5,
    lam2: 1.8,
    multData: null,

    // Part 3: Markov & Chebyshev
    ineqDist: 'exponential',
    chebK: 2.0,
    markovA: 2.5,
    ineqData: null
  };

  const elements = {};

  function cacheDom() {
    // Tabs
    elements.tabBtnLab = document.getElementById('tab-btn-lab');
    elements.tabBtnReport = document.getElementById('tab-btn-report');
    elements.tabLab = document.getElementById('tab-lab');
    elements.tabReport = document.getElementById('tab-report');
    elements.reportContainer = document.getElementById('report-rendered-markdown');

    // Top Stat Cards
    elements.statGbmMean = document.getElementById('stat-gbm-mean');
    elements.statSubGbm = document.getElementById('stat-sub-gbm');
    elements.statOuMean = document.getElementById('stat-ou-mean');
    elements.statSubOu = document.getElementById('stat-sub-ou');
    elements.statTvDist = document.getElementById('stat-tv-dist');
    elements.statSubTv = document.getElementById('stat-sub-tv');
    elements.statChebRatio = document.getElementById('stat-cheb-ratio');
    elements.statSubCheb = document.getElementById('stat-sub-cheb');

    // Part 1 Controls
    elements.badgeSdeSummary = document.getElementById('badge-sde-summary');
    elements.sliderMuGbm = document.getElementById('slider-mu-gbm');
    elements.badgeMuGbm = document.getElementById('badge-mu-gbm');
    elements.sliderSigmaGbm = document.getElementById('slider-sigma-gbm');
    elements.badgeSigmaGbm = document.getElementById('badge-sigma-gbm');
    elements.sliderTheta = document.getElementById('slider-theta');
    elements.badgeTheta = document.getElementById('badge-theta');
    elements.sliderSigmaOu = document.getElementById('slider-sigma-ou');
    elements.badgeSigmaOu = document.getElementById('badge-sigma-ou');
    elements.sliderX0 = document.getElementById('slider-x0');
    elements.badgeX0 = document.getElementById('badge-x0');
    elements.sliderHorizon = document.getElementById('slider-horizon');
    elements.badgeHorizon = document.getElementById('badge-horizon');
    elements.btnResimulateSde = document.getElementById('btn-resimulate-sde');

    elements.badgeGbmDrag = document.getElementById('badge-gbm-drag');
    elements.badgeOuHalflife = document.getElementById('badge-ou-halflife');
    elements.canvasGbmPaths = document.getElementById('canvas-gbm-paths');
    elements.canvasOuPaths = document.getElementById('canvas-ou-paths');
    elements.canvasSdeVariance = document.getElementById('canvas-sde-variance');
    elements.canvasSdeTerminal = document.getElementById('canvas-sde-terminal');
    elements.sdeTableContainer = document.getElementById('sde-table-container');

    // Part 2 Controls
    elements.badgeMultCorr = document.getElementById('badge-mult-corr');
    elements.sliderMultN = document.getElementById('slider-mult-n');
    elements.badgeMultN = document.getElementById('badge-mult-n');
    elements.sliderLam1 = document.getElementById('slider-lam1');
    elements.badgeLam1 = document.getElementById('badge-lam1');
    elements.sliderLam2 = document.getElementById('slider-lam2');
    elements.badgeLam2 = document.getElementById('badge-lam2');
    elements.multCalloutTitle = document.getElementById('mult-callout-title');
    elements.multCalloutDesc = document.getElementById('mult-callout-desc');
    elements.badgeTvMarg = document.getElementById('badge-tv-marg');
    elements.badgeLecam = document.getElementById('badge-lecam');
    elements.canvasMultPmf = document.getElementById('canvas-mult-pmf');
    elements.canvasMultTv = document.getElementById('canvas-mult-tv');

    // Part 3 Controls
    elements.badgeIneqStatus = document.getElementById('badge-ineq-status');
    elements.selectIneqDist = document.getElementById('select-ineq-dist');
    elements.sliderChebK = document.getElementById('slider-cheb-k');
    elements.badgeChebK = document.getElementById('badge-cheb-k');
    elements.sliderMarkovA = document.getElementById('slider-markov-a');
    elements.badgeMarkovA = document.getElementById('badge-markov-a');
    elements.ineqCalloutTitle = document.getElementById('ineq-callout-title');
    elements.ineqCalloutDesc = document.getElementById('ineq-callout-desc');
    elements.badgeTailExact = document.getElementById('badge-tail-exact');
    elements.canvasIneqPdf = document.getElementById('canvas-ineq-pdf');
    elements.canvasIneqDecay = document.getElementById('canvas-ineq-decay');
  }

  function setupTabs() {
    function switchTab(targetId) {
      document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.target === targetId);
      });
      document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === targetId);
      });
    }
    if (elements.tabBtnLab) elements.tabBtnLab.addEventListener('click', () => switchTab('tab-lab'));
    if (elements.tabBtnReport) elements.tabBtnReport.addEventListener('click', () => switchTab('tab-report'));
  }

  function setupListeners() {
    // Part 1 SDE sliders
    elements.sliderMuGbm.addEventListener('input', (e) => { state.muGbm = parseFloat(e.target.value); runSdeModule(); });
    elements.sliderSigmaGbm.addEventListener('input', (e) => { state.sigmaGbm = parseFloat(e.target.value); runSdeModule(); });
    elements.sliderTheta.addEventListener('input', (e) => { state.theta = parseFloat(e.target.value); runSdeModule(); });
    elements.sliderSigmaOu.addEventListener('input', (e) => { state.sigmaOu = parseFloat(e.target.value); runSdeModule(); });
    elements.sliderX0.addEventListener('input', (e) => { state.x0 = parseFloat(e.target.value); runSdeModule(); });
    elements.sliderHorizon.addEventListener('input', (e) => { state.horizon = parseFloat(e.target.value); runSdeModule(); });
    elements.btnResimulateSde.addEventListener('click', () => {
      state.sdeSeed = (state.sdeSeed + 109) % 100000;
      runSdeModule();
    });

    // Part 2 Multinomial sliders
    elements.sliderMultN.addEventListener('input', (e) => { state.multN = parseInt(e.target.value, 10); runMultinomialModule(); });
    elements.sliderLam1.addEventListener('input', (e) => { state.lam1 = parseFloat(e.target.value); runMultinomialModule(); });
    elements.sliderLam2.addEventListener('input', (e) => { state.lam2 = parseFloat(e.target.value); runMultinomialModule(); });

    // Part 3 Inequality controls
    elements.selectIneqDist.addEventListener('change', (e) => { state.ineqDist = e.target.value; runInequalityModule(); });
    elements.sliderChebK.addEventListener('input', (e) => { state.chebK = parseFloat(e.target.value); runInequalityModule(); });
    elements.sliderMarkovA.addEventListener('input', (e) => { state.markovA = parseFloat(e.target.value); runInequalityModule(); });

    window.addEventListener('resize', debounce(renderAllCanvases, 150));
  }

  // =========================================================================
  // PART 1: GBM vs ORNSTEIN-UHLENBECK
  // =========================================================================

  function runSdeModule() {
    const eng = getEngine();
    elements.badgeMuGbm.textContent = `μ = ${state.muGbm >= 0 ? '+' : ''}${state.muGbm.toFixed(2)}`;
    elements.badgeSigmaGbm.textContent = `σ = ${state.sigmaGbm.toFixed(2)}`;
    elements.badgeTheta.textContent = `θ = ${state.theta.toFixed(2)}`;
    elements.badgeSigmaOu.textContent = `σ = ${state.sigmaOu.toFixed(2)}`;
    elements.badgeX0.textContent = `X₀ = ${state.x0.toFixed(1)}`;
    elements.badgeHorizon.textContent = `T = ${state.horizon.toFixed(1)}`;
    elements.badgeSdeSummary.textContent = `M = 600 Paths • T = ${state.horizon.toFixed(1)}`;

    state.sdeData = eng.simulateGbmVsOu({
      s0: 10.0,
      muGbm: state.muGbm,
      sigmaGbm: state.sigmaGbm,
      x0: state.x0,
      muEq: 10.0,
      theta: state.theta,
      sigmaOu: state.sigmaOu,
      horizon: state.horizon,
      steps: 120,
      numPaths: 600,
      seed: state.sdeSeed
    });

    const s = state.sdeData.summary;
    elements.statGbmMean.textContent = s.gbmEmpMeanT.toFixed(2);
    elements.statSubGbm.textContent = `Median = ${s.gbmTheoMedianT.toFixed(2)} • KS(LogN) = ${s.ksGbm.toFixed(3)}`;
    elements.statOuMean.textContent = s.ouEmpMeanT.toFixed(2);
    elements.statSubOu.textContent = `Stat. SD σ/√(2θ) = ${s.ouStatSd.toFixed(2)} • KS(Norm) = ${s.ksOu.toFixed(3)}`;

    const drag = state.muGbm - 0.5 * state.sigmaGbm * state.sigmaGbm;
    elements.badgeGbmDrag.textContent = `Log-Drift (μ − σ²/2) = ${drag >= 0 ? '+' : ''}${drag.toFixed(3)}`;
    elements.badgeOuHalflife.textContent = `Half-life t₁/₂ = ${s.halfLife.toFixed(2)}`;

    renderSdeTable();
    drawGbmPathsCanvas();
    drawOuPathsCanvas();
    drawSdeVarianceCanvas();
    drawSdeTerminalCanvas();
  }

  function renderSdeTable() {
    const s = state.sdeData.summary;
    const p = state.sdeData.params;
    elements.sdeTableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Property / Statistic at t = ${p.T.toFixed(1)}</th>
            <th>Geometric Brownian Motion (GBM)</th>
            <th>Ornstein&ndash;Uhlenbeck (OU)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="color:#f1f5f9; font-family:var(--font-sans); font-weight:600;">SDE &amp; Noise Scaling</td>
            <td>dS<sub>t</sub> = &mu;S<sub>t</sub>dt + &sigma;S<sub>t</sub>dW<sub>t</sub> (Multiplicative)</td>
            <td>dX<sub>t</sub> = &theta;(&mu;<sub>eq</sub> &minus; X<sub>t</sub>)dt + &sigma;dW<sub>t</sub> (Additive)</td>
          </tr>
          <tr>
            <td style="color:#38bdf8; font-family:var(--font-sans); font-weight:600;">Empirical vs. Theo Mean at T</td>
            <td style="color:#38bdf8;">${s.gbmEmpMeanT.toFixed(3)} vs. <strong>${s.gbmTheoMeanT.toFixed(3)}</strong> (S₀e<sup>&mu;T</sup>)</td>
            <td style="color:#34d399;">${s.ouEmpMeanT.toFixed(3)} vs. <strong>${s.ouTheoMeanT.toFixed(3)}</strong> (&rarr; &mu;<sub>eq</sub>=10)</td>
          </tr>
          <tr>
            <td style="color:#a855f7; font-family:var(--font-sans); font-weight:600;">Empirical vs. Theo Variance at T</td>
            <td>${s.gbmEmpVarT.toFixed(2)} vs. <strong>${s.gbmTheoVarT.toFixed(2)}</strong> (Unbounded)</td>
            <td>${s.ouEmpVarT.toFixed(3)} vs. <strong>${s.ouTheoVarT.toFixed(3)}</strong> (Stat: ${s.ouStatVar.toFixed(3)})</td>
          </tr>
          <tr>
            <td style="color:#f59e0b; font-family:var(--font-sans); font-weight:600;">Marginal Law &amp; KS Fit</td>
            <td>LogNormal (&mu;<sub>log</sub>=${s.muLogT.toFixed(2)}, &sigma;<sub>log</sub>=${s.sigmaLogT.toFixed(2)}) &bull; KS=${s.ksGbm.toFixed(3)}</td>
            <td>Normal (&mu;=${s.ouTheoMeanT.toFixed(2)}, SD=${s.ouSdT.toFixed(2)}) &bull; KS=${s.ksOu.toFixed(3)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  function drawGbmPathsCanvas() {
    const canvas = elements.canvasGbmPaths;
    if (!canvas || !state.sdeData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.sdeData;
    const T = d.params.T;
    const N = d.params.N;

    const padLeft = 54, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    let yMax = Math.max(d.curves.gbmTheoMean[N] * 1.4, 22);
    for (let p = 0; p < d.gbmPreview.length; p++) {
      for (let k = 0; k <= N; k++) {
        if (d.gbmPreview[p][k] > yMax) yMax = d.gbmPreview[p][k];
      }
    }
    yMax *= 1.06;

    const toX = (t) => padLeft + (t / T) * chartW;
    const toY = (v) => padTop + chartH - (v / yMax) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, T, 0, yMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    const palette = ['#38bdf8', '#60a5fa', '#818cf8', '#a855f7', '#2dd4bf'];
    for (let p = 0; p < d.gbmPreview.length; p++) {
      ctx.strokeStyle = palette[p % palette.length];
      ctx.globalAlpha = p === 0 ? 0.95 : 0.35;
      ctx.lineWidth = p === 0 ? 2.0 : 1.0;
      ctx.beginPath();
      for (let k = 0; k <= N; k++) {
        const sx = toX(d.times[k]);
        const sy = toY(d.gbmPreview[p][k]);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Theo Mean (Solid Cyan)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.gbmTheoMean[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Theo Median (Dashed Amber)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.gbmTheoMedian[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— E[S_t] = S₀e^{μt}', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('-- Median S₀e^{(μ−σ²/2)t}', padLeft + 135, padTop - 10);
  }

  function drawOuPathsCanvas() {
    const canvas = elements.canvasOuPaths;
    if (!canvas || !state.sdeData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.sdeData;
    const T = d.params.T;
    const N = d.params.N;

    const padLeft = 54, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    let yMin = Math.min(d.params.x0, d.params.muEq - 3 * d.summary.ouStatSd);
    let yMax = Math.max(d.params.x0, d.params.muEq + 3 * d.summary.ouStatSd);
    for (let p = 0; p < d.ouPreview.length; p++) {
      for (let k = 0; k <= N; k++) {
        if (d.ouPreview[p][k] < yMin) yMin = d.ouPreview[p][k];
        if (d.ouPreview[p][k] > yMax) yMax = d.ouPreview[p][k];
      }
    }
    const span = Math.max(1e-3, yMax - yMin);
    yMin -= span * 0.08;
    yMax += span * 0.08;

    const toX = (t) => padLeft + (t / T) * chartW;
    const toY = (v) => padTop + chartH - ((v - yMin) / (yMax - yMin)) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, T, yMin, yMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // Long-run equilibrium line mu_eq = 10
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(padLeft, toY(d.params.muEq));
    ctx.lineTo(padLeft + chartW, toY(d.params.muEq));
    ctx.stroke();
    ctx.setLineDash([]);

    // Sample paths
    const palette = ['#10b981', '#34d399', '#38bdf8', '#a855f7', '#f59e0b'];
    for (let p = 0; p < d.ouPreview.length; p++) {
      ctx.strokeStyle = palette[p % palette.length];
      ctx.globalAlpha = p === 0 ? 0.95 : 0.35;
      ctx.lineWidth = p === 0 ? 2.0 : 1.0;
      ctx.beginPath();
      for (let k = 0; k <= N; k++) {
        const sx = toX(d.times[k]);
        const sy = toY(d.ouPreview[p][k]);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // +-2 SD stationary convergence envelope
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    [1, -1].forEach(sign => {
      ctx.beginPath();
      for (let k = 0; k <= N; k++) {
        const m = d.curves.ouTheoMean[k];
        const sd = Math.sqrt(d.curves.ouTheoVar[k]);
        const sx = toX(d.times[k]);
        const sy = toY(m + sign * 2 * sd);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    });

    // Theo Mean E[X_t]
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 3]);
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.ouTheoMean[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillText('-- E[X_t] → μ_eq', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('-- ±2σ(t) Envelope', padLeft + 135, padTop - 10);
  }

  function drawSdeVarianceCanvas() {
    const canvas = elements.canvasSdeVariance;
    if (!canvas || !state.sdeData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.sdeData;
    const T = d.params.T;
    const N = d.params.N;

    const padLeft = 58, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Plot log10(1 + Var) or direct Var? Direct Var shows exponential vs bounded flat contrast visually!
    let maxV = Math.max(d.summary.ouStatVar * 1.5, d.curves.gbmTheoVar[N], d.curves.gbmEmpVar[N], 1.0);
    maxV *= 1.08;

    const toX = (t) => padLeft + (t / T) * chartW;
    const toY = (v) => padTop + chartH - (v / maxV) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, T, 0, maxV);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // GBM Theo Var
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.gbmTheoVar[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // GBM Empirical Var
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.gbmEmpVar[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // OU Theo Var
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const sx = toX(d.times[k]);
      const sy = toY(d.curves.ouTheoVar[k]);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— Var(S_t) GBM (Theo)', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('-- GBM Emp', padLeft + 150, padTop - 10);
    ctx.fillStyle = '#10b981';
    ctx.fillText('— Var(X_t) OU (Saturates)', padLeft + 235, padTop - 10);
  }

  function drawSdeTerminalCanvas() {
    const canvas = elements.canvasSdeTerminal;
    if (!canvas || !state.sdeData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const eng = getEngine();
    const d = state.sdeData;
    const s = d.summary;

    const padLeft = 54, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Unified X window covering 98% of both terminal samples
    const gbmLo = d.sortedTermGbm[Math.floor(d.sortedTermGbm.length * 0.01)];
    const gbmHi = d.sortedTermGbm[Math.floor(d.sortedTermGbm.length * 0.96)];
    const ouLo = d.sortedTermOu[0];
    const ouHi = d.sortedTermOu[d.sortedTermOu.length - 1];
    const xMin = Math.min(0, ouLo, gbmLo);
    const xMax = Math.max(gbmHi, ouHi, 20);

    const numBins = 26;
    const binW = (xMax - xMin) / numBins;
    const gbmBins = new Float64Array(numBins);
    const ouBins = new Float64Array(numBins);

    for (let i = 0; i < d.sortedTermGbm.length; i++) {
      const ig = Math.floor((d.sortedTermGbm[i] - xMin) / binW);
      if (ig >= 0 && ig < numBins) gbmBins[ig]++;
      const io = Math.floor((d.sortedTermOu[i] - xMin) / binW);
      if (io >= 0 && io < numBins) ouBins[io]++;
    }

    let maxDens = 0.02;
    for (let b = 0; b < numBins; b++) {
      gbmBins[b] /= (d.sortedTermGbm.length * binW);
      ouBins[b] /= (d.sortedTermOu.length * binW);
      if (gbmBins[b] > maxDens) maxDens = gbmBins[b];
      if (ouBins[b] > maxDens) maxDens = ouBins[b];
    }
    maxDens *= 1.15;

    const toX = (v) => padLeft + ((v - xMin) / (xMax - xMin)) * chartW;
    const toY = (v) => padTop + chartH - (v / maxDens) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, 0, maxDens);

    const pxBarW = chartW / numBins;
    for (let b = 0; b < numBins; b++) {
      if (gbmBins[b] > 0) {
        const bh = (gbmBins[b] / maxDens) * chartH;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
        ctx.fillRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
      }
      if (ouBins[b] > 0) {
        const bh = (ouBins[b] / maxDens) * chartH;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.32)';
        ctx.fillRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
      }
    }

    // Theoretical LogNormal PDF (GBM)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const vx = xMin + (i / 120) * (xMax - xMin);
      const pdf = eng.logNormalPdf(vx, s.muLogT, s.sigmaLogT);
      if (i === 0) ctx.moveTo(toX(vx), toY(pdf));
      else ctx.lineTo(toX(vx), toY(pdf));
    }
    ctx.stroke();

    // Theoretical Normal PDF (OU)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const vx = xMin + (i / 120) * (xMax - xMin);
      const pdf = eng.normalPdf(vx, s.ouTheoMeanT, s.ouSdT);
      if (i === 0) ctx.moveTo(toX(vx), toY(pdf));
      else ctx.lineTo(toX(vx), toY(pdf));
    }
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— LogNormal S_T (GBM)', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#10b981';
    ctx.fillText('— Normal X_T (OU)', padLeft + 165, padTop - 10);
  }

  // =========================================================================
  // PART 2: MULTINOMIAL -> POISSON LIMITING LAW
  // =========================================================================

  function runMultinomialModule() {
    const eng = getEngine();
    elements.badgeMultN.textContent = `n = ${state.multN}`;
    elements.badgeLam1.textContent = `λ₁ = ${state.lam1.toFixed(2)}`;
    elements.badgeLam2.textContent = `λ₂ = ${state.lam2.toFixed(2)}`;

    state.multData = eng.analyzeMultinomialToPoisson({
      n: state.multN,
      lambda1: state.lam1,
      lambda2: state.lam2,
      mCats: 2
    });

    const m = state.multData;
    elements.statTvDist.textContent = m.tvMarginal.toFixed(4);
    elements.statSubTv.textContent = `Joint TV = ${m.tvJoint.toFixed(4)} • Corr(N₁,N₂) = ${m.theoCorr12.toFixed(4)}`;
    elements.badgeMultCorr.textContent = `Corr(N₁, N₂) = ${m.theoCorr12.toFixed(4)} → 0`;
    elements.badgeTvMarg.textContent = `Marginal TV = ${m.tvMarginal.toFixed(4)}`;
    elements.badgeLecam.textContent = `Le Cam Bound λ₁²/n = ${m.leCamBound.toFixed(4)}`;

    elements.multCalloutDesc.innerHTML =
      `With <strong>n = ${m.n}</strong>, category probabilities are p₁ = λ₁/n = ${m.p1.toFixed(5)} and p₂ = λ₂/n = ${m.p2.toFixed(5)}. ` +
      `Marginal Total Variation distance between Multinomial(N₁) and Poisson(${m.lambda1.toFixed(2)}) is <strong>${m.tvMarginal.toFixed(5)}</strong> ` +
      `(Le Cam bound ${m.leCamBound.toFixed(5)}), Joint 2D Total Variation is <strong>${m.tvJoint.toFixed(5)}</strong>, ` +
      `and pairwise correlation Corr(N₁, N₂) = <strong>${m.theoCorr12.toFixed(5)}</strong> &rarr; 0 as n &rarr; &infin;.`;

    drawMultPmfCanvas();
    drawMultTvCanvas();
  }

  function drawMultPmfCanvas() {
    const canvas = elements.canvasMultPmf;
    if (!canvas || !state.multData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const rows = state.multData.pmfRows;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    let maxP = 0.05;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].pMult > maxP) maxP = rows[i].pMult;
      if (rows[i].pPois > maxP) maxP = rows[i].pPois;
    }
    maxP *= 1.15;

    const barW = chartW / rows.length;
    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, rows[rows.length - 1].k, 0, maxP);

    for (let i = 0; i < rows.length; i++) {
      const x = padLeft + i * barW;
      const bh = (rows[i].pMult / maxP) * chartH;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.fillRect(x + 2, padTop + chartH - bh, Math.max(2, barW - 4), bh);
      ctx.strokeRect(x + 2, padTop + chartH - bh, Math.max(2, barW - 4), bh);
    }

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < rows.length; i++) {
      const cx = padLeft + (i + 0.5) * barW;
      const cy = padTop + chartH - (rows[i].pPois / maxP) * chartH;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    for (let i = 0; i < rows.length; i++) {
      const cx = padLeft + (i + 0.5) * barW;
      const cy = padTop + chartH - (rows[i].pPois / maxP) * chartH;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`■ Multinomial P(N₁=k) [n=${state.multData.n}]`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`● Limit Poisson(λ₁=${state.multData.lambda1.toFixed(1)})`, padLeft + 215, padTop - 10);
  }

  function drawMultTvCanvas() {
    const canvas = elements.canvasMultTv;
    if (!canvas || !state.multData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const pts = state.multData.decayCurve;

    const padLeft = 58, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const xLogMin = Math.log10(pts[0].n);
    const xLogMax = Math.log10(pts[pts.length - 1].n);
    const yLogMin = -4.2;
    const yLogMax = 0.2;

    const toX = (nVal) => padLeft + ((Math.log10(nVal) - xLogMin) / Math.max(0.1, xLogMax - xLogMin)) * chartW;
    const toY = (val) => {
      const lv = Math.max(yLogMin, Math.min(yLogMax, Math.log10(Math.max(1e-6, val))));
      return padTop + chartH - ((lv - yLogMin) / (yLogMax - yLogMin)) * chartH;
    };

    // Grid
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.lineWidth = 1;
    ctx.font = '10px Fira Code, monospace';
    ctx.fillStyle = '#64748b';
    for (let e = -4; e <= 0; e++) {
      const sy = toY(Math.pow(10, e));
      ctx.beginPath();
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(padLeft + chartW, sy);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`10^${e}`, padLeft - 7, sy + 3);
    }
    [10, 50, 100, 500, 1000, 2000].forEach(nv => {
      if (nv >= pts[0].n && nv <= pts[pts.length - 1].n) {
        const sx = toX(nv);
        ctx.beginPath();
        ctx.moveTo(sx, padTop);
        ctx.lineTo(sx, padTop + chartH);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(String(nv), sx, padTop + chartH + 16);
      }
    });
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(padLeft, padTop, chartW, chartH);

    // Le Cam upper bound O(1/n)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const sx = toX(p.n);
      const sy = toY(p.leCamBound);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Exact TV curve
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const sx = toX(p.n);
      const sy = toY(p.tvMarginal);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    // Active n marker
    const curX = toX(Math.min(pts[pts.length - 1].n, Math.max(pts[0].n, state.multData.n)));
    const curY = toY(state.multData.tvMarginal);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(curX, curY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillText('— Exact TV d_TV(n)', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('-- Le Cam Bound λ₁²/n', padLeft + 150, padTop - 10);
  }

  // =========================================================================
  // PART 3: MARKOV & CHEBYSHEV INEQUALITIES
  // =========================================================================

  function runInequalityModule() {
    const eng = getEngine();
    state.ineqData = eng.evaluateInequalities({
      distId: state.ineqDist,
      kSigma: state.chebK,
      markovMult: state.markovA
    });

    const d = state.ineqData;
    elements.badgeChebK.textContent = `k = ${d.k.toFixed(2)}σ (Bound = ${d.chebBound.toFixed(4)})`;
    elements.badgeMarkovA.textContent = `a = ${d.aMult.toFixed(2)}E[|X|] (Bound = ${d.markovBound.toFixed(4)})`;

    elements.statChebRatio.textContent = `${d.exactChebyshevTail.toFixed(4)} ≤ ${d.chebBound.toFixed(4)}`;
    elements.statSubCheb.textContent = `k = ${d.k.toFixed(2)}σ • ${d.kind} Law Verified`;
    elements.badgeTailExact.textContent = `Exact Tail = ${d.exactChebyshevTail.toFixed(4)}`;

    elements.ineqCalloutTitle.textContent = `${d.title} — Both Inequalities Verified`;
    elements.ineqCalloutDesc.innerHTML =
      `<strong>Chebyshev:</strong> Exact P(|Y &minus; &mu;| &ge; ${d.k.toFixed(2)}&sigma;) = <strong>${d.exactChebyshevTail.toFixed(5)}</strong> &le; 1/k² = <strong>${d.chebBound.toFixed(5)}</strong>.<br>` +
      `<strong>Markov (${d.isNonNegative ? 'on X' : 'on |Y|'}):</strong> Exact tail P(&ge; ${d.markovThreshold.toFixed(3)}) = <strong>${d.exactMarkovTail.toFixed(5)}</strong> &le; E/a = <strong>${d.markovBound.toFixed(5)}</strong>.`;

    drawIneqPdfCanvas();
    drawIneqDecayCanvas();
  }

  function drawIneqPdfCanvas() {
    const canvas = elements.canvasIneqPdf;
    if (!canvas || !state.ineqData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.ineqData;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const pts = d.curve;
    const xMin = d.kind === 'Discrete' ? pts[0].x - 1 : pts[0].x;
    const xMax = d.kind === 'Discrete' ? pts[pts.length - 1].x + 1 : pts[pts.length - 1].x;
    const maxY = Math.max(0.05, ...pts.map(p => p.y)) * 1.15;

    const toX = (x) => padLeft + ((x - xMin) / Math.max(1e-4, xMax - xMin)) * chartW;
    const toY = (y) => padTop + chartH - (y / maxY) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, 0, maxY);

    const loThresh = d.mean - d.k * d.sd;
    const hiThresh = d.mean + d.k * d.sd;

    if (d.kind === 'Continuous') {
      // Shade tails in rose
      ctx.fillStyle = 'rgba(244, 63, 94, 0.42)';
      // Left tail
      ctx.beginPath();
      let startedL = false;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].x <= loThresh) {
          if (!startedL) {
            ctx.moveTo(toX(pts[i].x), toY(0));
            startedL = true;
          }
          ctx.lineTo(toX(pts[i].x), toY(pts[i].y));
        }
      }
      if (startedL) {
        ctx.lineTo(toX(loThresh), toY(0));
        ctx.closePath();
        ctx.fill();
      }
      // Right tail
      ctx.beginPath();
      let startedR = false;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].x >= hiThresh) {
          if (!startedR) {
            ctx.moveTo(toX(pts[i].x), toY(0));
            startedR = true;
          }
          ctx.lineTo(toX(pts[i].x), toY(pts[i].y));
        }
      }
      if (startedR) {
        ctx.lineTo(toX(pts[pts.length - 1].x), toY(0));
        ctx.closePath();
        ctx.fill();
      }

      // Density Curve
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
        else ctx.lineTo(toX(p.x), toY(p.y));
      });
      ctx.stroke();
    } else {
      // Discrete stems/bars
      const barW = Math.min(26, chartW / (pts.length * 1.6));
      pts.forEach(p => {
        const inTail = Math.abs(p.x - d.mean) >= d.k * d.sd - 1e-12;
        const sx = toX(p.x);
        const bh = (p.y / maxY) * chartH;
        ctx.fillStyle = inTail ? 'rgba(244, 63, 94, 0.72)' : 'rgba(56, 189, 248, 0.45)';
        ctx.strokeStyle = inTail ? '#f43f5e' : '#38bdf8';
        ctx.fillRect(sx - barW * 0.5, padTop + chartH - bh, barW, bh);
        ctx.strokeRect(sx - barW * 0.5, padTop + chartH - bh, barW, bh);
      });
    }

    // Threshold markers mu +- k*sigma
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    [loThresh, hiThresh].forEach(th => {
      if (th >= xMin && th <= xMax) {
        ctx.beginPath();
        ctx.moveTo(toX(th), padTop);
        ctx.lineTo(toX(th), padTop + chartH);
        ctx.stroke();
      }
    });
    ctx.setLineDash([]);
  }

  function drawIneqDecayCanvas() {
    const canvas = elements.canvasIneqDecay;
    if (!canvas || !state.ineqData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const pts = state.ineqData.decayK;

    const padLeft = 56, padRight = 20, padTop = 26, padBottom = 36;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const kMin = 1.1, kMax = 4.5;
    const logMin = -3.5, logMax = 0.0;

    const toX = (kv) => padLeft + ((kv - kMin) / (kMax - kMin)) * chartW;
    const toY = (val) => {
      const lv = Math.max(logMin, Math.min(logMax, Math.log10(Math.max(1e-4, val))));
      return padTop + chartH - ((lv - logMin) / (logMax - logMin)) * chartH;
    };

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.lineWidth = 1;
    ctx.font = '10px Fira Code, monospace';
    ctx.fillStyle = '#64748b';
    for (let e = -3; e <= 0; e++) {
      const sy = toY(Math.pow(10, e));
      ctx.beginPath();
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(padLeft + chartW, sy);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`10^${e}`, padLeft - 7, sy + 3);
    }
    [1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5].forEach(kv => {
      const sx = toX(kv);
      ctx.beginPath();
      ctx.moveTo(sx, padTop);
      ctx.lineTo(sx, padTop + chartH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${kv.toFixed(1)}σ`, sx, padTop + chartH + 16);
    });
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(padLeft, padTop, chartW, chartH);

    // Universal 1/k^2 bound (Amber dashed)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(toX(p.k), toY(p.chebBound));
      else ctx.lineTo(toX(p.k), toY(p.chebBound));
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Exact Tail Curve (Cyan)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(toX(p.k), toY(p.exactTail));
      else ctx.lineTo(toX(p.k), toY(p.exactTail));
    });
    ctx.stroke();

    // Active k marker
    const curX = toX(state.ineqData.k);
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(curX, toY(state.ineqData.exactChebyshevTail), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('-- Chebyshev Bound 1/k²', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— Exact P(|Y−μ| ≥ kσ)', padLeft + 175, padTop - 10);
  }

  // =========================================================================
  // SHARED CANVAS HELPERS & REPORT LOADER
  // =========================================================================

  function prepareHiDPICanvas(canvas) {
    if (!canvas.dataset.baseW) {
      canvas.dataset.baseW = String(canvas.getAttribute('width') || 600);
      canvas.dataset.baseH = String(canvas.getAttribute('height') || 310);
    }
    const baseW = Number(canvas.dataset.baseW);
    const baseH = Number(canvas.dataset.baseH);
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || baseW));
    const h = Math.round(w * (baseH / baseW));
    canvas.style.height = `${h}px`;
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax) {
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.lineWidth = 1;
    const ticks = 5;
    ctx.font = '10px Fira Code, monospace';
    ctx.fillStyle = '#64748b';

    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const sx = padLeft + frac * chartW;
      const sy = padTop + (1 - frac) * chartH;

      ctx.beginPath();
      ctx.moveTo(sx, padTop);
      ctx.lineTo(sx, padTop + chartH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(padLeft + chartW, sy);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillText(formatAxisNum(xMin + frac * (xMax - xMin)), sx, padTop + chartH + 16);
      ctx.textAlign = 'right';
      ctx.fillText(formatAxisNum(yMin + frac * (yMax - yMin)), padLeft - 7, sy + 3);
    }

    ctx.strokeStyle = '#334155';
    ctx.strokeRect(padLeft, padTop, chartW, chartH);
  }

  function formatAxisNum(v) {
    if (Math.abs(v) >= 1000) return v.toExponential(1);
    if (Math.abs(v) >= 10) return v.toFixed(1);
    return v.toFixed(2);
  }

  function renderAllCanvases() {
    drawGbmPathsCanvas();
    drawOuPathsCanvas();
    drawSdeVarianceCanvas();
    drawSdeTerminalCanvas();
    drawMultPmfCanvas();
    drawMultTvCanvas();
    drawIneqPdfCanvas();
    drawIneqDecayCanvas();
  }

  function loadReportMarkdown() {
    fetch('Homework10_Report.md')
      .then(res => {
        if (!res.ok) throw new Error('Could not load Homework10_Report.md');
        return res.text();
      })
      .then(md => {
        const displayMath = [];
        let cleanMd = md.replace(/\$\$([\s\S]*?)\$\$/g, (match, math) => {
          const id = `@@DISPLAYMATH${displayMath.length}@@`;
          displayMath.push(math.trim());
          return `\n\n${id}\n\n`;
        });

        const inlineMath = [];
        cleanMd = cleanMd.replace(/(^|[^\\])\$([^\$\n]+?)\$/g, (match, prefix, math) => {
          const id = `@@INLINEMATH${inlineMath.length}@@`;
          inlineMath.push(math.trim());
          return `${prefix}${id}`;
        });

        let html = (typeof marked !== 'undefined') ? marked.parse(cleanMd) : `<pre>${escapeHtml(cleanMd)}</pre>`;

        displayMath.forEach((math, i) => {
          const id = `@@DISPLAYMATH${i}@@`;
          let rendered;
          if (typeof katex !== 'undefined') {
            try {
              rendered = katex.renderToString(math, { displayMode: true, throwOnError: false });
            } catch (err) {
              rendered = `<div class="katex-error">\\[${escapeHtml(math)}\\]</div>`;
            }
          } else {
            rendered = `<div class="math-display">\\[${escapeHtml(math)}\\]</div>`;
          }
          html = html.replace(id, rendered);
        });

        inlineMath.forEach((math, i) => {
          const id = `@@INLINEMATH${i}@@`;
          let rendered;
          if (typeof katex !== 'undefined') {
            try {
              rendered = katex.renderToString(math, { displayMode: false, throwOnError: false });
            } catch (err) {
              rendered = `<span class="katex-error">\\(${escapeHtml(math)}\\)</span>`;
            }
          } else {
            rendered = `<span class="math-inline">\\(${escapeHtml(math)}\\)</span>`;
          }
          html = html.replace(id, rendered);
        });

        if (elements.reportContainer) {
          elements.reportContainer.innerHTML = html;
        }
      })
      .catch(err => {
        console.warn('Report markdown fetch fallback:', err);
      });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function debounce(fn, ms) {
    let timer = null;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function init() {
    cacheDom();
    setupTabs();
    setupListeners();
    runSdeModule();
    runMultinomialModule();
    runInequalityModule();
    loadReportMarkdown();

    if (typeof renderMathInElement !== 'undefined') {
      renderMathInElement(document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();
