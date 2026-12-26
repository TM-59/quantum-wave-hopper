# 9. Sweeping through a crossing: the Landau–Zener transition

Two energy levels that would cross are pushed apart by any coupling between them. A system carried slowly through the place where they nearly meet stays on its level and changes character; carried through quickly it jumps the gap and stays what it was. The model is a separate file, `src/zener.c`; the tunnelling game, the double barrier, the double slit, the oscillator, the finite well and The Far Side are unchanged. Units: $\hbar = 1$. The statement follows L. D. Landau, "Zur Theorie der Energieübertragung. II", *Phys. Z. Sowjetunion* 2, 46–51 (1932); C. Zener, "Non-adiabatic crossing of energy levels", *Proc. R. Soc. Lond. A* 137, 696–702 (1932); and L. D. Landau & E. M. Lifshitz, *Quantum Mechanics: Non-Relativistic Theory*, 3rd ed. (Pergamon, 1977), section 90.

[Back to the index](README.md)

## S37 — Landau–Zener: the chance of jumping the gap is exp(−2πΔ²/ħv)

**Statement.** Two states $|0\rangle$ and $|1\rangle$ whose energies would cross at a constant rate, coupled by a constant $\Delta$,

$$H(t) = \begin{pmatrix} +\tfrac12 vt & \Delta \\ \Delta & -\tfrac12 vt \end{pmatrix} ,$$

have the energy levels $E_\pm(t) = \pm\sqrt{(vt/2)^2 + \Delta^2}$, which never come closer than $2\Delta$. A system that starts on one level long before $t = 0$ is found on the other level long after with the probability

$$P = \exp\left(-\frac{2\pi\Delta^2}{\hbar v}\right) ,$$

where $v$ is the rate at which the uncoupled energies separate. A slow sweep ($\hbar v \ll \Delta^2$) follows the level, so the system ends in the other uncoupled state; a fast sweep ($\hbar v \gg \Delta^2$) jumps, so it ends in the uncoupled state it began in. Only the ratio $\Delta^2/v$ matters.

**Assumptions and where they break.** Two levels only, a coupling that does not change and uncoupled energies that separate at a constant rate for all time: in a real sweep these hold only near the crossing, which is enough when the sweep starts and ends where the levels are many $\Delta$ apart. One passage: on a second passage the two paths interfere and the probability oscillates with the phase gathered between the passages (Stückelberg oscillations), which the formula does not describe. No decay and no noise during the sweep.

**Derivation.** Write $\psi = c_0|0\rangle + c_1|1\rangle$. The Schrödinger equation $i\hbar\dot\psi = H\psi$ gives two first-order equations for $c_0$ and $c_1$; eliminating $c_0$ leaves Weber's equation for $c_1$, whose solutions are parabolic cylinder functions. Zener matched the solution that vanishes as $t \to -\infty$ to its asymptotic form as $t \to +\infty$ and obtained $|c_0(\infty)|^2 = e^{-2\pi\Delta^2/\hbar v}$. Landau reached the same exponent by continuing the phase $\int (E_+ - E_-)\,dt/\hbar$ round the point in the complex time plane where the two levels meet, $t = \pm 2i\Delta/v$: the imaginary part of that integral is $\pi\Delta^2/v$, and the probability is $e^{-2\,\mathrm{Im}}$.

The code uses neither result. It starts the system on the lower level of $H(-T)$ and integrates the Schrödinger equation to $+T$ with $vT = 200\,\Delta$: in each step it applies the exact exponential $\exp(-iH(t_{mid})\,\delta t) = \cos\omega\delta t - i\,(H/\omega)\sin\omega\delta t$, $\omega = \sqrt{(vt_{mid}/2)^2 + \Delta^2}$, with $H$ taken at the middle of the step. Each step is unitary, so the total probability is kept to rounding, and the fast phase far from the crossing is followed exactly; the error is of second order in the step. The answer is the weight of the final state on the upper level of $H(+T)$. Projecting on the levels of $H(\pm T)$ instead of on $|0\rangle$ and $|1\rangle$ matters: the levels differ from the uncoupled states by an amount $\Delta/(vT)$, which would otherwise leave a slowly decaying ripple in the result.

![Logarithm of the jump probability against Δ²/v: the integrated sweeps (blue) lie on the straight line −2πΔ²/v (red) from 0.9 down to one part in a million](figures/zener-probability.svg)

![Probability of being on the upper level during the sweep, against time, for v = 2 and v = 10: it rises within a few units of time round the crossing, overshoots, rings and settles at 0.043 and 0.533](figures/zener-passage.svg)

![The two energy levels against time: they approach along the uncoupled energies ±vt/2, which cross, and turn away from each other at t = 0, where they are 2Δ apart](figures/zener-levels.svg)

**Code.** `zener_lower` (the lower level of $H(t)$), `zener_advance` (the Schrödinger equation over a span of time), `zener_upper` (the weight on the upper level), `zener_norm` and `zener_sweep` (one whole sweep and its jump probability) in `src/zener.c`; `./quantum-wave-hopper --sweep` sweeps faster or slower through a wider or narrower gap.

**Tests.** `test_jump_probability_follows_the_formula` in `tests/test_zener.c`: with $\Delta = 1$ and $v$ = 1, 2, 5, 10, 20, 100, and with $v = 3$ and $\Delta$ = 0.5, 2, a sweep of 80000 steps between uncoupled energies 200 $\Delta$ apart ends on the upper level with a probability within ${}10^{-4}$ of $e^{-2\pi\Delta^2/v}$ (at least 8 sweeps). `test_only_the_ratio_matters`: doubling $\Delta$ and quadrupling $v$, or halving and quartering them, changes the probability by less than ${}10^{-6}$. `test_slow_follows_fast_jumps`: at $v = 0.2$ the jump probability is below ${}10^{-6}$ and the system ends in the other uncoupled state with a weight above 0.999; at $v = 1000$ it jumps with a probability above 0.99 and keeps its uncoupled state with a weight above 0.99. `test_norm_is_kept`: after sweeps at four rates the total probability is within ${}10^{-12}$ of 1. `test_levels_are_stationary`: with the sweep all but frozen ($v = 10^{-6}$, $\Delta = 1$) a system placed on the lower level at $t = 0$ and advanced for 50 units of time stays there: its weight on the upper level stays below ${}10^{-9}$, while its weight on the uncoupled state $|0\rangle$ stays at one half within ${}10^{-4}$. `test_rejects_bad_input`: a gap or a rate that is not positive, zero steps and a reach that is not positive are refused. All comparisons fail on NaN.
