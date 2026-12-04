// After the intro the arcs keep going, a small globe grows in the middle, then the
// screen dims and a live counter appears (Spotify: "270,308,185 people have opened
// their Wrapped"). Ours: how many messages you wrote to Claude this year.
import { h } from '../core/dom.js';
import { blurIn, reveal, hide, wait, animate, countUp, settleDigits } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { num, plural, g } from '../core/format.js';

// the wide display face swallows thin spaces: group digits with a full no-break space
const big = (n) => num(n).replace(/\u202f/g, '\u00a0');
// older wrapped.json files have no opener.messages: add the two counts up here
const messagesOf = (d) => d.opener?.messages ?? ((d.claudeCode?.prompts || 0) + (d.claudeAi?.messages || 0));

export const opener = {
  id: 'opener',
  track: false,
  duration: 7000,
  skip: (d) => !messagesOf(d),
  mood: { energy: 0.35 },
  // same look as the intro, so the arcs carry on and only the globe grows in
  layer: () => layer('arcs', 'indigoLime', { params: [1, 0.07, 0, 0] }),
  build({ data }) {
    const veil = h('div.veil');
    const n = h('div.ticker', '0');
    const m = messagesOf(data);
    const a = h('p.sub.ticker-sub', `${plural(m, 'сообщение', 'сообщения', 'сообщений')} ты ${g('написал', 'написала')} Claude в ${data.meta.year} году`);
    const hint = h('div.swipe-hint', h('div.hand'), h('span', 'Свайпни вверх'));
    hide(veil, n, a, hint);
    const wrap = h('div.opener', veil, h('div.opener-text', n, a), hint);
    wrap.refs = { veil, n, a, hint };
    return wrap;
  },
  async play({ el, data, signal }) {
    const { veil, n, a, hint } = el.querySelector('.opener').refs;
    await wait(2600, signal); // let the globe grow and turn
    await animate(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 1100 }, signal);
    blurIn(n, { y: 10, duration: 700 }, signal);
    reveal(a, { delay: 400, gap: 35 }, signal);
    await countUp(n, messagesOf(data), { ms: 2600, format: big, signal });
    await settleDigits(n, { signal });
    await wait(300, signal);
    await blurIn(hint, { y: 20 }, signal);
  },
};
