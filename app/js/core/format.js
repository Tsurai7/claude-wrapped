// Russian number and date formatting.
const NBSP = '\u00a0';
const THIN = '\u202f'; // narrow no-break space: digit groups never wrap

export const num = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, THIN);

export function plural(n, one, few, many) {
  const a = Math.abs(Math.round(n));
  const m10 = a % 10, m100 = a % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** 38 144 167 255 → "38,1 млрд" */
export function compact(n) {
  const units = [[1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн'], [1e3, 'тыс.']];
  for (const [v, u] of units) {
    if (Math.abs(n) >= v) return `${(n / v).toLocaleString('ru-RU', { maximumFractionDigits: n / v >= 100 ? 0 : 1 })}${NBSP}${u}`;
  }
  return num(n);
}

export const usd = (n) => `$${num(n)}`;
export const pct = (x) => `${Math.round(x * 100)}%`;

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
export const monthName = (i) => MONTHS_NOM[i];
export const dayMonth = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const monthYear = (iso) => {
  const [y, m] = iso.split('-').map(Number);
  return `${MONTHS_NOM[m - 1]} ${y}`;
};

// Verb forms for "ты работал / работала": data.user.gender ('m' | 'f'), set at boot.
let female = false;
export const setGender = (g) => { female = g === 'f'; };
/** g('работал', 'работала') */
export const g = (m, f) => (female ? f : m);
