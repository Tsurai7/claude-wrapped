// Interface texts in two languages. Every string a story shows comes from here:
//   tr('home.title', { year })  →  "Твой 2026 Wrapped" / "Your 2026 Wrapped"
// The dictionaries are i18n/ru.js and i18n/en.js with the same keys. An entry is a
// string or a function of its parameters, so each language builds its own sentence
// (Russian plural() and g() for verb gender, English one/other).
//
// The language comes from data.meta.lang (written by the collector), `?lang=en|ru` in
// the address overrides it. Texts made from data (topic names, session notes, cities)
// are written by the collector in the language of the data: see collector/lib/i18n.mjs.
import { getLang, setLang, LANGS, langOfLocale } from './lang.js';
import ru from './ru.js';
import en from './en.js';

const DICT = { ru, en };

export { getLang, setLang, LANGS };

export function tr(key, params = {}) {
  const v = DICT[getLang()][key] ?? DICT.ru[key];
  if (v === undefined) return key;
  return typeof v === 'function' ? v(params) : v;
}

/** `?lang=en|ru` from a query string, or null. */
export function langFromQuery(search = '') {
  const q = new URLSearchParams(search).get('lang');
  return LANGS.includes(q) ? q : null;
}

/** The browser's language: used only before any data is loaded (which demo to open). */
export const browserLang = () => langOfLocale(globalThis.navigator?.language);

/** Interface language for this data: the address wins, then the data, then Russian (files made before meta.lang existed). */
export function resolveLang(data, search = '') {
  return langFromQuery(search) || (LANGS.includes(data?.meta?.lang) ? data.meta.lang : 'ru');
}

export const dictionaries = DICT;
