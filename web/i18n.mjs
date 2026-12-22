// The observatory's words in English and Japanese (#67). The story keeps its own lines in story.mjs; this
// dictionary covers the observatory around it. A key with no Japanese entry falls back to English, and the
// element is marked lang="en" so a Japanese page never announces English text as Japanese.

/** @typedef {'en' | 'ja'} Lang */

/** @type {Record<Lang, Record<string, string>>} */
export const OBS = {
  en: {
    eyebrow: 'A TUNNELLING OBSERVATORY',
    about: 'How it works',
    mute: 'Mute music',
    play: 'Play music',
    barrier: '01 / THE BARRIER',
    two: '02 / TWO BARRIERS',
    slits: '03 / TWO SLITS',
    notes: 'FIELD NOTES',
  },
  ja: {
    eyebrow: 'トンネル効果の観測所',
    about: 'しくみ',
    mute: '音楽を消す',
    play: '音楽を流す',
    barrier: '01 / 障壁',
    two: '02 / 二重障壁',
    slits: '03 / 二重スリット',
    notes: '観測メモ',
  },
};

/** @type {Lang} */
let current = 'en';
/** @type {((lang: Lang) => void)[]} */
const listeners = [];

export const getLang = () => current;

/**
 * The word for `key` in the current language, or the English word when it has no translation yet.
 * @param {string} key
 */
export function obs(key) {
  return OBS[current][key] ?? OBS.en[key] ?? key;
}

/**
 * Whether `key` has its own word in the current language (false: the English fallback is shown).
 * @param {string} key
 */
export const translated = (key) => key in OBS[current];

/**
 * Runs `listener` after every language switch (the two-barrier and two-slit panels redraw their own words).
 * @param {(lang: Lang) => void} listener
 */
export function onLang(listener) {
  listeners.push(listener);
}

/**
 * Words every [data-i18n] element; [data-i18n-aria] sets aria-label and title. Sections that wait for their
 * own child Issue carry [data-i18n-fallback] and are marked lang="en" while the page is Japanese.
 * @param {ParentNode} root
 */
function paint(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) {
    if (!(el instanceof HTMLElement)) continue;
    const key = el.dataset.i18n ?? '';
    el.textContent = obs(key);
    fallback(el, !translated(key));
  }
  for (const el of root.querySelectorAll('[data-i18n-aria]')) {
    if (!(el instanceof HTMLElement)) continue;
    const key = el.dataset.i18nAria ?? '';
    el.setAttribute('aria-label', obs(key));
    el.title = obs(key);
  }
  for (const el of root.querySelectorAll('[data-i18n-fallback]'))
    if (el instanceof HTMLElement) fallback(el, true);
}

/**
 * Marks `el` lang="en" while the page is Japanese and `english` says its words are still the English fallback.
 * @param {HTMLElement} el
 * @param {boolean} english
 */
export function fallback(el, english) {
  if (current === 'en' || !english) el.removeAttribute('lang');
  else el.lang = 'en';
}

/**
 * Switches the observatory to `lang`: html lang, the dictionary words, the fallback marks, then the listeners.
 * Nothing is stored: a reload starts from the ?lang= of the address.
 * @param {Lang} lang
 */
export function setLang(lang) {
  current = lang;
  document.documentElement.lang = lang;
  paint(document);
  for (const listener of listeners) listener(lang);
}
