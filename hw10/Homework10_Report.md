# Stochastic Diffusion Processes (GBM vs. Ornstein–Uhlenbeck), the Multinomial–Poisson Asymptotic Limit, and Concentration Inequalities (Markov & Chebyshev)

## Abstract

This report presents a theoretical and numerical analysis across three core pillars of stochastic calculus and probability theory. First, we extend our continuous-time simulation framework to **Geometric Brownian Motion (GBM)** and **Mean-Reverting Ornstein–Uhlenbeck (OU)** processes, deriving exact transition kernels via Itô's lemma and integrating factors and contrasting their support, variance growth, and stationary behavior. Second, we prove rigorously—both by direct factorial asymptotics of the joint probability mass function and via Moment Generating Functions—that the **Multinomial distribution converges in distribution to a product of independent Poisson distributions** as $n \to \infty$ with category rates $\lambda_j = n p_j^{(n)}$ held constant. Third, we prove **Markov's inequality** and **Chebyshev's inequality** from indicator dominance and extend both arguments cleanly to **continuous probability density functions**, highlighting tightness conditions and their role in convergence in probability.

---

## Part 1: Geometric Brownian Motion vs. Mean-Reverting Ornstein–Uhlenbeck Processes

### 1.1 Geometric Brownian Motion (GBM)

A **Geometric Brownian Motion** $\{S_t : t \ge 0\}$ with initial state $S_0 > 0$, percentage drift $\mu \in \mathbb{R}$, and percentage volatility $\sigma > 0$ satisfies the multiplicative Itô stochastic differential equation (SDE):

$$dS_t = \mu S_t \, dt + \sigma S_t \, dW_t$$

where $\{W_t : t \ge 0\}$ is a standard Brownian motion ($\mathbb{E}[dW_t] = 0$, $(dW_t)^2 = dt$).

**Exact Analytical Solution via Itô's Lemma:**  
Applying Itô's formula to $f(S) = \ln S$ ($f'(S) = 1/S$, $f''(S) = -1/S^2$):

$$d(\ln S_t) = \frac{1}{S_t} dS_t - \frac{1}{2 S_t^2} (dS_t)^2 = \left(\mu - \frac{1}{2}\sigma^2\right) dt + \sigma \, dW_t$$

Integrating from $0$ to $t$ gives the exact closed-form process and exact discretization step over $\Delta t$:

$$S_t = S_0 \exp\!\left(\left(\mu - \frac{1}{2}\sigma^2\right)t + \sigma W_t\right), \qquad S_{t+\Delta t} = S_t \exp\!\left(\left(\mu - \frac{1}{2}\sigma^2\right)\Delta t + \sigma\sqrt{\Delta t}\, Z\right), \quad Z \sim \mathcal{N}(0, 1)$$

**Marginal Law & Moments:**  
Since $\ln S_t \sim \mathcal{N}\big(\ln S_0 + (\mu - \frac{1}{2}\sigma^2)t, \; \sigma^2 t\big)$, $S_t$ is **Log-Normally distributed** on $(0, \infty)$:

$$\mathbb{E}[S_t] = S_0 e^{\mu t}, \qquad \operatorname{Median}[S_t] = S_0 e^{\left(\mu - \frac{1}{2}\sigma^2\right)t}, \qquad \operatorname{Var}(S_t) = S_0^2 e^{2\mu t}\!\left(e^{\sigma^2 t} - 1\right)$$

Notice the **Itô volatility drag** $-\frac{1}{2}\sigma^2$: whenever $0 < \mu < \frac{1}{2}\sigma^2$, individual median sample paths decay toward $0$ almost surely even while the ensemble mean $\mathbb{E}[S_t] = S_0 e^{\mu t}$ grows exponentially due to rare upper-tail outliers!

### 1.2 Ornstein–Uhlenbeck (OU) Mean-Reverting Process

An **Ornstein–Uhlenbeck process** $\{X_t : t \ge 0\}$ with mean-reversion rate $\theta > 0$, long-run equilibrium $\mu_{\text{eq}} \in \mathbb{R}$, and additive volatility $\sigma > 0$ satisfies:

$$dX_t = \theta (\mu_{\text{eq}} - X_t)\, dt + \sigma \, dW_t$$

**Exact Analytical Solution via Integrating Factor:**  
Multiply by $e^{\theta t}$ and apply Itô's product rule to $Y_t = e^{\theta t} X_t$:

$$d(e^{\theta t} X_t) = \theta e^{\theta t} X_t \, dt + e^{\theta t} dX_t = \theta \mu_{\text{eq}} e^{\theta t} \, dt + \sigma e^{\theta t} \, dW_t$$

Integrating from $0$ to $t$ yields the exact Gaussian representation:

$$X_t = X_0 e^{-\theta t} + \mu_{\text{eq}}\!\left(1 - e^{-\theta t}\right) + \sigma \int_0^t e^{-\theta(t - s)}\, dW_s$$

By the Itô isometry, the stochastic integral is centered Gaussian with variance $\sigma^2 \int_0^t e^{-2\theta(t-s)} ds = \frac{\sigma^2}{2\theta}(1 - e^{-2\theta t})$. Hence, the exact discrete transition step over $\Delta t$ is:

$$X_{t+\Delta t} = X_t e^{-\theta \Delta t} + \mu_{\text{eq}}\!\left(1 - e^{-\theta \Delta t}\right) + \sigma\sqrt{\frac{1 - e^{-2\theta \Delta t}}{2\theta}}\, Z, \qquad Z \sim \mathcal{N}(0, 1)$$

**Stationary Distribution:**  
Unlike GBM, as $t \to \infty$, $X_t$ forgets its initial state $X_0$ with half-life $t_{1/2} = \frac{\ln 2}{\theta}$ and converges in distribution to a **bounded Gaussian stationary law**:

$$\lim_{t \to \infty} X_t \sim \mathcal{N}\!\left(\mu_{\text{eq}}, \; \frac{\sigma^2}{2\theta}\right)$$

### 1.3 Structural Comparison of Trajectories

| Characteristic | Geometric Brownian Motion (GBM) | Ornstein–Uhlenbeck (OU) |
| :--- | :--- | :--- |
| **Diffusion Mechanism** | Multiplicative ($\sigma S_t\,dW_t$) | Additive ($\sigma\,dW_t$) |
| **State Space / Support** | Strictly positive $(0, \infty)$ | Unbounded real line $(-\infty, \infty)$ |
| **Marginal Law at $t$** | Right-skewed $\operatorname{LogNormal}$ | Symmetric $\operatorname{Normal}$ |
| **Mean Evolution** | Exponential $\mathbb{E}[S_t] = S_0 e^{\mu t}$ | Exponential decay to $\mu_{\text{eq}}$ |
| **Variance Evolution** | Diverges exponentially $O(e^{(2\mu+\sigma^2)t})$ | Saturates monotonically to $\frac{\sigma^2}{2\theta}$ |
| **Stationarity** | Non-stationary (unit-root log process) | Strictly stationary as $t \to \infty$ |

---

## Part 2: Poisson Limit of the Multinomial Distribution

### 2.1 Setup and Scaling Regime

Consider $n$ independent trials, each falling into one of $m + 1$ mutually exclusive categories $\{1, 2, \dots, m, 0\}$, where category $0$ represents the baseline ("all other outcomes"). Let $\mathbf{N} = (N_1, \dots, N_m, N_0) \sim \operatorname{Multinomial}\big(n; \, p_1^{(n)}, \dots, p_m^{(n)}, p_0^{(n)}\big)$ satisfy:

$$p_j^{(n)} = \frac{\lambda_j}{n} \quad (\text{more generally } n p_j^{(n)} \to \lambda_j > 0), \qquad j = 1, \dots, m$$

Let $\Lambda = \sum_{j=1}^m \lambda_j$ be fixed, so $p_0^{(n)} = 1 - \frac{\Lambda}{n}$ for all $n > \Lambda$.

### 2.2 Proof 1: Direct Limit of the Joint PMF

Fix any non-negative integers $k_1, \dots, k_m \in \mathbb{Z}_{\ge 0}$, and denote $K = \sum_{j=1}^m k_j$. For all $n \ge \max(K, \lceil\Lambda\rceil + 1)$:

$$P(N_1 = k_1, \dots, N_m = k_m) = \frac{n!}{k_1! \cdots k_m! \, (n - K)!} \left(\prod_{j=1}^m \left(\frac{\lambda_j}{n}\right)^{k_j}\right) \left(1 - \frac{\Lambda}{n}\right)^{n - K}$$

Rearrange the factors depending on $n$:

$$P(N_1 = k_1, \dots, N_m = k_m) = \left(\prod_{j=1}^m \frac{\lambda_j^{k_j}}{k_j!}\right) \cdot \underbrace{\frac{n(n - 1)\cdots(n - K + 1)}{n^K}}_{A_n} \cdot \underbrace{\left(1 - \frac{\Lambda}{n}\right)^n}_{B_n} \cdot \underbrace{\left(1 - \frac{\Lambda}{n}\right)^{-K}}_{C_n}$$

Now evaluate the limit of each term as $n \to \infty$ while $\lambda_1, \dots, \lambda_m$ (and hence $\Lambda$ and $K$) remain fixed:
1. $A_n = \prod_{i=0}^{K-1} \left(1 - \frac{i}{n}\right) \longrightarrow 1^K = 1$.
2. $B_n = \left(1 - \frac{\Lambda}{n}\right)^n \longrightarrow e^{-\Lambda} = \prod_{j=1}^m e^{-\lambda_j}$.
3. $C_n = \left(1 - \frac{\Lambda}{n}\right)^{-K} \longrightarrow 1^{-K} = 1$.

Multiplying the limits together yields:

$$\lim_{n \to \infty} P(N_1 = k_1, \dots, N_m = k_m) = \prod_{j=1}^m \frac{\lambda_j^{k_j} e^{-\lambda_j}}{k_j!} \qquad \blacksquare$$

### 2.3 Proof 2: Joint Moment Generating Function (MGF)

The joint MGF of $(N_1, \dots, N_m)$ at $\mathbf{u} = (u_1, \dots, u_m) \in \mathbb{R}^m$ is:

$$M_{\mathbf{N}}^{(n)}(\mathbf{u}) = \mathbb{E}\!\left[e^{\sum_{j=1}^m u_j N_j}\right] = \left(p_0^{(n)} + \sum_{j=1}^m p_j^{(n)} e^{u_j}\right)^n = \left(1 + \frac{1}{n}\sum_{j=1}^m \lambda_j \left(e^{u_j} - 1\right)\right)^n$$

Taking the limit $n \to \infty$:

$$\lim_{n \to \infty} M_{\mathbf{N}}^{(n)}(\mathbf{u}) = \exp\!\left(\sum_{j=1}^m \lambda_j \left(e^{u_j} - 1\right)\right) = \prod_{j=1}^m \exp\!\left(\lambda_j(e^{u_j} - 1)\right)$$

Since the right-hand side is the exact joint MGF of $m$ **mutually independent** $\operatorname{Poisson}(\lambda_j)$ random variables, Levy's continuity theorem guarantees both marginal Poisson convergence and **asymptotic independence** (confirming $\operatorname{Corr}(N_i, N_j) = -\sqrt{\frac{p_i p_j}{(1-p_i)(1-p_j)}} \sim -\frac{\sqrt{\lambda_i \lambda_j}}{n} \to 0$). Note that setting $m = 1$ recovers the classical Binomial–Poisson law of rare events as a special case.

---

## Part 3: Markov's and Chebyshev's Inequalities (Discrete & Continuous)

### 3.1 Markov's Inequality

**Theorem (Markov):** Let $X$ be any non-negative random variable ($X \ge 0$ a.s.) with finite expectation $\mathbb{E}[X] < \infty$. Then for every real threshold $a > 0$:

$$P(X \ge a) \le \frac{\mathbb{E}[X]}{a}$$

**Proof (Unified Indicator Argument):**  
Define the indicator random variable $\mathbf{1}_{\{X \ge a\}}$, which equals $1$ when $X \ge a$ and $0$ otherwise. Because $X \ge 0$ everywhere and $X \ge a$ whenever the indicator is $1$, we have the pointwise inequality:

$$X \ge a \cdot \mathbf{1}_{\{X \ge a\}} \qquad \text{for every outcome } \omega$$

Taking expectations and using monotonicity ($\mathbb{E}[U] \ge \mathbb{E}[V]$ whenever $U \ge V$):

- **Discrete Case:**

$$\mathbb{E}[X] = \sum_{x \ge 0} x \, p_X(x) \ge \sum_{x \ge a} x \, p_X(x) \ge \sum_{x \ge a} a \, p_X(x) = a \sum_{x \ge a} p_X(x) = a \, P(X \ge a)$$

- **Continuous Case** (density $f_X(x)$ supported on $[0, \infty)$):

$$\mathbb{E}[X] = \int_0^\infty x \, f_X(x)\,dx = \int_0^a \underbrace{x \, f_X(x)}_{\ge 0}\,dx + \int_a^\infty x \, f_X(x)\,dx \ge \int_a^\infty a \, f_X(x)\,dx = a \, P(X \ge a)$$

Dividing both sides by $a > 0$ gives $P(X \ge a) \le \frac{\mathbb{E}[X]}{a}$. $\blacksquare$

*(Equality is achieved by the Bernoulli-scaled point mass $P(X = a) = p$, $P(X = 0) = 1 - p$.)*

### 3.2 Chebyshev's Inequality & Extension to Continuous Distributions

**Theorem (Chebyshev):** Let $Y$ be an arbitrary random variable (discrete or continuous, not necessarily non-negative) with finite mean $\mu = \mathbb{E}[Y]$ and finite variance $\sigma^2 = \operatorname{Var}(Y) < \infty$. Then:
1. For any $\varepsilon > 0$:

$$P(|Y - \mu| \ge \varepsilon) \le \frac{\sigma^2}{\varepsilon^2}$$

2. Equivalently, setting $\varepsilon = k \sigma$ for $k > 0$ (assuming $\sigma > 0$):

$$P(|Y - \mu| \ge k \sigma) \le \frac{1}{k^2}$$

**Proof 1 (Via Markov's Inequality):**  
Construct the non-negative random variable $X = (Y - \mu)^2 \ge 0$, whose mean is $\mathbb{E}[X] = \mathbb{E}[(Y - \mu)^2] = \sigma^2$. Because squaring is strictly increasing on $[0, \infty)$, the two events are identical:

$$\{|Y - \mu| \ge \varepsilon\} \iff \{(Y - \mu)^2 \ge \varepsilon^2\}$$

Applying Markov's inequality to $X = (Y - \mu)^2$ at threshold $a = \varepsilon^2 > 0$:

$$P(|Y - \mu| \ge \varepsilon) = P\big((Y - \mu)^2 \ge \varepsilon^2\big) \le \frac{\mathbb{E}[(Y - \mu)^2]}{\varepsilon^2} = \frac{\sigma^2}{\varepsilon^2} \qquad \blacksquare$$

**Proof 2 (Direct Continuous Integral Extension):**  
For a continuous random variable $Y$ with PDF $f_Y(y)$ on $(-\infty, \infty)$, partition the real line into the central region $C_\varepsilon = (\mu - \varepsilon, \mu + \varepsilon)$ and the two-sided tail region $T_\varepsilon = \{y \in \mathbb{R} : |y - \mu| \ge \varepsilon\}$:

$$\sigma^2 = \int_{-\infty}^{+\infty} (y - \mu)^2 f_Y(y)\,dy = \int_{C_\varepsilon} \underbrace{(y - \mu)^2 f_Y(y)}_{\ge 0}\,dy + \int_{T_\varepsilon} (y - \mu)^2 f_Y(y)\,dy$$

Dropping the non-negative central integral and replacing $(y - \mu)^2 \ge \varepsilon^2$ on $T_\varepsilon$:

$$\sigma^2 \ge \int_{T_\varepsilon} \varepsilon^2 f_Y(y)\,dy = \varepsilon^2 \left(\int_{-\infty}^{\mu-\varepsilon} f_Y(y)\,dy + \int_{\mu+\varepsilon}^{+\infty} f_Y(y)\,dy\right) = \varepsilon^2 \, P(|Y - \mu| \ge \varepsilon)$$

Dividing by $\varepsilon^2 > 0$ completes the continuous proof. $\blacksquare$

### 3.3 Tightness and Significance

Unlike parametric normal bounds ($P(|Z| \ge 2) \approx 0.0455$ vs. Chebyshev $1/4 = 0.25$), Chebyshev's inequality makes **zero distributional assumptions** beyond finite variance. Indeed, the symmetric three-point law $P(Y = \pm k\sigma) = \frac{1}{2k^2}$, $P(Y = 0) = 1 - \frac{1}{k^2}$ attains **exact equality** $P(|Y - \mu| \ge k\sigma) = \frac{1}{k^2}$, proving that the $1/k^2$ bound cannot be universally sharpened without higher-moment or tail-shape assumptions (e.g., Chernoff bounds).
