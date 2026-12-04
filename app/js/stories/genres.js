// "You jumped between 34 genres" → the top task categories: #1 large with a live
// equaliser (tap it to see example sessions), #2–5 as rows rising one after another.
import { h } from '../core/dom.js';
import { statement } from './templates.js';
import { blurIn, reveal, hide, stagger, wait } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { plural } from '../core/format.js';
import { eq, ico } from '../ui/chrome.js';

export const genresIntro = {
  ...statement({
    id: 'genres-intro',
    scene: 'ribbon', palette: 'ribbon', color: 'c-coral',
    title: '',
    sub: 'x',
    mood: { energy: 0.6, prog: 1 },
  }),
  skip: (d) => !d.genres?.top?.length,
  build(ctx) {
    const n = ctx.data.genres.count;
    const t = h('h2.display.c-coral', `Твои задачи за год делятся на ${n} ${plural(n, 'тему', 'темы', 'тем')}`);
    const s = h('p.sub.c-coral', 'Мы разобрали по темам твои сессии и чаты.');
    hide(t, s);
    const wrap = h('div.statement', t, s);
    wrap.refs = { t, s };
    return wrap;
  },
};

export const genres = {
  id: 'genres',
  skip: (d) => !d.genres?.top?.length,
  duration: 8000,
  mood: { energy: 0.75 },
  layer: () => layer('ribbon', 'ribbon'),
  build({ data, signal }) {
    const top = data.genres.top;
    const head = h('p.label.c-coral.genres-head', 'Главные темы');
    const tracks = top[0].tracks?.length ? top[0].tracks : [top[0].name];
    let ti = 0;
    const trackLine = h('span.genre-track', `${top[0].count} ${plural(top[0].count, 'сессия', 'сессии', 'сессий')} и чатов. Нажми, чтобы увидеть примеры`);
    const first = h('button.genre.lead', {
      type: 'button',
      onclick: () => {
        trackLine.textContent = `♪ ${tracks[ti++ % tracks.length]}`;
        trackLine.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
      },
    }, h('span.genre-rank', '1'), h('span.genre-main', h('span.genre-name', top[0].name), trackLine), eq(4));
    const rows = top.slice(1).map((g, i) => h('div.genre', h('span.genre-rank', String(i + 2)), h('span.genre-name', g.name), h('span.genre-play', ico('play'))));
    hide(head, first, rows);
    const wrap = h('div.genres', head, first, ...rows);
    wrap.refs = { head, first, rows };
    return wrap;
  },
  async play({ el, signal }) {
    const { head, first, rows } = el.querySelector('.genres').refs;
    reveal(head, {}, signal);
    await wait(250, signal);
    blurIn(first, { y: 60, duration: 900 }, signal);
    await stagger(rows, { gap: 120, y: 60, delay: 220, duration: 900 }, signal);
  },
};
