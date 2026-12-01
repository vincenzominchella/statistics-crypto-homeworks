/**
 * ============================================================================
 * Application Controller - Homework 8
 * Correlation, Dual OLS Regression & Independence Analysis Suite
 * ============================================================================
 */

(function() {
  'use strict';

  function getEngine() {
    if (typeof window !== 'undefined' && window.CorrelationRegressionEngine) {
      return window.CorrelationRegressionEngine;
    }
    return typeof CorrelationRegressionEngine !== 'undefined' ? CorrelationRegressionEngine : {};
  }

  // Application State
  const state = {
    presetId: 'cloud_power',
    rho: 0.85,
    n: 60,
    seed: 101,
    injectOutlier: false,
    isCustomMode: false,

    // Visual Toggles
    showLineYX: true,
    showLineXY: true,
    showResV: true,
    showResH: false,
    showCentroid: true,

    // Active Dataset & Analysis Result
    rawPoints: [],
    analysis: null,
    plotBounds: null, // Saved screen/world transform for click-to-add

    // Module 3: Independence vs Uncorrelation Monte Carlo
    indepRegime: 'independent',
    indepN: 80,
    indepSeed: 777,
    indepData: null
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
    elements.statR = document.getElementById('stat-r');
    elements.statSubR = document.getElementById('stat-sub-r');
    elements.statByx = document.getElementById('stat-byx');
    elements.statSubByx = document.getElementById('stat-sub-byx');
    elements.statBxy = document.getElementById('stat-bxy');
    elements.statSubBxy = document.getElementById('stat-sub-bxy');
    elements.statGa = document.getElementById('stat-ga');
    elements.statSubGa = document.getElementById('stat-sub-ga');

    // Module 1 Controls
    elements.datasetTitle = document.getElementById('dataset-title');
    elements.datasetDesc = document.getElementById('dataset-desc');
    elements.badgeDatasetStatus = document.getElementById('badge-dataset-status');
    elements.selectPreset = document.getElementById('select-preset');
    elements.sliderRho = document.getElementById('slider-rho');
    elements.badgeRho = document.getElementById('badge-rho');
    elements.sliderN = document.getElementById('slider-n');
    elements.badgeN = document.getElementById('badge-n');
    elements.btnResample = document.getElementById('btn-resample');
    elements.btnToggleOutlier = document.getElementById('btn-toggle-outlier');
    elements.btnClearCustom = document.getElementById('btn-clear-custom');

    // Layer Checkboxes
    elements.chkLineYx = document.getElementById('chk-line-yx');
    elements.chkLineXy = document.getElementById('chk-line-xy');
    elements.chkResV = document.getElementById('chk-res-v');
    elements.chkResH = document.getElementById('chk-res-h');
    elements.chkCentroid = document.getElementById('chk-centroid');

    // Module 1 Canvases & Badges
    elements.canvasRegression = document.getElementById('canvas-regression');
    elements.badgeLinesAngle = document.getElementById('badge-lines-angle');
    elements.canvasLossSurface = document.getElementById('canvas-loss-surface');
    elements.badgeHessian = document.getElementById('badge-hessian');
    elements.lossSurfaceCaption = document.getElementById('loss-surface-caption');

    // Module 2 Controls & Tables
    elements.gaCallout = document.getElementById('ga-callout');
    elements.gaCalloutTitle = document.getElementById('ga-callout-title');
    elements.gaCalloutDesc = document.getElementById('ga-callout-desc');
    elements.regressionTableContainer = document.getElementById('regression-table-container');
    elements.anovaSummaryTag = document.getElementById('anova-summary-tag');
    elements.anovaBarSsr = document.getElementById('anova-bar-ssr');
    elements.anovaBarSse = document.getElementById('anova-bar-sse');
    elements.anovaSsrLabel = document.getElementById('anova-ssr-label');
    elements.anovaSseLabel = document.getElementById('anova-sse-label');

    // Custom Dataset Input
    elements.textareaCustomData = document.getElementById('textarea-custom-data');
    elements.btnApplyCustom = document.getElementById('btn-apply-custom');
    elements.customDataStatus = document.getElementById('custom-data-status');

    // Module 3 Controls & Canvases
    elements.selectIndepRegime = document.getElementById('select-indep-regime');
    elements.badgeIndepRegime = document.getElementById('badge-indep-regime');
    elements.sliderIndepN = document.getElementById('slider-indep-n');
    elements.badgeIndepN = document.getElementById('badge-indep-n');
    elements.btnRunIndepMc = document.getElementById('btn-run-indep-mc');
    elements.indepCalloutTitle = document.getElementById('indep-callout-title');
    elements.indepCalloutDesc = document.getElementById('indep-callout-desc');
    elements.canvasIndepScatter = document.getElementById('canvas-indep-scatter');
    elements.badgeIndepCloudR = document.getElementById('badge-indep-cloud-r');
    elements.canvasIndepSampling = document.getElementById('canvas-indep-sampling');
    elements.badgeIndepDcor = document.getElementById('badge-indep-dcor');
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
    elements.selectPreset.addEventListener('change', (e) => {
      const eng = getEngine();
      state.presetId = e.target.value;
      state.isCustomMode = false;
      state.injectOutlier = false;
      const preset = eng.PRESET_DEFINITIONS[state.presetId];
      if (preset) {
        state.rho = preset.targetRho;
        state.n = preset.n;
        state.seed = preset.seed;
        elements.sliderRho.value = String(preset.targetRho);
        elements.sliderN.value = String(preset.n);
      }
      elements.btnToggleOutlier.textContent = '+ Inject Leverage Outlier';
      regeneratePresetData();
    });

    elements.sliderRho.addEventListener('input', (e) => {
      state.rho = parseFloat(e.target.value);
      state.isCustomMode = false;
      if (!isLinearMode(state.presetId)) {
        state.presetId = 'cloud_power';
        elements.selectPreset.value = 'cloud_power';
      }
      regeneratePresetData();
    });

    elements.sliderN.addEventListener('input', (e) => {
      state.n = parseInt(e.target.value, 10);
      state.isCustomMode = false;
      regeneratePresetData();
    });

    elements.btnResample.addEventListener('click', () => {
      state.seed = (state.seed + 79) % 100000;
      state.isCustomMode = false;
      regeneratePresetData();
    });

    elements.btnToggleOutlier.addEventListener('click', () => {
      state.injectOutlier = !state.injectOutlier;
      elements.btnToggleOutlier.textContent = state.injectOutlier ? 'Remove Leverage Outlier' : '+ Inject Leverage Outlier';
      if (state.isCustomMode) {
        if (state.injectOutlier && state.analysis) {
          state.rawPoints.push({
            x: state.analysis.meanX + 3.8 * state.analysis.sdX_sample,
            y: state.analysis.meanY - Math.sign(state.analysis.r || 1) * 3.8 * state.analysis.sdY_sample
          });
          syncTextareaFromPoints();
          runRegressionAnalysis();
        }
      } else {
        regeneratePresetData();
      }
    });

    elements.btnClearCustom.addEventListener('click', () => {
      state.isCustomMode = false;
      state.injectOutlier = false;
      elements.btnToggleOutlier.textContent = '+ Inject Leverage Outlier';
      regeneratePresetData();
    });

    // Layer toggle checkboxes
    const bindChk = (el, key) => {
      if (!el) return;
      el.addEventListener('change', (e) => {
        state[key] = e.target.checked;
        drawRegressionCanvas();
      });
    };
    bindChk(elements.chkLineYx, 'showLineYX');
    bindChk(elements.chkLineXy, 'showLineXY');
    bindChk(elements.chkResV, 'showResV');
    bindChk(elements.chkResH, 'showResH');
    bindChk(elements.chkCentroid, 'showCentroid');

    // Interactive Click-to-Add point on Regression Scatter Canvas
    elements.canvasRegression.addEventListener('click', (e) => {
      if (!state.plotBounds) return;
      const rect = elements.canvasRegression.getBoundingClientRect();
      const cssX = e.clientX - rect.left;
      const cssY = e.clientY - rect.top;
      const pb = state.plotBounds;
      if (cssX < pb.padLeft || cssX > pb.padLeft + pb.chartW || cssY < pb.padTop || cssY > pb.padTop + pb.chartH) {
        return;
      }
      const worldX = pb.xMin + ((cssX - pb.padLeft) / pb.chartW) * (pb.xMax - pb.xMin);
      const exactY = pb.yMin + ((pb.padTop + pb.chartH - cssY) / pb.chartH) * (pb.yMax - pb.yMin);
      state.rawPoints.push({ x: Number(worldX.toFixed(4)), y: Number(exactY.toFixed(4)) });
      state.isCustomMode = true;
      syncTextareaFromPoints();
      runRegressionAnalysis();
    });

    // Apply custom textarea data
    elements.btnApplyCustom.addEventListener('click', () => {
      const eng = getEngine();
      const parsed = eng.parseCustomPoints(elements.textareaCustomData.value);
      if (!parsed.ok) {
        elements.customDataStatus.textContent = parsed.error;
        elements.customDataStatus.style.color = '#f43f5e';
        return;
      }
      state.rawPoints = parsed.points;
      state.isCustomMode = true;
      elements.customDataStatus.textContent = `Loaded ${parsed.points.length} custom (x, y) pairs successfully.`;
      elements.customDataStatus.style.color = '#34d399';
      runRegressionAnalysis();
    });

    // Module 3 Controls
    elements.selectIndepRegime.addEventListener('change', (e) => {
      state.indepRegime = e.target.value;
      runIndependenceExperiment();
    });

    elements.sliderIndepN.addEventListener('input', (e) => {
      state.indepN = parseInt(e.target.value, 10);
      elements.badgeIndepN.textContent = `n = ${state.indepN}`;
      runIndependenceExperiment();
    });

    elements.btnRunIndepMc.addEventListener('click', () => {
      state.indepSeed = (state.indepSeed + 113) % 100000;
      runIndependenceExperiment();
    });

    window.addEventListener('resize', debounce(() => {
      renderAllCanvases();
    }, 150));
  }

  function isLinearMode(presetId) {
    return presetId === 'cloud_power' || presetId === 'cyber_latency' || presetId === 'galton_heights';
  }

  // =========================================================================
  // DATA GENERATION & ANALYSIS
  // =========================================================================

  function regeneratePresetData() {
    const eng = getEngine();
    const preset = eng.PRESET_DEFINITIONS[state.presetId] || eng.PRESET_DEFINITIONS.cloud_power;
    const isLin = isLinearMode(state.presetId);

    elements.sliderRho.disabled = !isLin;
    elements.badgeRho.textContent = isLin ? `ρ = ${state.rho >= 0 ? '+' : ''}${state.rho.toFixed(2)}` : 'Fixed Structure';
    elements.badgeN.textContent = `n = ${state.n}`;

    state.rawPoints = eng.generateBivariateDataset({
      mode: preset.mode,
      n: state.n,
      targetRho: state.rho,
      meanX: preset.meanX !== undefined ? preset.meanX : 0,
      meanY: preset.meanY !== undefined ? preset.meanY : 0,
      sigmaX: preset.sigmaX !== undefined ? preset.sigmaX : 1.5,
      sigmaY: preset.sigmaY !== undefined ? preset.sigmaY : 1.5,
      noiseLevel: preset.noiseLevel !== undefined ? preset.noiseLevel : 0.15,
      injectOutlier: state.injectOutlier,
      seed: state.seed
    });

    elements.datasetTitle.textContent = preset.title;
    elements.datasetDesc.textContent = preset.description;
    syncTextareaFromPoints();
    runRegressionAnalysis();
  }

  function syncTextareaFromPoints() {
    const preview = state.rawPoints
      .map(p => `${p.x.toFixed(3)}, ${p.y.toFixed(3)}`)
      .join('\n');
    elements.textareaCustomData.value = preview;
    elements.customDataStatus.textContent = `Active table contains ${state.rawPoints.length} (x, y) pairs.`;
    elements.customDataStatus.style.color = '#94a3b8';
  }

  function runRegressionAnalysis() {
    const eng = getEngine();
    state.analysis = eng.analyzeBivariateDataset(state.rawPoints);
    if (!state.analysis || !state.analysis.valid) return;

    if (state.isCustomMode) {
      elements.datasetTitle.textContent = `Custom Interactive Bivariate Dataset (n = ${state.analysis.n})`;
      elements.datasetDesc.textContent = 'Live computation on user-supplied or canvas-clicked (x, y) observations.';
    }

    updateRegressionKPIs();
    renderRegressionTable();
    drawRegressionCanvas();
    drawLossSurfaceCanvas();
  }

  function updateRegressionKPIs() {
    const a = state.analysis;
    const fmtSign = (v, d = 4) => (v >= 0 ? '+' : '') + v.toFixed(d);

    elements.statR.textContent = fmtSign(a.r, 4);
    elements.statSubR.textContent = `R² = ${a.rSquared.toFixed(4)} (${(a.rSquared * 100).toFixed(1)}% var) • θ = ${a.vectorAngleDeg.toFixed(1)}°`;

    elements.statByx.textContent = fmtSign(a.b_yx, 4);
    elements.statSubByx.textContent = `Intercept a = ${a.a_yx.toFixed(3)} (Y on X)`;

    elements.statBxy.textContent = fmtSign(a.b_xy, 4);
    elements.statSubBxy.textContent = `Intercept a' = ${a.a_xy.toFixed(3)} (X on Y)`;

    elements.statGa.textContent = fmtSign(a.geometricMeanSigned, 4);
    elements.statSubGa.textContent = `|r − GA| = ${a.verificationDiff.toExponential(2)} (Exact)`;

    elements.badgeDatasetStatus.textContent = `n = ${a.n} • dCor = ${a.distanceCorrelation.toFixed(3)}`;
    elements.badgeLinesAngle.textContent = `Lines Angle Δθ = ${a.linesAngleDeg.toFixed(2)}°`;

    elements.badgeHessian.textContent = a.hessian.strictlyConvex
      ? `Hessian det = ${formatCompact(a.hessian.det)} > 0`
      : 'Degenerate X';
    elements.lossSurfaceCaption.textContent = `Minimum L(a*, b*) = ${a.sse_yx.toFixed(2)} at (a* = ${a.a_yx.toFixed(3)}, b* = ${a.b_yx.toFixed(4)}). Hessian eigenvalues λ₁=${formatCompact(a.hessian.eig1)}, λ₂=${formatCompact(a.hessian.eig2)} > 0 confirm strict global convexity.`;

    // Geometric Average Verification Callout
    const signStr = a.b_yx >= 0 ? '+1' : '-1';
    elements.gaCalloutTitle.innerHTML = `Geometric Average Verification: r = sgn(b<sub>Y|X</sub>) &middot; &radic;(b<sub>Y|X</sub> &middot; b<sub>X|Y</sub>) &rarr; Difference = ${a.verificationDiff.toExponential(2)}`;
    elements.gaCalloutDesc.innerHTML =
      `Product of regression slopes: <strong>b<sub>Y|X</sub> &middot; b<sub>X|Y</sub></strong> = (${a.b_yx.toFixed(6)}) &times; (${a.b_xy.toFixed(6)}) = <strong>${a.productSlopes.toFixed(8)}</strong> = r². ` +
      `Taking the signed geometric average yields (${signStr}) &times; &radic;(${a.productSlopes.toFixed(8)}) = <strong>${a.geometricMeanSigned.toFixed(8)}</strong>, matching direct Pearson <strong>r = ${a.r.toFixed(8)}</strong> to floating-point machine precision.`;

    // ANOVA Bar
    const pctSsr = Math.max(0, Math.min(100, a.rSquared * 100));
    const pctSse = 100 - pctSsr;
    elements.anovaBarSsr.style.width = `${pctSsr.toFixed(2)}%`;
    elements.anovaBarSse.style.width = `${pctSse.toFixed(2)}%`;
    elements.anovaSummaryTag.textContent = `R² = r² = ${pctSsr.toFixed(2)}% Explained • ${pctSse.toFixed(2)}% Residual`;
    elements.anovaSsrLabel.textContent = `Explained Variance SSR = ${a.ssr_yx.toFixed(2)} (${pctSsr.toFixed(1)}%)`;
    elements.anovaSseLabel.textContent = `Residual SSE = ${a.sse_yx.toFixed(2)} (${pctSse.toFixed(1)}%) | Total SST = ${a.sst_yx.toFixed(2)}`;
  }

  function renderRegressionTable() {
    const a = state.analysis;
    const eqYX = `ŷ = ${a.a_yx.toFixed(4)} ${a.b_yx >= 0 ? '+' : '−'} ${Math.abs(a.b_yx).toFixed(4)} x`;
    const eqXY = `x̂ = ${a.a_xy.toFixed(4)} ${a.b_xy >= 0 ? '+' : '−'} ${Math.abs(a.b_xy).toFixed(4)} y`;
    const invXY = a.invSlope_xy !== null
      ? `y = ${a.invIntercept_xy.toFixed(4)} ${a.invSlope_xy >= 0 ? '+' : '−'} ${Math.abs(a.invSlope_xy).toFixed(4)} x`
      : 'Vertical Line x = x̄ (r = 0)';

    elements.regressionTableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Quantity / Statistic</th>
            <th>Analytical Formula</th>
            <th>Computed Value</th>
            <th>Theoretical Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="color:#f1f5f9; font-family:var(--font-sans); font-weight:600;">Centroids (Means)</td>
            <td>x̄ = (1/n)&Sigma;x<sub>i</sub> , &nbsp; ȳ = (1/n)&Sigma;y<sub>i</sub></td>
            <td style="color:#34d399;">(${a.meanX.toFixed(4)}, ${a.meanY.toFixed(4)})</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Unique guaranteed intersection point of both OLS lines</td>
          </tr>
          <tr>
            <td style="color:#f1f5f9; font-family:var(--font-sans); font-weight:600;">Sample Covariance &amp; Variances</td>
            <td>s<sub>xy</sub> = S<sub>XY</sub>/(n&minus;1), s<sub>x</sub>² = S<sub>XX</sub>/(n&minus;1), s<sub>y</sub>² = S<sub>YY</sub>/(n&minus;1)</td>
            <td>s<sub>xy</sub>=${a.covXY_sample.toFixed(3)}, s<sub>x</sub>=${a.sdX_sample.toFixed(3)}, s<sub>y</sub>=${a.sdY_sample.toFixed(3)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Unnormalized linear co-variation (scale-dependent)</td>
          </tr>
          <tr>
            <td style="color:#38bdf8; font-family:var(--font-sans); font-weight:700;">Regression Line 1 (Y on X)</td>
            <td>b<sub>Y|X</sub> = S<sub>XY</sub>/S<sub>XX</sub>, &nbsp; a<sub>Y|X</sub> = ȳ &minus; b<sub>Y|X</sub>x̄</td>
            <td style="color:#38bdf8;">${eqYX}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Minimizes &Sigma;(y<sub>i</sub> &minus; ŷ<sub>i</sub>)² = ${a.sse_yx.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="color:#f59e0b; font-family:var(--font-sans); font-weight:700;">Regression Line 2 (X on Y)</td>
            <td>b<sub>X|Y</sub> = S<sub>XY</sub>/S<sub>YY</sub>, &nbsp; a<sub>X|Y</sub> = x̄ &minus; b<sub>X|Y</sub>ȳ</td>
            <td style="color:#f59e0b;">${eqXY} &nbsp; [${invXY}]</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Minimizes &Sigma;(x<sub>i</sub> &minus; x̂<sub>i</sub>)² = ${a.sse_xy.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="color:#a855f7; font-family:var(--font-sans); font-weight:700;">Pearson r vs. Geometric Avg</td>
            <td>r = S<sub>XY</sub>/&radic;(S<sub>XX</sub>S<sub>YY</sub>) &equiv; sgn(b)&radic;(b<sub>Y|X</sub>b<sub>X|Y</sub>)</td>
            <td style="color:#a855f7;">r = ${a.r.toFixed(6)} &nbsp;|&nbsp; GA = ${a.geometricMeanSigned.toFixed(6)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Discrepancy |r &minus; GA| = ${a.verificationDiff.toExponential(2)}</td>
          </tr>
          <tr>
            <td style="color:#cbd5e1; font-family:var(--font-sans); font-weight:600;">Linear r vs. Distance Corr dCor</td>
            <td>Pearson r (linear) vs. Székely dCor (general)</td>
            <td>|r| = ${Math.abs(a.r).toFixed(4)} &nbsp;|&nbsp; dCor = ${a.distanceCorrelation.toFixed(4)}</td>
            <td style="font-family:var(--font-sans); font-size:0.8rem;">Detects nonlinear dependence even when r &approx; 0</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // CANVAS HELPERS (HiDPI Crisp Rendering)
  // =========================================================================

  function prepareHiDPICanvas(canvas) {
    if (!canvas.dataset.baseW) {
      canvas.dataset.baseW = String(canvas.getAttribute('width') || 620);
      canvas.dataset.baseH = String(canvas.getAttribute('height') || 360);
    }
    const baseW = Number(canvas.dataset.baseW);
    const baseH = Number(canvas.dataset.baseH);
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || baseW));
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

  // =========================================================================
  // CANVAS 1A: SCATTER + DUAL REGRESSION LINES + RESIDUALS + CENTROID
  // =========================================================================

  function drawRegressionCanvas() {
    const canvas = elements.canvasRegression;
    if (!canvas || !state.analysis) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const a = state.analysis;

    const padLeft = 58, padRight = 24, padTop = 32, padBottom = 42;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Padded world bounds
    const spanX = Math.max(1e-6, a.bounds.maxX - a.bounds.minX);
    const spanY = Math.max(1e-6, a.bounds.maxY - a.bounds.minY);
    const xMin = a.bounds.minX - spanX * 0.14;
    const xMax = a.bounds.maxX + spanX * 0.14;
    const yMin = a.bounds.minY - spanY * 0.16;
    const yMax = a.bounds.maxY + spanY * 0.16;

    const toScreenX = (x) => padLeft + ((x - xMin) / (xMax - xMin)) * chartW;
    const toScreenY = (y) => padTop + chartH - ((y - yMin) / (yMax - yMin)) * chartH;

    state.plotBounds = { padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax };

    // Grid & Axes
    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax);

    // 1. Vertical Residuals (from y_i to yHat_i)
    if (state.showResV) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < a.n; i++) {
        const pt = a.points[i];
        ctx.beginPath();
        ctx.moveTo(toScreenX(pt.x), toScreenY(pt.y));
        ctx.lineTo(toScreenX(pt.x), toScreenY(pt.yHat));
        ctx.stroke();
      }
    }

    // 2. Horizontal Residuals (from x_i to xHat_i)
    if (state.showResH) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < a.n; i++) {
        const pt = a.points[i];
        ctx.beginPath();
        ctx.moveTo(toScreenX(pt.x), toScreenY(pt.y));
        ctx.lineTo(toScreenX(pt.xHat), toScreenY(pt.y));
        ctx.stroke();
      }
    }

    // Clip to plot area before drawing regression lines
    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // 3. Regression Line 1: Y on X (y = a_yx + b_yx * x)
    if (state.showLineYX && !a.degenerateX) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(toScreenX(xMin), toScreenY(a.a_yx + a.b_yx * xMin));
      ctx.lineTo(toScreenX(xMax), toScreenY(a.a_yx + a.b_yx * xMax));
      ctx.stroke();
    }

    // 4. Regression Line 2: X on Y (x = a_xy + b_xy * y)
    if (state.showLineXY && !a.degenerateY) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(toScreenX(a.a_xy + a.b_xy * yMin), toScreenY(yMin));
      ctx.lineTo(toScreenX(a.a_xy + a.b_xy * yMax), toScreenY(yMax));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 5. Data Scatter Points
    for (let i = 0; i < a.n; i++) {
      const pt = a.points[i];
      const sx = toScreenX(pt.x);
      const sy = toScreenY(pt.y);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 6. Centroid Crosshair (x̄, ȳ)
    if (state.showCentroid) {
      const cx = toScreenX(a.meanX);
      const cy = toScreenY(a.meanY);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, cy);
      ctx.lineTo(padLeft + chartW, cy);
      ctx.moveTo(cx, padTop);
      ctx.lineTo(cx, padTop + chartH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px Fira Code, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`(x̄, ȳ) = (${a.meanX.toFixed(1)}, ${a.meanY.toFixed(1)})`, Math.min(cx + 10, padLeft + chartW - 150), Math.max(cy - 10, padTop + 16));
    }

    ctx.restore();

    // Top Legend Overlay
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`— Y|X: b=${a.b_yx.toFixed(3)}`, padLeft + 6, padTop - 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`-- X|Y: b'=${a.b_xy.toFixed(3)}`, padLeft + 150, padTop - 12);
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`r = ${a.r.toFixed(4)}`, padLeft + 305, padTop - 12);
  }

  // =========================================================================
  // CANVAS 1B: OLS LOSS CONTOUR SURFACE L(a, b) AROUND (a*, b*)
  // =========================================================================

  function drawLossSurfaceCanvas() {
    const canvas = elements.canvasLossSurface;
    if (!canvas || !state.analysis) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const a = state.analysis;
    const eng = getEngine();

    const padLeft = 64, padRight = 24, padTop = 32, padBottom = 42;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Parameter window centered on (b*, a*)
    // Horizontal axis = slope b, Vertical axis = intercept a
    const bCenter = a.b_yx;
    const aCenter = a.a_yx;
    const bRadius = Math.max(0.5, Math.abs(bCenter) * 0.75 + 0.8);
    // Keep scale natural for intercept given slope perturbation
    const aRadius = Math.max(1.0, bRadius * Math.max(1.0, Math.abs(a.meanX) + a.sdX_sample));

    const bMin = bCenter - bRadius;
    const bMax = bCenter + bRadius;
    const aMin = aCenter - aRadius;
    const aMax = aCenter + aRadius;

    // Evaluate loss grid (48 x 48)
    const cols = 48;
    const rows = 44;
    const grid = new Float64Array(cols * rows);
    const minLoss = a.sse_yx;
    let maxLoss = minLoss;

    for (let r = 0; r < rows; r++) {
      const aVal = aMax - (r / (rows - 1)) * (aMax - aMin);
      for (let c = 0; c < cols; c++) {
        const bVal = bMin + (c / (cols - 1)) * (bMax - bMin);
        const L = eng.evaluateOlsLoss(a.points, aVal, bVal);
        grid[r * cols + c] = L;
        if (L > maxLoss) maxLoss = L;
      }
    }

    const cellW = chartW / cols;
    const cellH = chartH / rows;
    const logSpan = Math.max(1e-6, Math.log1p(maxLoss - minLoss));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = grid[r * cols + c];
        const norm = Math.log1p(Math.max(0, val - minLoss)) / logSpan; // 0 at minimum, 1 at max
        // Smooth dark-cyan-emerald to violet-amber heatmap
        const hue = 205 - norm * 165; // 205 (blue/cyan) -> 40 (amber)
        const light = 16 + (1 - norm) * 26;
        const sat = 75;
        ctx.fillStyle = `hsl(${hue.toFixed(0)}, ${sat}%, ${light.toFixed(0)}%)`;
        ctx.fillRect(padLeft + c * cellW, padTop + r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Draw Iso-Loss Contours by thresholding normalized log loss bands
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    const levels = [0.15, 0.30, 0.45, 0.62, 0.80];
    for (let lv = 0; lv < levels.length; lv++) {
      const target = levels[lv];
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const n0 = Math.log1p(Math.max(0, grid[r * cols + c] - minLoss)) / logSpan;
          const n1 = Math.log1p(Math.max(0, grid[r * cols + c + 1] - minLoss)) / logSpan;
          const n2 = Math.log1p(Math.max(0, grid[(r + 1) * cols + c] - minLoss)) / logSpan;
          if ((n0 - target) * (n1 - target) < 0 || (n0 - target) * (n2 - target) < 0) {
            ctx.fillStyle = 'rgba(241, 245, 249, 0.35)';
            ctx.fillRect(padLeft + c * cellW, padTop + r * cellH, 2, 2);
          }
        }
      }
    }

    // Border and axis ticks
    drawBoxAndTicks(ctx, padLeft, padTop, chartW, chartH, bMin, bMax, aMin, aMax, 'Slope b', 'Intercept a');

    // Global Minimum Star/Crosshair at (b*, a*)
    const optX = padLeft + ((bCenter - bMin) / (bMax - bMin)) * chartW;
    const optY = padTop + chartH - ((aCenter - aMin) / (aMax - aMin)) * chartH;

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(optX, padTop);
    ctx.lineTo(optX, padTop + chartH);
    ctx.moveTo(padLeft, optY);
    ctx.lineTo(padLeft + chartW, optY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(optX, optY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Fira Code, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Min (b*=${bCenter.toFixed(2)}, a*=${aCenter.toFixed(1)})`, Math.min(optX + 10, padLeft + chartW - 180), Math.max(optY - 10, padTop + 16));

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Global Min L(a*, b*) = ${minLoss.toFixed(2)}`, padLeft + 4, padTop - 12);
  }

  // =========================================================================
  // MODULE 3: INDEPENDENCE => UNCORRELATION MONTE CARLO SIMULATOR
  // =========================================================================

  function runIndependenceExperiment() {
    const eng = getEngine();
    state.indepData = eng.simulateIndependenceExperiment(
      state.indepRegime,
      state.indepN,
      200,
      state.indepSeed
    );

    const d = state.indepData;
    const regimeLabels = {
      independent: 'X ⊥ Y (True Independence)',
      quadratic: 'Y = X² + ε (Uncorrelated, Dependent)',
      circular: 'X² + Y² = 1 (Uncorrelated, Dependent)',
      linear_dep: 'Linear ρ = 0.75 (Correlated & Dependent)'
    };

    elements.badgeIndepRegime.textContent = regimeLabels[d.regime] || d.regime;
    elements.badgeIndepDcor.textContent = `Mean dCor = ${d.dCorMean.toFixed(3)}`;

    if (d.regime === 'independent') {
      elements.indepCalloutTitle.textContent = 'Theorem Verified: X ⊥ Y ⇒ E[XY] = E[X]E[Y] ⇒ Cov(X, Y) = 0';
      elements.indepCalloutDesc.innerHTML =
        `Across 200 independent samples of size n=${d.n}, sample Pearson r averages <strong>${d.rMean.toFixed(4)}</strong> (SD=${d.rSd.toFixed(3)}) and Distance Correlation averages <strong>${d.dCorMean.toFixed(4)}</strong> — both converge toward 0 as n increases.`;
    } else if (d.regime === 'quadratic' || d.regime === 'circular') {
      elements.indepCalloutTitle.textContent = 'Converse Fails: Cov(X, Y) = 0 (r ≈ 0) Does NOT Imply Independence!';
      elements.indepCalloutDesc.innerHTML =
        `Because of symmetry, sample Pearson r centers near <strong>${d.rMean.toFixed(4)}</strong> (blind to the nonlinear geometry!), while Distance Correlation detects strict statistical dependence at <strong>dCor = ${d.dCorMean.toFixed(4)}</strong>.`;
    } else {
      elements.indepCalloutTitle.textContent = 'Dependent Linear Regime (ρ = 0.75): Both r and dCor Reject Independence';
      elements.indepCalloutDesc.innerHTML =
        `Pearson r accurately captures the linear association (mean r = <strong>${d.rMean.toFixed(4)}</strong>), and Distance Correlation confirms dependency (mean dCor = <strong>${d.dCorMean.toFixed(4)}</strong>).`;
    }

    drawIndepScatterCanvas();
    drawIndepSamplingCanvas();
  }

  function drawIndepScatterCanvas() {
    const canvas = elements.canvasIndepScatter;
    if (!canvas || !state.indepData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const eng = getEngine();
    const pts = state.indepData.cloudPoints;
    const cloudAnalysis = eng.analyzeBivariateDataset(pts);

    elements.badgeIndepCloudR.textContent = `Sample r = ${cloudAnalysis.r.toFixed(3)} | dCor = ${cloudAnalysis.distanceCorrelation.toFixed(3)}`;

    const padLeft = 52, padRight = 20, padTop = 28, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    const spanX = Math.max(1e-6, cloudAnalysis.bounds.maxX - cloudAnalysis.bounds.minX);
    const spanY = Math.max(1e-6, cloudAnalysis.bounds.maxY - cloudAnalysis.bounds.minY);
    const xMin = cloudAnalysis.bounds.minX - spanX * 0.1;
    const xMax = cloudAnalysis.bounds.maxX + spanX * 0.1;
    const yMin = cloudAnalysis.bounds.minY - spanY * 0.12;
    const yMax = cloudAnalysis.bounds.maxY + spanY * 0.12;

    const toX = (x) => padLeft + ((x - xMin) / (xMax - xMin)) * chartW;
    const toY = (y) => padTop + chartH - ((y - yMin) / (yMax - yMin)) * chartH;

    drawCartesianGrid(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // Points
    for (let i = 0; i < pts.length; i++) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.beginPath();
      ctx.arc(toX(pts[i].x), toY(pts[i].y), 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Linear OLS Fit (Cyan)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(xMin), toY(cloudAnalysis.a_yx + cloudAnalysis.b_yx * xMin));
    ctx.lineTo(toX(xMax), toY(cloudAnalysis.a_yx + cloudAnalysis.b_yx * xMax));
    ctx.stroke();

    // Binned Empirical Conditional Expectation E[Y|X] (Emerald)
    const numBins = 7;
    const binWidth = (cloudAnalysis.bounds.maxX - cloudAnalysis.bounds.minX) / numBins;
    if (binWidth > 1e-6) {
      const binMeans = [];
      for (let b = 0; b < numBins; b++) {
        const lo = cloudAnalysis.bounds.minX + b * binWidth;
        const hi = lo + binWidth + (b === numBins - 1 ? 1e-6 : 0);
        let sumY = 0, count = 0;
        for (let i = 0; i < pts.length; i++) {
          if (pts[i].x >= lo && pts[i].x < hi) {
            sumY += pts[i].y;
            count++;
          }
        }
        if (count >= 2) {
          binMeans.push({ x: (lo + hi) * 0.5, y: sumY / count });
        }
      }
      if (binMeans.length >= 2) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let k = 0; k < binMeans.length; k++) {
          const sx = toX(binMeans[k].x);
          const sy = toY(binMeans[k].y);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        for (let k = 0; k < binMeans.length; k++) {
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(toX(binMeans[k].x), toY(binMeans[k].y), 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— Linear OLS Fit', padLeft + 6, padTop - 10);
    ctx.fillStyle = '#10b981';
    ctx.fillText('— Empirical E[Y|X]', padLeft + 130, padTop - 10);
  }

  function drawIndepSamplingCanvas() {
    const canvas = elements.canvasIndepSampling;
    if (!canvas || !state.indepData) return;
    const { ctx, w, h } = prepareHiDPICanvas(canvas);
    const d = state.indepData;

    const padLeft = 48, padRight = 20, padTop = 28, padBottom = 38;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // Bin both r (from -1 to 1) and dCor (from 0 to 1) on same [-1, 1] or [0, 1]?
    // Better: plot |r| vs dCor on [0, 1] OR plot signed r on [-1, 1] and dCor on [0, 1]!
    // Plotting on [-1, 1] keeps the signed r centering at 0 clear while dCor sits strictly in [0, 1].
    const numBins = 28;
    const minVal = -1.0;
    const maxVal = 1.0;
    const binsR = new Float64Array(numBins);
    const binsD = new Float64Array(numBins);

    for (let i = 0; i < d.trials; i++) {
      const idxR = Math.max(0, Math.min(numBins - 1, Math.floor(((d.rValues[i] - minVal) / (maxVal - minVal)) * numBins)));
      const idxD = Math.max(0, Math.min(numBins - 1, Math.floor(((d.dCorValues[i] - minVal) / (maxVal - minVal)) * numBins)));
      binsR[idxR]++;
      binsD[idxD]++;
    }

    const maxCount = Math.max(1, ...binsR, ...binsD);
    const barW = chartW / numBins;

    // Axes lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const y = padTop + (g / 4) * chartH;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();
    }

    // Zero vertical reference line
    const xZero = padLeft + chartW * 0.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xZero, padTop);
    ctx.lineTo(xZero, padTop + chartH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Pearson r bars (Cyan)
    for (let b = 0; b < numBins; b++) {
      if (binsR[b] > 0) {
        const bh = (binsR[b] / maxCount) * (chartH * 0.92);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.fillRect(padLeft + b * barW + 1, padTop + chartH - bh, barW - 2, bh);
        ctx.strokeRect(padLeft + b * barW + 1, padTop + chartH - bh, barW - 2, bh);
      }
      if (binsD[b] > 0) {
        const bh = (binsD[b] / maxCount) * (chartH * 0.92);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.50)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.fillRect(padLeft + b * barW + 2, padTop + chartH - bh, barW - 4, bh);
        ctx.strokeRect(padLeft + b * barW + 2, padTop + chartH - bh, barW - 4, bh);
      }
    }

    // X-axis ticks [-1, -0.5, 0, +0.5, +1]
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Fira Code, monospace';
    ctx.textAlign = 'center';
    [-1, -0.5, 0, 0.5, 1].forEach(val => {
      const tx = padLeft + ((val - minVal) / (maxVal - minVal)) * chartW;
      ctx.fillText(val.toFixed(1), tx, padTop + chartH + 16);
    });

    ctx.fillStyle = '#64748b';
    ctx.font = '10px Inter, sans-serif';
    ctx.fillText('Statistic Value (r ∈ [-1, 1], dCor ∈ [0, 1])', padLeft + chartW * 0.5, padTop + chartH + 30);

    // Legend
    ctx.textAlign = 'left';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`■ Sample Pearson r (μ=${d.rMean.toFixed(3)})`, padLeft + 6, padTop - 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`■ Distance Corr dCor (μ=${d.dCorMean.toFixed(3)})`, padLeft + 220, padTop - 10);
  }

  // =========================================================================
  // SHARED CANVAS GRID RENDERERS
  // =========================================================================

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

      // Vertical grid line
      ctx.beginPath();
      ctx.moveTo(sx, padTop);
      ctx.lineTo(sx, padTop + chartH);
      ctx.stroke();

      // Horizontal grid line
      ctx.beginPath();
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(padLeft + chartW, sy);
      ctx.stroke();

      // Labels
      const vx = xMin + frac * (xMax - xMin);
      const vy = yMin + frac * (yMax - yMin);
      ctx.textAlign = 'center';
      ctx.fillText(formatAxisNum(vx), sx, padTop + chartH + 16);
      ctx.textAlign = 'right';
      ctx.fillText(formatAxisNum(vy), padLeft - 8, sy + 3);
    }

    // Box outline
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(padLeft, padTop, chartW, chartH);
  }

  function drawBoxAndTicks(ctx, padLeft, padTop, chartW, chartH, xMin, xMax, yMin, yMax, xTitle, yTitle) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(padLeft, padTop, chartW, chartH);

    const ticks = 4;
    ctx.font = '10px Fira Code, monospace';
    ctx.fillStyle = '#94a3b8';

    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const sx = padLeft + frac * chartW;
      const sy = padTop + (1 - frac) * chartH;
      ctx.textAlign = 'center';
      ctx.fillText(formatAxisNum(xMin + frac * (xMax - xMin)), sx, padTop + chartH + 15);
      ctx.textAlign = 'right';
      ctx.fillText(formatAxisNum(yMin + frac * (yMax - yMin)), padLeft - 6, sy + 3);
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(xTitle, padLeft + chartW * 0.5, padTop + chartH + 31);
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
    drawRegressionCanvas();
    drawLossSurfaceCanvas();
    drawIndepScatterCanvas();
    drawIndepSamplingCanvas();
  }

  // =========================================================================
  // REPORT MARKDOWN LOADER & KATEX RENDERER
  // =========================================================================

  function loadReportMarkdown() {
    fetch('Homework8_Report.md')
      .then(res => {
        if (!res.ok) throw new Error('Could not load Homework8_Report.md');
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
    regeneratePresetData();
    runIndependenceExperiment();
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
