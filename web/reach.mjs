// The Far Side's moments of success, drawn over the wave view (#68 A1). The C nights say when they happen
// (src/farside.c counts a seal in `loud` and a failed check in `failures`, and raises FB_NOT_YET or a
// blackout as a banner); this layer only shows them. Nothing here changes a draw, a seal or a check.
// The three experiments (the barrier, two barriers, two slits) use the same layer over their own views (#93).
// Times and coverage are listed in docs/feedback.md.

const PIECES = 36;
/** Seconds the overlay stays: the flash, the big words and the falling pieces end together. */
export const REACH_SECONDS = { ok: 1.8, fail: 1.4, wait: 1.4 };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * Covers the view with the success of a seal (kind 'ok'), frames it in amber for a failed check (kind 'fail')
 * or in blue for a pause that is not a failure (kind 'wait': Agnes reads it again, the battery runs empty).
 * Only 'ok' gets pieces and the flash, so a failure never looks like an achievement.
 * Pieces sit on a fixed golden-angle pattern, not on random numbers.
 * @param {'ok' | 'fail' | 'wait'} kind
 * @param {string} big
 * @param {string} sub
 * @param {string} [id] the overlay: 'reach' over the wave view, 'rs-reach' and 'sl-reach' over the experiments
 */
export function reach(kind, big, sub, id = 'reach') {
  const box = el(id);
  box.dataset.kind = kind;
  el(`${id}-big`).textContent = big;
  el(`${id}-sub`).textContent = sub;
  const rain = el(`${id}-rain`);
  rain.replaceChildren();
  if (kind === 'ok' && !reduced.matches)
    for (let i = 0; i < PIECES; i++) {
      const piece = document.createElement('i');
      piece.className = 'reach-piece';
      piece.style.left = `${((i * 61.8) % 100).toFixed(1)}%`;
      piece.style.animationDelay = `${((i * 0.137) % 0.5).toFixed(2)}s`;
      piece.style.setProperty('--turn', `${(i * 137.5) % 360}deg`);
      piece.dataset.hue = String(i % 4);
      rain.append(piece);
    }
  box.hidden = false;
  // Restart the CSS animations when two moments follow each other; reduced motion keeps the words still.
  box.classList.remove('run');
  void box.offsetWidth;
  if (!reduced.matches) box.classList.add('run');
  clearTimeout(Number(box.dataset.timer));
  box.dataset.timer = String(setTimeout(() => (box.hidden = true), REACH_SECONDS[kind] * 1000));
}

/**
 * Hides the overlay at once (a reset).
 * @param {string} [id]
 */
export function clearReach(id = 'reach') {
  const box = el(id);
  clearTimeout(Number(box.dataset.timer));
  box.hidden = true;
}
