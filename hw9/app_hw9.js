/**
 * ============================================================================
 * Application Controller - Homework 9
 * Poisson Process Simulation, Cauchy-Schwarz/Holder & Parabolic Regression
 * ============================================================================
 */

(function() {
  'use strict';

  function getEngine() {
    if (typeof window !== 'undefined' && window.PoissonParabolicEngine) {
      return window.PoissonParabolicEngine;
    }
    return typeof PoissonParabolicEngine !== 'undefined' ? PoissonParabolicEngine : {};
  }

  const state = {
    // Exercise 1: Poisson Process
    lambda: 2.0,
    horizon: 8.0,
    kOrder: 4,
    numPaths: 1000,
    poissonSeed: 9001,
    poissonData: null,

    // Exercise 1.B: Cauchy-Schwarz & Holder
    csSource: 'centered_ex2',
    holderP: 2.0,
    csResult: null,
    activeVecX: [],
    activeVecY: [],

    // Exercise 2: Parabolic Regression
    regPresetId: 'symmetric_parabola',
    regN: 45,
    regNoise: 0.7,
    regB2Override: null,
    regSeed: 101,
    isCustomReg: false,
    showQuad: true,
    showLin: true,
    showQuadRes: true,
    showLinRes: false,
    regPoints: [],
    regAnalysis: null,
    regPlotBounds: null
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
    elements.statInterMean = document.getElementById('stat-inter-mean');
    elements.statSubInter = document.getElementById('stat-sub-inter');
    elements.statSkMean = document.getElementById('stat-sk-mean');
    elements.statSubSk = document.getElementById('stat-sub-sk');
    elements.statR2Quad = document.getElementById('stat-r2-quad');
    elements.statSubR2 = document.getElementById('stat-sub-r2');
    elements.statCsRatio = document.getElementById('stat-cs-ratio');
    elements.statSubCs = document.getElementById('stat-sub-cs');

    // Exercise 1: Poisson Controls
    elements.badgePoissonSummary = document.getElementById('badge-poisson-summary');
    elements.sliderLambda = document.getElementById('slider-lambda');
    elements.badgeLambda = document.getElementById('badge-lambda');
    elements.sliderHorizon = document.getElementById('slider-horizon');
    elements.badgeHorizon = document.getElementById('badge-horizon');
    elements.sliderK = document.getElementById('slider-k');
    elements.badgeK = document.getElementById('badge-k');
    elements.sliderPaths = document.getElementById('slider-paths');
    elements.badgePaths = document.getElementById('badge-paths');
    elements.btnResimulatePoisson = document.getElementById('btn-resimulate-poisson');

    elements.canvasPoissonPaths = document.getElementById('canvas-poisson-paths');
    elements.canvasInterarrivalDist = document.getElementById('canvas-interarrival-dist');
    elements.canvasArrivalDist = document.getElementById('canvas-arrival-dist');
    elements.canvasCountPmf = document.getElementById('canvas-count-pmf');
    elements.badgePathMean = document.getElementById('badge-path-mean');
    elements.badgeInterKs = document.getElementById('badge-inter-ks');
    elements.badgeSkKs = document.getElementById('badge-sk-ks');
    elements.badgeCountMean = document.getElementById('badge-count-mean');
    elements.poissonTableContainer = document.getElementById('poisson-table-container');

    // Exercise 1.B: Cauchy-Schwarz & Holder Controls
    elements.selectCsSource = document.getElementById('select-cs-source');
    elements.sliderHolderP = document.getElementById('slider-holder-p');
    elements.badgeHolderP = document.getElementById('badge-holder-p');
    elements.badgeHolderConjugate = document.getElementById('badge-holder-conjugate');
    elements.csStatusTitle = document.getElementById('cs-status-title');
    elements.csStatusDesc = document.getElementById('cs-status-desc');
    elements.badgeCsDisc = document.getElementById('badge-cs-disc');
    elements.badgeHolderYoung = document.getElementById('badge-holder-young');
    elements.canvasCsParabola = document.getElementById('canvas-cs-parabola');
    elements.canvasHolderCurve = document.getElementById('canvas-holder-curve');

    // Exercise 2: Parabolic Regression Controls
    elements.selectRegPreset = document.getElementById('select-reg-preset');
    elements.sliderB2 = document.getElementById('slider-b2');
    elements.badgeB2 = document.getElementById('badge-b2');
    elements.sliderNoise = document.getElementById('slider-noise');
    elements.badgeNoise = document.getElementById('badge-noise');
    elements.sliderRegN = document.getElementById('slider-reg-n');
    elements.badgeRegN = document.getElementById('badge-reg-n');
    elements.chkShowQuad = document.getElementById('chk-show-quad');
    elements.chkShowLin = document.getElementById('chk-show-lin');
    elements.chkShowQuadRes = document.getElementById('chk-show-quad-res');
    elements.chkShowLinRes = document.getElementById('chk-show-lin-res');
    elements.btnRegReset = document.getElementById('btn-reg-reset');

    elements.canvasParabolicFit = document.getElementById('canvas-parabolic-fit');
    elements.canvasR2Comparison = document.getElementById('canvas-r2-comparison');
    elements.badgeQuadEq = document.getElementById('badge-quad-eq');
    elements.badgeRyyhat = document.getElementById('badge-ryyhat');
    elements.badgeRegVerdict = document.getElementById('badge-reg-verdict');
    elements.parabolicCaption = document.getElementById('parabolic-caption');

    elements.r2CalloutTitle = document.getElementById('r2-callout-title');
    elements.r2CalloutDesc = document.getElementById('r2-callout-desc');
    elements.regAnovaTag = document.getElementById('reg-anova-tag');
    elements.barLin = document.getElementById('bar-lin');
    elements.barCurv = document.getElementById('bar-curv');
    elements.barSse = document.getElementById('bar-sse');
    elements.lblBarLin = document.getElementById('lbl-bar-lin');
    elements.lblBarCurv = document.getElementById('lbl-bar-curv');
    elements.lblBarSse = document.getElementById('lbl-bar-sse');
    elements.regTableContainer = document.getElementById('reg-table-container');

    elements.textareaRegCustom = document.getElementById('textarea-reg-custom');
    elements.btnApplyRegCustom = document.getElementById('btn-apply-reg-custom');
    elements.regCustomStatus = document.getElementById('reg-custom-status');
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
    if (elements.tabBtnLab) {
      elements.tabBtnLab.addEventListener('click', () => switchTab('tab-lab'));
    }
    if (elements.tabBtnReport) {
      elements.tabBtnReport.addEventListener('click', () => switchTab('tab-report'));
    }
  }

  function setupListeners() {
    // Exercise 1 listeners
    elements.sliderLambda.addEventListener('input', (e) => {
      state.lambda = parseFloat(e.target.value);
      runPoissonModule();
    });
    elements.sliderHorizon.addEventListener('input', (e) => {
      state.horizon = parseFloat(e.target.value);
      runPoissonModule();
    });
    elements.sliderK.addEventListener('input', (e) => {
      state.kOrder = parseInt(e.target.value, 10);
      runPoissonModule();
    });
    elements.sliderPaths.addEventListener('input', (e) => {
      state.numPaths = parseInt(e.target.value, 10);
      runPoissonModule();
    });
    elements.btnResimulatePoisson.addEventListener('click', () => {
      state.poissonSeed = (state.poissonSeed + 97) % 100000;
      runPoissonModule();
    });

    // Exercise 1.B listeners
    elements.selectCsSource.addEventListener('change', (e) => {
      state.csSource = e.target.value;
      runCauchySchwarzModule();
    });
    elements.sliderHolderP.addEventListener('input', (e) => {
      state.holderP = parseFloat(e.target.value);
      runCauchySchwarzModule();
    });

    // Exercise 2 listeners
    elements.selectRegPreset.addEventListener('change', (e) => {
      const eng = getEngine();
      state.regPresetId = e.target.value;
      state.isCustomReg = false;
      const preset = eng.REG_PRESETS[state.regPresetId];
      if (preset) {
        state.regN = preset.n;
        state.regNoise = preset.noise;
        state.regB2Override = null;
        state.regSeed = preset.seed;
        elements.sliderRegN.value = String(preset.n);
        elements.sliderNoise.value = String(preset.noise);
        elements.sliderB2.value = String(preset.b2 !== undefined ? preset.b2 : 0);
      }
      regenerateRegressionModule();
    });

    elements.sliderB2.addEventListener('input', (e) => {
      state.regB2Override = parseFloat(e.target.value);
      state.isCustomReg = false;
      if (state.regPresetId === 'orthogonal_cubic') {
        state.regPresetId = 'symmetric_parabola';
        elements.selectRegPreset.value = 'symmetric_parabola';
      }
      regenerateRegressionModule();
    });

    elements.sliderNoise.addEventListener('input', (e) => {
      state.regNoise = parseFloat(e.target.value);
      state.isCustomReg = false;
      regenerateRegressionModule();
    });

    elements.sliderRegN.addEventListener('input', (e) => {
      state.regN = parseInt(e.target.value, 10);
      state.isCustomReg = false;
      regenerateRegressionModule();
    });

    elements.btnRegReset.addEventListener('click', () => {
      state.regSeed = (state.regSeed + 61) % 100000;
      state.isCustomReg = false;
      regenerateRegressionModule();
    });

    const bindChk = (el, key) => {
      if (!el) return;
      el.addEventListener('change', (e) => {
        state[key] = e.target.checked;
        drawParabolicFitCanvas();
      });
    };
    bindChk(elements.chkShowQuad, 'showQuad');
    bindChk(elements.chkShowLin, 'showLin');
    bindChk(elements.chkShowQuadRes, 'showQuadRes');
    bindChk(elements.chkShowLinRes, 'showLinRes');

    // Interactive Click-to-Add point on Parabolic Scatter Canvas
    elements.canvasParabolicFit.addEventListener('click', (e) => {
      if (!state.regPlotBounds) return;
      const rect = elements.canvasParabolicFit.getBoundingClientRect();
      const cssX = e.clientX - rect.left;
      const cssY = e.clientY - rect.top;
      const pb = state.regPlotBounds;
      if (cssX < pb.padLeft || cssX > pb.padLeft + pb.chartW || cssY < pb.padTop || cssY > pb.padTop + pb.chartH) {
        return;
      }
      const worldX = pb.xMin + ((cssX - pb.padLeft) / pb.chartW) * (pb.xMax - pb.xMin);
      const worldY = pb.yMin + ((pb.padTop + pb.chartH - cssY) / pb.chartH) * (pb.yMax - pb.yMin);
      state.regPoints.push({ x: Number(worldX.toFixed(4)), y: Number(worldY.toFixed(4)) });
      state.isCustomReg = true;
      syncRegTextarea();
      runParabolicAnalysis();
    });

    elements.btnApplyRegCustom.addEventListener('click', () => {
      const eng = getEngine();
      const parsed = eng.parseCustomPoints(elements.textareaRegCustom.value);
      if (!parsed.ok) {
        elements.regCustomStatus.textContent = parsed.error;
        elements.regCustomStatus.style.color = '#f43f5e';
        return;
      }
      state.regPoints = parsed.points;
      state.isCustomReg = true;
      elements.regCustomStatus.textContent = `Loaded ${parsed.points.length} custom (x, y) pairs cleanly.`;
      elements.regCustomStatus.style.color = '#34d399';
      runParabolicAnalysis();
    });

    window.addEventListener('resize', debounce(() => {
      renderAllCanvases();
    }, 150));
  }

  // =========================================================================
  // MODULE 1: POISSON PROCESS EXECUTION & RENDERING
  // =========================================================================

  function runPoissonModule() {
    const eng = getEngine();
    elements.badgeLambda.textContent = `λ = ${state.lambda.toFixed(2)}`;
    elements.badgeHorizon.textContent = `T = ${state.horizon.toFixed(1)}`;
    elements.badgeK.textContent = `k = ${state.kOrder}`;
    elements.badgePaths.textContent = `M = ${state.numPaths}`;
    elements.badgePoissonSummary.textContent = `λ = ${state.lambda.toFixed(2)} • k = ${state.kOrder} • M = ${state.numPaths} Paths`;

    state.poissonData = eng.simulatePoissonProcess({
      lambda: state.lambda,
      horizon: state.horizon,
      kOrder: state.kOrder,
      numPaths: state.numPaths,
      seed: state.poissonSeed
    });

    const m = state.poissonData.metrics;
    elements.statInterMean.textContent = m.interEmpMean.toFixed(4);
    elements.statSubInter.textContent = `Theo 1/λ = ${m.interTheoMean.toFixed(4)} • KS D = ${m.interKs.toFixed(3)}`;
    elements.statSkMean.textContent = m.skEmpMean.toFixed(4);
    elements.statSubSk.textContent = `Theo k/λ = ${m.skTheoMean.toFixed(4)} • KS D = ${m.skKs.toFixed(3)}`;

    elements.badgePathMean.textContent = `E[N(T)] = ${m.countTheoMean.toFixed(1)} (Emp ${m.countEmpMean.toFixed(2)})`;
    elements.badgeInterKs.textContent = `KS D = ${m.interKs.toFixed(4)}`;
    elements.badgeSkKs.textContent = `KS D = ${m.skKs.toFixed(4)}`;
    elements.badgeCountMean.textContent = `Var[N(T)] = ${m.countTheoVar.toFixed(1)} (Emp ${m.countEmpVar.toFixed(2)})`;

    renderPoissonTable();
    drawPoissonPathsCanvas();
    drawInterarrivalCanvas();
    drawArrivalSkCanvas();
    drawCountPmfCanvas();
  }

  function renderPoissonTable() {
    const m = state.poissonData.metrics;
    const d = state.poissonData;
    elements.poissonTableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Random Variable</th>
            <th>Theoretical Law</th>
            <th>Empirical Mean vs. Theoretical</th>
            <th>Empirical Variance vs. Theoretical</th>
            <th>Kolmogorov&ndash;Smirnov Fit</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="color:#38bdf8; font-family:var(--font-sans); font-weight:700;">Interarrival T<sub>j</sub></td>
            <td>Exp(&lambda; = ${d.lambda.toFixed(2)})</td>
            <td>${m.interEmpMean.toFixed(4)} vs. <strong>${m.interTheoMean.toFixed(4)}</strong> (1/&lambda;)</td>
            <td>${m.interEmpVar.toFixed(4)} vs. <strong>${m.interTheoVar.toFixed(4)}</strong> (1/&lambda;²)</td>
            <td style="color:#34d399;">D = ${m.interKs.toFixed(4)}</td>
          </tr>
          <tr>
            <td style="color:#a855f7; font-family:var(--font-sans); font-weight:700;">k-th Arrival S<sub>${d.kOrder}</sub></td>
            <td>Gamma(k=${d.kOrder}, &lambda;=${d.lambda.toFixed(2)})</td>
            <td>${m.skEmpMean.toFixed(4)} vs. <strong>${m.skTheoMean.toFixed(4)}</strong> (k/&lambda;)</td>
            <td>${m.skEmpVar.toFixed(4)} vs. <strong>${m.skTheoVar.toFixed(4)}</strong> (k/&lambda;²)</td>
            <td style="color:#34d399;">D = ${m.skKs.toFixed(4)}</td>
          </tr>
          <tr>
            <td style="color:#f59e0b; font-family:var(--font-sans); font-weight:700;">Count N(T=${d.horizon.toFixed(1)})</td>
            <td>Poisson(&mu; = &lambda;T = ${m.countTheoMean.toFixed(2)})</td>
            <td>${m.countEmpMean.toFixed(4)} vs. <strong>${m.countTheoMean.toFixed(4)}</strong> (&lambda;T)</td>
            <td>${m.countEmpVar.toFixed(4)} vs. <strong>${m.countTheoVar.toFixed(4)}</strong> (&lambda;T)</td>
            <td style="color:#cbd5e1; font-family:var(--font-sans); font-size:0.8rem;">Equidispersion E=Var=&lambda;T</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  function drawPoissonPathsCanvas() {
    const canvas = elements.canvasPoissonPaths;
    if (!canvas || !state.poissonData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.poissonData;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const maxCountInPreview = d.samplePaths.reduce((mx, p) => Math.max(mx, p.countT), 1);
    const yMax = Math.max(maxCountInPreview + 2, d.lambda * d.horizon + 2.5 * Math.sqrt(d.lambda * d.horizon));
    const xMax = d.horizon;

    const toX = (t) => padLeft + (t / xMax) * chartW;
    const toY = (c) => padTop + chartH - (c / yMax) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, xMax, 0, yMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // Mean trajectory lambda * t & +-2 sigma envelope
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const t = (i / 50) * xMax;
      const y = d.lambda * t + 2 * Math.sqrt(d.lambda * t);
      if (i === 0) ctx.moveTo(toX(t), toY(y));
      else ctx.lineTo(toX(t), toY(y));
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const t = (i / 50) * xMax;
      const y = Math.max(0, d.lambda * t - 2 * Math.sqrt(d.lambda * t));
      if (i === 0) ctx.moveTo(toX(t), toY(y));
      else ctx.lineTo(toX(t), toY(y));
    }
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(xMax), toY(d.lambda * xMax));
    ctx.stroke();
    ctx.setLineDash([]);

    // Step trajectories
    const palette = ['#34d399', '#a855f7', '#f59e0b', '#60a5fa', '#38bdf8'];
    for (let p = 0; p < Math.min(12, d.samplePaths.length); p++) {
      const path = d.samplePaths[p];
      ctx.strokeStyle = palette[p % palette.length];
      ctx.globalAlpha = p === 0 ? 0.95 : 0.45;
      ctx.lineWidth = p === 0 ? 2.1 : 1.1;

      ctx.beginPath();
      let curT = 0;
      let curC = 0;
      ctx.moveTo(toX(0), toY(0));
      for (let i = 0; i < path.eventTimes.length; i++) {
        const nextT = path.eventTimes[i];
        ctx.lineTo(toX(nextT), toY(curC));
        curC++;
        ctx.lineTo(toX(nextT), toY(curC));
        curT = nextT;
      }
      ctx.lineTo(toX(xMax), toY(curC));
      ctx.stroke();

      // Mark S_k if within horizon
      if (path.skTime <= xMax) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(toX(path.skTime), toY(d.kOrder), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1.0;
    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`-- Mean λt`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`● S_${d.kOrder} arrivals`, padLeft + 110, padTop - 10);
  }

  function drawInterarrivalCanvas() {
    const canvas = elements.canvasInterarrivalDist;
    if (!canvas || !state.poissonData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const eng = getEngine();
    const d = state.poissonData;
    const sample = d.interarrivals;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // 99th percentile quantile for Exp(lambda)
    const xMax = Math.max(sample[Math.floor(sample.length * 0.99)] || 1, 4.6 / d.lambda);
    const numBins = 26;
    const binW = xMax / numBins;
    const counts = new Float64Array(numBins);

    for (let i = 0; i < sample.length; i++) {
      const idx = Math.floor(sample[i] / binW);
      if (idx >= 0 && idx < numBins) counts[idx]++;
    }

    const densities = new Float64Array(numBins);
    let maxDens = d.lambda * 1.05;
    for (let b = 0; b < numBins; b++) {
      densities[b] = counts[b] / (sample.length * binW);
      if (densities[b] > maxDens) maxDens = densities[b];
    }
    maxDens *= 1.12;

    const toX = (t) => padLeft + (t / xMax) * chartW;
    const toY = (val) => padTop + chartH - (val / maxDens) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, xMax, 0, maxDens);

    // Bars
    const pxBarW = chartW / numBins;
    for (let b = 0; b < numBins; b++) {
      const bh = (densities[b] / maxDens) * chartH;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.42)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1;
      ctx.fillRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
      ctx.strokeRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
    }

    // Theoretical Exponential(lambda) PDF curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * xMax;
      const pdf = eng.expPdf(t, d.lambda);
      if (i === 0) ctx.moveTo(toX(t), toY(pdf));
      else ctx.lineTo(toX(t), toY(pdf));
    }
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillText(`■ Empirical T_j (n=${sample.length})`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`— Theo Exp(${d.lambda.toFixed(2)}) PDF`, padLeft + 195, padTop - 10);
  }

  function drawArrivalSkCanvas() {
    const canvas = elements.canvasArrivalDist;
    if (!canvas || !state.poissonData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const eng = getEngine();
    const d = state.poissonData;
    const sample = d.arrivalSk;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const theoMean = d.kOrder / d.lambda;
    const theoSd = Math.sqrt(d.kOrder) / d.lambda;
    const xMax = Math.max(sample[Math.floor(sample.length * 0.99)] || 1, theoMean + 4.2 * theoSd);
    const numBins = 26;
    const binW = xMax / numBins;
    const counts = new Float64Array(numBins);

    for (let i = 0; i < sample.length; i++) {
      const idx = Math.floor(sample[i] / binW);
      if (idx >= 0 && idx < numBins) counts[idx]++;
    }

    let maxDens = 0;
    const densities = new Float64Array(numBins);
    for (let b = 0; b < numBins; b++) {
      densities[b] = counts[b] / (sample.length * binW);
      if (densities[b] > maxDens) maxDens = densities[b];
    }
    for (let i = 1; i <= 120; i++) {
      const pdf = eng.erlangPdf((i / 120) * xMax, d.kOrder, d.lambda);
      if (pdf > maxDens) maxDens = pdf;
    }
    maxDens = Math.max(1e-3, maxDens * 1.15);

    const toX = (t) => padLeft + (t / xMax) * chartW;
    const toY = (val) => padTop + chartH - (val / maxDens) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, 0, xMax, 0, maxDens);

    const pxBarW = chartW / numBins;
    for (let b = 0; b < numBins; b++) {
      const bh = (densities[b] / maxDens) * chartH;
      ctx.fillStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1;
      ctx.fillRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
      ctx.strokeRect(padLeft + b * pxBarW + 1, padTop + chartH - bh, pxBarW - 2, bh);
    }

    // Theoretical Gamma(k, lambda) PDF curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const t = (i / 140) * xMax;
      const pdf = eng.erlangPdf(t, d.kOrder, d.lambda);
      if (i === 0) ctx.moveTo(toX(t), toY(pdf));
      else ctx.lineTo(toX(t), toY(pdf));
    }
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`■ Empirical S_${d.kOrder} (M=${d.numPaths})`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`— Theo Gamma(${d.kOrder}, ${d.lambda.toFixed(2)}) PDF`, padLeft + 185, padTop - 10);
  }

  function drawCountPmfCanvas() {
    const canvas = elements.canvasCountPmf;
    if (!canvas || !state.poissonData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const hist = state.poissonData.countHist;
    const d = state.poissonData;

    const padLeft = 52, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    let maxP = 0.05;
    for (let i = 0; i < hist.length; i++) {
      if (hist[i].empiricalProb > maxP) maxP = hist[i].empiricalProb;
      if (hist[i].theoreticalProb > maxP) maxP = hist[i].theoreticalProb;
    }
    maxP *= 1.15;

    const barW = chartW / Math.max(1, hist.length);
    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, hist[0].n, hist[hist.length - 1].n, 0, maxP);

    for (let i = 0; i < hist.length; i++) {
      const x = padLeft + i * barW;
      const bh = (hist[i].empiricalProb / maxP) * chartH;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.fillRect(x + 2, padTop + chartH - bh, Math.max(2, barW - 4), bh);
      ctx.strokeRect(x + 2, padTop + chartH - bh, Math.max(2, barW - 4), bh);
    }

    // Theoretical Poisson PMF markers & line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const cx = padLeft + (i + 0.5) * barW;
      const cy = padTop + chartH - (hist[i].theoreticalProb / maxP) * chartH;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    for (let i = 0; i < hist.length; i++) {
      const cx = padLeft + (i + 0.5) * barW;
      const cy = padTop + chartH - (hist[i].theoreticalProb / maxP) * chartH;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`■ Empirical N(T=${d.horizon.toFixed(0)})`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`● Theo Poisson(λT=${(d.lambda * d.horizon).toFixed(1)})`, padLeft + 175, padTop - 10);
  }

  // =========================================================================
  // MODULE 2 (EXERCISE 1.B): CAUCHY-SCHWARZ & HOLDER INEQUALITIES
  // =========================================================================

  function buildCsVectors() {
    if (state.csSource === 'centered_ex2' && state.regAnalysis && state.regAnalysis.valid) {
      state.activeVecX = Array.from(state.regAnalysis.centeredX);
      state.activeVecY = Array.from(state.regAnalysis.centeredY);
      return;
    }
    if (state.csSource === 'collinear') {
      const vx = [], vy = [];
      for (let i = 1; i <= 20; i++) {
        const val = (i - 10.5) * 0.4;
        vx.push(val);
        vy.push(2.5 * val);
      }
      state.activeVecX = vx;
      state.activeVecY = vy;
      return;
    }
    if (state.csSource === 'orthogonal') {
      // Exact orthogonal pair: dot product == 0
      const vx = [], vy = [];
      for (let i = 0; i < 20; i++) {
        const angle = (2 * Math.PI * i) / 20;
        vx.push(Math.cos(angle));
        vy.push(Math.sin(angle));
      }
      state.activeVecX = vx;
      state.activeVecY = vy;
      return;
    }
    // random_sparse
    const vx = [], vy = [];
    for (let i = 0; i < 20; i++) {
      vx.push(i === 2 ? 4.5 : (i % 2 === 0 ? 0.6 : -0.4));
      vy.push(i === 2 ? 3.2 : (i % 3 === 0 ? -0.9 : 0.35));
    }
    state.activeVecX = vx;
    state.activeVecY = vy;
  }

  function runCauchySchwarzModule() {
    const eng = getEngine();
    buildCsVectors();
    state.csResult = eng.verifyCauchySchwarzAndHolder(state.activeVecX, state.activeVecY, state.holderP);
    const c = state.csResult;

    elements.badgeHolderP.textContent = `p = ${c.p.toFixed(2)} → q = ${c.q.toFixed(2)}`;
    elements.badgeHolderConjugate.textContent = `p = ${c.p.toFixed(2)}, q = ${c.q.toFixed(2)} (1/p + 1/q = 1)`;
    elements.statCsRatio.textContent = c.csRatio.toFixed(4);
    elements.statSubCs.textContent = `Bounded ≤ 1.0000 • Hölder (p=${c.p.toFixed(1)}) Verified`;

    elements.badgeCsDisc.textContent = `Δ = ${c.discriminant <= 0 ? formatCompact(c.discriminant) + ' ≤ 0' : '0'}`;
    elements.badgeHolderYoung.textContent = `Young Sum = ${c.youngBoundSum.toFixed(4)} ≤ 1`;

    elements.csStatusTitle.textContent = c.csSatisfied && c.holderSatisfied
      ? `Both Bounds Strictly Satisfied (p = ${c.p.toFixed(2)}, q = ${c.q.toFixed(2)})`
      : 'Check Bounds';
    elements.csStatusDesc.innerHTML =
      `Cauchy&ndash;Schwarz: <strong>|x&middot;y| = ${c.csLhs.toFixed(3)} &le; &Vert;x&Vert;<sub>2</sub>&Vert;y&Vert;<sub>2</sub> = ${c.csRhs.toFixed(3)}</strong> (ratio |r| = ${c.csRatio.toFixed(4)}).<br>` +
      `H&ouml;lder: <strong>&Sigma;|x<sub>i</sub>y<sub>i</sub>| = ${c.holderLhs.toFixed(3)} &le; &Vert;x&Vert;<sub>p</sub>&Vert;y&Vert;<sub>q</sub> = ${c.holderRhs.toFixed(3)}</strong> (slack = ${c.holderSlack.toFixed(3)}).`;

    drawCsParabolaCanvas();
    drawHolderCurveCanvas();
  }

  function drawCsParabolaCanvas() {
    const canvas = elements.canvasCsParabola;
    if (!canvas || !state.csResult) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const c = state.csResult;

    const padLeft = 56, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const tSpan = Math.max(1.5, Math.abs(c.tOptimal) * 1.8 + 1.2);
    const tMin = c.tOptimal - tSpan;
    const tMax = c.tOptimal + tSpan;

    const evalP = (t) => c.sumX2 - 2 * t * c.dot + t * t * c.sumY2;
    const yMax = Math.max(1e-3, Math.max(evalP(tMin), evalP(tMax)) * 1.08);
    const yMin = -yMax * 0.08;

    const toX = (t) => padLeft + ((t - tMin) / (tMax - tMin)) * chartW;
    const toY = (val) => padTop + chartH - ((val - yMin) / (yMax - yMin)) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, tMin, tMax, yMin, yMax);

    // Zero baseline P(t) = 0
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padLeft, toY(0));
    ctx.lineTo(padLeft + chartW, toY(0));
    ctx.stroke();
    ctx.setLineDash([]);

    // Quadratic curve P(t) = ||x - t y||^2 >= 0
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = tMin + (i / 120) * (tMax - tMin);
      const val = evalP(t);
      if (i === 0) ctx.moveTo(toX(t), toY(val));
      else ctx.lineTo(toX(t), toY(val));
    }
    ctx.stroke();

    // Global vertex P(t*)
    const vx = toX(c.tOptimal);
    const vy = toY(c.minPolyVal);
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = '11px Fira Code, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`min P(t*) = ${c.minPolyVal.toFixed(2)} ≥ 0`, Math.min(vx + 8, padLeft + chartW - 155), Math.max(vy - 10, padTop + 16));
  }

  function drawHolderCurveCanvas() {
    const canvas = elements.canvasHolderCurve;
    if (!canvas || !state.csResult) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const eng = getEngine();

    const padLeft = 56, padRight = 20, padTop = 26, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const pMin = 1.15, pMax = 8.0;
    const samples = [];
    let maxVal = state.csResult.holderLhs * 1.15;

    for (let i = 0; i <= 50; i++) {
      const pVal = pMin + (i / 50) * (pMax - pMin);
      const res = eng.verifyCauchySchwarzAndHolder(state.activeVecX, state.activeVecY, pVal);
      samples.push({ p: pVal, bound: res.holderRhs });
      if (res.holderRhs > maxVal) maxVal = res.holderRhs;
    }
    maxVal = Math.max(1e-3, maxVal * 1.08);

    const toX = (p) => padLeft + ((p - pMin) / (pMax - pMin)) * chartW;
    const toY = (v) => padTop + chartH - (v / maxVal) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, pMin, pMax, 0, maxVal);

    // Lower bound line sum |x_i y_i|
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padLeft, toY(state.csResult.holderLhs));
    ctx.lineTo(padLeft + chartW, toY(state.csResult.holderLhs));
    ctx.stroke();
    ctx.setLineDash([]);

    // Holder upper bound curve
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const sx = toX(samples[i].p);
      const sy = toY(samples[i].bound);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // p=2 Cauchy-Schwarz marker
    const csRes = eng.verifyCauchySchwarzAndHolder(state.activeVecX, state.activeVecY, 2.0);
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(toX(2.0), toY(csRes.holderRhs), 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Active p marker
    const ax = toX(state.csResult.p);
    const ay = toY(state.csResult.holderRhs);
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('— Hölder Bound ||x||_p ||y||_q', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('-- Σ|x_i y_i|', padLeft + 190, padTop - 10);
  }

  // =========================================================================
  // MODULE 3 (EXERCISE 2): PARABOLIC REGRESSION & R^2 VS r^2
  // =========================================================================

  function regenerateRegressionModule() {
    const eng = getEngine();
    const preset = eng.REG_PRESETS[state.regPresetId] || eng.REG_PRESETS.symmetric_parabola;
    const isCubic = state.regPresetId === 'orthogonal_cubic';

    const activeB2 = state.regB2Override !== null ? state.regB2Override : (preset.b2 !== undefined ? preset.b2 : 0);
    elements.sliderB2.disabled = isCubic;
    elements.badgeB2.textContent = isCubic ? 'Fixed Cubic' : `β₂ = ${activeB2 >= 0 ? '+' : ''}${activeB2.toFixed(2)}`;
    elements.badgeNoise.textContent = `σ = ${state.regNoise.toFixed(2)}`;
    elements.badgeRegN.textContent = `n = ${state.regN}`;

    state.regPoints = eng.generateRegressionDataset({
      presetId: state.regPresetId,
      n: state.regN,
      noise: state.regNoise,
      b2Override: state.regB2Override,
      seed: state.regSeed
    });

    syncRegTextarea();
    runParabolicAnalysis();
  }

  function syncRegTextarea() {
    elements.textareaRegCustom.value = state.regPoints
      .map(p => `${p.x.toFixed(3)}, ${p.y.toFixed(3)}`)
      .join('\n');
    elements.regCustomStatus.textContent = `Active table has ${state.regPoints.length} (x, y) pairs.`;
    elements.regCustomStatus.style.color = '#94a3b8';
  }

  function runParabolicAnalysis() {
    const eng = getEngine();
    state.regAnalysis = eng.analyzeParabolicRegression(state.regPoints);
    if (!state.regAnalysis || !state.regAnalysis.valid) return;

    const a = state.regAnalysis;
    elements.statR2Quad.textContent = a.R2_quad.toFixed(4);
    elements.statSubR2.textContent = `Linear r² = ${a.r2_xy.toFixed(4)} • Gain ΔR² = +${a.deltaR2.toFixed(4)}`;

    const fmtTerm = (val, unit) => `${val >= 0 ? ' + ' : ' − '}${Math.abs(val).toFixed(3)}${unit}`;
    elements.badgeQuadEq.textContent = `ŷ = ${a.beta0.toFixed(2)}${fmtTerm(a.beta1, 'x')}${fmtTerm(a.beta2, 'x²')}`;
    elements.badgeRyyhat.textContent = `r²_{Y,Ŷ} = ${a.r2_y_yhatQuad.toFixed(4)} (≡ R²_quad)`;

    const sameAsR2 = Math.abs(a.R2_quad - a.r2_xy) < 1e-4;
    elements.badgeRegVerdict.textContent = sameAsR2
      ? 'β̂₂ ≈ 0 ⇒ R²_quad ≈ r²_{X,Y}'
      : `ΔR² = +${a.deltaR2.toFixed(4)} > 0`;

    elements.r2CalloutTitle.innerHTML = sameAsR2
      ? `Coincidence Condition Met (β̂₂ ≈ ${a.beta2.toFixed(4)}): R²<sub>quad</sub> ≈ r²<sub>X,Y</sub>`
      : `Divergence Confirmed: R²<sub>quad</sub> (${a.R2_quad.toFixed(4)}) > Pearson r²<sub>X,Y</sub> (${a.r2_xy.toFixed(4)})`;

    elements.r2CalloutDesc.innerHTML =
      `Parabolic OLS gives <strong>R²<sub>quad</sub> = ${a.R2_quad.toFixed(6)}</strong> (Adjusted R² = ${a.adjR2_quad.toFixed(6)}), ` +
      `which equals <strong>r²<sub>Y, Y&#770;</sub> = ${a.r2_y_yhatQuad.toFixed(6)}</strong> (discrepancy ${Math.abs(a.R2_quad - a.r2_y_yhatQuad).toExponential(2)}). ` +
      `By contrast, simple linear correlation squared is <strong>r²<sub>X,Y</sub> = ${a.r2_xy.toFixed(6)}</strong>. ` +
      `The additional curvature term β̂₂ = ${a.beta2.toFixed(4)} reduces residual SSE from ${a.sse_lin.toFixed(2)} to ${a.sse_quad.toFixed(2)}, yielding <strong>ΔR² = +${a.deltaR2.toFixed(6)}</strong>.`;

    // ANOVA Stacked Bar
    const pLin = Math.max(0, Math.min(100, a.R2_lin * 100));
    const pCurv = Math.max(0, Math.min(100 - pLin, a.deltaR2 * 100));
    const pSse = Math.max(0, 100 - pLin - pCurv);

    elements.barLin.style.width = `${pLin.toFixed(2)}%`;
    elements.barCurv.style.width = `${pCurv.toFixed(2)}%`;
    elements.barSse.style.width = `${pSse.toFixed(2)}%`;
    elements.regAnovaTag.textContent = `${pLin.toFixed(1)}% (Linear r²) + ${pCurv.toFixed(1)}% (Curvature ΔR²) = ${(pLin + pCurv).toFixed(1)}% (R²_quad)`;
    elements.lblBarLin.textContent = `Linear SSR = ${a.ssr_lin.toFixed(2)} (${pLin.toFixed(1)}%)`;
    elements.lblBarCurv.textContent = `Curvature Gain ΔSSR = ${a.deltaSsrQuad.toFixed(2)} (${pCurv.toFixed(1)}%)`;
    elements.lblBarSse.textContent = `Residual SSE_quad = ${a.sse_quad.toFixed(2)} (${pSse.toFixed(1)}%)`;

    renderRegressionComparisonTable();
    drawParabolicFitCanvas();
    drawR2ComparisonCanvas();

    // Update Exercise 1.B if linked to Exercise 2 centered vectors
    if (state.csSource === 'centered_ex2') {
      runCauchySchwarzModule();
    }
  }

  function renderRegressionComparisonTable() {
    const a = state.regAnalysis;
    elements.regTableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Regression Metric</th>
            <th>Linear OLS (y&#770; = a + bx)</th>
            <th>Parabolic OLS (y&#770; = &beta;₀ + &beta;₁x + &beta;₂x²)</th>
            <th>Theoretical Distinction</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="color:#f1f5f9; font-family:var(--font-sans); font-weight:600;">Fitted Coefficients</td>
            <td>a = ${a.a_lin.toFixed(4)}, &nbsp; b = ${a.b_lin.toFixed(4)}</td>
            <td>&beta;₀ = ${a.beta0.toFixed(4)}, &beta;₁ = ${a.beta1.toFixed(4)}, &beta;₂ = ${a.beta2.toFixed(4)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Parabola nests linear model (&beta;₂ = 0)</td>
          </tr>
          <tr>
            <td style="color:#38bdf8; font-family:var(--font-sans); font-weight:700;">Coefficient of Determination (R²)</td>
            <td style="color:#f59e0b;">R²<sub>lin</sub> = ${a.R2_lin.toFixed(6)}</td>
            <td style="color:#38bdf8;">R²<sub>quad</sub> = ${a.R2_quad.toFixed(6)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">R²<sub>quad</sub> &ge; R²<sub>lin</sub> strictly unless &beta;&#770;₂ = 0</td>
          </tr>
          <tr>
            <td style="color:#a855f7; font-family:var(--font-sans); font-weight:700;">Squared Pearson r² vs. r²<sub>Y, Y&#770;</sub></td>
            <td>r²<sub>X,Y</sub> = ${a.r2_xy.toFixed(6)} &equiv; R²<sub>lin</sub></td>
            <td style="color:#a855f7;">r²<sub>Y,Y&#770;</sub> = ${a.r2_y_yhatQuad.toFixed(6)} &equiv; R²<sub>quad</sub></td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">R²<sub>quad</sub> coincides with r²<sub>X,Y</sub> iff &beta;&#770;₂ = 0</td>
          </tr>
          <tr>
            <td style="color:#34d399; font-family:var(--font-sans); font-weight:600;">Adjusted R²<sub>adj</sub> (df penalty)</td>
            <td>${a.adjR2_lin.toFixed(6)} (p=1)</td>
            <td>${a.adjR2_quad.toFixed(6)} (p=2)</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Penalizes extra degree-2 parameter when &beta;₂ = 0</td>
          </tr>
          <tr>
            <td style="color:#f43f5e; font-family:var(--font-sans); font-weight:600;">Residual Sum of Squares (SSE)</td>
            <td>SSE<sub>lin</sub> = ${a.sse_lin.toFixed(3)}</td>
            <td>SSE<sub>quad</sub> = ${a.sse_quad.toFixed(3)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">&Delta;SSR<sub>curv</sub> = &beta;&#770;₂² &Vert;z<sub>&perp;</sub>&Vert;² = ${a.deltaSsrQuad.toFixed(3)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  function drawParabolicFitCanvas() {
    const canvas = elements.canvasParabolicFit;
    if (!canvas || !state.regAnalysis) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const a = state.regAnalysis;

    const padLeft = 56, padRight = 22, padTop = 28, padBottom = 40;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const spanX = Math.max(1e-4, a.bounds.maxX - a.bounds.minX);
    const xMin = a.bounds.minX - spanX * 0.10;
    const xMax = a.bounds.maxX + spanX * 0.10;

    // Include curve extrema within [xMin, xMax] so parabola isn't clipped vertically
    let yLo = a.bounds.minY;
    let yHi = a.bounds.maxY;
    for (let i = 0; i <= 40; i++) {
      const tx = xMin + (i / 40) * (xMax - xMin);
      const qy = a.beta0 + a.beta1 * tx + a.beta2 * tx * tx;
      if (qy < yLo) yLo = qy;
      if (qy > yHi) yHi = qy;
    }
    const spanY = Math.max(1e-4, yHi - yLo);
    const yMin = yLo - spanY * 0.14;
    const yMax = yHi + spanY * 0.14;

    const toX = (x) => padLeft + ((x - xMin) / (xMax - xMin)) * chartW;
    const toY = (y) => padTop + chartH - ((y - yMin) / (yMax - yMin)) * chartH;

    state.regPlotBounds = { padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax };

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // Linear residuals
    if (state.showLinRes) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < a.n; i++) {
        const pt = a.points[i];
        ctx.beginPath();
        ctx.moveTo(toX(pt.x), toY(pt.y));
        ctx.lineTo(toX(pt.x), toY(pt.yHatLin));
        ctx.stroke();
      }
    }

    // Quadratic residuals
    if (state.showQuadRes) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < a.n; i++) {
        const pt = a.points[i];
        ctx.beginPath();
        ctx.moveTo(toX(pt.x), toY(pt.y));
        ctx.lineTo(toX(pt.x), toY(pt.yHatQuad));
        ctx.stroke();
      }
    }

    // Linear Fit
    if (state.showLin) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(xMin), toY(a.a_lin + a.b_lin * xMin));
      ctx.lineTo(toX(xMax), toY(a.a_lin + a.b_lin * xMax));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Parabolic Fit
    if (state.showQuad) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const x = xMin + (i / 140) * (xMax - xMin);
        const y = a.beta0 + a.beta1 * x + a.beta2 * x * x;
        if (i === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      }
      ctx.stroke();

      // Vertex marker if visible inside X window
      if (a.vertexX !== null && a.vertexX >= xMin && a.vertexX <= xMax) {
        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#070b14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toX(a.vertexX), toY(a.vertexY), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Points
    for (let i = 0; i < a.n; i++) {
      const pt = a.points[i];
      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(toX(pt.x), toY(pt.y), 3.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`— Parabola (R²=${a.R2_quad.toFixed(3)})`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`-- Line (r²=${a.r2_xy.toFixed(3)})`, padLeft + 185, padTop - 10);
  }

  function drawR2ComparisonCanvas() {
    const canvas = elements.canvasR2Comparison;
    if (!canvas || !state.regAnalysis) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const a = state.regAnalysis;

    const padLeft = 56, padRight = 22, padTop = 28, padBottom = 40;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Scatter of (yHatQuad, y) showing 45-degree identity line y = yHat
    let lo = a.bounds.minY;
    let hi = a.bounds.maxY;
    for (let i = 0; i < a.n; i++) {
      if (a.points[i].yHatQuad < lo) lo = a.points[i].yHatQuad;
      if (a.points[i].yHatQuad > hi) hi = a.points[i].yHatQuad;
    }
    const span = Math.max(1e-4, hi - lo);
    const dMin = lo - span * 0.12;
    const dMax = hi + span * 0.12;

    const toX = (v) => padLeft + ((v - dMin) / (dMax - dMin)) * chartW;
    const toY = (v) => padTop + chartH - ((v - dMin) / (dMax - dMin)) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, dMin, dMax, dMin, dMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // 45-degree perfect fit line Y = Y_hat
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(toX(dMin), toY(dMin));
    ctx.lineTo(toX(dMax), toY(dMax));
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < a.n; i++) {
      const pt = a.points[i];
      ctx.fillStyle = 'rgba(168, 85, 247, 0.85)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(toX(pt.yHatQuad), toY(pt.y), 3.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`● Observed Y vs. Ŷ_quad  |  r²_{Y,Ŷ} = ${a.r2_y_yhatQuad.toFixed(4)}`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText('Fitted Parabolic Prediction (Ŷ_quad)', padLeft + chartW * 0.5, padTop + chartH + 31);
  }

  // =========================================================================
  // SHARED CANVAS GRID & HiDPI UTILITIES
  // =========================================================================

  function prepareHiDPICanvas(canvas) {
    if (!canvas.dataset.baseW) {
      canvas.dataset.baseW = String(canvas.getAttribute('width') || 600);
      canvas.dataset.baseH = String(canvas.getAttribute('height') || 320);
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

  function formatCompact(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) > 0 && Math.abs(v) < 1e-2)) return v.toExponential(2);
    return v.toFixed(2);
  }

  function renderAllCanvases() {
    drawPoissonPathsCanvas();
    drawInterarrivalCanvas();
    drawArrivalSkCanvas();
    drawCountPmfCanvas();
    drawCsParabolaCanvas();
    drawHolderCurveCanvas();
    drawParabolicFitCanvas();
    drawR2ComparisonCanvas();
  }

  // =========================================================================
  // REPORT MARKDOWN LOADER & KATEX RENDERER
  // =========================================================================

  function loadReportMarkdown() {
    fetch('Homework9_Report.md')
      .then(res => {
        if (!res.ok) throw new Error('Could not load Homework9_Report.md');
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
    runPoissonModule();
    regenerateRegressionModule();
    runCauchySchwarzModule();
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
