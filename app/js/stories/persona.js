// Your Claude personality, from nateherkai/claude-wrapped: ten archetypes scored from
// how you work (collector/build/extras.mjs) and a four-letter code.
import { h } from '../core/dom.js';
import { reveal, hide, wait, stagger, animate, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { tr } from '../i18n/index.js';
import { statement, fitHero } from './templates.js';

const has = (d) => !!d.personality?.key;

export const personaIntro = {
  ...statement({
    id: 'persona-intro', scene: 'ribbon', palette: 'haze', color: 'c-lilac', mood: { energy: 0.5, prog: 3 },
    title: () => tr('persona.introTitle'), sub: () => tr('persona.introSub'),
  }),
  skip: (d) => !has(d),
};

export const persona = {
  id: 'persona',
  skip: (d) => !has(d),
  duration: 9500,
  mood: { energy: 0.9, prog: 1 },
  layer: () => layer('blobs', 'haze'),
  build({ data }) {
    const p = data.personality;
    const l = h('p.label.c-lilac', tr('persona.label'));
    const name = h('h2.display.c-lilac.persona-name', tr(`persona.name.${p.key}`));
    // sized by the longest word: «Исследователь» or "The Speedrunner" must not run off the screen
    fitHero(name, name.textContent.split(' ').reduce((a, b) => (b.length > a.length ? b : a)), 13);
    const tag = h('p.sub.c-lilac', tr(`persona.tag.${p.key}`));
    const code = h('div.mini-stats.persona-code',
      p.code.split('').map((c) => h('div', h('b', c), h('span', tr(`persona.letter.${c}`)))));
    const runner = h('p.sub.c-lilac.persona-runner', tr('persona.runnerUp', { name: tr(`persona.name.${p.runnerUp}`) }));
    hide(l, name, tag, code.children, runner);
    const wrap = h('div.bignum.persona', l, name, tag, code, runner);
    wrap.refs = { l, name, tag, code, runner };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.persona').refs;
    reveal(x.l, {}, signal);
    await animate(x.name, [{ opacity: 0, transform: 'scale(.6)', filter: 'blur(16px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 800, easing: EASE_CSS.spring, delay: 300 }, signal);
    await reveal(x.tag, { gap: 40 }, signal);
    await wait(300, signal);
    await stagger(x.code.children, { gap: 140, y: 20 }, signal);
    await reveal(x.runner, { delay: 200, gap: 30 }, signal);
  },
};
