# Quantum Wave Hopper

A Crank–Nicolson solver for the one-dimensional time-dependent Schrödinger equation in C11 + libm. The physics source of truth is `src/wave.c`.
It has the terminal version, CSV/SVG/GIF output, and a browser observation screen that runs the same C computation as WASM (`src/observer.c` + `web/`).

- Units are ħ = m = 1. The grid of 3,900 points, Δx 0.1, Δt 0.05 and the barrier width 2 are the same as in the terminal version.
- JavaScript only draws and reads input. The time evolution of the wave function, the probabilities and the theoretical transmission are computed in C.
- The illustrated background and the guide Hop are decoration. Hop is only placed at the density maximum and is not a measured particle position (stated on screen and in the README).
- There is no saving and no server API. Keep the existing outputs (CSV/SVG/GIF) and the physics model. Randomness exists only in the counters of the story layer (`src/farside.c`) and the double-slit particles (`sl_particle`),
  as address-based draws keyed by (seed, night, dial, particle number) and (seed, particle number). The solver uses no randomness.
- Verify with `make test` (comparison with analytic solutions and conservation laws + the adapter) / `make bench` (native trace) / `make plots` / `make web` / `make smoke`.
  On machines without a native cc, build the native parts with `make -j4 test bench quantum-wave-hopper` in a container with gcc,
  then enable Emscripten and run `make web && node scripts/smoke.cjs` locally.
- The theory handbook is `docs/theory/`. `make theory-figs` regenerates the figures and the table of measured values from `tests/theory_figs.c`, and `make theory-check`
  fails on gaps in the coverage table (statement → page → figure → function → test), broken links, vanished function names and public functions not listed. When adding a law or rule, add its page, figure and table row in the same PR.
  Keep the "37 statements" in the README equal to the number of rows in the table.
- On phones (width 720px or less, height 500px or less, touch first), every text in the DOM and on the canvas is 14 CSS px or more, and controls are 44 CSS px or more. `make smoke` measures at 390×844 and 844×390. `window.__tmGate` is read only.
- Format, lint and type-check with `make fmt` / `make check-style` (clang-format, clang-tidy, -Werror, Ruff, mypy strict, Biome, tsc --checkJs; versions in uv.lock and package-lock.json). No suppression comments or exclusions.
  `web/physics.d.mts` holds the types of `dist/physics.mjs` made by `make web` (kept by hand in step with EXPORTED_FUNCTIONS in the Makefile and the C declarations). On machines where the C library headers are not in the default place, use `TIDY_EXTRA="-isystem <dir>"`.
- CI is only the light PR gate (`make test && make plots` in docker build, and `make check-style`). The WASM build, screenshots and E2E are local only.
- Public repository. Commits and PRs carry no generative-AI signature and no private information (check for private information and review the diff before publishing).
- Real screenshots are in `docs/images/` (taken by `make smoke`); the original artwork, its prompts and the decisions are in `assets/art/` and `docs/art-direction.md`.

## Harmonic oscillator (issue #101)

- `src/oscillator.c` finds the levels of the grid Hamiltonian in V = ω²x²/2 by Sturm bisection and prepares and kicks coherent states for the unchanged `wave_step`. Only `./quantum-wave-hopper --oscillator` and page 7 of the handbook (S35) use it.

## Finite square well (issue #102)

- `src/well.c` finds the bound states of the grid Hamiltonian with a square well by Sturm bisection. Only `./quantum-wave-hopper --well` and page 8 of the handbook (S36) use it.

## Landau–Zener transition (issue #106)

- `src/zener.c` integrates a two-level system swept through an avoided crossing (the exact exponential of H at the middle of each step) and measures the jump probability. Only `./quantum-wave-hopper --sweep` and page 9 of the handbook (S37) use it.

## Bloch oscillations (issue #105)

- `src/bloch.c` steps a packet along a chain of sites with hopping and a constant force by Crank–Nicolson (a tridiagonal solve of its own; `src/wave.c` is unchanged) and measures its position and its return to the initial state. Only `./quantum-wave-hopper --bloch` and page 10 of the handbook (S38) use it.

## Double barrier (M2, issue #2)

- The physics is in added functions of `src/wave.c` (the transfer matrix `layers_transmission`, the resonance search `double_barrier_resonance`, packet averages, time-evolution experiments). Existing functions and outputs do not change.
- The browser's second experiment is a separate adapter `src/resonance.c` (`rs_*`, a grid of 11,000 points x ∈ [−400, 700), Δx 0.1) and `web/resonance.mjs` (drawing only). `make bench` writes `build/resonance-trace.csv`, and `make smoke` compares it with the WASM.
- The terminal output is `./quantum-wave-hopper --resonance docs` (`docs/resonance.svg`, `docs/resonance.csv`, part of `make plots`). Page 5 of the theory handbook (S20 to S25).

## Double slit (M3, issue #3)

- The 2D physics is a separate file `src/wave2d.c` (alternating-direction Crank–Nicolson: C_x(Δt/2) C_y(Δt) C_x(Δt/2); each factor is exactly unitary by the Cayley transform, and Strang symmetry gives second order in time). The 1D `src/wave.c` and the existing outputs do not change.
- The browser's third experiment is `src/slits.c` (`sl_*`, 256×256, Δx 0.2, Δt 0.02, a wall 0.8 thick with V=60, an absorbing layer of 4) and `web/slits.mjs` (drawing only; C paints the image as RGBA and JS reads it from `HEAPU8`). The far screen is computed from the transverse momentum distribution at x ≥ 1.8 (L = 100 is virtual).
- Particle landings come from the splitmix64 counter of `sl_particle` (seed, number) and never feed back into the solver. The sideways scatter of the dots is a fixed hash in JS (decoration).
- `make bench` writes `build/slits-trace.csv`, and `make smoke` compares it with the WASM (values to 1e-9, byte sums of the images). The terminal output is `./quantum-wave-hopper --slits docs` (`docs/slits.svg`, `.csv`, `.gif`, part of `make plots`). Page 6 of the theory handbook (S26 to S34).
- The 2D time error is large inside the wall (V Δt = 1.2), but the far screen does not change when Δt is cut to 1/4. A thick wall is not Fraunhofer's thin screen (S30).

## The story layer "The Far Side" (M5, issue #7)

- Scenes, choices and numbers are in `src/farside.c` (C), and the text in `web/story.mjs` (English and Japanese). The probability that a particle is found on the far side is the observatory's own result
  (`farside_transmission` = the observer's P(x > barrier)), and the story does not change it (`[physics]` in `tests/test_farside.c` checks a bit-for-bit match with the Wave API).
  The story may change only the number of particles per shot, the battery, the time, Agnes's second reading and what happens when the battery runs out.
- Scenes open only at fixed progress points (before the first night, and at the seal that ends a night). Heavy scenes (letter, fall, dark) show no banner.
- `make story` writes `docs/narrative/{play-order,ablation,tension}.json`, and `make test` re-runs 8 rows and enforces a character-for-character match and no duplicate seeds.
  If the numbers change, regenerate with `make story`. The evidence in beats.json is the text of `web/story.mjs` as is.
- Page 4 of the theory handbook (S15 to S19) holds the story rules.
- Story playback controls (#22): there are 0 time-driven story scenes (a scene waits until a choice is pressed; the bar, the demo and the clock run on game time). A PR that adds a time-driven scene must add skip, 2x fast-forward, 0.5x slow motion, pause and resume at the same time.

## BGM (2026-11-27, issue #29)

- Only the browser version has BGM. `cue()` in `web/bgm.mjs` picks the track from the screen: the observatory, double barrier and double slit = lab (the base ballad); the nights of The Far Side = night (the battle role, pulse); scenes = story (0.7x, 0.4x in heavy scenes); dawn = dawn. All instrumental. The terminal version, GIF and CSV/SVG are silent.
- The tracks are original generations with ACE-Step 1.5 (MIT), made from `docs/bgm/plan.json`, and only those that passed the gate in `scripts/bgm_bake.py` without loosening it (`docs/bgm.md`; `pick` only chooses among candidates that passed). No third-party audio. Nothing is loaded before the first interaction.
- Mute with ♪ (44px) or M. It is also cut at the output (master). `node scripts/bgm-smoke.cjs` (local only) checks it.

## Exception for the original M4 artwork

Original artwork generated with a local Stable Diffusion 1.5 (stable-diffusion.cpp, CPU, no API key)
(the observatory background and the guide robot Hop) is allowed. It is drawn as the browser background, the guide's portrait and the marker on the density.
No names or designs from existing works, real people, third-party images, external audio or external fonts. Keep the distribution, artwork included, at 10,000,000 B or less.

## Branches

- Work branch → pull request into `dev` (development and checks) → production only through a pull request from `dev` into `main` (merge commit). `main` is protected: pull request required, no force push, no deletion. Do not push to `main` directly.
