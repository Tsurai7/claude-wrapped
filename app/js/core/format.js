// Number and date formatting in the interface language: ru-RU for Russian, en-US for
// English (i18n/lang.js). Word forms: plural() for Russian, pluralEn() for English.
import { getLang } from '../i18n/lang.js';

const NBSP = ' ';
const THIN = ' '; // narrow no-break space: digit groups never wrap
const en = () => getLang() === 'en';
const locale = () => (en() ? 'en-US' : 'ru-RU');

/** 64579 → "64 579" (thin no-break spaces) / "64,579" */
export const num = (n) => (en() ? Math.round(n).toLocaleString('en-US') : Math.round(n).toLocaleString('ru-RU').replace(/\s/g, THIN));

/** A number with decimals: dec(38.46, 1) → "38,5" / "38.5"; dec(x, 0, 1) keeps at most one. */
export const dec = (n, min = 0, max = min) => n.toLocaleString(locale(), { minimumFractionDigits: min, maximumFractionDigits: max });

/** Russian word form: plural(5, 'день', 'дня', 'дней') */
export function plural(n, one, few, many) {
  const a = Math.abs(Math.round(n));
  const m10 = a % 10, m100 = a % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** English word form: pluralEn(5, 'day', 'days') */
export const pluralEn = (n, one, other) => (Math.abs(Math.round(n)) === 1 ? one : other);

/** 38 144 167 255 → "38,1 млрд" / "38.1B" */
export function compact(n) {
  const units = en() ? [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] : [[1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн'], [1e3, 'тыс.']];
  for (const [v, u] of units) {
    if (Math.abs(n) >= v) return `${(n / v).toLocaleString(locale(), { maximumFractionDigits: n / v >= 100 ? 0 : 1 })}${en() ? '' : NBSP}${u}`;
  }
  return num(n);
}

export const usd = (n) => `$${num(n)}`;
export const pct = (x) => `${Math.round(x * 100)}%`;

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
export const monthName = (i) => (en() ? MONTHS_EN : MONTHS_NOM)[i];
/** "24 января" / "January 24" */
export const dayMonth = (d) => (en() ? `${MONTHS_EN[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${MONTHS[d.getMonth()]}`);
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** A time of day from hours and minutes: "21:47" / "9:47 PM" */
export const clock = (h, m) => (en() ? `${h % 12 || 12}:${pad(m)}${NBSP}${h < 12 ? 'AM' : 'PM'}` : `${pad(h)}:${pad(m)}`);
/** "2024-03" → "март 2024" / "March 2024" */
export const monthYear = (iso) => {
  const [y, m] = iso.split('-').map(Number);
  return `${(en() ? MONTHS_EN : MONTHS_NOM)[m - 1]} ${y}`;
};

// Verb forms for "ты работал / работала": data.user.gender ('m' | 'f'), set at boot.
// Russian only: English texts need no gender.
let female = false;
export const setGender = (g) => { female = g === 'f'; };
/** g('работал', 'работала') */
export const g = (m, f) => (female ? f : m);
