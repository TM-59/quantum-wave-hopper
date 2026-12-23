// The walk-throughs of the two other experiments (#74 B4): the two barriers and the two slits. Each starts the
// first time its picture comes into view and waits for the C adapter (src/resonance.c, src/slits.c) to report
// your own input; the card never presses a control and never changes a C value. Read or skipped lessons are
// kept for this tab only (no storage), like the observatory's card in coach.mjs.
import { createCoach } from './coach.mjs';
import { LESSONS } from './lessons.mjs';

/** @typedef {'en' | 'ja'} Lang */
/** @typedef {{ time: number, mode: number, done: number, paused: boolean, runs: unknown[] }} RsView */
/** @typedef {{ time: number, done: number, paused: boolean, particles: number }} SlView */

/** How often the cards look at the C snapshots (ms). */
const EVERY = 250;

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @param {string[]} targets
 * @param {import('./lessons.mjs').Words[]} words
 * @param {(() => boolean)[]} done
 * @returns {import('./coach.mjs').Step[]}
 */
const steps = (targets, words, done) =>
  words.map((w, i) => ({ target: targets[i], words: w, done: done[i] }));

/**
 * @param {{ snapshot: RsView }} resonance
 * @param {{ snapshot: SlView }} slits
 * @param {() => Lang} lang
 */
export function startLabCoaches(resonance, slits, lang) {
  const coaches = { resonance: createCoach('rs-coach'), slits: createCoach('sl-coach') };
  /** Whether the picture of each experiment has been on screen (the lesson waits until then). */
  const seen = { resonance: false, slits: false };
  /** Your own input on each panel: the energy (or a resonance button), the slit sliders. */
  let energyTouched = false,
    slitsTouched = false;
  el('rs-energy').addEventListener('input', () => (energyTouched = true));
  for (const id of ['rs-e1', 'rs-e2'])
    el(id).addEventListener('click', () => (energyTouched = true));
  for (const id of ['sl-lambda', 'sl-sep', 'sl-width'])
    el(id).addEventListener('input', () => (slitsTouched = true));
  const rs = () => resonance.snapshot,
    sl = () => slits.snapshot;
  // Each step is the C snapshot after your input: nothing here starts, holds or ends a run.
  const lessons = {
    resonance: steps(['#rs-energy', '#rs-send', '#rs-pause', '#rs-curve'], LESSONS.resonance, [
      () => energyTouched,
      () => rs().mode === 0 && rs().time > 0,
      // A run off resonance can end before you reach Hold; an ended run is held too, so the card never sticks.
      () => rs().mode === 0 && rs().paused && rs().time > 0,
      () => rs().mode === 0 && rs().done > 0 && rs().runs.length > 0,
    ]),
    slits: steps(
      ['#sl-sep', '#sl-send', '#sl-pause', '#sl-screen', '#sl-particles'],
      LESSONS.slits,
      [
        () => slitsTouched,
        () => sl().time > 0,
        () => (sl().paused && sl().time > 0) || sl().done > 0,
        () => sl().done > 0,
        () => sl().particles >= 20,
      ],
    ),
  };
  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (entry.target.id === 'rs-scene') seen.resonance = true;
        if (entry.target.id === 'sl-wave') seen.slits = true;
      }
      tick();
    },
    { threshold: 0.5 },
  );
  watch.observe(el('rs-scene'));
  watch.observe(el('sl-wave'));
  function tick() {
    const now = performance.now();
    for (const name of /** @type {const} */ (['resonance', 'slits'])) {
      const coach = coaches[name];
      if (seen[name] && !coach.wasRead(name)) coach.teach(name, lessons[name]);
      coach.tick(lang(), now, tick);
    }
  }
  el('rs-coach-skip').onclick = () => {
    coaches.resonance.skip();
    tick();
  };
  el('sl-coach-skip').onclick = () => {
    coaches.slits.skip();
    tick();
  };
  window.setInterval(tick, EVERY);
  return { coaches, tick };
}
