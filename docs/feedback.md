# Showing achievement (part A of The Far Side)

The share of part A (thrill and sense of achievement) of parent #35 for the story "The Far Side". When something happens is decided by the C night (`src/farside.c`);
the screen only shows it. Probabilities, seal verdicts, the counter randomness (address-based), time and battery values do not change.

## Moments of achievement (#68 A1, `web/reach.mjs`)

| Moment | C signal | How much of the screen | Seconds | Reduced motion |
| -- | -- | -- | -- | -- |
| Sealed and ended the night | `loud` grows (`FB_SEALED`) | the whole observation screen: platinum light, a huge "SEALED", 36 pieces of confetti, the night n/5 bar | 1.8 s | no light or confetti, only still text |
| Failed check (too many or too few through) | `failures` grows (`FB_TOO_MANY`, `FB_TOO_FEW`) | an amber outer frame, text in the middle and the failure count | 1.4 s | only the frame and text, still |
| Second reading on hold, battery dead | the banner becomes `FB_NOT_YET`, `FB_BLACKOUT` or `FB_SUN` | a blue outer frame, "Not a failure · it takes time" | 1.4 s | only the frame and text, still |
| The seal before a heavy scene (letter, fall, dark) | C clears the banner | nothing (the dark still panel stays) | — | — |
| Dawn | scene `dawn` | the A3 summary | — | — |

- Failures and holds are kept apart from achievements: no confetti or light, and amber and blue instead of green. Confetti positions follow a fixed golden-angle sequence, with no randomness.

## Moments of achievement in the 3 experiments (#93 A4, the same `web/reach.mjs` over each experiment's chart)

| Moment | C signal | How much of the screen | Seconds | Reduced motion |
| -- | -- | -- | -- | -- |
| Observatory: exactly half went through | at `done`, `pRight` is within ±0.02 of 0.5 (`goalReached()` goes false → true, the same condition as the existing small card) | the whole wave chart (`#reach`): platinum light, "HALF THROUGH", the % through, 36 pieces of confetti | 1.8 s | no light or confetti, only still text |
| Double barrier: the packet went through as the theory says | a single-energy run (`mode` 0) is `done` and `pRight / tPacket` is within 1 % of 1 (the same verdict as `tests/test_resonance.c`) | the whole double-barrier chart (`#rs-reach`): "{p} % THROUGH", the theory %, confetti | 1.8 s | same |
| Double slit: the far screen formed and showed fringes | a run with both slits open (`mode` 0) is `done` (the screen measurement is finished) | the whole double-slit chart (`#sl-reach`): "FRINGES", the measured spacing and visibility, confetti | 1.8 s | same |

- Observatory runs that miss half, runs more than 1 % from the theory, and runs with one slit or with a watcher are results for comparison, not failures, so nothing is shown (no amber frame either).
- In progress: in all 3 experiments, while a run is advancing (`time` > 0, not stopped, before `done`), the chart gets a blue outer frame (`data-running`). With reduced motion it does not pulse.
- "half through covers the view once", "the agreement on resonance covers the two-barrier view",
  "the finished screen with both slits covers the slit view", "watching which slit … with no celebration" and "one third is not reported as half" in `make smoke` check this.

## Instruments in progress (#69 A2, `web/hud.mjs`)

Shown only during the night, in one corner at the bottom right of the screen (hidden in scenes and at dawn).

| Instrument | Value |
| -- | -- |
| 5 steps | finished nights (filled), tonight (half), to come (outlined). C's `night` |
| Battery bar (green) | `power` (the same 10 ticks as the reading bar). Red below the red line `redLine` |
| Clock and number | time spent on the ridge, `hours` |
| Tonight's band (yellow bar) | `target` ± `tol` |
| Ticks above the bar and k/n | the fraction collected with the same setting, `poolK` / `poolN` (counter values). Green inside the band |

The instruments never show the solver's true transmission that the story hides (only counter values). The instruments are `aria-hidden`, and the readings below read the same values aloud.

## Dawn summary (#70 A3)

| Row | C value | Kind |
| -- | -- | -- |
| Nights sealed | `night` / 5 | gained |
| Shots fired | `shots` | gained |
| Time spent on the ridge | `hours` | paid |
| Shots fired in the red | `red` | paid |
| Failed checks | `failures` | paid |

Shots fired is the number of fire actions, not the number of people or particle paths. "seals cover the view",
"no success layer when a heavy scene opens", "one success per seal", "the corner meter on night 1" and "dawn sums up" in `make smoke` check the above.
