# 10. Tilting a lattice: Bloch oscillations

Push a free particle with a constant force and it speeds up without end. Push a particle in a perfect crystal and it does something else: it moves forward, slows, comes back and repeats, never getting anywhere. The model is a separate file, `src/bloch.c`; the tunnelling game, the double barrier, the double slit, the oscillator, the finite well, the two-level sweep and The Far Side are unchanged. Units: $\hbar = 1$ and the distance between sites $a = 1$. The statement follows F. Bloch, "Über die Quantenmechanik der Elektronen in Kristallgittern", *Z. Phys.* 52, 555–600 (1929); C. Zener, "A theory of the electrical breakdown of solid dielectrics", *Proc. R. Soc. Lond. A* 145, 523–529 (1934); G. H. Wannier, "Wave functions and effective Hamiltonian for Bloch electrons in an electric field", *Phys. Rev.* 117, 432–439 (1960); and N. W. Ashcroft & N. D. Mermin, *Solid State Physics* (Holt, Rinehart and Winston, 1976), chapter 12.

[Back to the index](README.md)

## S38 — Bloch oscillations: a constant force makes a lattice particle swing with period h/(Fa)

**Statement.** A particle that hops between neighbouring sites of a chain with amplitude $J$ and feels a constant force $F$,

$$H = -J\sum_n\big(|n\rangle\langle n{+}1| + |n{+}1\rangle\langle n|\big) - F a\sum_n n\,|n\rangle\langle n| ,$$

returns exactly to its initial state after the Bloch period

$$T_B = \frac{h}{F a} = \frac{2\pi\hbar}{F a} ,$$

whatever $J$ and whatever the state. In between, a wide packet that starts at rest swings in the direction of the force and back,

$$\langle x\rangle(t) - \langle x\rangle(0) = \frac{2J}{F}\,e^{-a^2/8\sigma^2}\,\big(1 - \cos(2\pi t/T_B)\big) ,$$

so its farthest point is $4J/F$ away (times the factor $e^{-a^2/8\sigma^2}$, within half a per cent of 1 for a packet $\sigma \ge 5$ sites wide): a stronger force gives a shorter swing. Without the force the same packet, given the wavenumber $k_0$, moves steadily at $2Ja\sin(k_0a)/\hbar$ and does not return.

**Assumptions and where they break.** One band: the particle can only sit on the sites of the chain. In a real crystal or optical lattice there are higher bands, and a strong force carries the particle into them at each turn with the Landau–Zener probability of S37 (Zener tunnelling); the swing then decays. A perfect, endless lattice and a constant force: scattering by defects, vibrations or other particles interrupts the oscillation long before one period in an ordinary metal, which is why it was first seen in semiconductor superlattices and with cold atoms. The model's chain has walls at its ends, far from the packet.

**Derivation.** Without the force the eigenstates are waves $e^{ikna}$ with energy $E(k) = -2J\cos ka$, and a packet moves at the group velocity $v = \tfrac1\hbar\,dE/dk = (2Ja/\hbar)\sin ka$. The force changes every wavenumber at the same rate, $\hbar\dot k = F$ (the acceleration theorem), so $k(t) = k_0 + Ft/\hbar$. Because $E(k)$ is periodic in $k$ with period $2\pi/a$, the velocity is periodic in time with period $2\pi\hbar/(Fa)$; integrating $v$ over the packet's spread of wavenumbers (a Gaussian of width $1/2\sigma$) gives the displacement above. The exact statement is stronger: the eigenvalues of $H$ are the equally spaced Wannier–Stark ladder $E_m = -Fam$, so $e^{-iHT_B/\hbar}$ is the identity up to a phase and any state recurs.

The code uses none of this. It places a Gaussian packet on a chain of sites and advances the Schrödinger equation with the Crank–Nicolson step of S07, $(1 + \tfrac i2H\delta t)\psi^{n+1} = (1 - \tfrac i2H\delta t)\psi^n$, which is unitary; $H$ is tridiagonal, so each step is one forward elimination and back substitution (S08). The site energies are measured from the middle of the chain, where the packet is. The period is read from the time at which the probability of finding the particle in its initial state, $|\langle\psi(0)|\psi(t)\rangle|^2$, is largest (a parabola through the three highest samples).

![Mean position against time for forces 0.1, 0.2 and 0.4: each curve swings out and back, to 40, 20 and 10 sites, the stronger the force the shorter and quicker the swing](figures/bloch-swing.svg)

![Time of the first return against 1/F: the measured times for J = 1 (blue) and J = 2 (green) lie on the straight line 2π/F (red)](figures/bloch-period.svg)

![Probability of being found in the initial state against time for F = 0.2: zero while the packet is away, back to one at t = 31.4 and again at 62.8](figures/bloch-return.svg)

**Code.** `bloch_init` (the chain and the packet), `bloch_step` (the Crank–Nicolson step), `bloch_position`, `bloch_norm` and `bloch_return` (the probability of being in the initial state) in `src/bloch.c`; `./quantum-wave-hopper --bloch` tilts the chain more or less.

**Tests.** `test_period_is_h_over_force` in `tests/test_bloch.c`: on a chain of 400 sites with a packet 6 sites wide and $\delta t = 0.01$, for $F$ = 0.1, 0.2, 0.4 with $J = 1$ and with $J = 2$, the time of the first return is within 0.2 % of $2\pi/F$ and the probability of being in the initial state there is above 0.999 (at least 6 cases); halving the force doubles the period within 0.2 %. `test_swing_is_four_hops_over_force`: for the same six cases the farthest mean position is within 0.1 % of $(4J/F)\,e^{-1/8\sigma^2}$, it lies in the direction of the force, half a period in the particle is found in its initial state with a probability below ${}10^{-3}$, and after one period the mean position is back within 0.02 site. `test_without_force_it_runs_away`: with $F = 0$ and $k_0 = \pi/2$ the packet moves at $2J e^{-1/8\sigma^2}$ within 0.1 % for 20 units of time and the probability of being in the initial state falls below ${}10^{-3}$. `test_norm_is_kept`: over one period the total probability stays within ${}10^{-10}$ of 1. `test_rejects_bad_input`: a chain too short or too long, a hop that is not positive, a negative force, a packet of zero width, a wavenumber beyond $\pi$ and a time step that is not positive are refused. All comparisons fail on NaN. Measured with $\delta t = 0.01$: `bloch-period-0.1` = 62.8387 against 62.8319, `bloch-period-0.2` = 31.4202 against 31.4159 and `bloch-period-0.4` = 15.7118 against 15.7080 (1.1e-4 to 2.4e-4 long); `bloch-period-hop2` = 31.4296 with $J = 2$; with the time step doubled `bloch-period-dt` = 31.4330, four times as far off, which is the second-order error of the Crank–Nicolson step; `bloch-return` = 0.999988; `bloch-swing` = 19.930675 against 19.930676; `bloch-free` = 39.86133 against 39.86135; `bloch-norm` = 5e-14.
