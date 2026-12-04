// Animation primitives. Timings were measured on the recording (docs/STORYBOARD.md):
// text resolves from a blur word by word, counters start at zero and settle slowly.

export const ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutQuint: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
  outBack: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
  inCubic: (t) => t * t * t,
};
export const EASE_CSS = {
  out: 'cubic-bezier(.22,1,.36,1)',
  inOut: 'cubic-bezier(.76,0,.24,1)',
  in: 'cubic-bezier(.55,0,1,.45)',
  spring: 'cubic-bezier(.3,1.32,.55,1)',
};

/** Error thrown into animations of a story that is no longer on screen. */
export class Aborted extends Error {}

/** Resolve after `ms`, or reject with Aborted when the signal fires. */
export function wait(ms, signal) {
  return new Promise((res, rej) => {
    if (signal?.aborted) return rej(new Aborted());
    const id = setTimeout(res, ms);
    signal?.addEventListener('abort', () => { clearTimeout(id); rej(new Aborted()); }, { once: true });
  });
}

/** rAF tween: calls fn(eased progress) for `ms`. */
export function tween(ms, fn, { easing = ease.outCubic, signal } = {}) {
  return new Promise((res, rej) => {
    const start = performance.now();
    const frame = (now) => {
      if (signal?.aborted) return rej(new Aborted());
      const t = Math.min(1, (now - start) / ms);
      fn(easing(t), t);
      t < 1 ? requestAnimationFrame(frame) : res();
    };
    requestAnimationFrame(frame);
  });
}

/** Web Animations helper that resolves on finish and cancels on abort. */
export function animate(el, keyframes, opts, signal) {
  if (!el) return Promise.resolve();
  const a = el.animate(keyframes, { fill: 'both', easing: EASE_CSS.out, ...opts });
  signal?.addEventListener('abort', () => a.cancel(), { once: true });
  return a.finished.catch(() => {});
}

/** Text appears from blur + transparency (the Wrapped 2026 signature). */
export function blurIn(el, { delay = 0, duration = 900, y = 16, blur = 12 } = {}, signal) {
  return animate(el, [
    { opacity: 0, filter: `blur(${blur}px)`, transform: `translateY(${y}px)` },
    { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
  ], { duration, delay }, signal);
}

export function blurOut(el, { delay = 0, duration = 500, y = -12, blur = 12 } = {}, signal) {
  return animate(el, [
    { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
    { opacity: 0, filter: `blur(${blur}px)`, transform: `translateY(${y}px)` },
  ], { duration, delay, easing: EASE_CSS.in }, signal);
}

export function fadeIn(el, { delay = 0, duration = 500 } = {}, signal) {
  return animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration, delay }, signal);
}

/** Rise in from below, staggered (list rows, genres). */
export function stagger(els, { gap = 90, delay = 0, duration = 800, y = 30, blur = 8 } = {}, signal) {
  return Promise.all([...els].map((el, i) => blurIn(el, { delay: delay + i * gap, duration, y, blur }, signal)));
}

/** Wrap every word of `el` (nested <b> included) in an inline-block span. */
export function splitWords(el) {
  if (el._words) return el._words;
  const out = [];
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        // split on breaking spaces only: no-break ones ("1\u202f639", "89\u00a0млн") keep a word whole
        for (const part of child.textContent.split(/([^\S\u00a0\u202f]+)/)) {
          if (!part) continue;
          if (/^[^\S\u00a0\u202f]+$/.test(part)) { frag.append(part); continue; }
          const w = document.createElement('span');
          w.className = 'w';
          w.textContent = part;
          out.push(w);
          frag.append(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains('w')) {
        walk(child);
      }
    }
  };
  walk(el);
  el._words = out;
  return out;
}

/** Text resolves word by word out of a blur: the Wrapped headline move. */
export function reveal(el, { delay = 0, gap = 55, duration = 900, y = 14, blur = 14 } = {}, signal) {
  if (!el) return Promise.resolve();
  const words = splitWords(el);
  for (const w of words) w.style.opacity = 0;
  el.style.opacity = 1;
  return Promise.all(words.map((w, i) => blurIn(w, { delay: delay + i * gap, duration, y, blur }, signal)));
}

// Counters. Travels has no tabular figures without a slashed zero, so while a number
// changes every digit sits in its own cell as wide as the widest digit and the number
// does not jitter. settleDigits() then eases each cell to its glyph's own width and
// leaves plain text behind.
const isDigit = (c) => c >= '0' && c <= '9';

export function setDigits(el, text) {
  text = String(text);
  el.classList.add('digits');
  const kids = el.children;
  let same = el.childNodes.length === text.length && kids.length === text.length;
  for (let i = 0; same && i < text.length; i++) same = isDigit(text[i]) === kids[i].classList.contains('dg');
  if (!same) {
    el.replaceChildren(...[...text].map((c) => {
      const s = document.createElement('span');
      if (isDigit(c)) s.className = 'dg';
      return s;
    }));
  }
  for (let i = 0; i < text.length; i++) if (kids[i].textContent !== text[i]) kids[i].textContent = text[i];
}

export async function settleDigits(el, { duration = 500, signal } = {}) {
  if (!el.classList.contains('digits')) return;
  const cells = [...el.querySelectorAll('.dg')];
  const from = cells.map((c) => c.offsetWidth);
  for (const c of cells) c.style.width = 'auto';
  const to = cells.map((c) => c.offsetWidth);
  await Promise.all(cells.map((c, i) => animate(c,
    [{ width: `${from[i]}px` }, { width: `${to[i]}px` }],
    { duration, easing: EASE_CSS.out }, signal)));
  el.textContent = el.textContent;
  el.classList.remove('digits');
}

/**
 * Count a number up into an element. Big values count in log space, so the counter
 * visibly starts at 0, 1, 2, 5… instead of jumping straight to thousands, and the
 * last digits settle slowly at the end.
 */
export function countUp(el, to, { from = 0, ms = 2400, format = (n) => Math.round(n).toLocaleString('ru-RU'), easing = ease.outCubic, log = Math.abs(to - from) > 1500, signal } = {}) {
  setDigits(el, format(from));
  const span = to - from;
  const at = log
    ? (k) => from + Math.sign(span) * Math.expm1(Math.log1p(Math.abs(span)) * k)
    : (k) => from + span * k;
  let last = '';
  return tween(ms, (k, t) => {
    const text = format(t >= 1 ? to : at(k));
    if (text !== last) { setDigits(el, text); last = text; }
  }, { easing, signal });
}

/** Mark the story's elements hidden until their animation runs. */
export const hide = (...els) => {
  for (const el of els) {
    if (!el) continue;
    if (el instanceof Element) el.style.opacity = 0;
    else if (typeof el[Symbol.iterator] === 'function') hide(...el); // arrays, HTMLCollection, NodeList
  }
};
