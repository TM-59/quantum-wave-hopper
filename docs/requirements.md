# Requirements (quantum-wave-hopper)

Taken from the current code and tests; the limits come from the README Tests section and the test programs.
The `make check` trace collects only CTest testcases (`tests/ctest/CMakeLists.txt`) named with an ID below (M61).
The mapping is a declared name, not a proof that the requirement is met.

### REQ-wave-physics
The 1D solver keeps the norm (1e-10), moves and spreads a free packet as σ√(1+(t/2σ²)²), keeps the oscillator ground state,
matches the barrier formula and simulated tunnelling within 5 %; the browser adapter evolves the same ψ and matches the
packet-averaged theory within 1 %.
Tests: `test_wave`, `test_observer`.

### REQ-oscillator
The harmonic oscillator (`src/oscillator.c`): the ten lowest grid levels for ω = 1 and ω = 2 within 0.1 % of ω(n + ½), and a coherent state whose centre follows the classical x(t) within 1 % of the amplitude and whose variance stays within 1 % of 1/(2ω).
Tests: `test_oscillator`.

### REQ-finite-well
The finite square well (`src/well.c`): every bound state of the grid within 1e-3 V₀ of the root of its transcendental equation for V₀ = 10 and 30, and ⌈2z₀/π⌉ bound states for six depths.
Tests: `test_well`.

### REQ-landau-zener
The Landau–Zener transition (`src/zener.c`): the jump probability of an integrated sweep within 1e-4 of exp(−2πΔ²/v) for eight pairs of gap and rate, unchanged within 1e-6 when Δ²/v is kept, below 1e-6 for a slow sweep and above 0.99 for a fast one, with the total probability kept within 1e-12.
Tests: `test_zener`.

### REQ-bloch
Bloch oscillations (`src/bloch.c`): a packet on a tilted chain returns to its initial state (probability above 0.999) after a time within 0.2 % of 2π/F for three forces and two hopping amplitudes, swings out by 4J/F within 0.1 %, runs away at 2J without the force, and keeps the total probability within 1e-10.
Tests: `test_bloch`.

### REQ-resonance
Two barriers: transfer matrices against the closed forms, T + R = 1, full transmission at the resonances, the Breit–Wigner line,
packets on resonance within 1 % and decay at Γ₁ within 3 %, in the browser adapter.
Tests: `test_resonance`.

### REQ-double-slit
The 2D solver keeps the norm to 1e-12, its error falls as Δt², the screen matches Fraunhofer (first fringe within 5 %,
visibility above 0.95), one slit or watching the slit removes the fringes, 40,000 particles follow the screen.
Tests: `test_slits`.

### REQ-far-side
The story layer uses the Wave API's share bit for bit; scene order, every scene's numbers, quiet heavy scenes, both choices,
and the representative `docs/narrative/` rows byte for byte.
Tests: `test_farside`, `story_bench --check`.
