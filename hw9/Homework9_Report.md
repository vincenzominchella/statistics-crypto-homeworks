# Homogeneous Poisson Processes, Inner-Product Inequalities (Cauchy–Schwarz & Hölder), and Parabolic Regression ($R^2$ vs. $r^2$)

## Abstract

This specification develops complete theoretical proofs and computational validations for three foundational topics in probability theory and statistical modeling. First, we simulate a homogeneous Poisson process $\{N(t) : t \ge 0\}$ of intensity $\lambda > 0$, empirically verifying its interarrival and $k$-th arrival laws while proving from counting axioms that interarrivals are i.i.d. $\operatorname{Exponential}(\lambda)$ and arrival times follow $\operatorname{Gamma}(k, \lambda)$ (Erlang-$k$). Second, we prove the Cauchy–Schwarz inequality $|\mathbf{x} \cdot \mathbf{y}| \le \|\mathbf{x}\|_2 \|\mathbf{y}\|_2$ underlying Pearson correlation normalization $r \in [-1, 1]$, together with its $L^p$–$L^q$ generalization—Hölder's inequality—via Young's inequality and logarithmic concavity. Third, we formulate parabolic (degree-2 polynomial) Ordinary Least Squares regression $\hat{y} = \beta_0 + \beta_1 x + \beta_2 x^2$, solve the $3 \times 3$ Normal Equations, and prove analytically why the coefficient of determination $R^2_{\text{quad}}$ generally exceeds $r_{X,Y}^2$, strictly equals $r_{Y, \hat{Y}}^2$, and coincides with $r_{X,Y}^2$ if and only if the orthogonalized curvature coefficient satisfies $\hat{\beta}_2 = 0$.

---

## Exercise 1: Homogeneous Poisson Process — Interarrival & Arrival Distributions

### 1.1 Counting Process Axioms

A continuous-time integer-valued stochastic process $\{N(t) : t \ge 0\}$ is a **homogeneous Poisson process** with intensity rate $\lambda > 0$ if:
1. $N(0) = 0$.
2. **Independent increments:** For any $0 \le t_0 < t_1 < \dots < t_m$, the increments $N(t_1)-N(t_0), \dots, N(t_m)-N(t_{m-1})$ are mutually independent.
3. **Stationary Poisson increments:** For all $s \ge 0, t > 0$:

$$P\big(N(s + t) - N(s) = n\big) = \frac{(\lambda t)^n e^{-\lambda t}}{n!}, \qquad n = 0, 1, 2, \dots$$

From this definition, $\mathbb{E}[N(t)] = \lambda t$ and $\operatorname{Var}(N(t)) = \lambda t$ (equidispersion).

### 1.2 Proof: Interarrival Times Are i.i.d. $\operatorname{Exponential}(\lambda)$

Let $S_0 = 0$, let $S_k = \inf\{t \ge 0 : N(t) \ge k\}$ denote the **$k$-th arrival time**, and define the **$k$-th interarrival time** as $T_k = S_k - S_{k-1}$ for $k \ge 1$.

**Step 1 (Distribution of $T_1$):**  
The event $\{T_1 > t\}$ occurs if and only if zero arrivals occur in $[0, t]$:

$$P(T_1 > t) = P(N(t) = 0) = \frac{(\lambda t)^0 e^{-\lambda t}}{0!} = e^{-\lambda t}, \qquad t \ge 0$$

Thus $F_{T_1}(t) = 1 - e^{-\lambda t}$ and differentiating gives the $\operatorname{Exponential}(\lambda)$ density:

$$f_{T_1}(t) = \lambda e^{-\lambda t} \, \mathbf{1}_{t \ge 0}$$

**Step 2 (Independence and Distribution of $T_2, T_3, \dots$):**  
Conditioned on $T_1 = s$, the event $\{T_2 > t \mid T_1 = s\}$ is equivalent to no new arrivals occurring in the shifted interval $(s, s+t]$:

$$P(T_2 > t \mid T_1 = s) = P\big(N(s + t) - N(s) = 0 \;\big|\; T_1 = s\big)$$

Because $T_1 = s$ depends only on the process history up to time $s$, **independent increments** imply that $N(s + t) - N(s)$ is independent of $\{T_1 = s\}$, and **stationary increments** yield:

$$P(T_2 > t \mid T_1 = s) = P\big(N(s+t) - N(s) = 0\big) = e^{-\lambda t}$$

Since the conditional survival function does not depend on $s$, $T_2$ is independent of $T_1$ and identically distributed as $\operatorname{Exponential}(\lambda)$. Proceeding by induction using the strong Markov / independent-increments property at stopping time $S_{k-1}$, we establish:

$$T_1, T_2, T_3, \dots \stackrel{\text{i.i.d.}}{\sim} \operatorname{Exponential}(\lambda), \qquad \mathbb{E}[T_k] = \frac{1}{\lambda}, \qquad \operatorname{Var}(T_k) = \frac{1}{\lambda^2} \qquad \blacksquare$$

### 1.3 Proof: The $k$-th Arrival Time $S_k$ Follows $\operatorname{Gamma}(k, \lambda)$ (Erlang-$k$)

By definition, $S_k = \sum_{j=1}^k T_j$. We provide two complementary proofs that $S_k \sim \operatorname{Gamma}(k, \lambda)$:

#### Proof A (Counting Duality & Differentiation)
For any $t \ge 0$, the $k$-th arrival occurs at or before time $t$ if and only if at least $k$ events have accumulated by time $t$:

$$\{S_k \le t\} \iff \{N(t) \ge k\}$$

Therefore, the cumulative distribution function of $S_k$ is:

$$F_{S_k}(t) = P(N(t) \ge k) = 1 - P(N(t) \le k - 1) = 1 - \sum_{j=0}^{k-1} \frac{(\lambda t)^j e^{-\lambda t}}{j!}, \qquad t \ge 0$$

Differentiating with respect to $t > 0$ using the product rule on each term:

$$\frac{d}{dt}\left(\frac{(\lambda t)^j e^{-\lambda t}}{j!}\right) = \frac{\lambda j (\lambda t)^{j-1} e^{-\lambda t}}{j!} - \frac{\lambda (\lambda t)^j e^{-\lambda t}}{j!} = \frac{\lambda (\lambda t)^{j-1} e^{-\lambda t}}{(j-1)!} - \frac{\lambda (\lambda t)^j e^{-\lambda t}}{j!}$$

All intermediate terms telescope upon summing $j = 1, \dots, k-1$, leaving only the $j = 0$ derivative $-\lambda e^{-\lambda t}$ and the final boundary term:

$$f_{S_k}(t) = \frac{d}{dt}F_{S_k}(t) = -\left(-\lambda e^{-\lambda t} + \sum_{j=1}^{k-1}\left[\frac{\lambda(\lambda t)^{j-1}e^{-\lambda t}}{(j-1)!} - \frac{\lambda(\lambda t)^j e^{-\lambda t}}{j!}\right]\right) = \frac{\lambda^k t^{k-1} e^{-\lambda t}}{(k-1)!}, \qquad t > 0$$

Recognizing $(k - 1)! = \Gamma(k)$, we identify $S_k \sim \operatorname{Gamma}(k, \lambda)$ with $\mathbb{E}[S_k] = \frac{k}{\lambda}$ and $\operatorname{Var}(S_k) = \frac{k}{\lambda^2}$.

#### Proof B (Moment Generating Function)
For $u < \lambda$, each $T_j \sim \operatorname{Exp}(\lambda)$ has MGF $M_{T_j}(u) = \frac{\lambda}{\lambda - u}$. By independence of $\{T_j\}_{j=1}^k$:

$$M_{S_k}(u) = \mathbb{E}\!\left[e^{u \sum_{j=1}^k T_j}\right] = \prod_{j=1}^k M_{T_j}(u) = \left(\frac{\lambda}{\lambda - u}\right)^k$$

which is uniquely the MGF of $\operatorname{Gamma}(k, \lambda)$. $\blacksquare$

### 1.4 Simulation Protocol

Simulating $M$ independent paths via **exact inverse-transform sampling** $T_j = -\frac{1}{\lambda}\ln(U_j)$ ($U_j \sim \mathcal{U}(0, 1]$) eliminates time-discretization error. Sampling fixed-order interarrivals $T_1, \dots, T_{\max(k,4)}$ across $M$ trajectories avoids right-censoring bias and produces empirical histograms converging to $\operatorname{Exp}(\lambda)$, $\operatorname{Gamma}(k, \lambda)$, and $\operatorname{Poisson}(\lambda T)$ with Kolmogorov–Smirnov statistics $D_n \to 0$ as $O(1/\sqrt{M})$.

---

## Exercise 1.B: Proofs of the Cauchy–Schwarz and Hölder Inequalities

### 2.1 Motivation: Normalization of Pearson's $r$

For centered sample vectors $\tilde{\mathbf{x}}, \tilde{\mathbf{y}} \in \mathbb{R}^n$, Pearson's correlation is $r = \frac{\tilde{\mathbf{x}} \cdot \tilde{\mathbf{y}}}{\|\tilde{\mathbf{x}}\|_2 \|\tilde{\mathbf{y}}\|_2}$. Guaranteed boundedness $r \in [-1, 1]$ is a direct consequence of the **Cauchy–Schwarz inequality**.

### 2.2 Theorem & Proof: Cauchy–Schwarz Inequality

**Theorem:** For any $\mathbf{x}, \mathbf{y} \in \mathbb{R}^n$,

$$|\mathbf{x} \cdot \mathbf{y}| = \left|\sum_{i=1}^n x_i y_i\right| \le \|\mathbf{x}\|_2 \|\mathbf{y}\|_2 = \left(\sum_{i=1}^n x_i^2\right)^{1/2}\left(\sum_{i=1}^n y_i^2\right)^{1/2}$$

with equality if and only if $\mathbf{x}$ and $\mathbf{y}$ are linearly dependent.

**Proof (Quadratic Discriminant Method):**  
If $\mathbf{y} = \mathbf{0}$, both sides equal $0$ trivially. Otherwise $\|\mathbf{y}\|_2^2 > 0$. Consider the real-valued function $P : \mathbb{R} \to \mathbb{R}$ defined by:

$$P(t) = \|\mathbf{x} - t \mathbf{y}\|_2^2 = \sum_{i=1}^n (x_i - t y_i)^2 = \|\mathbf{x}\|_2^2 - 2(\mathbf{x} \cdot \mathbf{y}) t + \|\mathbf{y}\|_2^2 t^2$$

Because a sum of real squares cannot be negative, $P(t) \ge 0$ for all $t \in \mathbb{R}$. As a quadratic polynomial $A t^2 + B t + C \ge 0$ with $A = \|\mathbf{y}\|_2^2 > 0$, it can have at most one real root, so its discriminant must satisfy $\Delta = B^2 - 4AC \le 0$:

$$\Delta = 4(\mathbf{x} \cdot \mathbf{y})^2 - 4\|\mathbf{x}\|_2^2 \|\mathbf{y}\|_2^2 \le 0 \implies (\mathbf{x} \cdot \mathbf{y})^2 \le \|\mathbf{x}\|_2^2 \|\mathbf{y}\|_2^2$$

Taking square roots yields $|\mathbf{x} \cdot \mathbf{y}| \le \|\mathbf{x}\|_2 \|\mathbf{y}\|_2$. Equality holds iff $\Delta = 0$, meaning there exists $t^* = \frac{\mathbf{x}\cdot\mathbf{y}}{\|\mathbf{y}\|_2^2}$ such that $P(t^*) = \|\mathbf{x} - t^* \mathbf{y}\|_2^2 = 0$, i.e., $\mathbf{x} = t^* \mathbf{y}$. $\blacksquare$

*(Probability Form: Applying the same argument to $\mathbb{E}[(X - t Y)^2] \ge 0$ gives $|\mathbb{E}[XY]| \le \sqrt{\mathbb{E}[X^2]\mathbb{E}[Y^2]}$, and centering $X - \mu_X, Y - \mu_Y$ establishes $|\rho_{X,Y}| \le 1$.)*

### 2.3 Generalization: Hölder's Inequality

**Theorem:** Let $p, q \in (1, \infty)$ be Hölder conjugate exponents satisfying $\frac{1}{p} + \frac{1}{q} = 1$. For any $\mathbf{x}, \mathbf{y} \in \mathbb{R}^n$:

$$\sum_{i=1}^n |x_i y_i| \le \|\mathbf{x}\|_p \|\mathbf{y}\|_q = \left(\sum_{i=1}^n |x_i|^p\right)^{1/p} \left(\sum_{i=1}^n |y_i|^q\right)^{1/q}$$

At $p = q = 2$, $\frac{1}{2} + \frac{1}{2} = 1$ and noting $|\sum x_i y_i| \le \sum |x_i y_i|$ recovers Cauchy–Schwarz immediately.

**Step 1 (Lemma — Young's Inequality):**  
For any $a, b > 0$ and $\frac{1}{p} + \frac{1}{q} = 1$, since $f(z) = \ln(z)$ is strictly concave on $(0, \infty)$:

$$\ln\!\left(\frac{a^p}{p} + \frac{b^q}{q}\right) \ge \frac{1}{p}\ln(a^p) + \frac{1}{q}\ln(b^q) = \ln(a) + \ln(b) = \ln(ab)$$

Exponentiating both sides yields **Young's Inequality** (which trivially holds if $a=0$ or $b=0$):

$$ab \le \frac{a^p}{p} + \frac{b^q}{q}$$

**Step 2 (Normalization & Summation):**  
If $\|\mathbf{x}\|_p = 0$ or $\|\mathbf{y}\|_q = 0$, both sides equal $0$. Otherwise define normalized components $a_i = \frac{|x_i|}{\|\mathbf{x}\|_p}$ and $b_i = \frac{|y_i|}{\|\mathbf{y}\|_q}$, so that $\sum_{i=1}^n a_i^p = 1$ and $\sum_{i=1}^n b_i^q = 1$. Applying Young's inequality componentwise and summing over $i = 1, \dots, n$:

$$\sum_{i=1}^n \frac{|x_i y_i|}{\|\mathbf{x}\|_p \|\mathbf{y}\|_q} = \sum_{i=1}^n a_i b_i \le \frac{1}{p}\sum_{i=1}^n a_i^p + \frac{1}{q}\sum_{i=1}^n b_i^q = \frac{1}{p}(1) + \frac{1}{q}(1) = 1$$

Multiplying by $\|\mathbf{x}\|_p \|\mathbf{y}\|_q$ completes the proof. $\blacksquare$

---

## Exercise 2: Parabolic Regression & Coefficient of Determination ($R^2$ vs. $r^2$)

### 3.1 Parabolic Least Squares Model & Normal Equations

Consider fitting a quadratic curve (parabola) to bivariate observations $\{(x_i, y_i)\}_{i=1}^n$:

$$\hat{y}_i = \beta_0 + \beta_1 x_i + \beta_2 x_i^2$$

We minimize the Residual Sum of Squares $L(\boldsymbol{\beta}) = \sum_{i=1}^n (y_i - \beta_0 - \beta_1 x_i - \beta_2 x_i^2)^2 = \|\mathbf{y} - \mathbf{X}\boldsymbol{\beta}\|_2^2$, where the $n \times 3$ Vandermonde design matrix is $\mathbf{X}_{i,\cdot} = [1, x_i, x_i^2]$. Setting $\nabla_{\boldsymbol{\beta}} L = \mathbf{0}$ yields the $3 \times 3$ **Normal Equations**:

$$(\mathbf{X}^\top \mathbf{X}) \hat{\boldsymbol{\beta}} = \mathbf{X}^\top \mathbf{y} \iff \begin{pmatrix} n & \sum x_i & \sum x_i^2 \\ \sum x_i & \sum x_i^2 & \sum x_i^3 \\ \sum x_i^2 & \sum x_i^3 & \sum x_i^4 \end{pmatrix} \begin{pmatrix} \hat{\beta}_0 \\ \hat{\beta}_1 \\ \hat{\beta}_2 \end{pmatrix} = \begin{pmatrix} \sum y_i \\ \sum x_i y_i \\ \sum x_i^2 y_i \end{pmatrix}$$

Whenever $X$ has at least $3$ distinct values, $\mathbf{X}$ has full column rank $3$, so $\mathbf{X}^\top \mathbf{X}$ is symmetric positive definite and $\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top \mathbf{X})^{-1}\mathbf{X}^\top \mathbf{y}$ is the unique global minimizer. (In numerical computation, centering $u_i = x_i - \bar{x}$ before elimination dramatically lowers the condition number of $\mathbf{X}^\top\mathbf{X}$.)

### 3.2 Definition of $R^2$ in Parabolic Regression

Because the intercept $\beta_0$ ensures $\mathbf{1} \in \operatorname{col}(\mathbf{X})$, the residual vector $\mathbf{e} = \mathbf{y} - \hat{\mathbf{y}}$ is orthogonal to both $\mathbf{1}$ (so $\sum e_i = 0$ and $\bar{\hat{y}} = \bar{y}$) and $\hat{\mathbf{y}}$ ($\mathbf{e} \cdot \hat{\mathbf{y}} = 0$). Hence the Pythagorean **ANOVA variance identity** holds exactly:

$$\underbrace{\sum_{i=1}^n (y_i - \bar{y})^2}_{SST} = \underbrace{\sum_{i=1}^n (\hat{y}_i - \bar{y})^2}_{SSR_{\text{quad}}} + \underbrace{\sum_{i=1}^n (y_i - \hat{y}_i)^2}_{SSE_{\text{quad}}}$$

The **coefficient of determination** is defined identically as the fraction of total variance in $Y$ explained by the parabolic fit:

$$R^2_{\text{quad}} = 1 - \frac{SSE_{\text{quad}}}{SST} = \frac{SSR_{\text{quad}}}{SST} \in [0, 1]$$

### 3.3 Key Differences from Linear Regression & Relationship with $r_{X,Y}^2$

1. **Nested Model Monotonicity ($R^2_{\text{quad}} \ge r_{X,Y}^2$):**  
   The linear model $\hat{y}^{\text{lin}} = a + b x$ is strictly nested inside the parabolic family by constraining $\beta_2 = 0$. Since OLS minimizes $SSE$, removing the constraint $\beta_2 = 0$ can never increase $SSE$:
   
   $$SSE_{\text{quad}} \le SSE_{\text{lin}} \implies R^2_{\text{quad}} \ge R^2_{\text{lin}} = r_{X,Y}^2$$

2. **Why $R^2_{\text{quad}} \neq r_{X,Y}^2$ in General:**  
   Pearson $r_{X,Y}^2$ measures only the fraction of variance captured by the **linear projection** onto $\operatorname{span}\{1, x\}$. Let $z_{\perp, i}$ denote the Gram–Schmidt residual of $x_i^2$ orthogonalized against $\{1, x_i\}$. By orthogonality:
   
   $$SSR_{\text{quad}} = SSR_{\text{lin}} + \Delta SSR_{\text{curvature}}, \qquad \Delta SSR_{\text{curvature}} = \hat{\beta}_2^2 \sum_{i=1}^n z_{\perp, i}^2$$
   
   Therefore:
   
   $$R^2_{\text{quad}} = r_{X,Y}^2 + \frac{\hat{\beta}_2^2 \|z_\perp\|_2^2}{SST}$$
   
   **Extreme Divergence Example:** For a symmetric parabola $y_i = x_i^2$ over $x \in [-3, 3]$, $\operatorname{Cov}(X, Y) = 0 \implies r_{X,Y}^2 = 0$, whereas the parabola fits perfectly with $R^2_{\text{quad}} = 1$.

3. **What $R^2_{\text{quad}}$ Actually Equals ($r_{Y, \hat{Y}}^2$):**  
   In general (multiple / polynomial) OLS regression with an intercept, $R^2$ is **always** equal to the squared Pearson correlation between the observed response $Y$ and the **model's fitted values $\hat{Y} = \hat{\beta}_0 + \hat{\beta}_1 X + \hat{\beta}_2 X^2$**:
   
   $$R^2_{\text{quad}} \equiv \operatorname{Corr}(Y, \hat{Y}_{\text{quad}})^2 = r_{Y, \hat{Y}}^2$$
   
   **Proof:** Since $\mathbf{e} \perp (\hat{\mathbf{y}} - \bar{y}\mathbf{1})$, we have $\langle \mathbf{y} - \bar{y}\mathbf{1}, \hat{\mathbf{y}} - \bar{y}\mathbf{1} \rangle = \|\hat{\mathbf{y}} - \bar{y}\mathbf{1}\|_2^2 = SSR_{\text{quad}}$. Thus:
   
   $$r_{Y, \hat{Y}}^2 = \frac{\langle \mathbf{y} - \bar{y}\mathbf{1}, \hat{\mathbf{y}} - \bar{y}\mathbf{1} \rangle^2}{\|\mathbf{y} - \bar{y}\mathbf{1}\|_2^2 \|\hat{\mathbf{y}} - \bar{y}\mathbf{1}\|_2^2} = \frac{SSR_{\text{quad}}^2}{SST \cdot SSR_{\text{quad}}} = \frac{SSR_{\text{quad}}}{SST} = R^2_{\text{quad}} \qquad \blacksquare$$

4. **Exact Necessary & Sufficient Condition for $R^2_{\text{quad}} = r_{X,Y}^2$:**  
   Assuming $X$ has at least $3$ distinct values ($\|z_\perp\|_2^2 > 0$), we obtain from $\Delta SSR_{\text{curvature}} = \hat{\beta}_2^2 \|z_\perp\|_2^2$:
   
   $$R^2_{\text{quad}} = r_{X,Y}^2 \iff \hat{\beta}_2 = 0$$
   
   Equivalently, $\mathbf{y}$ has zero empirical correlation with the orthogonalized quadratic component $z_\perp$ ($\sum_{i=1}^n y_i z_{\perp,i} = 0$). This occurs either when:
   - The observations lie on an exact straight line $y_i = a + b x_i$, **or**
   - Any non-linear component in $y_i$ is strictly orthogonal to $\{1, x_i, x_i^2\}$ (for example, a pure odd cubic perturbation $y_i = c_1 x_i + c_3(x_i^3 - \alpha x_i)$ evaluated on a symmetric grid about $0$, yielding $\hat{\beta}_2 = 0$ and $R^2_{\text{quad}} = r_{X,Y}^2 < 1$).

5. **Overfitting & Adjusted $R^2$:**  
   Because adding $x^2$ can never decrease $R^2$ (even on pure random noise where $\beta_2 = 0$ in the population), finite-sample $R^2_{\text{quad}}$ exhibits slight upward bias over $r_{X,Y}^2$. The **Adjusted $R^2$**:
   
   $$R^2_{\text{adj}} = 1 - \frac{n - 1}{n - p - 1}(1 - R^2), \qquad (p = 2 \text{ for parabola vs. } p = 1 \text{ for line})$$
   
   penalizes the extra degree of freedom to prevent spurious curvature selection.
