"""
Numerical experiments and publication-quality figures for the monograph:
"Online Algorithms for Statistical Estimation and Streaming Computation"
"""

import json
import math
import os
import time
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import LogLocator

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
FIG_DIR = os.path.join(OUT_DIR, "figures")
os.makedirs(FIG_DIR, exist_ok=True)

# Clean academic publication styling (readable in color & grayscale print)
plt.rcParams.update({
    "font.family": "serif",
    "font.size": 8.5,
    "axes.titlesize": 9.5,
    "axes.titleweight": "bold",
    "axes.labelsize": 8.5,
    "xtick.labelsize": 7.8,
    "ytick.labelsize": 7.8,
    "legend.fontsize": 7.4,
    "axes.grid": True,
    "grid.alpha": 0.3,
    "grid.linestyle": "--",
    "axes.spines.top": False,
    "axes.spines.right": False,
    "figure.dpi": 300,
    "savefig.dpi": 300,
    "savefig.bbox": "tight",
    "savefig.pad_inches": 0.05,
})

C_NAVY = "#1b365d"
C_BLUE = "#2b6cb0"
C_RED = "#c53030"
C_GREEN = "#2f855a"
C_AMBER = "#b7791f"
C_PURPLE = "#6b46c1"
C_SLATE = "#4a5568"


# =============================================================================
# Core Algorithm Implementations (Scalar loops for exact error measurement)
# =============================================================================

def naive_sum_f64(arr):
    s = 0.0
    for x in arr:
        s += float(x)
    return s


def kahan_sum_f64(arr):
    s = 0.0
    c = 0.0
    for x in arr:
        y = float(x) - c
        t = s + y
        c = (t - s) - y
        s = t
    return s


def neumaier_sum_f64(arr):
    s = 0.0
    c = 0.0
    for x in arr:
        xv = float(x)
        t = s + xv
        if abs(s) >= abs(xv):
            c += (s - t) + xv
        else:
            c += (xv - t) + s
        s = t
    return s + c


def pairwise_sum_f64(arr, threshold=64):
    n = len(arr)
    if n <= threshold:
        s = 0.0
        for x in arr:
            s += float(x)
        return s
    mid = n // 2
    return pairwise_sum_f64(arr[:mid], threshold) + pairwise_sum_f64(arr[mid:], threshold)


def variance_naive_one_pass(arr):
    n = len(arr)
    s = 0.0
    sq = 0.0
    for x in arr:
        s += x
        sq += x * x
    return (sq - (s * s) / n) / (n - 1)


def variance_shifted_one_pass(arr):
    n = len(arr)
    k = arr[0]
    s = 0.0
    sq = 0.0
    for x in arr:
        d = x - k
        s += d
        sq += d * d
    return (sq - (s * s) / n) / (n - 1)


def variance_two_pass(arr):
    n = len(arr)
    s = 0.0
    for x in arr:
        s += x
    mean = s / n
    m2 = 0.0
    for x in arr:
        d = x - mean
        m2 += d * d
    return m2 / (n - 1)


def variance_welford(arr):
    n = 0
    mean = 0.0
    m2 = 0.0
    for x in arr:
        n += 1
        delta = x - mean
        mean += delta / n
        delta2 = x - mean
        m2 += delta * delta2
    return m2 / (n - 1)


def chan_combine(stats_a, stats_b):
    na, ma, m2a = stats_a
    nb, mb, m2b = stats_b
    n = na + nb
    delta = mb - ma
    mean = ma + delta * (nb / n)
    m2 = m2a + m2b + delta * delta * (na * nb / n)
    return (n, mean, m2)


def variance_chan_tree(arr, block=128):
    n = len(arr)
    if n <= block:
        c = 0
        mean = 0.0
        m2 = 0.0
        for x in arr:
            c += 1
            delta = x - mean
            mean += delta / c
            m2 += delta * (x - mean)
        return (c, mean, m2)
    mid = n // 2
    return chan_combine(variance_chan_tree(arr[:mid], block), variance_chan_tree(arr[mid:], block))


def variance_welford_f32(arr):
    n = np.int32(0)
    mean = np.float32(0.0)
    m2 = np.float32(0.0)
    for x in arr:
        n += np.int32(1)
        delta = x - mean
        mean = np.float32(mean + delta / np.float32(n))
        delta2 = x - mean
        m2 = np.float32(m2 + delta * delta2)
    return float(m2 / np.float32(n - 1))


def variance_naive_f32(arr):
    n = np.float32(len(arr))
    s = np.float32(0.0)
    sq = np.float32(0.0)
    for x in arr:
        s = np.float32(s + x)
        sq = np.float32(sq + x * x)
    return float((sq - (s * s) / n) / np.float32(n - 1.0))


# =============================================================================
# Experiment 1: Summation Drift (Figure 1)
# =============================================================================

def run_fig1_summation_drift():
    rng = np.random.default_rng(42)
    # Construct sequence with known exact sum using math.fsum as ground truth
    n_points = [100, 300, 1000, 3000, 10000, 30000, 100000, 300000]
    base_max = max(n_points)
    # Mix a few large values with many small positive values (classic summation stress)
    raw = rng.uniform(0.0, 1.0, size=base_max).astype(np.float64)
    # Add alternating huge spikes early so Kahan vs Naive vs Neumaier separates clearly
    raw[0] = 1e8
    raw[1] = 1.0
    raw[2] = -1e8
    # Keep steady positive tail; exact sum computed via math.fsum (exact rounded sum)
    rel_naive, rel_pair, rel_kahan, rel_neum = [], [], [], []
    # Also test plain uniform[0,1] without huge spike for realistic drift growth
    raw_u = rng.uniform(1.0, 2.0, size=base_max)
    u_naive, u_pair, u_kahan, u_neum = [], [], [], []

    for n in n_points:
        sub_u = raw_u[:n]
        exact_u = math.fsum(sub_u)
        u_naive.append(max(1e-17, abs(naive_sum_f64(sub_u) - exact_u) / abs(exact_u)))
        u_pair.append(max(1e-17, abs(pairwise_sum_f64(sub_u) - exact_u) / abs(exact_u)))
        u_kahan.append(max(1e-17, abs(kahan_sum_f64(sub_u) - exact_u) / abs(exact_u)))
        u_neum.append(max(1e-17, abs(neumaier_sum_f64(sub_u) - exact_u) / abs(exact_u)))

    # Specific ill-conditioned Neumaier vs Kahan example: [1, 1e16, 1, -1e16] + small noise
    ill_seq = [1.0, 1e16, 1.0, -1e16]
    ill_results = {
        "exact": math.fsum(ill_seq),
        "naive": naive_sum_f64(ill_seq),
        "kahan": kahan_sum_f64(ill_seq),
        "neumaier": neumaier_sum_f64(ill_seq),
    }

    # Plot Figure 1: Dual panel (left: uniform summation drift vs n; right: ill-conditioned spike bar)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.0, 2.75), gridspec_kw={"width_ratios": [1.55, 1.0]})
    ax1.loglog(n_points, u_naive, "o-", color=C_RED, lw=1.6, ms=4, label="Naive Loop")
    ax1.loglog(n_points, u_pair, "s--", color=C_AMBER, lw=1.5, ms=4, label="Pairwise Tree")
    ax1.loglog(n_points, u_kahan, "^-", color=C_BLUE, lw=1.5, ms=4, label="Kahan (1965)")
    ax1.loglog(n_points, u_neum, "d:", color=C_GREEN, lw=1.6, ms=4, label="Neumaier (1974)")
    ax1.axhline(np.finfo(np.float64).eps, color=C_SLATE, ls=":", lw=1.0, label=r"$\epsilon_{\mathrm{mach}} \approx 2.2\times 10^{-16}$")
    ax1.set_xlabel("Stream Length $n$")
    ax1.set_ylabel("Relative Summation Error")
    ax1.set_title("(a) Drift Accumulation on Uniform $[1, 2]$")
    ax1.set_ylim(5e-18, 1e-11)
    ax1.legend(loc="upper left", frameon=True, framealpha=0.9)

    labels = ["Exact\n(fsum)", "Naive", "Kahan\n(1965)", "Neumaier\n(1974)"]
    vals = [ill_results["exact"], ill_results["naive"], ill_results["kahan"], ill_results["neumaier"]]
    colors = [C_NAVY, C_RED, C_BLUE, C_GREEN]
    bars = ax2.bar(labels, vals, color=colors, width=0.58, edgecolor="black", linewidth=0.5)
    for b, v in zip(bars, vals):
        ax2.text(b.get_x() + b.get_width() / 2, v + 0.08, f"{v:.1f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold")
    ax2.set_ylim(0, 2.55)
    ax2.set_ylabel("Computed Sum")
    ax2.set_title(r"(b) $[1, 10^{16}, 1, -10^{16}]$ Stress Test")

    fig.tight_layout(pad=1.1)
    fig.savefig(os.path.join(FIG_DIR, "fig1_summation_drift.pdf"))
    plt.close(fig)

    return {
        "n_points": n_points,
        "uniform_rel_err": {
            "naive": u_naive,
            "pairwise": u_pair,
            "kahan": u_kahan,
            "neumaier": u_neum,
        },
        "ill_conditioned": ill_results,
    }


# =============================================================================
# Experiment 2: Catastrophic Cancellation Benchmark (Figure 2 & Table 1)
# =============================================================================

def run_fig2_cancellation():
    rng = np.random.default_rng(123)
    n = 10000
    base = rng.normal(0.0, 1.0, size=n)
    # Exact ground truth variance computed on zero-offset data with fsum
    exact_mean_0 = math.fsum(base) / n
    exact_var = math.fsum((x - exact_mean_0) ** 2 for x in base) / (n - 1)

    exps = list(range(0, 10))  # C = 10^0 .. 10^9
    offsets = [10.0 ** e for e in exps]

    res = {
        "offsets": offsets,
        "exact_var": exact_var,
        "naive_rel": [],
        "naive_raw": [],
        "shifted_rel": [],
        "two_pass_rel": [],
        "welford_rel": [],
        "chan_rel": [],
        "f32_naive_rel": [],
        "f32_welford_rel": [],
    }

    for c in offsets:
        arr = base + c
        # Exact centered variance in double precision (using shifted exact ref)
        vn = variance_naive_one_pass(arr)
        vs = variance_shifted_one_pass(arr)
        v2 = variance_two_pass(arr)
        vw = variance_welford(arr)
        vc = variance_chan_tree(arr)[2] / (n - 1)

        res["naive_raw"].append(vn)
        res["naive_rel"].append(max(1e-16, abs(vn - exact_var) / exact_var))
        res["shifted_rel"].append(max(1e-16, abs(vs - exact_var) / exact_var))
        res["two_pass_rel"].append(max(1e-16, abs(v2 - exact_var) / exact_var))
        res["welford_rel"].append(max(1e-16, abs(vw - exact_var) / exact_var))
        res["chan_rel"].append(max(1e-16, abs(vc - exact_var) / exact_var))

    # Float32 comparison on smaller offsets (10^0 .. 10^6)
    f32_offsets = [10.0 ** e for e in range(0, 7)]
    for c in f32_offsets:
        arr32 = (base[:2000] + c).astype(np.float32)
        v32n = variance_naive_f32(arr32)
        v32w = variance_welford_f32(arr32)
        ref32 = float(np.var(base[:2000], ddof=1))
        res["f32_naive_rel"].append(max(1e-8, abs(v32n - ref32) / ref32))
        res["f32_welford_rel"].append(max(1e-8, abs(v32w - ref32) / ref32))
    res["f32_offsets"] = f32_offsets

    # Plot Figure 2
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.0, 2.8))
    ax1.loglog(offsets, res["naive_rel"], "o-", color=C_RED, lw=1.7, ms=4.2, label="Naive One-Pass")
    ax1.loglog(offsets, res["two_pass_rel"], "s--", color=C_AMBER, lw=1.4, ms=3.8, label="Two-Pass")
    ax1.loglog(offsets, res["shifted_rel"], "v:", color=C_PURPLE, lw=1.4, ms=3.8, label="Shifted One-Pass")
    ax1.loglog(offsets, res["welford_rel"], "^-", color=C_BLUE, lw=1.6, ms=4.0, label="Welford (1962)")
    ax1.loglog(offsets, res["chan_rel"], "d--", color=C_GREEN, lw=1.4, ms=3.6, label="Chan Tree Merge")
    ax1.axhline(1.0, color="black", ls="-.", lw=0.9, label="100% Error (Breakdown)")
    ax1.set_xlabel(r"Mean Offset $C$ ($\sigma = 1$, $n = 10{,}000$)")
    ax1.set_ylabel("Relative Variance Error")
    ax1.set_title("(a) IEEE 754 Double Precision (float64)")
    ax1.set_ylim(1e-16, 1e4)
    ax1.legend(loc="upper left", frameon=True, framealpha=0.92, ncol=1, fontsize=6.6)

    ax2.loglog(f32_offsets, res["f32_naive_rel"], "o-", color=C_RED, lw=1.7, ms=4.2, label="Naive (float32)")
    ax2.loglog(f32_offsets, res["f32_welford_rel"], "^-", color=C_BLUE, lw=1.7, ms=4.2, label="Welford (float32)")
    ax2.axhline(1.0, color="black", ls="-.", lw=0.9, label="100% Error")
    ax2.set_xlabel(r"Mean Offset $C$ ($\sigma = 1$, $n = 2{,}000$)")
    ax2.set_ylabel("Relative Variance Error")
    ax2.set_title("(b) IEEE 754 Single Precision (float32)")
    ax2.set_ylim(1e-8, 1e4)
    ax2.legend(loc="upper left", frameon=True, framealpha=0.92)

    fig.tight_layout(pad=1.1)
    fig.savefig(os.path.join(FIG_DIR, "fig2_cancellation_benchmark.pdf"))
    plt.close(fig)

    return res


# =============================================================================
# Experiment 3: Online Higher-Order Moments (Pebay) & Covariance (Figure 3)
# =============================================================================

def run_fig3_higher_moments():
    rng = np.random.default_rng(77)
    n = 4000
    # Stream 1: Exponential(1) (skewness = 2, excess kurtosis = 6)
    xs = rng.exponential(scale=1.0, size=n)
    # Stream 2: Bivariate correlated (rho = 0.72)
    z1 = rng.normal(0.0, 1.0, size=n)
    z2 = rng.normal(0.0, 1.0, size=n)
    bx = z1
    by = 0.72 * z1 + math.sqrt(1 - 0.72 ** 2) * z2

    mean = 0.0
    m2 = m3 = m4 = 0.0
    skew_hist = np.zeros(n)
    kurt_hist = np.zeros(n)

    mx = my = cxy = m2x = m2y = 0.0
    corr_hist = np.zeros(n)

    for k in range(1, n + 1):
        # Pebay (2008) exact central moment updates
        x = xs[k - 1]
        delta = x - mean
        delta_n = delta / k
        delta_n2 = delta_n * delta_n
        term1 = delta * delta_n * (k - 1)
        mean += delta_n
        m4 += term1 * delta_n2 * (k * k - 3 * k + 3) + 6 * delta_n2 * m2 - 4 * delta_n * m3
        m3 += term1 * delta_n * (k - 2) - 3 * delta_n * m2
        m2 += term1
        if k >= 4 and m2 > 0:
            skew_hist[k - 1] = math.sqrt(k) * m3 / (m2 ** 1.5)
            kurt_hist[k - 1] = (k * m4) / (m2 * m2) - 3.0

        # Online covariance & correlation
        vx, vy = bx[k - 1], by[k - 1]
        dx = vx - mx
        mx += dx / k
        dy = vy - my
        my += dy / k
        cxy += dx * (vy - my)
        m2x += dx * (vx - mx)
        m2y += dy * (vy - my)
        if k >= 3 and m2x > 0 and m2y > 0:
            corr_hist[k - 1] = cxy / math.sqrt(m2x * m2y)

    idx = np.arange(30, n + 1)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.0, 2.7))
    ax1.plot(idx, skew_hist[29:], color=C_BLUE, lw=1.4, label=r"Online Skewness $g_1$ (Exp $\to 2$)")
    ax1.axhline(2.0, color=C_BLUE, ls="--", lw=1.0)
    ax1.plot(idx, kurt_hist[29:], color=C_RED, lw=1.4, label=r"Online Ex. Kurtosis $g_2$ (Exp $\to 6$)")
    ax1.axhline(6.0, color=C_RED, ls="--", lw=1.0)
    ax1.set_xscale("log")
    ax1.set_xlabel("Observations Processed ($k$)")
    ax1.set_ylabel("Moment Estimate")
    ax1.set_title("(a) Pébay Moments (Exp(1))")
    ax1.set_ylim(0, 8.2)
    ax1.legend(loc="upper left", frameon=True, framealpha=0.9)

    ax2.plot(idx, corr_hist[29:], color=C_GREEN, lw=1.4, label=r"Online Pearson $r_k$")
    ax2.axhline(0.72, color=C_NAVY, ls="--", lw=1.1, label=r"True $\rho = 0.72$")
    se = (1 - 0.72 ** 2) / np.sqrt(idx)
    ax2.fill_between(idx, 0.72 - 2 * se, 0.72 + 2 * se, color=C_GREEN, alpha=0.14, label=r"$\pm 2\,\mathrm{SE}$ Asymptotic Band")
    ax2.set_xscale("log")
    ax2.set_xlabel("Observations Processed ($k$)")
    ax2.set_ylabel("Correlation Estimate")
    ax2.set_title("(b) Online Pearson Correlation")
    ax2.set_ylim(0.35, 1.02)
    ax2.legend(loc="lower right", frameon=True, framealpha=0.9)

    fig.tight_layout(pad=1.2, w_pad=2.2)
    fig.savefig(os.path.join(FIG_DIR, "fig3_higher_moments_cov.pdf"))
    plt.close(fig)

    return {
        "final_skew": float(skew_hist[-1]),
        "final_excess_kurt": float(kurt_hist[-1]),
        "final_corr": float(corr_hist[-1]),
    }


# =============================================================================
# Experiment 4: Reservoir Sampling & P^2 Streaming Quantiles (Figure 4)
# =============================================================================

class P2Quantile:
    """Jain & Chlamtac (1985) P^2 algorithm for O(1)-space quantile estimation."""
    def __init__(self, p):
        self.p = p
        self.init = []
        self.q = None
        self.n = None
        self.np_ = None
        self.dn = [0.0, p / 2.0, p, (1.0 + p) / 2.0, 1.0]

    def update(self, x):
        if self.q is None:
            self.init.append(x)
            if len(self.init) == 5:
                self.init.sort()
                self.q = list(self.init)
                self.n = [1, 2, 3, 4, 5]
                self.np_ = [1.0, 1.0 + 2 * self.p, 1.0 + 4 * self.p, 3.0 + 2 * self.p, 5.0]
            return
        if x < self.q[0]:
            self.q[0] = x
            k = 0
        elif x < self.q[1]:
            k = 0
        elif x < self.q[2]:
            k = 1
        elif x < self.q[3]:
            k = 2
        elif x <= self.q[4]:
            k = 3
        else:
            self.q[4] = x
            k = 3
        for i in range(k + 1, 5):
            self.n[i] += 1
        for i in range(5):
            self.np_[i] += self.dn[i]
        for i in range(1, 4):
            d = self.np_[i] - self.n[i]
            if (d >= 1 and self.n[i + 1] - self.n[i] > 1) or (d <= -1 and self.n[i - 1] - self.n[i] < -1):
                ds = 1 if d >= 0 else -1
                q_new = self._parabolic(i, ds)
                if self.q[i - 1] < q_new < self.q[i + 1]:
                    self.q[i] = q_new
                else:
                    self.q[i] = self._linear(i, ds)
                self.n[i] += ds

    def _parabolic(self, i, d):
        qi, qim, qip = self.q[i], self.q[i - 1], self.q[i + 1]
        ni, nim, nip = self.n[i], self.n[i - 1], self.n[i + 1]
        return qi + (d / (nip - nim)) * (
            (ni - nim + d) * (qip - qi) / (nip - ni)
            + (nip - ni - d) * (qi - qim) / (ni - nim)
        )

    def _linear(self, i, d):
        return self.q[i] + d * (self.q[i + d] - self.q[i]) / (self.n[i + d] - self.n[i])

    @property
    def estimate(self):
        if self.q is None:
            return float(np.quantile(self.init, self.p))
        return self.q[2]


def run_fig4_reservoir_p2():
    rng = np.random.default_rng(2026)
    # Part (a): Reservoir Sampling Algorithm R inclusion frequency across 5000 trials
    stream_len = 25
    k_res = 5
    trials = 5000
    counts = np.zeros(stream_len, dtype=int)
    for _ in range(trials):
        reservoir = list(range(k_res))
        for i in range(k_res, stream_len):
            j = int(rng.integers(0, i + 1))
            if j < k_res:
                reservoir[j] = i
        for item in reservoir:
            counts[item] += 1
    probs = counts / trials
    theo_p = k_res / stream_len

    # Part (b): P^2 streaming median & p95 vs exact sorted quantiles on LogNormal stream
    n_stream = 5000
    stream = rng.lognormal(mean=1.5, sigma=0.65, size=n_stream)
    p50 = P2Quantile(0.50)
    p95 = P2Quantile(0.95)
    checkpoints = [50, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 4000, 5000]
    est_50, exact_50, est_95, exact_95 = [], [], [], []
    cp_set = set(checkpoints)
    for idx, x in enumerate(stream, 1):
        p50.update(float(x))
        p95.update(float(x))
        if idx in cp_set:
            est_50.append(p50.estimate)
            exact_50.append(float(np.quantile(stream[:idx], 0.50)))
            est_95.append(p95.estimate)
            exact_95.append(float(np.quantile(stream[:idx], 0.95)))

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.0, 2.7))
    ax1.bar(np.arange(stream_len), probs, color=C_BLUE, alpha=0.82, edgecolor="black", linewidth=0.35, label="Empirical Inclusion")
    ax1.axhline(theo_p, color=C_RED, ls="--", lw=1.4, label=f"Exact $k/n = {theo_p:.2f}$")
    se_res = math.sqrt(theo_p * (1 - theo_p) / trials)
    ax1.axhspan(theo_p - 2 * se_res, theo_p + 2 * se_res, color=C_RED, alpha=0.12, label=r"$\pm 2\,\mathrm{SE}$ Band")
    ax1.set_xlabel("Stream Item Index ($i$)")
    ax1.set_ylabel("Inclusion Probability")
    ax1.set_title("(a) Reservoir Sampling (5,000 Trials)")
    ax1.set_ylim(0, 0.28)
    ax1.legend(loc="lower right", frameon=True, framealpha=0.9)

    ax2.plot(checkpoints, est_50, "o-", color=C_BLUE, lw=1.5, ms=3.8, label=r"$P^2$ Median ($O(1)$ space)")
    ax2.plot(checkpoints, exact_50, "--", color=C_NAVY, lw=1.2, label="Exact Median")
    ax2.plot(checkpoints, est_95, "s-", color=C_AMBER, lw=1.5, ms=3.8, label=r"$P^2$ 95th Pct ($O(1)$ space)")
    ax2.plot(checkpoints, exact_95, "--", color=C_RED, lw=1.2, label="Exact 95th Pct")
    ax2.set_xscale("log")
    ax2.set_xlabel("Stream Length ($n$)")
    ax2.set_ylabel("Quantile Value")
    ax2.set_title(r"(b) $P^2$ vs. Exact (LogNormal)")
    ax2.legend(loc="center right", frameon=True, framealpha=0.9, fontsize=6.6)

    fig.tight_layout(pad=1.2, w_pad=2.2)
    fig.savefig(os.path.join(FIG_DIR, "fig4_reservoir_p2.pdf"))
    plt.close(fig)

    return {
        "reservoir_min_p": float(probs.min()),
        "reservoir_max_p": float(probs.max()),
        "p50_final_est": est_50[-1],
        "p50_final_exact": exact_50[-1],
        "p95_final_est": est_95[-1],
        "p95_final_exact": exact_95[-1],
    }


# =============================================================================
# Experiment 5: Throughput & Memory Footprint (Figure 5 & Table 2)
# =============================================================================

def run_fig5_throughput_memory():
    rng = np.random.default_rng(999)
    sizes = [10000, 50000, 100000, 500000]
    arr_max = rng.normal(100.0, 15.0, size=max(sizes)).tolist()

    timings = {k: [] for k in ["naive", "two_pass", "welford", "kahan_welford", "chan_tree"]}
    for n in sizes:
        sub = arr_max[:n]

        t0 = time.perf_counter()
        variance_naive_one_pass(sub)
        timings["naive"].append((time.perf_counter() - t0) * 1000)

        t0 = time.perf_counter()
        variance_two_pass(sub)
        timings["two_pass"].append((time.perf_counter() - t0) * 1000)

        t0 = time.perf_counter()
        variance_welford(sub)
        timings["welford"].append((time.perf_counter() - t0) * 1000)

        # Kahan-compensated Welford (for mean accumulation)
        t0 = time.perf_counter()
        mean = 0.0
        c_m = 0.0
        m2 = 0.0
        c_v = 0.0
        for i, x in enumerate(sub, 1):
            d = x - mean
            y = (d / i) - c_m
            t = mean + y
            c_m = (t - mean) - y
            mean = t
            yv = d * (x - mean) - c_v
            tv = m2 + yv
            c_v = (tv - m2) - yv
            m2 = tv
        timings["kahan_welford"].append((time.perf_counter() - t0) * 1000)

        t0 = time.perf_counter()
        variance_chan_tree(sub, block=256)
        timings["chan_tree"].append((time.perf_counter() - t0) * 1000)

    # Plot Figure 5: Left = runtime vs n; Right = theoretical auxiliary memory bytes (float64)
    mem_n = np.array([1e2, 1e3, 1e4, 1e5, 1e6, 1e7])
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.0, 2.7))

    ax1.loglog(sizes, timings["naive"], "o-", color=C_RED, lw=1.5, ms=4, label="Naive One-Pass")
    ax1.loglog(sizes, timings["two_pass"], "s--", color=C_AMBER, lw=1.5, ms=4, label="Two-Pass")
    ax1.loglog(sizes, timings["welford"], "^-", color=C_BLUE, lw=1.6, ms=4, label="Welford (3-Line)")
    ax1.loglog(sizes, timings["chan_tree"], "d:", color=C_GREEN, lw=1.5, ms=4, label="Chan Tree (blk=256)")
    ax1.loglog(sizes, timings["kahan_welford"], "v-.", color=C_PURPLE, lw=1.4, ms=3.8, label="Compensated Welford")
    ax1.set_xlabel("Stream Length $n$")
    ax1.set_ylabel("Wall-Clock Runtime (ms)")
    ax1.set_title("(a) Python Scalar Execution Time")
    ax1.legend(loc="upper left", frameon=True, framealpha=0.9, fontsize=6.6)

    ax2.loglog(mem_n, mem_n * 8.0, "o-", color=C_RED, lw=1.6, ms=3.8, label=r"Two-Pass (buffered) / Exact Sort $O(n)$")
    ax2.loglog(mem_n, np.full_like(mem_n, 24.0), "^-", color=C_BLUE, lw=1.6, ms=3.8, label=r"Welford $(n,\bar{x},M_2)$: 24 B")
    ax2.loglog(mem_n, np.full_like(mem_n, 120.0), "s--", color=C_GREEN, lw=1.5, ms=3.8, label=r"$P^2$ Quantile (5 markers): $\sim$120 B")
    ax2.loglog(mem_n, 24.0 * np.log2(mem_n / 256.0 + 2), "d:", color=C_AMBER, lw=1.5, ms=3.8, label=r"Chan Stack $O(\log n)$")
    ax2.set_xlabel("Stream Length $n$")
    ax2.set_ylabel("Auxiliary State Memory (Bytes)")
    ax2.set_title("(b) Asymptotic Auxiliary Memory Scaling")
    ax2.set_ylim(10, 2e8)
    ax2.legend(loc="upper left", frameon=True, framealpha=0.9, fontsize=6.6)

    fig.tight_layout(pad=1.1)
    fig.savefig(os.path.join(FIG_DIR, "fig5_throughput_memory.pdf"))
    plt.close(fig)

    return {"sizes": sizes, "timings_ms": timings}


# =============================================================================
# Experiment 6: Streaming Anomaly Detection Case Study (Figure 6)
# =============================================================================

def run_fig6_anomaly_detection():
    rng = np.random.default_rng(31415)
    t_len = 600
    # Baseline normal packet-rate / risk score stream with mild drift + injected DDoS/intrusion burst
    signal = rng.normal(50.0, 6.0, size=t_len)
    # Slow regime shift at t=300
    signal[300:] += 12.0
    # Sharp anomaly bursts at t=180..188 and t=450..460
    signal[180:189] += rng.uniform(26.0, 38.0, size=9)
    signal[450:461] += rng.uniform(30.0, 42.0, size=11)

    # Compare Global Welford z-score vs EWMA (alpha=0.05) adaptive z-score
    mean_w = 0.0
    m2_w = 0.0
    z_welford = np.zeros(t_len)

    alpha = 0.05
    ewma_m = signal[0]
    ewma_v = 36.0
    z_ewma = np.zeros(t_len)

    for i in range(t_len):
        x = signal[i]
        # Evaluate score using state strictly BEFORE updating (true causal streaming detector)
        if i >= 20:
            sd_w = math.sqrt(m2_w / (i - 1)) if m2_w > 0 else 1.0
            z_welford[i] = (x - mean_w) / sd_w
            sd_e = math.sqrt(ewma_v) if ewma_v > 0 else 1.0
            z_ewma[i] = (x - ewma_m) / sd_e

        # Welford update
        delta = x - mean_w
        mean_w += delta / (i + 1)
        m2_w += delta * (x - mean_w)

        # EWMA update (freeze when extreme spike to avoid poisoning baseline, standard robust SOC practice)
        if i < 20 or abs(z_ewma[i]) < 3.5:
            diff = x - ewma_m
            incr = alpha * diff
            ewma_m += incr
            ewma_v = (1.0 - alpha) * (ewma_v + diff * incr)

    t = np.arange(t_len)
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(7.0, 3.35), sharex=True)
    ax1.plot(t, signal, color=C_SLATE, lw=0.85, alpha=0.85, label=r"Stream $x_t$")
    ax1.axvspan(180, 189, color=C_RED, alpha=0.18, label="Injected Bursts")
    ax1.axvspan(450, 461, color=C_RED, alpha=0.18)
    ax1.axvline(300, color=C_AMBER, ls="--", lw=1.1, label="Regime Shift (+12)")
    ax1.set_ylabel("Event Metric $x_t$")
    ax1.set_title("(a) Simulated Telemetry Stream with Regime Shift and Intrusion Bursts")
    ax1.set_ylim(25, 122)
    ax1.legend(loc="upper left", frameon=True, framealpha=0.92, ncol=3, fontsize=6.8)

    ax2.plot(t[20:], z_welford[20:], color=C_BLUE, lw=1.1, alpha=0.85, label="Global Welford $z$-score")
    ax2.plot(t[20:], z_ewma[20:], color=C_GREEN, lw=1.25, label=r"Adaptive EWMA $z$-score ($\alpha=0.05$)")
    ax2.axhline(3.5, color=C_RED, ls="--", lw=1.0, label=r"Alert Threshold $z = 3.5$")
    ax2.set_xlabel("Time Step ($t$)")
    ax2.set_ylabel("Causal $z$-score")
    ax2.set_title("(b) Causal Online Anomaly Scores (Threshold Crossings Detect Bursts in $O(1)$ Space)")
    ax2.set_ylim(-3.0, 9.0)
    ax2.legend(loc="upper left", frameon=True, framealpha=0.9, ncol=3)

    fig.tight_layout(pad=0.9)
    fig.savefig(os.path.join(FIG_DIR, "fig6_anomaly_detection.pdf"))
    plt.close(fig)

    welford_alerts_b1 = int(np.sum(z_welford[180:189] > 3.5))
    welford_alerts_b2 = int(np.sum(z_welford[450:461] > 3.5))
    ewma_alerts_b1 = int(np.sum(z_ewma[180:189] > 3.5))
    ewma_alerts_b2 = int(np.sum(z_ewma[450:461] > 3.5))
    ewma_fp = int(np.sum(z_ewma[310:445] > 3.5))
    welford_fp = int(np.sum(z_welford[310:445] > 3.5))

    return {
        "burst1_total": 9,
        "burst2_total": 11,
        "welford_b1": welford_alerts_b1,
        "welford_b2": welford_alerts_b2,
        "ewma_b1": ewma_alerts_b1,
        "ewma_b2": ewma_alerts_b2,
        "welford_post_shift_fp": welford_fp,
        "ewma_post_shift_fp": ewma_fp,
    }


def main():
    print("Running Experiment 1: Summation Drift...")
    b1 = run_fig1_summation_drift()
    print("Running Experiment 2: Catastrophic Cancellation...")
    b2 = run_fig2_cancellation()
    print("Running Experiment 3: Higher Moments & Covariance...")
    b3 = run_fig3_higher_moments()
    print("Running Experiment 4: Reservoir Sampling & P^2 Quantiles...")
    b4 = run_fig4_reservoir_p2()
    print("Running Experiment 5: Throughput & Memory...")
    b5 = run_fig5_throughput_memory()
    print("Running Experiment 6: Anomaly Detection Case Study...")
    b6 = run_fig6_anomaly_detection()

    summary = {
        "fig1_summation": b1,
        "fig2_cancellation": b2,
        "fig3_moments": b3,
        "fig4_reservoir_p2": b4,
        "fig5_throughput": b5,
        "fig6_anomaly": b6,
    }
    json_path = os.path.join(OUT_DIR, "benchmarks.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"Done! Saved benchmarks to {json_path} and 6 PDF figures to {FIG_DIR}")


if __name__ == "__main__":
    main()
