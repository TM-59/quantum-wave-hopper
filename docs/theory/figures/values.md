# Measured values

Written by `make theory-figs` (tests/theory_figs.c) from the program's own functions. Do not edit by hand.
Units: hbar = m = 1. The last column is the relative error; where the theory column is 0 it is the absolute value.

| id | what is measured | measured | theory | error |
|---|---|---|---|---|
| `norm-drift` | largest departure of the total probability from 1 over the 3300 steps of the standard experiment (theory 0) | 1.418865e-13 | 0 | 1.42e-13 |
| `energy-drift` | largest relative change of the mean energy over the same run, barrier included (theory 0) | 1.1546319e-14 | 0 | 1.15e-14 |
| `energy-packet` | mean energy of the packet k0 = 1, sigma = 10 on the grid (continuum k0^2 / 2 + 1 / (8 sigma^2)) | 0.50082722 | 0.50125 | 8.43e-04 |
| `packet-centre` | centre of a free packet (k0 = 1.5, sigma = 2) after t = 30, started at -40 (theory -40 + k0 t) | 4.9524809 | 5 | 9.50e-03 |
| `packet-width` | its width after t = 30 (theory sigma sqrt(1 + (t / 2 sigma^2)^2)) | 7.7398195 | 7.7620873 | 2.87e-03 |
| `packet-width-0` | width of the packet as launched (theory sigma = 2) | 2 | 2 | 2.22e-16 |
| `packet-norm-0` | wave_norm right after wave_gaussian (theory 1) | 1 | 1 | 0.00e+00 |
| `packet-energy` | its mean energy (theory k0^2 / 2 + 1 / (8 sigma^2) = 1.125 + 0.03125) | 1.1556337 | 1.15625 | 5.33e-04 |
| `group-speed-k1` | speed of the packet centre at k0 = 1 on the game's grid (dx 0.1, dt 0.05) (theory of the scheme: sin(k dx) / dx / (1 + (E dt / 2)^2)) | 0.99816209 | 0.99817846 | 1.64e-05 |
| `group-speed-k1-ideal` | the same against the continuum value k0 = 1 | 0.99816209 | 1 | 1.84e-03 |
| `group-speed-k3` | speed at k0 = 3 (theory of the scheme) | 2.9186797 | 2.9188113 | 4.51e-05 |
| `group-speed-k3-ideal` | the same against the continuum value 3 | 2.9186797 | 3 | 2.71e-02 |
| `continuity` | largest difference between the rate of change of the probability beyond the barrier and the current through its edge, over 3300 steps (theory 0) | 4.7181743e-14 | 0 | 4.72e-14 |
| `current-integral` | that current added up over the run against the probability found beyond the barrier at the end | 0.35012563 | 0.35012563 | 8.57e-14 |
| `current-peak` | largest current through the edge [probability per unit time] | 0.012537088 | 0 | 1.25e-02 |
| `barrier-none` | barrier_transmission with no barrier (theory 1) | 1 | 1 | 0.00e+00 |
| `barrier-game` | plane wave k = 1 at the standard barrier V = 0.6, width 2: E / V = 0.83 (theory: the tunnelling formula) | 0.34874972 | 0.34874972 | 2.22e-16 |
| `barrier-at-top` | exactly at E = V = 0.6 (theory 1 / (1 + V w^2 / 2)) | 0.45454545 | 0.45454545 | 0.00e+00 |
| `barrier-resonance` | at the first resonance above the barrier, q w = pi (theory 1) | 1 | 1 | 0.00e+00 |
| `barrier-continuity` | jump of the formula across E = V, between E = V (1 - 1e-9) and E = V (1 + 1e-9) (theory 0) | 1.2892565e-09 | 0 | 1.29e-09 |
| `barrier-thick` | a tall, thick barrier: k = 0.5, V = 5, width 4 (theory about 16 E (V - E) / V^2 exp(-2 kappa w)) | 5.5257588e-12 | 5.5257588e-12 | 2.28e-11 |
| `tunnel-sim` | transmitted probability of the simulated packet at V = 0.6 (theory: the packet-averaged formula) | 0.35012579 | 0.35097437 | 2.42e-03 |
| `tunnel-plane` | the packet-averaged formula at V = 0.6 against the single plane wave k = 1 | 0.35097437 | 0.34874972 | 6.38e-03 |
| `tunnel-worst` | largest relative gap between simulation and packet formula over 16 heights, where T is above 0.01 | 0.0053290521 | 0 | 5.33e-03 |
| `tunnel-free` | simulated transmission with no barrier (theory 1) | 1 | 1 | 3.52e-09 |
| `cn-norm-60` | norm after 60 Crank-Nicolson steps (theory 1) | 1 | 1 | 4.22e-15 |
| `euler-norm-60` | log10 of the norm after 60 explicit Euler steps on the same grid (unstable: it grows without bound) | 90.277811 | 0 | 9.03e+01 |
| `cn-norm-big-step` | norm after 50 Crank-Nicolson steps of dt = 10, 200 times the game's (theory 1: unitary for any step) | 1 | 1 | 1.69e-12 |
| `thomas-residual` | largest residual of (1 + i dt H / 2) psi_new = (1 - i dt H / 2) psi_old over the 3900 sites after one step (theory 0) | 1.6883058e-16 | 0 | 1.69e-16 |
| `step-reverse` | largest difference from the start after one step forward and one with dt reversed (theory 0) | 1.2794688e-16 | 0 | 1.28e-16 |
| `order-time` | slope of log(error) against log(dt) between dt = 0.1 and 0.025, same grid, reference dt = 0.0016 (theory 2) | 2.0021511 | 2 | 1.08e-03 |
| `error-game-dt` | L2 distance from the reference at the game's dt = 0.05 after t = 40 (a wave function of norm 1) | 0.0016229679 | 0 | 1.62e-03 |
| `ground-energy` | mean energy of the harmonic ground state on the grid (theory 1/2) | 0.49992189 | 0.5 | 1.56e-04 |
| `ground-density` | largest relative change of the density at the centre over t = 26, two periods of the phase (theory 0) | 0.00031353766 | 0 | 3.14e-04 |
| `ground-phase` | time at which the real part first crosses zero (theory pi / (2 E) = pi) | 3.15 | 3.1415927 | 2.68e-03 |
| `wall-norm` | smallest total probability while a packet reflects off the end of the grid (theory 1: nothing leaves) | 1 | 1 | 6.66e-16 |
| `wall-return` | mean position after t = 60: started at 20 moving right at 1, wall at 49.9 (theory of a perfect mirror: 2 x 50 - 20 - 60 = 20) | 20.114439 | 20 | 5.72e-03 |
| `wall-turn` | furthest the mean position gets (the wall is at 49.9) | 45.61204 | 0 | 4.56e+01 |
| `demo-steps` | time at the end of the standard demonstration (theory 3300 x 0.05) | 165 | 165 | 0.00e+00 |
| `demo-right` | probability beyond the barrier at the end (theory: the packet formula shown on screen) | 0.35012563 | 0.35097437 | 2.42e-03 |
| `demo-sum` | largest departure of left + inside + right from 1 during the run (theory 0) | 4.6629367e-15 | 0 | 4.66e-15 |
| `demo-bins-area` | sum of the 390 displayed densities x bin width 1 (theory 1) | 1 | 1 | 1.38e-13 |
| `demo-edges` | probability in the 20 bins at each end of the grid at the end (the hard walls are not reached) | 3.7758678e-18 | 0 | 3.78e-18 |
| `demo-energy` | QW_ENERGY at the end (theory: the packet's k0^2 / 2 + 1 / (8 sigma^2)) | 0.50082722 | 0.50125 | 8.43e-04 |
| `demo-locked` | barrier height after qw_controls is called in the demonstration (theory 0.6: controls locked) | 0.6 | 0.6 | 0.00e+00 |
| `half-height` | barrier height found by qw_half_height (the packet formula there should be 0.5) | 0.5 | 0.5 | 4.44e-16 |
| `half-height-value` | that height, in units where the packet's energy is 0.5 | 0.50038234 | 0 | 5.00e-01 |
| `half-right` | probability beyond the barrier at the end of the half-through demonstration (theory 0.5) | 0.4988974 | 0.5 | 2.21e-03 |
| `manual-left` | barrier position after asking for 13.2 (theory 14: snapped to the 2-wide grid of the barrier) | 14 | 14 | 0.00e+00 |
| `manual-height` | barrier height after asking for 9 (theory 1.5: clamped) | 1.5 | 1.5 | 0.00e+00 |
| `manual-left-min` | position after asking for -500 (theory -40) | -40 | -40 | 0.00e+00 |
| `manual-height-min` | height after asking for -1 (theory 0) | 0 | 0 | 0.00e+00 |
| `manual-clamp` | time after one call asking for 5000 steps (theory 400 x 0.05: one call is clamped) | 20 | 20 | 0.00e+00 |
| `manual-launch` | time after qw_launch (theory 0: a fresh packet) | 0 | 0 | 0.00e+00 |
| `manual-real` | qw_real in the bin just right of the packet centre over the square root of qw_density there: the bin centre is 0.5 from the packet centre (theory cos(k0 x 0.5)) | 0.87765896 | 0.87758256 | 8.71e-05 |
| `layers-single` | largest difference between one transfer-matrix layer and the closed-form barrier formula, V = 0.6, width 2, 300 energies (theory 0) | 1.1270024e-10 | 0 | 1.13e-10 |
| `layers-sum` | largest |T + R - 1| for that layer (theory 0: the current is conserved) | 4.0880832e-10 | 0 | 4.09e-10 |
| `layers-sum-5` | largest |T + R - 1| for an uneven stack of five layers, 200 energies (theory 0) | 1.5396215e-09 | 0 | 1.54e-09 |
| `layers-gap0` | largest difference between two barriers of width 1 with no gap and one barrier of width 2 (theory 0) | 1.4482726e-10 | 0 | 1.45e-10 |
| `fp-diff` | largest difference between the transfer matrices and the Fabry-Perot closed form for two barriers (V = 1, width 1, gap 4), 599 energies (theory 0) | 4.1078252e-15 | 0 | 4.11e-15 |
| `res-e1` | first resonance energy, the peak of T found by double_barrier_resonance (theory: below the lowest box level pi^2 / (2 L^2) = 0.3084) | 0.15815141 | 0.30842514 | 4.87e-01 |
| `res-e2` | second resonance energy (box level 2 pi^2 / L^2 = 1.2337) | 0.63758054 | 1.2337006 | 4.83e-01 |
| `res-t1` | T at the first resonance (theory 1: a symmetric pair transmits fully) | 1 | 1 | 2.44e-15 |
| `res-t2` | T at the second resonance (theory 1) | 1 | 1 | 6.66e-16 |
| `res-phase1` | round-trip phase 2 arg r0 + 2 k L at the first resonance, reduced to (-pi, pi] (theory 0) | 1.2947135e-09 | 0 | 1.29e-09 |
| `res-phase2` | the same at the second resonance (theory 0) | 9.4550297e-09 | 0 | 9.46e-09 |
| `res-dark` | T of the pair at E = 0.30, between the resonances, against one barrier alone | 0.030181941 | 0.2773855 | 8.91e-01 |
| `res-asym` | highest T of an uneven pair (widths 1 and 1.5) near the first resonance (theory: below 1) | 0.65625186 | 1 | 3.44e-01 |
| `bw-gap-1` | largest |T - Lorentzian| within one width of the first resonance, barriers 1 wide (Gamma / E1 = 0.11) | 0.045408955 | 0 | 4.54e-02 |
| `bw-gap-15` | the same with barriers 1.5 wide (Gamma / E1 = 0.029) | 0.013313577 | 0 | 1.33e-02 |
| `bw-width-15` | width Gamma of that narrower line | 0.0047373465 | 0 | 4.74e-03 |
| `bw-ratio` | ratio of the two gaps against the ratio of Gamma / E1 (theory: the gap is first order in Gamma / E1) | 0.29319277 | 0.26436331 | 1.09e-01 |
| `decay-rate` | decay rate of the probability between the barriers, fitted on t in [30, 180], grid dx 0.05 (theory: the width Gamma of the first resonance) | 0.01710131 | 0.017320693 | 1.27e-02 |
| `decay-lifetime` | lifetime 1 / rate (theory hbar / Gamma) | 58.475052 | 57.734412 | 1.28e-02 |
| `decay-early` | probability still between the barriers at t = 30 (the part of the box state that is not the resonance leaves first) | 0.52494595 | 0 | 5.25e-01 |
| `gamma-semiclassical` | the classical estimate hbar v T1 / (2 L): speed sqrt(2 E1) over the round trip 2 L = 8, times one barrier's T at E1 (theory: Gamma, to order of magnitude) | 0.011008808 | 0.017320693 | 3.64e-01 |
| `dpacket-worst` | largest relative gap between simulated packets (sigma 10) and the packet-averaged transfer matrices over 19 energies where T > 0.01 | 0.0037616781 | 0 | 3.76e-03 |
| `dpacket-e1` | simulated packet sigma 10 sent at E1 (theory: the packet average, not 1) | 0.30864522 | 0.30844464 | 6.50e-04 |
| `dpacket-e1-20` | the packet average at E1 for sigma 20 (the browser's packet) | 0.50133551 | 0 | 5.01e-01 |
| `dpacket-e1-40` | the packet average at E1 for sigma 40 | 0.71711181 | 0 | 7.17e-01 |
| `dpacket-spread` | energy spread k0 / (2 sigma) of the sigma 10 packet at E1, against the width Gamma | 0.028120403 | 0.017320693 | 6.24e-01 |
| `dpacket-grid` | energy of the wave k1 on the browser's grid (dx 0.1) against E1: the grid's shift of the resonance | 0.15810973 | 0.15815141 | 2.64e-04 |
| `rs-right` | browser experiment at E1: probability beyond the pair at the end (theory: the packet average for sigma 20) | 0.50264475 | 0.50133551 | 2.61e-03 |
| `rs-time` | time at which that run stopped (the well had emptied below 1e-5 or the fast side neared the wall) | 822.65 | 0 | 8.23e+02 |
| `rs-well-peak` | largest probability held between the barriers during that run | 0.37566032 | 0 | 3.76e-01 |
| `rs-norm` | largest departure of the norm from 1 during that run (theory 0) | 7.0099482e-13 | 0 | 7.01e-13 |
| `rs-off` | the same experiment at E = 0.40, between the resonances (theory: the packet average) | 0.051152276 | 0.050990171 | 3.18e-03 |
| `rs-release` | browser 'release from the well' run on its grid (dx 0.1): decay rate fitted on [30, 200] (theory Gamma) | 0.017131596 | 0.017320693 | 1.09e-02 |
| `rs-clamp` | energy after asking for 9 (theory 0.75: clamped) | 0.75 | 0.75 | 0.00e+00 |
| `w2-norm` | largest |norm - 1| over 400 steps of the 2D scheme through the slit wall (theory 0) | 8.5931262e-14 | 0 | 8.59e-14 |
| `w2-norm-big` | norm after 50 more steps of dt = 2, 100 times the browser's (theory 1: unitary for any step) | 1 | 1 | 8.79e-14 |
| `w2-order` | slope of log(error) against log(dt) between dt = 0.005 and 0.0025, slit wall V = 60, reference dt = 0.0003125 (theory 2) | 1.9987392 | 2 | 6.30e-04 |
| `w2-order-coarse` | the same slope between dt = 0.04 and 0.02, where V dt = 2.4 is not small | -0.3692896 | 2 | 1.18e+00 |
| `w2-error-browser-dt` | L2 distance from the reference at the browser's dt = 0.02 after t = 1.6 (a wave function of norm 1) | 0.18292513 | 0 | 1.83e-01 |
| `w2-width` | largest relative gap between the packet's width in y and sigma sqrt(1 + (t / 2 sigma^2)^2) over t in [0, 4] (theory 0) | 0.00025053413 | 0 | 2.51e-04 |
| `w2-centre` | distance the centre moved in t = 4 at k = 2 (theory: the grid's group velocity sin(k dx) / dx times t) | 7.7784195 | 7.7883668 | 1.28e-03 |
| `w2-energy` | relative change of the mean energy of the free packet over the run (theory 0: with V = 0 the factors commute) | 1.110223e-15 | 0 | 1.11e-15 |
| `sl-spacing` | first bright fringe on the screen at L = 100 (lambda 2.5, d 8.8, a 2.2) (theory L tan(asin(lambda / d))) | 28.665421 | 29.629922 | 3.26e-02 |
| `sl-spacing-paraxial` | the same against the small-angle lambda L / d | 28.665421 | 28.409091 | 9.02e-03 |
| `sl-dky` | that fringe as a transverse wavenumber k y / sqrt(y^2 + L^2) (theory 2 pi / d) | 0.69254869 | 0.71399833 | 3.00e-02 |
| `sl-visibility` | fringe visibility around the centre of the screen (theory 1 for two equal slits) | 0.99931995 | 1 | 6.80e-04 |
| `sl-l1` | L1 distance between the measured screen and Fraunhofer of the Gaussian-lit slits (each of area 1; 0 = equal, 2 = disjoint) | 0.055430712 | 0 | 5.54e-02 |
| `sl-l1-ideal` | the same against the textbook cos^2 sinc^2 for even light | 0.052947277 | 0 | 5.29e-02 |
| `sl-through` | probability that passed the slits (x >= 1.8) at the end of the run | 0.22774889 | 0 | 2.28e-01 |
| `sl-absorbed` | probability the absorbing layers took during the run (theory: small; the run stops before the waves reach them) | 0.00040281122 | 0 | 4.03e-04 |
| `born-sd` | 20,000 particles in 50 bins: largest deviation from the measured intensity, in binomial standard deviations (theory: about 2.5 for 50 bins) | 2.7202806 | 0 | 2.72e+00 |
| `born-seed` | particle 7 with another seed minus particle 7 with seed 1 (a different draw: not 0) | 35.461902 | 0 | 3.55e+01 |
| `born-repeat` | particle 7 drawn again with seed 1 minus the first draw (theory 0: a pure function of seed and number) | 0 | 0 | 0.00e+00 |
| `superposition` | L1 distance between the sum of the two one-slit waves and the two-slit run (theory 0 if the wall only cuts the light) | 0.0021401808 | 0 | 2.14e-03 |
| `which-path` | central visibility when the phase on slit B is uniform on [-pi, pi] (theory: the one-slit envelope alone) | 0.14132368 | 0.16481759 | 1.43e-01 |
| `coherence-half` | coherence <e^{i phi}> for phi uniform on [-pi/2, pi/2] (theory sin(pi/2) / (pi/2)) | 0.63661977 | 0.63661977 | 0.00e+00 |
| `visibility-gap` | largest gap between the measured visibility and Fraunhofer's over 21 phase spreads (theory 0) | 0.023515106 | 0 | 2.35e-02 |
| `missing-order` | two slits d = 6, a = 3, lambda 2: intensity at ky = 2 (2 pi / d), the second order, over the central maximum (theory 0: d / a = 2) | 0.15298574 | 0 | 1.53e-01 |
| `first-order` | the same at the first order ky = 2 pi / d (theory: the envelope there, sinc^2(pi a / d)) | 0.48262442 | 0.40687923 | 1.86e-01 |
| `envelope-zero` | one slit a = 3: intensity at ky = 2 pi / a over its maximum (theory 0) | 0.17105686 | 0 | 1.71e-01 |
| `missing-order-thin` | the same second order behind a wall 0.2 thick, one grid cell (theory 0) | 0.012726393 | 0 | 1.27e-02 |
| `thin-leak` | probability that tunnels through that 0.2 wall with both slits closed (theory: small but not 0) | 0.054448613 | 0 | 5.44e-02 |
| `thick-leak` | the same through the browser's 0.8 wall (theory: about exp(-2 kappa 0.8)) | 6.5378826e-06 | 0 | 6.54e-06 |
| `kirchhoff-lean` | mean ky of the light from the upper slit alone, in units of k (Fraunhofer of a real aperture: 0) | 0.016678568 | 0 | 1.67e-02 |
| `absorb-hard` | probability back in the central 12 x 12 at t = 20 with hard walls (it bounced back) | 0.13149663 | 0 | 1.31e-01 |
| `absorb-layer` | the same with absorbing layers 4 thick (theory: small; what reached the edge is gone) | 4.7194183e-06 | 0 | 4.72e-06 |
| `absorb-norm` | total probability left with the layers at t = 20 | 3.1903475e-05 | 0 | 3.19e-05 |
| `sl-steps` | steps of the default run (lambda 2.5): until a free packet's centre would be at x = 9 (theory ceil(21 / v_g / dt)) | 436 | 436 | 0.00e+00 |
| `sl-clamp-lambda` | wavelength after asking for 9 (theory 4: clamped) | 4 | 4 | 0.00e+00 |
| `sl-clamp-width` | slit width after asking for 9 with the separation clamped to 4 (theory 3.0: at least 1 of wall between) | 3 | 3 | 0.00e+00 |
| `osc-e0` | lowest grid level, omega = 1, dx = 0.02 (theory 1/2) | 0.4999875 | 0.5 | 2.50e-05 |
| `osc-e9` | tenth grid level, omega = 1, dx = 0.02 (theory 19/2) | 9.497737 | 9.5 | 2.38e-04 |
| `osc-spacing` | E_9 - E_8, omega = 1 (theory 1) | 0.99954985 | 1 | 4.50e-04 |
| `osc-centre` | largest abs(<x> - 3 cos t) over two periods, x0 = 3 (limit 0.03) | 0.0047423705 | 0 | 4.74e-03 |
| `osc-width` | largest abs(variance - 1/2) over two periods (limit 0.005) | 0.0017668714 | 0 | 1.77e-03 |
| `well-e0-30` | lowest bound state, V0 = 30, a = 1, dx = 0.005 (theory -29.033494, the root) | -29.033538 | -29.033494 | 1.53e-06 |
| `well-e4-30` | fifth bound state, same well (theory -6.973316, the root) | -6.9754828 | -6.973316 | 3.11e-04 |
| `well-count-60` | bound states, V0 = 60, a = 1 (theory ceil(2 sqrt(120) / pi) = 7) | 7 | 7 | 0.00e+00 |
| `zener-p-1` | jump probability, gap 1, rate 1 (theory exp(-2 pi)) | 0.0018674376 | 0.0018674427 | 2.74e-06 |
| `zener-p-2` | the same at rate 2 (theory exp(-pi)) | 0.043213917 | 0.043213918 | 3.90e-08 |
| `zener-p-10` | the same at rate 10 (theory exp(-pi / 5)) | 0.53348695 | 0.53348809 | 2.14e-06 |
| `zener-p-100` | the same at rate 100 (theory exp(-pi / 50)) | 0.93909878 | 0.93910137 | 2.76e-06 |
| `zener-worst` | largest abs(jump probability - formula) over the eight sweeps of the test (limit 1e-4) | 3.6723426e-06 | 0 | 3.67e-06 |
| `zener-ratio` | jump probability at gap 2, rate 12 (theory: the same at gap 1, rate 3) | 0.12314426 | 0.12314426 | 0.00e+00 |
| `zener-slow` | jump probability at rate 0.2 (theory exp(-10 pi), limit 1e-6) | 9.9884968e-14 | 0 | 9.99e-14 |
| `zener-reach-50` | abs(jump probability - formula) at rate 10 when the sweep ends 50 gaps apart, not 200 | 0.0001048944 | 0 | 1.05e-04 |
| `zener-norm` | abs(total probability - 1) after the two sweeps of the figure (limit 1e-12) | 6.7057471e-14 | 0 | 6.71e-14 |
| `bloch-period-0.1` | time of the first return, force 0.1, hop 1 (theory 2 pi / F) | 62.838701 | 62.831853 | 1.09e-04 |
| `bloch-period-0.2` | the same at force 0.2 | 31.420198 | 31.415927 | 1.36e-04 |
| `bloch-period-0.4` | the same at force 0.4 | 15.711792 | 15.707963 | 2.44e-04 |
| `bloch-period-hop2` | the same at force 0.2 with hop 2 (theory: no change) | 31.429621 | 31.415927 | 4.36e-04 |
| `bloch-period-dt` | the same at force 0.2, hop 1 with the time step doubled to 0.02 | 31.433001 | 31.415927 | 5.44e-04 |
| `bloch-return` | probability of being in the initial state at the first return, force 0.2 (theory 1) | 0.99998842 | 1 | 1.16e-05 |
| `bloch-swing` | farthest mean position, force 0.2, hop 1 (theory 4 J / F exp(-1 / (8 sigma^2))) | 19.930675 | 19.930676 | 4.20e-08 |
| `bloch-norm` | largest abs(total probability - 1) over 1.2 periods, force 0.2 (limit 1e-10) | 5.4733995e-14 | 0 | 5.47e-14 |
| `bloch-free` | mean position after 20 time units without force, wavenumber pi / 2 (theory 2 J t exp(-1 / (8 sigma^2))) | 39.861325 | 39.861352 | 6.85e-07 |
