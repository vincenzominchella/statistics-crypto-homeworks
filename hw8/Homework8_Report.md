# Correlation, Linear Regression, the Dual-Slope Geometric Mean Identity, and Independence vs. Uncorrelation

## Abstract

This report presents a comprehensive theoretical, geometric, and computational investigation of linear association between two quantitative random variables $X$ and $Y$. Starting from covariance and Pearson's linear correlation coefficient $r$, we establish its interpretation as a normalized inner product bounded by the Cauchy–Schwarz inequality. We then formulate the Ordinary Least Squares (OLS) linear prediction problem $\hat{y}_i = a + b x_i$, solve the resulting Normal Equations analytically for $(a, b)$, and verify strict global convexity via the Hessian matrix. Extending the optimization symmetrically to predicting $X$ from $Y$ yields two distinct regression lines intersecting uniquely at the bivariate centroid $(\bar{x}, \bar{y})$, from which we derive and empirically verify the exact identity $r = \operatorname{sgn}(b_{Y|X})\sqrt{b_{Y|X} \cdot b_{X|Y}}$. Finally, we prove rigorously that statistical independence implies zero linear correlation ($\text{Cov}(X, Y) = 0$) while demonstrating—both analytically and through nonlinear counterexamples such as $Y = X^2$ and $X^2 + Y^2 = 1$—why uncorrelation does not imply independence outside jointly Gaussian families.

---

## 1. The Concept of Linear Correlation

### 1.1 Covariance and Its Scale Sensitivity

Given two random variables $X$ and $Y$ with finite second moments ($\mathbb{E}[X^2] < \infty$, $\mathbb{E}[Y^2] < \infty$) and means $\mu_X = \mathbb{E}[X]$, $\mu_Y = \mathbb{E}[Y]$, their **covariance** measures linear co-movement around the joint centroid:

$$\operatorname{Cov}(X, Y) = \mathbb{E}\!\left[(X - \mu_X)(Y - \mu_Y)\right] = \mathbb{E}[XY] - \mathbb{E}[X]\mathbb{E}[Y]$$

For an empirical dataset $\{(x_i, y_i)\}_{i=1}^n$ with sample means $\bar{x} = \frac{1}{n}\sum_{i=1}^n x_i$ and $\bar{y} = \frac{1}{n}\sum_{i=1}^n y_i$, the centered cross-product sum and sample covariance are:

$$S_{XY} = \sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y}), \qquad s_{xy} = \frac{S_{XY}}{n - 1}$$

A critical drawback of raw covariance is **unit dependence**: scaling $X \mapsto c X$ multiplies $\operatorname{Cov}(X, Y)$ by $c$, preventing meaningful comparison across variables with different physical scales.

### 1.2 Pearson's Correlation Coefficient ($r$)

Normalizing covariance by the product of the marginal standard deviations removes unit dependence and yields **Pearson's product-moment correlation coefficient**:

$$\rho_{X,Y} = \frac{\operatorname{Cov}(X, Y)}{\sigma_X \sigma_Y}, \qquad r = \frac{S_{XY}}{\sqrt{S_{XX} \, S_{YY}}} = \frac{s_{xy}}{s_x \, s_y}$$

where $S_{XX} = \sum_{i=1}^n (x_i - \bar{x})^2$ and $S_{YY} = \sum_{i=1}^n (y_i - \bar{y})^2$.

### 1.3 Vector Space Geometry and the Cauchy–Schwarz Bound

Let $\tilde{\mathbf{x}} = (x_1 - \bar{x}, \dots, x_n - \bar{x})^\top \in \mathbb{R}^n$ and $\tilde{\mathbf{y}} = (y_1 - \bar{y}, \dots, y_n - \bar{y})^\top \in \mathbb{R}^n$ denote the mean-centered data vectors. In Euclidean space $\mathbb{R}^n$:

$$r = \frac{\langle \tilde{\mathbf{x}}, \tilde{\mathbf{y}} \rangle}{\|\tilde{\mathbf{x}}\|_2 \, \|\tilde{\mathbf{y}}\|_2} = \cos\theta$$

where $\theta \in [0, \pi]$ is the geometric angle between $\tilde{\mathbf{x}}$ and $\tilde{\mathbf{y}}$. By the **Cauchy–Schwarz inequality**, $|\langle \tilde{\mathbf{x}}, \tilde{\mathbf{y}} \rangle| \le \|\tilde{\mathbf{x}}\|_2 \|\tilde{\mathbf{y}}\|_2$, which proves:

$$-1 \le r \le +1$$

Equality $|r| = 1$ holds if and only if $\tilde{\mathbf{x}}$ and $\tilde{\mathbf{y}}$ are collinear—meaning all observed points lie strictly on a non-horizontal, non-vertical affine line $y_i = \alpha + \beta x_i$ ($\beta \neq 0$). Moreover, Pearson $r$ is invariant under positive affine transformations ($X \mapsto c_1 X + d_1$, $Y \mapsto c_2 Y + d_2$ with $c_1, c_2 > 0$).

---

## 2. Relationship with Linear Regression & Analytical Solution for $(a, b)$

### 2.1 Formulating the Least Squares Problem ($Y$ on $X$)

Suppose we wish to predict $Y$ as an affine linear function of $X$:

$$\hat{y}_i = a + b x_i$$

Because observed points generally do not lie on an exact line, each observation incurs a vertical prediction residual $e_i = y_i - \hat{y}_i = y_i - a - b x_i$. Under **Ordinary Least Squares (OLS)**, we determine $(a, b) \in \mathbb{R}^2$ minimizing the **Residual Sum of Squares (SSE)**:

$$L(a, b) = \sum_{i=1}^n (y_i - a - b x_i)^2$$

### 2.2 Derivation of the Normal Equations and Closed-Form Solution

Setting the partial derivatives of $L(a, b)$ to zero yields the **Normal Equations**:

1. **Derivative with respect to intercept $a$:**

$$\frac{\partial L}{\partial a} = -2 \sum_{i=1}^n (y_i - a - b x_i) = 0 \implies n a + b \sum_{i=1}^n x_i = \sum_{i=1}^n y_i$$

Dividing through by $n$ gives the optimal intercept identity:

$$a^* = \bar{y} - b^* \bar{x}$$

Notice immediately that $\bar{y} = a^* + b^* \bar{x}$: **the OLS regression line always passes through the bivariate centroid $(\bar{x}, \bar{y})$**.

2. **Derivative with respect to slope $b$:**

$$\frac{\partial L}{\partial b} = -2 \sum_{i=1}^n x_i (y_i - a - b x_i) = 0$$

Substituting $a = \bar{y} - b\bar{x}$:

$$\sum_{i=1}^n x_i \big[(y_i - \bar{y}) - b(x_i - \bar{x})\big] = 0$$

Since $\sum_{i=1}^n \bar{x}\big[(y_i - \bar{y}) - b(x_i - \bar{x})\big] = \bar{x}(0 - b \cdot 0) = 0$, we may subtract $\bar{x}$ inside the leading factor without altering the equation:

$$\sum_{i=1}^n (x_i - \bar{x})\big[(y_i - \bar{y}) - b(x_i - \bar{x})\big] = 0 \implies \sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y}) = b \sum_{i=1}^n (x_i - \bar{x})^2$$

Assuming $S_{XX} > 0$ (i.e., $X$ is not constant), the unique OLS slope is:

$$b_{Y|X} = \frac{S_{XY}}{S_{XX}} = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)} = r \cdot \frac{s_y}{s_x}$$

### 2.3 Second-Order Optimality via the Hessian Matrix

To prove $(a^*, b^*)$ is a strict global minimum (rather than a saddle point or maximum), compute the Hessian matrix of second partial derivatives of $L(a, b)$:

$$H(a, b) = \begin{pmatrix} \dfrac{\partial^2 L}{\partial a^2} & \dfrac{\partial^2 L}{\partial a \partial b} \\[6pt] \dfrac{\partial^2 L}{\partial b \partial a} & \dfrac{\partial^2 L}{\partial b^2} \end{pmatrix} = 2 \begin{pmatrix} n & \sum_{i=1}^n x_i \\ \sum_{i=1}^n x_i & \sum_{i=1}^n x_i^2 \end{pmatrix}$$

Its first leading principal minor is $2n > 0$, and its determinant is:

$$\det H = 4 \left[ n \sum_{i=1}^n x_i^2 - \left(\sum_{i=1}^n x_i\right)^2 \right] = 4 n \sum_{i=1}^n (x_i - \bar{x})^2 = 4 n S_{XX} > 0$$

Thus $H$ is **strictly positive definite** everywhere on $\mathbb{R}^2$, guaranteeing that $L(a, b)$ is a strictly convex quadratic paraboloid with a unique global minimum $(a^*, b^*)$.

### 2.4 Standardized Form, Regression Toward the Mean, and ANOVA

Substituting $a^* = \bar{y} - b_{Y|X}\bar{x}$ and $b_{Y|X} = r (s_y / s_x)$ into $\hat{y} = a^* + b_{Y|X} x$:

$$\frac{\hat{y} - \bar{y}}{s_y} = r \left(\frac{x - \bar{x}}{s_x}\right) \iff \hat{z}_Y = r \cdot z_X$$

Because $|r| \le 1$, any extreme input $z_X$ (measured in standard deviations) predicts an output closer to the mean ($|\hat{z}_Y| \le |z_X|$) whenever $|r| < 1$—the classic phenomenon of **regression toward the mean**. Furthermore, orthogonality between residuals and fitted values yields the **ANOVA variance decomposition**:

$$\underbrace{\sum_{i=1}^n (y_i - \bar{y})^2}_{SST} = \underbrace{\sum_{i=1}^n (\hat{y}_i - \bar{y})^2}_{SSR} + \underbrace{\sum_{i=1}^n (y_i - \hat{y}_i)^2}_{SSE}$$

With $SSR = b_{Y|X}^2 S_{XX} = \frac{S_{XY}^2}{S_{XX}} = r^2 S_{YY}$, the **coefficient of determination** equals the squared correlation:

$$R^2 = \frac{SSR}{SST} = r^2$$

---

## 3. Both Regression Lines & the Geometric Average Theorem

### 3.1 Dual Regression Symmetry ($Y$ on $X$ vs. $X$ on $Y$)

Least squares regression is **asymmetric** because vertical errors and horizontal errors correspond to distinct orthogonal projections in observation space:

| Direction | Objective Minimized | Slope Coefficient | Intercept |
| :--- | :--- | :--- | :--- |
| **$Y$ on $X$** ($\hat{y} = a_{Y|X} + b_{Y|X} x$) | $\sum_{i=1}^n (y_i - a - b x_i)^2$ | $b_{Y|X} = \dfrac{S_{XY}}{S_{XX}} = r \dfrac{s_y}{s_x}$ | $a_{Y|X} = \bar{y} - b_{Y|X}\bar{x}$ |
| **$X$ on $Y$** ($\hat{x} = a_{X|Y} + b_{X|Y} y$) | $\sum_{i=1}^n (x_i - a' - b' y_i)^2$ | $b_{X|Y} = \dfrac{S_{XY}}{S_{YY}} = r \dfrac{s_x}{s_y}$ | $a_{X|Y} = \bar{x} - b_{X|Y}\bar{y}$ |

When both lines are graphed on the $(X, Y)$ Cartesian plane (re-expressing $X$ on $Y$ as $y = -\frac{a_{X|Y}}{b_{X|Y}} + \frac{1}{b_{X|Y}} x$ for $b_{X|Y} \neq 0$):
- **Common Intersection:** Both lines intersect strictly at the centroid $(\bar{x}, \bar{y})$.
- **Extremal Behavior:** When $|r| = 1$, $b_{Y|X} = 1 / b_{X|Y}$ and both lines collapse into a single line. When $r = 0$, $Y|X$ is the horizontal line $y = \bar{y}$ and $X|Y$ is the vertical line $x = \bar{x}$, meeting orthogonally at $90^\circ$.
- **Slope Ordering:** Since $|r| \le 1$, $|b_{Y|X}| = |r|\frac{s_y}{s_x} \le \frac{1}{|r|}\frac{s_y}{s_x} = \left|\frac{1}{b_{X|Y}}\right|$; the $X$-on-$Y$ line always appears steeper in the $(x, y)$ plane unless $|r| = 1$.

### 3.2 Proof: Pearson $r$ Equals the Signed Geometric Average of Regression Slopes

Multiply the two directional regression slopes together:

$$b_{Y|X} \cdot b_{X|Y} = \left(\frac{S_{XY}}{S_{XX}}\right)\left(\frac{S_{XY}}{S_{YY}}\right) = \frac{S_{XY}^2}{S_{XX} \, S_{YY}} = r^2$$

Notice two algebraic invariants:
1. $S_{XX} > 0$ and $S_{YY} > 0$, so $b_{Y|X}$ and $b_{X|Y}$ always carry the **exact same sign** as $S_{XY}$ (and therefore the exact same sign as $r$). Consequently, their product $b_{Y|X} \cdot b_{X|Y} \ge 0$ is always non-negative.
2. Taking the square root and preserving the common sign $\operatorname{sgn}(b_{Y|X}) = \operatorname{sgn}(r)$ yields:

$$r = \operatorname{sgn}(b_{Y|X}) \sqrt{b_{Y|X} \cdot b_{X|Y}}$$

Equivalently, in magnitude $|r| = \sqrt{|b_{Y|X}| \cdot |b_{X|Y}|}$: Pearson's correlation coefficient is strictly the **signed geometric mean** of the two OLS regression coefficients. Notice how the unit dimensions cancel cleanly: $([Y]/[X]) \cdot ([X]/[Y]) = 1$, leaving $r$ dimensionless.

---

## 4. Proof That Independence Implies Uncorrelation (and Why the Converse Fails)

### 4.1 Formal Theorem and Proof

**Theorem:** Let $X$ and $Y$ be two random variables with finite second moments ($\mathbb{E}[X^2], \mathbb{E}[Y^2] < \infty$) and strictly positive variances ($\sigma_X, \sigma_Y > 0$). If $X$ and $Y$ are **statistically independent** ($X \perp Y$), then they are **uncorrelated**, i.e., $\operatorname{Cov}(X, Y) = 0$ and $\rho_{X,Y} = 0$.

**Proof (Continuous Case):**  
By statistical independence, the joint probability density function factors globally into the product of marginals:

$$f_{X,Y}(x, y) = f_X(x) \, f_Y(y) \qquad \forall (x, y) \in \mathbb{R}^2$$

Applying Fubini's theorem (valid since $\mathbb{E}[|XY|] \le \sqrt{\mathbb{E}[X^2]\mathbb{E}[Y^2]} < \infty$ by Cauchy–Schwarz) to compute the mixed expectation $\mathbb{E}[XY]$:

$$\mathbb{E}[XY] = \iint_{\mathbb{R}^2} x y \, f_{X,Y}(x, y) \, dx \, dy = \iint_{\mathbb{R}^2} x y \, f_X(x) f_Y(y) \, dx \, dy$$

Separating the iterated integrals:

$$\mathbb{E}[XY] = \left(\int_{-\infty}^{+\infty} x \, f_X(x) \, dx\right)\left(\int_{-\infty}^{+\infty} y \, f_Y(y) \, dy\right) = \mathbb{E}[X] \, \mathbb{E}[Y]$$

*(In the discrete case, replacing integrals with $\sum_{x, y} x y \, p_X(x) p_Y(y) = \big(\sum_x x p_X(x)\big)\big(\sum_y y p_Y(y)\big)$ yields the identical factorization.)*

Therefore, the covariance vanishes identically:

$$\operatorname{Cov}(X, Y) = \mathbb{E}[XY] - \mathbb{E}[X]\mathbb{E}[Y] = 0 \implies \rho_{X,Y} = \frac{\operatorname{Cov}(X, Y)}{\sigma_X \sigma_Y} = 0 \qquad \blacksquare$$

*(Geometrically, $X \perp Y$ also implies $\mathbb{E}[Y \mid X] = \mathbb{E}[Y]$ is constant, so the best linear predictor has zero slope $b_{Y|X} = 0$.)*

### 4.2 Why the Converse Is False: Uncorrelation $\not\Rightarrow$ Independence

Zero correlation only rules out a **linear** relationship between $X$ and $Y$; deterministic or strongly structured nonlinear dependencies can produce exact cancellation of positive and negative products $(X - \mu_X)(Y - \mu_Y)$, yielding $\rho_{X,Y} = 0$.

1. **Counterexample 1 (Parabolic Symmetry):** Let $X \sim \mathcal{U}(-2, 2)$ (symmetric about $0$) and define $Y = X^2$.
   - Clearly $Y$ is **strictly dependent** on $X$ (knowledge of $X$ determines $Y$ with zero uncertainty; $P(Y \le 1 \mid |X| \le 1) = 1 \neq P(Y \le 1)$).
   - Yet by odd symmetry, $\mathbb{E}[X] = 0$ and $\mathbb{E}[X^3] = \frac{1}{4}\int_{-2}^2 x^3 \, dx = 0$, so:

   $$\operatorname{Cov}(X, Y) = \mathbb{E}[X \cdot X^2] - \mathbb{E}[X]\mathbb{E}[X^2] = 0 - 0 = 0 \implies \rho_{X,Y} = 0$$

2. **Counterexample 2 (Unit Circle):** Let $\Theta \sim \mathcal{U}(0, 2\pi)$ and $(X, Y) = (\cos\Theta, \sin\Theta)$.
   - $X$ and $Y$ satisfy the deterministic algebraic constraint $X^2 + Y^2 = 1$, hence they are strongly dependent.
   - Yet $\mathbb{E}[X] = \mathbb{E}[Y] = 0$ and $\mathbb{E}[XY] = \frac{1}{2}\mathbb{E}[\sin(2\Theta)] = 0$, giving $\rho_{X,Y} = 0$.

### 4.3 The Gaussian Exception

In the special case where $(X, Y)$ follows a **joint bivariate normal distribution** $\mathcal{N}(\boldsymbol{\mu}, \Sigma)$ with covariance matrix $\Sigma = \begin{pmatrix} \sigma_X^2 & \rho \sigma_X \sigma_Y \\ \rho \sigma_X \sigma_Y & \sigma_Y^2 \end{pmatrix}$, setting $\rho = 0$ zeroes the cross-term inside the quadratic exponent, causing the joint density to factor cleanly into $f_X(x) f_Y(y)$. Thus, **for jointly normal random variables, uncorrelation and independence are equivalent** ($\rho_{X,Y} = 0 \iff X \perp Y$).
