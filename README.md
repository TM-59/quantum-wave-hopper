# quantum-wave-hopper

Steer a quantum wave packet at a potential barrier and tune how much tunnels through. A C11 solver for the 1D time-dependent Schrödinger equation (Crank–Nicolson, unitary) with a terminal view.

![demo](docs/demo.gif)

**Theory handbook**: [docs/theory/](docs/theory/README.md) — 38 statements (the Schrödinger equation, the Gaussian packet, group velocity on a grid, the probability current, barrier transmission and tunnelling, the Crank–Nicolson scheme and its unitarity, the tridiagonal solve, accuracy, the hard walls, the program's rules, the rules of the story layer, and two barriers: transfer matrices, resonant tunnelling, the Breit–Wigner line and the lifetime ħ/Γ; and two dimensions: the alternating-direction Crank–Nicolson step, the far screen and Fraunhofer, the thick-wall limit, which path and coherence, Born's rule one particle at a time, absorbing layers; the harmonic oscillator: its levels and the coherent state; the finite square well; the Landau–Zener transition of a swept two-level system; and Bloch oscillations on a tilted chain), each with its equation, assumptions, derivation, code, tests and a figure. `make theory-figs` regenerates the figures and the measured values; `make theory-check` checks the coverage table.

## Browser observatory

The same C solver, compiled to WebAssembly, drives a browser view: place and raise the barrier, launch the packet and read how the probability splits. Reflected density is orange, transmitted density is blue (colour-blind-safe Okabe–Ito pair), the barrier is read on the right-hand `V` axis and the packet's mean energy ⟨E⟩ is the dashed line. Two locked experiments show the standard barrier (V = 0.6) and the height for which the exact formula gives exactly half.

| Terminal (before) | Browser observatory (after) |
|---|---|
| ![terminal](docs/images/before-terminal.jpg) | ![observatory](docs/images/observatory.jpg) |

![splitting](docs/images/splitting.jpg)
![split complete](docs/images/split-complete.jpg)
![half through](docs/images/half-through.jpg)
![mobile](docs/images/mobile.jpg)

## The story: The Far Side

Five nights on a ridge before the power line is cut. Agnes, the observatory's last keeper, asks Hop for five calibrations of the Wall: each night a barrier height whose far-side share lands inside the band she names. Turn the dial, **fire** shots of single particles at the barrier (the counter clicks for each one found on the far side), and **seal** a setting. Every particle goes through with exactly the probability the solver computes for that height; the story never changes it, it only changes how many particles a shot sends, the battery, the hours and whether anyone reads the counter twice. A seal outside the band fails the check. Seven scenes, two choices, two endings, English and Japanese (the button in the top bar).

| Dusk | A night: one shot of 60 particles | The letter |
|---|---|---|
| ![dusk](docs/images/story-dusk.jpg) | ![night](docs/images/story-night.jpg) | ![letter](docs/images/story-letter.jpg) |
| **The fall** | **Dawn (the counter whole)** | **Dawn (its cells)** |
| ![fall](docs/images/story-fall.jpg) | ![dawn whole](docs/images/story-dawn-whole.jpg) | ![dawn cells](docs/images/story-dawn-cells.jpg) |

![frost](docs/images/story-frost.jpg)
![radio](docs/images/story-radio.jpg)
![dark](docs/images/story-dark.jpg)
![Japanese](docs/images/story-ja.jpg)
![story on a phone](docs/images/story-mobile.jpg)

`make story` plays the five nights with a human-like operator and writes [docs/narrative/](docs/narrative/) (the order of the scenes per seed, the outcomes with story numbers on, off, one scene off and per choice path, and per-night crises over 192 runs); `make test` re-runs rows of it and requires them verbatim. The rules are page 4 of the theory handbook.

The painted backdrop and Hop, the observatory's small robot guide, are original illustrations generated locally (see [docs/art-direction.md](docs/art-direction.md)). Hop rests on the highest point of the computed density; that is decoration, not a measured particle position.

## Two barriers: resonant tunnelling

Below the observatory a second experiment puts two barriers (height 1, width 1, four apart) in the packet's way. One of them alone passes about a third of a wave of energy 0.3; the pair passes 3 %. But at two energies, **E₁ = 0.158** and **E₂ = 0.638**, the wave runs back and forth between the walls in step and the pair passes everything (T = 1 to 15 digits). Pick an energy with the slider or tune to a resonance and send a packet (σ = 20); the close-up shows the probability piling up between the walls and the chart shows each run on the line T(E). "Release a wave from the well" puts a standing wave between the barriers and times its escape: it decays as exp(−Γ₁t) with the width Γ₁ = 0.0173 of the first line, a lifetime ħ/Γ₁ = 58.

| On resonance: the gap fills | The run complete | Released from the well |
|---|---|---|
| ![pile-up](docs/images/two-barriers-pileup.jpg) | ![on resonance](docs/images/two-barriers.jpg) | ![release](docs/images/two-barriers-release.jpg) |

![two barriers on a phone](docs/images/two-barriers-mobile.jpg)

The transmission is computed by transfer matrices (`layers_transmission`) and checked against an independent Fabry–Pérot closed form (4e-15). Simulated packets match the packet-averaged line within 0.4 % at 19 energies, and the decay rate measured from the time evolution matches Γ₁ within 1.3 %. The terminal writes the line and the simulated points with `./quantum-wave-hopper --resonance docs`:

![resonance](docs/resonance.svg)

The theory is page 5 of the [handbook](docs/theory/05-double-barrier.md).

## Two slits: interference of one wave

The third experiment solves the Schrödinger equation in two dimensions (256 × 256 points, Δx = 0.2) with an alternating-direction Crank–Nicolson step: each factor is a Crank–Nicolson step along one axis, so the scheme stays exactly unitary (norm to 9e-14) and is second order in time. A packet of wavelength λ meets a wall with two slits; the screen 100 away is computed from the wave's transverse momentum and drawn against Fraunhofer's prediction. Choose λ, the separation d and the width a; close a slit, or watch which slit the wave took (a random phase on one path, whose spread Φ fades the fringes by sin Φ / Φ); then particles land one at a time by Born's rule and build the fringes.

At λ = 2.5, d = 8.8, a = 2.2 the first bright fringe sits at 28.7 on the screen against L tan(asin(λ/d)) = 29.6 (λL/d = 28.4), the visibility is 0.999, and the screen is within 0.055 (L1, of 2) of Fraunhofer for the Gaussian-lit slits. Watching which slit drops the visibility to 0.14, the slope of the one-slit envelope.

| Both slits open | Watching which slit | One slit |
|---|---|---|
| ![two slits](docs/images/two-slits.jpg) | ![watched](docs/images/two-slits-watched.jpg) | ![one slit](docs/images/two-slits-one.jpg) |

![two slits on a phone](docs/images/two-slits-mobile.jpg)

The terminal writes the screen for two slits, one slit and watched, and an animation of the wave with particles landing, with `./quantum-wave-hopper --slits docs`:

![slits](docs/slits.svg)
![slits animation](docs/slits.gif)

The theory is page 6 of the [handbook](docs/theory/06-double-slit.md).

## Run

```sh
make && ./quantum-wave-hopper          # interactive
./quantum-wave-hopper --snapshot       # one frame, no terminal needed
./quantum-wave-hopper --gif docs/demo.gif  # scripted tunnelling run as an animated GIF
./quantum-wave-hopper --resonance docs     # two barriers: docs/resonance.svg and docs/resonance.csv
./quantum-wave-hopper --slits docs         # double slit: docs/slits.svg, docs/slits.csv and docs/slits.gif
./quantum-wave-hopper --oscillator         # kick a packet (k / j) in a parabolic well and watch it swing
./quantum-wave-hopper --well               # deepen (w / s) or widen (a / z) a square well and watch bound states appear
./quantum-wave-hopper --sweep              # sweep two levels through their avoided crossing faster (f) or slower (s): jump or follow
./quantum-wave-hopper --bloch              # tilt a chain of sites more (w) or less (s): the packet swings out and comes back
make test && make plots                # unit tests and docs/*.svg
docker build -t quantum-wave-hopper .  # same, reproducibly
make web && make play                  # browser observatory at http://localhost:4216 (needs emcc)
make smoke                             # native/WASM comparison, real controls, the story played to both endings, screenshots (needs Playwright)
make story && make story-check         # the story bench: regenerate docs/narrative, or compare it byte for byte
```

Local-only standard entrypoints (M61):

```sh
make check        # unit + requirement trace + bench + smoke
make test-unit    # the programs of make test, plus the docs/theory contract
make test-trace   # only testcases named [REQ-...], joined with docs/requirements.md
make test-perf    # make bench
make test-e2e     # make smoke
```

Each program is one CTest testcase (`tests/ctest/CMakeLists.txt`). The shared local runner (`tm test`, found through `TM_TEST_CONTEXT`) runs them in a temporary copy of the tracked files and writes git-ignored `test-results/<run_id>/<kind>.xml` and `test-results/summary.json`. Needs `cc`, `cmake`/`ctest`, Python 3.14; the smoke also needs `emcc` and Playwright in the npm cache. Kinds not adopted and why: `test-inventory.json`.

Keys: `space` relaunch the packet, `a`/`d` move the barrier, `w`/`s` change its height, `p` pause, `q` quit. Goal: let exactly half of the packet through. In the browser story: `w`/`s` turn the dial, `space` fires a shot, `e` seals.

## Model

With `ħ = m = 1`: `i ∂ψ/∂t = −½ ψ'' + V ψ`. Crank–Nicolson, `(1 + iΔt H/2) ψⁿ⁺¹ = (1 − iΔt H/2) ψⁿ`, is unitary, so the norm is conserved to rounding error. The tridiagonal system is solved by the Thomas algorithm.

## Results

A packet (σ = 10, k₀ = 1) hits a barrier of height 0.6 and width 2. Simulated transmission matches the exact rectangular-barrier formula averaged over the packet's momentum spread, within 0.3 % for all k₀ in 0.6–1.6.

![density](docs/density.svg)
![transmission](docs/transmission.svg)

| k₀ | T simulated | T theory |
|----|-------------|----------|
| 0.6 | 0.0846 | 0.0844 |
| 1.0 | 0.3501 | 0.3510 |
| 1.6 | 0.9446 | 0.9457 |

## Tests

`tests/test_wave.c` checks: norm conservation (1e-10), free packet motion, spreading `σ√(1+(t/2σ²)²)` and energy, harmonic-oscillator ground state stays stationary, barrier formula limits and resonance, simulated tunnelling vs theory (5 %), renderer bounds; for two barriers: transfer matrices against the single-barrier formula and T + R = 1, against the Fabry–Pérot closed form, full transmission at both resonances, the Breit–Wigner line, simulated packets against the packet-averaged line (1 %), and the decay rate from the well against the width Γ₁ (3 %).

`tests/test_resonance.c` checks the browser's two-barrier adapter: it finds the same resonances, clamps its controls, a packet on resonance passes as the packet theory says (1 %) while filling the gap, and the released wave decays at Γ₁ (3 %).

`tests/test_slits.c` checks the 2D solver and the double slit: a free packet moves at the grid's group velocity and spreads across its motion as σ√(1+(t/2σ²)²), the norm stays 1 to 1e-12 through the slit wall and for Δt = 2, the error falls as Δt², the Fraunhofer quadrature equals the closed form, the screen matches Fraunhofer (fringe positions, first fringe within 5 %, visibility above 0.95), one slit has no fringes, watching which slit removes them and the unwatched sum equals the two-slit run, and 40,000 particles follow the screen within 4.5 standard deviations.

`tests/test_farside.c` checks the story layer: the share it uses is the Wave API's bit for bit, the counter pools to it, every scene's numbers, the scene order, quiet heavy scenes, each scene's effect and both choices.

`tests/test_observer.c` checks that the browser adapter evolves exactly the same ψ as the Wave API, conserves the norm, matches the packet-averaged theory within 1 % for V = 0.6, and that the "exactly half" height (bisection on the exact formula, V ≈ 0.5004) transmits 0.4989 in the solver. `scripts/smoke.cjs` compares WASM with the native trace (results in `docs/validation.json`).

## Roadmap

See the Issues: time-dependent potentials.

Part of a series of small C physics toys, tracked in [algo-vis-panel](https://github.com/TM-59/algo-vis-panel/issues/6). MIT licensed.
