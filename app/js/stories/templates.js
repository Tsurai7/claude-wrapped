// Reusable story shapes. Most Wrapped screens are one of two things: a statement
// (headline + aside) or a big number (label, counter, caption).
import { h } from '../core/dom.js';
import { blurIn, countUp, hide, wait, reveal, setDigits, settleDigits } from '../core/anim.js';
import { layer } from '../gl/background.js';

/** Size a hero number so its final text fits the phone width (the display face is wide). */
export function fitHero(el, finalText, max = 26) {
  const chars = String(finalText).replace(/[\s\u2009\u202f\u00a0]/g, '').length + 0.4 * (String(finalText).match(/[\s\u2009\u202f\u00a0]/g) || []).length;
  el.style.fontSize = `${Math.min(max, 86 / (chars * 0.86)).toFixed(2)}cqw`;
}

/**
 * Shrink a number so its widest state fits the story: while counting, every digit
 * sits in a cell as wide as the widest digit, which is wider than the final text.
 * Runs in play(), when the element is laid out.
 */
export function fitWidth(el, text) {
  const story = el.closest('.story');
  const app = el.closest('.app');
  if (!story || !app) return;
  const cs = getComputedStyle(story);
  const avail = story.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const keep = el.textContent;
  setDigits(el, text);
  const range = document.createRange();
  range.selectNodeContents(el);
  const w = range.getBoundingClientRect().width;
  el.textContent = keep;
  if (w > avail) {
    const px = parseFloat(getComputedStyle(el).fontSize) * (avail / w) * 0.98;
    el.style.fontSize = `${((px / app.clientWidth) * 100).toFixed(2)}cqw`;
  }
}

/** Reserve the final width of a counter so the layout does not breathe while it counts. */
export function lockWidth(el, finalText) {
  const keep = el.textContent;
  el.textContent = finalText;
  el.style.minWidth = `${el.offsetWidth}px`;
  el.textContent = keep;
}

/** Counter entrance shared by every number story: rise from a blur, then count. */
export async function countIn(el, value, { format: fmt = String, ms = 2400, from = 0, signal } = {}) {
  // the narrow space between digit groups is almost invisible in Travels at this size
  const format = (n) => fmt(n).replace(/\u202f/g, '\u00a0');
  fitWidth(el, format(value));
  lockWidth(el, format(value));
  blurIn(el, { y: 40, duration: 700, blur: 16 }, signal);
  await countUp(el, value, { from, ms, format, signal });
  await settleDigits(el, { signal });
  el.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'cubic-bezier(.3,1.32,.55,1)' });
}

/** Headline + subline, both resolving from blur. */
export function statement({ id, scene, palette, color = 'c-lime', title, sub, mood, duration = 5200, params, extra }) {
  return {
    id,
    mood,
    duration,
    layer: () => layer(scene, palette, params ? { params } : {}),
    build(ctx) {
      const text = (v) => (typeof v === 'function' ? v(ctx.data) : v);
      const t = h(`h2.display.${color}`, text(title));
      const s = sub ? h(`p.sub.${color}`, text(sub)) : null;
      hide(t, s);
      const wrap = h('div.statement', t, s, extra ? extra(ctx) : null);
      wrap.refs = { t, s };
      return wrap;
    },
    async play({ el, signal }) {
      const { t, s } = el.querySelector('.statement').refs;
      await wait(250, signal);
      const done = reveal(t, {}, signal);
      if (s) await reveal(s, { delay: 500, gap: 30 }, signal);
      await done;
    },
  };
}

/** Label, a counting number, caption. `value` and texts may be functions of data. */
export function bigNumber({ id, scene, palette, color = 'c-cyan', label, value, from = 0, format, caption, mood, duration = 6500, countMs = 2200, params, numClass = '' }) {
  return {
    id,
    mood,
    duration,
    layer: () => layer(scene, palette, params ? { params } : {}),
    build({ data }) {
      const l = label ? h(`p.label.${color}`, typeof label === 'function' ? label(data) : label) : null;
      const n = h(`div.hero-num.${color}${numClass ? `.${numClass}` : ''}`, '0');
      const c = caption ? h(`p.sub.${color}`, typeof caption === 'function' ? caption(data) : caption) : null;
      hide(l, n, c);
      const wrap = h('div.bignum', l, n, c);
      const v = typeof value === 'function' ? value(data) : value;
      fitHero(n, (format || String)(v));
      wrap.refs = { l, n, c, value: v };
      return wrap;
    },
    async play({ el, signal }) {
      const { l, n, c, value: v } = el.querySelector('.bignum').refs;
      if (l) reveal(l, {}, signal);
      await wait(300, signal);
      await countIn(n, v, { from, ms: countMs, format, signal });
      if (c) await reveal(c, { gap: 40 }, signal);
    },
  };
}
