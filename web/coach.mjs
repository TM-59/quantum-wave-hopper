// The first-time walk-through (#71 B1, #72 B2, #73 B3). Each step points at one control and waits until the C
// model reports that you used it (the barrier, a launch, a pause, the split, the night's dial, a shot, a seal); the
// coach never presses anything and never changes a C value. What was read is kept for this tab only (no storage).

/** @typedef {'en' | 'ja'} Lang */
/** @typedef {{target: string, words: Record<Lang, string>, done: () => boolean}} Step */

/** A step counts only after it has been on screen for DWELL ms. */
const DWELL = 800;
/** @type {Record<Lang, string>} */
const SKIP = { en: 'Skip', ja: '飛ばす' };

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * One coach card: `<id>`, `<id>-text`, `<id>-count` and `<id>-skip` in web/index.html.
 * @param {string} id
 */
export function createCoach(id) {
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {{name: string, steps: Step[]} | null} */
  let lesson = null;
  let index = 0;
  /** When the current step appeared (ms). */
  let shownAt = 0;
  /** @type {Record<Lang, string>} */
  let note = { en: '', ja: '' };
  let noteUntil = 0;
  /** @type {Set<string>} */
  const told = new Set();
  /** @type {Element | null} */
  let marked = null;
  let timer = 0;

  /**
   * Starts the lesson `name` unless this tab has already finished or skipped it.
   * @param {string} name
   * @param {Step[]} steps
   */
  function teach(name, steps) {
    if (seen.has(name) || lesson?.name === name) return;
    lesson = { name, steps };
    index = 0;
    shownAt = -Infinity;
  }

  /** Ends the running lesson and marks it read for this tab. */
  function skip() {
    if (lesson) seen.add(lesson.name);
    lesson = null;
  }

  /**
   * Forgets that `name` was read, so the next teach() runs it again (the how-to-play page's "practise again").
   * @param {string} name
   */
  function forget(name) {
    seen.delete(name);
  }

  /** @param {string} name */
  const wasRead = (name) => seen.has(name);

  /**
   * A short note the first time something new shows up (a leak, a rescue, a hold on the marker).
   * @param {string} key
   * @param {Record<Lang, string>} words
   * @param {number} now  milliseconds
   */
  function tellOnce(key, words, now) {
    if (told.has(key)) return;
    told.add(key);
    note = words;
    noteUntil = now + 6000;
  }

  /**
   * Paints again after `ms` even when nothing else redraws (a paused page draws only on input).
   * @param {() => void} again
   * @param {number} ms
   */
  function later(again, ms) {
    window.clearTimeout(timer);
    timer = window.setTimeout(again, Math.max(16, ms + 16));
  }

  /**
   * Moves at most one step per call (a step only counts while it is the current one) and paints the card.
   * @param {Lang} lang
   * @param {number} now  milliseconds
   * @param {() => void} again  redraws the page; called once a waiting step or note is due
   */
  function tick(lang, now, again) {
    marked?.classList.remove('coach-target');
    if (marked instanceof HTMLElement) delete marked.dataset.coachBy;
    marked = null;
    const box = el(id);
    if (shownAt === -Infinity || now < shownAt) shownAt = now;
    // One step per call, and only once it has been read for a moment (a fast hand does not skip the next card).
    const ready = lesson?.steps[index]?.done();
    if (ready && now - shownAt >= DWELL) {
      index++;
      shownAt = now;
    } else if (ready) later(again, DWELL - (now - shownAt));
    if (lesson && index >= lesson.steps.length) {
      skip();
      // The next lesson starts on the next paint, which a paused page would not make by itself.
      later(again, 0);
    }
    const step = lesson?.steps[index];
    const showNote = now < noteUntil;
    if (showNote && !step) later(again, noteUntil - now);
    box.hidden = !step && !showNote;
    if (box.hidden) return;
    box.dataset.kind = step ? 'step' : 'note';
    box.lang = lang;
    el(`${id}-text`).textContent = step ? step.words[lang] : note[lang];
    el(`${id}-count`).textContent = step && lesson ? `${index + 1}/${lesson.steps.length}` : '';
    el(`${id}-skip`).hidden = !step;
    el(`${id}-skip`).textContent = SKIP[lang];
    if (step) {
      marked = document.querySelector(step.target);
      marked?.classList.add('coach-target');
      // Which card lit it: the two-barrier and two-slit cards (#74) light their own controls at the same time.
      if (marked instanceof HTMLElement) marked.dataset.coachBy = id;
    }
  }

  return { teach, skip, forget, wasRead, tellOnce, tick };
}

// The observatory's card (#71–#73): the barrier and the story The Far Side.
const main = createCoach('coach');
export const { teach, skip, forget, wasRead, tellOnce } = main;
export const coachTick = main.tick;
