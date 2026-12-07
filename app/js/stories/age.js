// "How old are you really?" → the age counter. It runs from 0 to just below the
// answer, pauses, then ticks the last step, as in the original.
import { h } from '../core/dom.js';
import { statement, lockWidth, fitWidth } from './templates.js';
import { blurIn, reveal, countUp, hide, wait, ease, setDigits, settleDigits } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { tr } from '../i18n/index.js';

// The age is read from Claude Code prompts (their length, thanks, slang); with none, only the
// night hours would move it, and "age by your prompts" would be made up.
const noPrompts = (d) => !d.words?.prompts;

export const ageIntro = {
  ...statement({
    id: 'age-intro',
    scene: 'arcs', palette: 'indigoLime', color: 'c-lilac',
    title: () => tr('age.introTitle'),
    sub: () => tr('age.introSub'),
    mood: { energy: 0.5, prog: 2 },
    params: [1.15, 0, 0, 0],
  }),
  skip: noPrompts,
};

export const age = {
  id: 'age',
  duration: 7000,
  mood: { energy: 0.65 },
  skip: noPrompts,
  layer: () => layer('arcs', 'indigoLime'),
  build({ data }) {
    const l = h('p.label.c-lilac', tr('age.label'));
    const n = h('div.hero-num.huge.c-lilac', '0');
    const c = h('p.sub.c-lilac', tr('age.because', { reasons: data.age.reasons }));
    hide(l, n, c);
    const wrap = h('div.bignum.age', l, n, c);
    wrap.refs = { l, n, c };
    return wrap;
  },
  async play({ el, data, signal }) {
    const { l, n, c } = el.querySelector('.age').refs;
    const v = data.age.value;
    reveal(l, {}, signal);
    await wait(300, signal);
    fitWidth(n, String(v));
    lockWidth(n, String(v));
    blurIn(n, { y: 40, duration: 700, blur: 16 }, signal);
    await countUp(n, v - 1, { ms: 1700, easing: ease.outQuart, signal });
    await wait(700, signal);
    setDigits(n, String(v));
    settleDigits(n, { signal }).catch(() => {});
    n.animate([{ transform: 'scale(1.1)', filter: 'blur(4px)' }, { transform: 'scale(1)', filter: 'blur(0px)' }], { duration: 650, easing: 'cubic-bezier(.3,1.32,.55,1)' });
    await reveal(c, { delay: 350, gap: 30 }, signal);
  },
};
