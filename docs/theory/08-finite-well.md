# 8. The finite square well: bound states from a transcendental equation

The harmonic well of page 7 has infinitely many equally spaced levels. A well of finite depth has only a few, and their energies are the roots of a transcendental equation rather than a formula. The model is a separate file, `src/well.c`; the tunnelling game, the double barrier, the double slit, the oscillator and The Far Side are unchanged. Units: $\hbar = m = 1$. The statement follows D. J. Griffiths, *Introduction to Quantum Mechanics*, 2nd ed. (Pearson, 2005), section 2.6.

[Back to the index](README.md)

## S36 — The finite well: z tan z and −z cot z against √(z₀² − z²)

**Statement.** In the well $V(x) = -V_0$ for $|x| < a$ and $V = 0$ outside, the bound states have energies $-V_0 < E < 0$. With

$$z = a\sqrt{2(E + V_0)},\qquad z_0 = a\sqrt{2V_0},$$

the even states satisfy $z\tan z = \sqrt{z_0^2 - z^2}$ and the odd states $-z\cot z = \sqrt{z_0^2 - z^2}$. Their number is $\lceil 2z_0/\pi \rceil$: a well always holds at least one (even) state, and a new one appears each time $z_0$ passes a multiple of $\pi/2$. As $z_0 \to \infty$ the levels approach those of the infinite well, $E_n + V_0 \approx n^2\pi^2/(8a^2)$.

**Assumptions and where they break.** One dimension, a spinless particle, a perfectly square well. The code puts the well on a finite grid with hard walls at $\pm L$; the bound states decay outside the well as $e^{-\kappa|x|}$ with $\kappa = \sqrt{-2E}$, and the walls are far enough ($\kappa(L - a) \gg 1$) that they shift the levels by far less than the tolerance. A state very close to the top of the well ($E \to 0^-$) decays slowly and would feel the walls; the checks use wells whose shallowest state is well below 0. The second difference makes the potential's jump an error of order $\Delta x^2$ when the jump falls midway between grid points, as it does here.

**Derivation.** Inside, $\psi'' = -k^2\psi$ with $k = \sqrt{2(E + V_0)}$; outside, $\psi'' = \kappa^2\psi$ with $\kappa = \sqrt{-2E}$, decaying. An even state is $\cos kx$ inside and $e^{-\kappa|x|}$ outside; matching $\psi'/\psi$ at $x = a$ gives $k\tan ka = \kappa$. Multiplying by $a$, with $ka = z$ and $(\kappa a)^2 = z_0^2 - z^2$, gives the even equation; $\sin kx$ inside gives the odd one. Each branch of $\tan$ crosses the falling quarter circle $\sqrt{z_0^2 - z^2}$ once while $z < z_0$, which counts the states.

The code does not use the transcendental equations. It finds the eigenvalues of the grid Hamiltonian, a symmetric tridiagonal matrix with diagonal ${}1/\Delta x^2 + V_j$ and off-diagonal $-1/(2\Delta x^2)$, by counting the sign changes of its Sturm sequence below a trial energy and bisecting each level to a relative ${}10^{-12}$, exactly as `oscillator_levels` does for the parabolic well.

![The graphical solution for V0 = 30, a = 1: z tan z (blue, even) and −z cot z (green, odd) cross the quarter circle √(z0² − z²) (red) at the five bound states, where the grid's levels (grey spikes) sit](figures/well-roots.svg)

![Bound states against the well strength z0: the grid's count (blue) on the staircase ⌈2z0/π⌉ (red), a new state at each multiple of π/2](figures/well-count.svg)

**Code.** `well_levels` (the bound states of the grid Hamiltonian) and `well_count` (how many levels lie below zero) in `src/well.c`; `./quantum-wave-hopper --well` draws them.

**Tests.** `test_levels_are_the_roots` in `tests/test_well.c`: for $V_0 = 10$ and $V_0 = 30$ with $a = 1$, on $\Delta x = 0.005$ over $[-10, 10]$, every bound state is within ${}10^{-3}V_0$ of the root of its transcendental equation, found by bisection on its own branch (at least 8 states compared). `test_number_of_states`: the grid has $\lceil 2z_0/\pi\rceil$ levels below zero for six depths. `test_rejects_bad_well`: a non-positive depth or width, or a bad grid, is refused. All comparisons fail on NaN. Measured for ${}V_0 = 30$: `well-e0-30` = −29.033538 against the root −29.033494, `well-e4-30` = −6.975483 against −6.973316 (the error grows with the state's kinetic energy, ${}7\times10^{-5}V_0$ here), and `well-count-60` = 7 states for ${}V_0 = 60$.
