# First-time onboarding (B1 to B5)

Part B (tutorial) of parent #35: the first time through the observatory and the story "The Far Side" (#71 to #73).
The onboarding card (top right of the observatory chart, below the night bar) points at one control and waits until C reports the result of that control.
The card presses nothing and does not change the C values (wave function, probabilities, counters, battery, time). Read and skipped onboardings are remembered only for this tab (not saved).
The card's words are in `web/lessons.mjs` (English and Japanese), and the card is `createCoach` in `web/coach.mjs`.

## Steps, and the C value that counts as progress

| Onboarding | Step | Control pointed at | Condition to move on (C value, input on this screen) |
| -- | -- | -- | -- |
| Observatory #71 | 1/5 | Barrier height V (W / S) | moved the barrier yourself (manual barrier, `mode` = 0) |
| | 2/5 | Launch (Space) | `time` > 0 |
| | 3/5 | Pause (P) | paused with `time` > 0, not yet split (`done` = 0) |
| | 4/5 | the observatory chart | split (`done` = 1). It says Hop is a decoration at the density maximum |
| | 5/5 | Exactly half | `mode` = 2 (restarted from the fixed condition) |
| Story #72 | 1/4 | the scene's answer | the scene closed (`scene` < 0). You choose |
| | 2/4 | the dial (Barrier height V) | turned the dial yourself |
| | 3/4 | fire | `shots` ≥ 1 |
| | 4/4 | seal | the seal result came out (`loud`, `failures`, `banner` = not yet, `scene`) |

Units are ħ = m = 1 (energy and length). The story never shows the solver's fraction; only the counter is visible (and the card says so).

## The first time a new mechanic appears (story, #73)

A short card with a blue frame shows for 6 s, once (for this tab).

| Mechanic | Signal (C value) | Gist of the card |
| -- | -- | -- |
| Battery in the red | `power` < `redLine` (2 shots) | firing now counts as "fired in the red" |
| Agnes's second reading | `banner` = FB_NOT_YET | fire more. Not a failure |
| Battery dead | `banner` = FB_BLACKOUT, FB_SUN | the night waits and the time grows. Not a failure |
| Failed inspection | `failures` > 0 | counts as a failure, but the night goes on |

## Double barrier and double slit (B4 #74)

The cards sit at the top right of each chart (`web/labcoach.mjs`, cards `rs-coach` and `sl-coach`). They start when half of the chart (`#rs-scene`, `#sl-wave`) is on screen.
The conditions use only the C snapshot (`window.rsView.snapshot`, `window.slView.snapshot`) and your own input on this screen. The cards never send, never stop, and never change the C values.

| Onboarding | Step | Control pointed at | Condition to move on (C value, input on this screen) |
| -- | -- | -- | -- |
| Double barrier | 1/4 | Packet energy E (or Resonance 1, 2) | moved the energy yourself or pressed a resonance button |
| | 2/4 | Send a packet at E | `time` > 0 with `mode` = 0 |
| | 3/4 | Hold the run | stopped (`paused`) with `mode` = 0 and `time` > 0 (an off-resonance run may finish before it is stopped, and a finished run also counts as stopped) |
| | 4/4 | the transmission curve (`#rs-curve`) | `done` = 1 and one entry added to `runs`. THROUGH = the measured value, dotted = the theory for this packet (σ = 20), solid = the plane-wave T(E) |
| Double slit | 1/5 | Slit separation d (or λ, a) | moved a slider yourself |
| | 2/5 | Send the wave | `time` > 0 |
| | 3/5 | Hold the run | stopped with `time` > 0, or `done` = 1 |
| | 4/5 | the far screen (`#sl-screen`) | `done` = 1 (the brightness computed from the wave sits next to Fraunhofer) |
| | 5/5 | particles (`#sl-particles`) | `particles` ≥ 20 (landings from C's seeded counter; particles never go back into the wave) |

What is computed where: the double barrier's theory is the transfer matrix (C), and the measurement is the time evolution on a grid of 11,000 points (C). The double slit chart is the 2D wave (an image painted by C),
the screen is the brightness computed from the wave's transverse momentum, and the particles are landing points drawn from that brightness, never fed back to the solver. Units are ħ = m = 1 in both.

## How-to page and practising again (B5 #75)

The page opened by "? How to play" below Hop's guide in the observatory (`web/howto.mjs`, `<dialog id="howto">`).

| State | What the page shows | Can you go on |
| -- | -- | -- |
| First time | every step of the 4 onboardings (observatory, story, double barrier, double slit) and "not read yet" | each card starts at its own place |
| Read | onboardings finished or skipped show "read in this tab" | no card appears. The steps can be reread on the page at any time |
| Skip | "Skip" on a card marks that onboarding as read | back to normal play at once |
| Practise again | "Practise again" clears only the read mark, closes the page and moves to the card's place | the card starts again from 1/n. Runs, dials, nights and C values do not change |

- "Read" is a `Set` per card (only for this tab). A new tab or a reload shows everything as "not read yet" (not saved).
- Practising again only calls `forget(name)`. The story's progress (nights, seals, counters) and the physics arrays are the same before and after (smoke checks that the snapshots match).

## Skip and read

- "Skip" on a card marks that onboarding as read.
- A new tab or a reload starts from the beginning (not saved).
- walkThrough in `make smoke` goes through every step with real input (scale, clicks) and checks that the card alone never fires,
  that the barrier and the dial stay as you set them, the first card for the second reading, a new tab and skip.
- labWalkThrough (#74) goes through every step of the double barrier and double slit with real input and checks that no card appears before the chart is visible, the Japanese cards and skip;
  howToPlay (#75) checks the page list, the read marks, that practising again does not change the C values, and the Japanese page.
