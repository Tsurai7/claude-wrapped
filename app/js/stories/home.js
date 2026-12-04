// Start screen: one card that opens Wrapped. Nothing else on it.
import { h } from '../core/dom.js';
import { blurIn, hide } from '../core/anim.js';
import { layer } from '../gl/background.js';

export const home = {
  id: 'home',
  chrome: 'none',
  track: false,
  duration: 1,
  mood: { energy: 0.2 },
  layer: () => layer('none', 'indigoLime', { fx: 0 }),
  build({ data, music, player }) {
    const begin = () => { music.start(); player.next(); };
    const title = h('h1.home-title', `Твой ${data.meta.year} Wrapped`);
    const sub = h('p.home-sub', 'Итоги твоего года с Claude.');
    const go = h('button.pill-btn', { type: 'button', onclick: begin }, 'Поехали');
    const card = h('div.banner', { onclick: begin }, title, sub, go);
    hide(card);
    const wrap = h('div.home', card);
    wrap.refs = { card };
    return wrap;
  },
  async play({ el, signal }) {
    await blurIn(el.querySelector('.home').refs.card, { y: 24, duration: 1000 }, signal);
  },
};
