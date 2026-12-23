// The how-to-play page (#75 B5): every walk-through's steps to read again at any time, whether each was read in
// this tab, and "Practise again", which only forgets that the lesson was read so its card runs once more. It
// never touches the C model (no run, no dial, no night), and nothing is stored: a new tab starts unread.
import { obs } from './i18n.mjs';
import { LESSONS } from './lessons.mjs';

/** @typedef {'en' | 'ja'} Lang */
/** @typedef {{ forget: (name: string) => void, wasRead: (name: string) => boolean }} Reader */
/** @typedef {'observe' | 'story' | 'resonance' | 'slits'} Lesson */

/** Each lesson, the coach that holds its "read" mark, and where its card shows up. */
const ORDER = /** @type {const} */ ([
  ['observe', 'scene'],
  ['story', 'story'],
  ['resonance', 'rs-scene'],
  ['slits', 'sl-wave'],
]);

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @param {Record<Lesson, Reader>} readers
 * @param {() => Lang} lang
 * @param {() => void} again  repaints the cards after a lesson is forgotten
 */
export function startHowTo(readers, lang, again) {
  const dialog = /** @type {HTMLDialogElement} */ (el('howto'));
  const list = el('howto-list');
  function paint() {
    const words = lang();
    dialog.lang = words;
    list.replaceChildren();
    for (const [name, place] of ORDER) {
      const read = readers[name].wasRead(name);
      const section = document.createElement('section');
      section.className = 'howto-lesson';
      section.dataset.lesson = name;
      const head = document.createElement('h3');
      head.textContent = obs(`lesson-${name}`);
      const state = document.createElement('span');
      state.className = read ? 'howto-state read' : 'howto-state';
      state.textContent = obs(read ? 'howto-read' : 'howto-unread');
      head.append(' ', state);
      const steps = document.createElement('ol');
      for (const step of LESSONS[name]) {
        const item = document.createElement('li');
        item.textContent = step[words];
        steps.append(item);
      }
      const practise = document.createElement('button');
      practise.type = 'button';
      practise.className = 'howto-practise';
      practise.dataset.lesson = name;
      practise.textContent = obs('howto-practise');
      practise.onclick = () => {
        readers[name].forget(name);
        dialog.close();
        el(place).scrollIntoView({ block: 'center' });
        again();
      };
      section.append(head, steps, practise);
      list.append(section);
    }
  }
  el('howto-open').onclick = () => {
    paint();
    dialog.showModal();
  };
  el('howto-close').onclick = () => dialog.close();
  return { paint, open: () => el('howto-open').click() };
}
