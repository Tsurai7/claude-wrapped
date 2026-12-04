// Start screen: one card that opens Wrapped. Nothing else on it.
import { h } from '../core/dom.js';
import { blurIn, hide } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { tr } from '../i18n/index.js';

export const home = {
  id: 'home',
  chrome: 'none',
  track: false,
  duration: 1,
  mood: { energy: 0.2 },
  layer: () => layer('none', 'indigoLime', { fx: 0 }),
  build({ data, music, player }) {
    const begin = () => { music.start(); player.next(); };
    const title = h('h1.home-title', tr('home.title', { year: data.meta.year }));
    const sub = h('p.home-sub', tr('home.sub'));
    const go = h('button.pill-btn', { type: 'button', onclick: begin }, tr('home.go'));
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
