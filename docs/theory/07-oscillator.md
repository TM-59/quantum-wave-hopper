# 7. The harmonic oscillator: a ladder of levels and a packet that swings

S10 uses the ground state of the parabolic well $V = x^2/2$ to show that a stationary state only turns its phase. This page treats the well itself: all of its lowest energy levels, and the coherent state, a packet that swings back and forth like the classical particle without spreading. The model is a separate file, `src/oscillator.c`, which reuses the Crank–Nicolson step of `src/wave.c`; the tunnelling game, the double barrier, the double slit and The Far Side are unchanged. Units: $\hbar = m = 1$, angular frequency $\omega$. The statements follow D. J. Griffiths, *Introduction to Quantum Mechanics*, 2nd ed. (Pearson, 2005), section 2.3, and C. Cohen-Tannoudji, B. Diu and F. Laloë, *Quantum Mechanics*, vol. 1 (Wiley, 1977), complement G_V (quasi-classical coherent states).

[Back to the index](README.md)

## S35 — Equally spaced levels, and a coherent state that follows the classical orbit

**Statement.** In the well $V(x) = \tfrac12\omega^2x^2$ the energy levels are

$$E_n = \hbar\omega\left(n + \tfrac12\right),\qquad n = 0, 1, 2, \dots$$

equally spaced by $\hbar\omega$. A coherent state — the ground state $\psi_0 \propto e^{-\omega x^2/2}$ moved to $x_0$ and given momentum $p_0$ — keeps its Gaussian shape and its width, $\langle(\Delta x)^2\rangle = 1/(2\omega)$, while its centre follows the classical motion

$$\langle x\rangle(t) = x_0\cos\omega t + \frac{p_0}{\omega}\sin\omega t .$$

**Assumptions and where they break.** One dimension, a spinless particle, an exactly parabolic well; a real well (a molecule's bond, an ion trap) is parabolic only near its bottom, so its upper levels crowd together. The code puts the well on a finite grid with hard walls at $\pm L$; the levels used are far below the wall ($E_n \ll \tfrac12\omega^2L^2$), so the walls change them by far less than the tolerance. The second difference $(\psi_{j+1} - 2\psi_j + \psi_{j-1})/\Delta x^2$ lowers each level by about $\tfrac{\Delta x^2}{24}\langle p^4\rangle$, which grows with $n$; the checks stop at $n = 9$.

**Derivation.** With $a = (\omega x + ip)/\sqrt{2\omega}$, $H = \omega(a^\dagger a + \tfrac12)$ and $[a, a^\dagger] = 1$, so $a^\dagger$ raises the energy by $\omega$ and the ladder starts at the state with $a\psi_0 = 0$, the Gaussian of energy $\omega/2$. A coherent state is an eigenstate of $a$, $a\psi = \alpha\psi$ with $\alpha = (\omega x_0 + ip_0)/\sqrt{2\omega}$. Since $a(t) = a\,e^{-i\omega t}$ in the Heisenberg picture, it stays an eigenstate with $\alpha(t) = \alpha e^{-i\omega t}$, and $\langle x\rangle = \sqrt{2/\omega}\,\mathrm{Re}\,\alpha(t)$ is the classical solution. Ehrenfest's theorem gives the same, since the force $-\omega^2x$ is linear in $x$.

The code finds the levels of the grid Hamiltonian directly: it is a symmetric tridiagonal matrix with diagonal $1/\Delta x^2 + V_j$ and off-diagonal $-1/(2\Delta x^2)$, so the number of its eigenvalues below any $E$ is the number of sign changes of the Sturm sequence, and bisection on that count brackets each level to a relative $10^{-12}$. The coherent state is the normalised Gaussian `wave_gaussian` of width $\sigma^2 = 1/(2\omega)$, centre $x_0$ and wavenumber $p_0$, advanced by `wave_step` in the parabolic potential.

**Code.** `oscillator_levels` (Sturm bisection), `oscillator_set_well` (writes $\tfrac12\omega^2x^2$ into the grid's potential) and `oscillator_coherent` (the displaced ground-state packet) in `src/oscillator.c`.

**Tests.** `test_levels_are_equally_spaced` in `tests/test_oscillator.c`: on $\Delta x = 0.02$, $L = 10$ the ten lowest levels for $\omega = 1$ and the ten lowest for $\omega = 2$ are within 0.1 % of $\omega(n + \tfrac12)$ (at least 20 levels compared). `test_coherent_state_follows_the_classical_orbit`: a packet started at $x_0 = 3$, $p_0 = 0$ and one at $x_0 = 0$, $p_0 = 2$ in the $\omega = 1$ well are sampled every 0.5 time units for two periods; at every sample $\langle x\rangle$ is within 1 % of the amplitude from the classical $x(t)$ and the variance within 1 % of $1/(2\omega)$ (at least 50 samples compared). `test_rejects_bad_grid`: a grid of fewer than 3 points or a non-positive spacing is refused. All comparisons fail on NaN.
