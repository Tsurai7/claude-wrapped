// Finale: logo, holographic year and the closing line on one screen → the summary
// card with Share → play it again.
import { h } from '../core/dom.js';
import { blurIn, reveal, hide, wait, stagger, tween, animate, ease, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { num } from '../core/format.js';
import { spark } from '../ui/logo.js';
import { ico } from '../ui/chrome.js';
import { shareSummary, prepareSummary } from '../ui/share.js';
import { projectImage } from './artists.js';
import { coverUrl } from '../ui/cover.js';
import { tr } from '../i18n/index.js';

// The card's picture: the top project, or the top session's cover without projects.
const heroImage = (data, size) => (data.projects?.top?.[0]
  ? projectImage(data.projects.top[0].name, size)
  : coverUrl(data.songs?.top5?.[0]?.title || 'Claude', size));

export const outro = {
  id: 'outro',
  track: false,
  duration: 7000,
  mood: { energy: 0.55, prog: 3 },
  layer: () => layer('arcs', 'indigoLime', { params: [1.15, 0, 0, 0] }),
  build({ data }) {
    const mark = spark({ size: 120, gradient: ['#f7c948', '#9bd04a', '#5a6cff', '#7b4dff'], grow: 0, stroke: 0.2 });
    const year = h('div.holo-year', String(data.meta.year));
    const t = h('h2.display.c-lilac', tr('outro.title', { year: data.meta.year }));
    const s = h('p.sub.c-lilac', tr('outro.sub'));
    hide(year, t, s);
    const wrap = h('div.statement.outro', h('div.outro-logo', mark, year), t, s);
    wrap.refs = { mark, year, t, s };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.outro').refs;
    await tween(900, (k) => x.mark.setGrow(k), { easing: ease.outBack, signal });
    await animate(x.year, [{ opacity: 0, transform: 'scale(.7)', filter: 'blur(14px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 900, easing: EASE_CSS.spring }, signal);
    await wait(200, signal);
    reveal(x.t, { gap: 70 }, signal);
    await reveal(x.s, { delay: 600, gap: 30 }, signal);
  },
};

export const summary = {
  id: 'summary',
  track: false,
  duration: 6000,
  mood: { energy: 0.7 },
  layer: () => layer('none'),
  cta: {
    get label() { return tr('share.cta'); }, // read when the button is shown, after the language is set
    async onClick({ data, root }) {
      const btn = root.querySelector('.cta .pill-btn');
      if (btn) btn.textContent = tr('share.drawing');
      const how = await shareSummary(data, { imageSrc: heroImage(data, 600) }).catch(() => 'cancelled');
      if (!btn) return;
      btn.textContent = tr({ shared: 'share.done', downloaded: 'share.saved', cancelled: 'share.cta' }[how]);
      if (how !== 'cancelled') setTimeout(() => { btn.textContent = tr('share.cta'); }, 2500);
    },
  },
  build({ data }) {
    const head = h('div.sc-head', spark({ size: 18 }), `Claude Wrapped ${data.meta.year}`);
    const pic = h('div.sc-pic', h('img', { src: heroImage(data, 600), alt: '' }));
    const col = (title, items) => h('div.sc-col', h('small', title), items.map((t, i) => h('div', h('i', `${i + 1}`), h('span', t))));
    const cols = h('div.sc-cols',
      col(tr('summary.projects'), (data.projects?.top || []).slice(0, 5).map((p) => p.name)),
      col(tr('summary.sessions'), (data.songs?.top5 || []).slice(0, 5).map((s) => s.title)));
    const stats = h('div.sc-stats',
      h('div', h('small', tr('summary.minutes')), h('b.big', num(data.minutes.total))),
      h('div', h('small', tr('summary.topic')), h('b', data.genres.top[0]?.name || '')));
    const card = h('div.summary-card', head, pic, cols, stats);
    hide(card);
    const wrap = h('div.summary', card);
    wrap.refs = { card, rows: [pic, ...cols.children, ...stats.children] };
    return wrap;
  },
  async play({ el, data, signal }) {
    const x = el.querySelector('.summary').refs;
    hide(x.rows);
    await animate(x.card, [{ opacity: 0, transform: 'translateY(30%) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: EASE_CSS.spring }, signal);
    await stagger(x.rows, { gap: 110, y: 16, blur: 6 }, signal);
    // after the animation: drawing blocks the page for a moment; a failure is retried on the tap
    prepareSummary(data, { imageSrc: heroImage(data, 600) }).catch(() => {});
  },
};

export const party = {
  id: 'party',
  track: false,
  duration: 5000,
  mood: { energy: 1, prog: 2 },
  layer: () => layer('arcs', 'party', { params: [1.05, 0, 0, 0] }),
  build({ data, player }) {
    const t = h('h2.display.xl.c-lime', tr('party.title'));
    const s = h('p.sub.c-lime', tr('party.sub'));
    const covers = h('div.party-covers', (data.songs?.grid || []).slice(0, 5).map((title) => h('img', { src: coverUrl(title, 120), alt: '' })));
    const btn = h('button.pill-btn.lime', { type: 'button', onclick: () => player.goTo('intro') }, ico('replay'), ` ${tr('party.again')}`);
    hide(t, s, covers, btn);
    const wrap = h('div.statement.party', covers, t, s, btn);
    wrap.refs = { t, s, covers, btn };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.party').refs;
    await animate(x.covers, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 700 }, signal);
    reveal(x.t, { gap: 70 }, signal);
    await reveal(x.s, { delay: 400, gap: 30 }, signal);
    await blurIn(x.btn, { delay: 300, y: 10 }, signal);
  },
};
