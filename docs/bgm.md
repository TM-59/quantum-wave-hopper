# BGM (M63 #29)

Policy (the owner's game BGM rules): the base is a ballad. The battle role and the story use separate tracks, switched with the scene. Songs with vocals only where no text is read.

## Playback path

Web Audio playback was added only to the browser version (the observation screen that runs the C solver with Emscripten). The physics stays in C; JS only picks the track from the screen.
The terminal version and CSV/SVG/GIF stay silent. The tracks `bgm/list.json` and `bgm/<track>.ogg` are loaded after the first interaction (not in the initial load). A track that cannot be loaded or decoded stays silent without stopping play.

## Scene → track

| Screen | Track | Level |
|---|---|---|
| The 1D observatory (manual, Standard barrier, Exactly half), double barrier, double slit | lab (the base ballad) | 1 |
| A night of the story "The Far Side" (from setting the dial and firing particles until the seal) | night (the battle role, pulse) | 1 |
| Scenes before and after the nights (dusk, frost, radio) | story | 0.7 |
| Heavy scenes (letter, fall, dark) | story | 0.4 |
| The dawn scene (the ending) and after finishing the 5 nights | dawn | 1 |

There is no opponent or main fight. The nights, where particles are fired on battery and time to find the far side, take the battle role. The story has no pause (it only waits for the next shot), so night is not lowered. The experiments normally wait until pressed, so pausing does not lower them. Scenes wait until a choice is pressed (they are not time-driven). The decision is `cue()` in `web/bgm.mjs` (it reads only whether it is the story, the scene, its weight, whether it is the ending and whether it is finished).

- Switching is a 2.5 s crossfade.
- **All instrumental**: every scene reads text or instruments, so no vocal tracks were made (the English and Japanese story text is read over instrumental music too).
- Mute: ♪ (44px) in the header and `M` (both new; M is not used by other controls). Not saved (this repository has no saving). Mute also cuts at the output (master), so a track still fading out in a crossfade goes silent at the same time (avoiding from the start a gap found in another project).

## Tracks (chosen take and gate values)

| Scene (track) | Screens | Gate | Chosen | Passed | Loop | LUFS / peak | Seam timbre | Dip / quiet window | Size |
|---|---|---|---|---|---|---|---|---|---|
| lab | base (observatory, double barrier, double slit) | soft | lab-c0-s952 | 10/12 | 18.75 s | -16.0 / -1.9 dBFS | 0.58 | 0.5 s / 0.054 | 413,565 B |
| night | battle role (the 5 nights of The Far Side) | pulse 55.0 BPM (planned 110, half-time beat) | night-c1-s955 (pick) | 7/18 | 35.014 s | -16.0 / -3.4 dBFS | 1.1 | 0.0 s / 0.0 | 842,282 B |
| story | story (scenes before and after the nights; 0.4x in the heavy scenes letter, fall, dark) | soft | story-c1-s955 | 7/12 | 17.143 s | -16.0 / -3.0 dBFS | 0.69 | 0.0 s / 0.0 | 375,613 B |
| dawn | ending (the dawn scene and after finishing the 5 nights) | soft | dawn-c0-s954 | 10/12 | 23.226 s | -15.9 / -1.6 dBFS | 0.69 | 1.0 s / 0.043 | 505,818 B |

Total 2,137,278 B (4 tracks). 34/54 passed. The values of every candidate are in `docs/bgm/gate.md`, the raw values in `docs/bgm/report.json`.

**The night pick**: night-c1-s952, chosen by score (seam timbre and beat), had no beat in the first 3.5 s or so of its 35 s loop (it passes the gate with a dip of 1.5 s and a quiet window of 0.058). The battle role must be recognisable the moment it starts, so without changing the gate, night-c1-s955, which keeps a beat from start to end (beat strength 0.773, dip 0, seam timbre 1.1), was chosen from the 7 that passed and written as `pick` in `docs/bgm/plan.json`. `scripts/bgm_bake.py` falls back to the score if the pick fails the gate (it never bypasses the gate).

## How they were made

1. Plan: `docs/bgm/plan.json` (scene × caption × 6 seeds, seeds 951 to 956. Only the pulse track night has 3 captions, all asking for a beat from the very start. No caption or seed is shared with other works). Captions describe only the sound and never name a song, composer or work.
2. Generation: ACE-Step 1.5 turbo (MIT, 8 steps) on a Colab L4 in one allocation (54 takes, 351.8 s for one run from the terminal, compute units 587.14 → 587.0), driven by the owner's private tooling.
   When Colab is not available, the fallback is `scripts/bgm_gen.py` (local CPU).
3. Gate and export: `python scripts/bgm_bake.py --takes <dir>` in the music environment (needs ffmpeg).
   The gate uses the same values as gravity-well #35 and the owner's other games, without loosening: soft (ballad, story, ending) uses the soft gate of the owner's mood checker, pulse (battle role) uses PULSE_GATE + tempo ±5%; all have -16 LUFS ±1.5, peak -1 dBFS, a seam timbre jump of 2x or less and a 12 dB dip of 2 s or less; pulse has a quiet-window share of 0.10 or less, and soft loops are 16 s or longer.
   `scripts/bgm_bake.py` and `scripts/bgm_gen.py` are the same as in gravity-well #35 (bake gained 3 lines that read the pick in plan.json; they pass Ruff ALL and mypy strict and read, write and plot with ffmpeg instead of soundfile or matplotlib). mypy reads the numpy types, so numpy was added to dev in pyproject.toml.
4. Origin and terms: the tracks are original audio generated with ACE-Step 1.5 (MIT, no third-party rights claimed over the output) from the local plan. No third-party audio, lyrics or melodies are used. No external generative AI or API key is used.

## Waveforms and spectra (own observations)

Each image joins 2 loops, with the seam in the middle (waveform on top, log-frequency spectrum below).

- `lab`: keyboard and plucked phrases alternate, and the high-band chords open out with each phrase. The longest quiet between phrases is 0.5 s. No step is visible at the seam (0.58).
- `night`: c1-s955. Evenly spaced beats and a low band run from start to end with no thin section (dip 0, quiet window 0). c1-s952, chosen by score, was thin in its first 3.5 s or so (the pick above).
- `story`: sustained strings and keyboard phrases sound together and settle briefly at phrase breaks (dip 0). A steady thinness that does not get in the way under the lines. Peak -3.0 dBFS.
- `dawn`: thin keyboard in the first half; the melody band thickens in the second half. No step is visible at the seam (0.69).

Listening by a person is not a gate (only takes that passed the objective gate are used).

## Tests

- `node scripts/bgm-smoke.cjs` (local only, port `BGM_PORT` default 22093, record `docs/bgm/smoke.json`):
  nothing is loaded before the first interaction (0 requests), lab (output -25.3 dBFS), story in the dusk scene (-28.2, 0.7x), M during a crossfade gives -120 dBFS after 0.8 s, night (-16.5, 1x), ♪ 44×44 goes -120 → -25.7, the cues for the heavy scenes and dawn, dist 2,443,227 B (inside the 10 MB gate, including the 4 BGM tracks at 2,137,278 B; main is 296,613 B).
- The existing `make test` (analytic solutions, conservation laws, adapter, the story's `story_bench --check` 8 rows identical) and `make smoke` (149 items, including text and 44px at 390×844 and 844×390) pass. The re-captured images were reverted.
  In the first version with ♪, the header widened to 434px at 390×844 and ♪ went off screen, so at widths of 720px or less the decorative arrow is hidden and the spacing tightened (it fits in 390px).
- Playability gate (the owner's checker, main and the branch in the same window, 2026-11-27 10:06): main 2/7, branch 3/7. The one gained is "touch accepted" (only another pointerdown receiver that starts loading the track; the play controls are unchanged). ② tap to progress is unreached on both main and the branch (the story fires with the Space key), and ④⑤⑥ are the same known patterns as on main.
