// Songs = sessions and conversations. "88 songs kept you company" → a wall of tiny
// covers that the camera dives into → #3 and #2 rise out of it → top song → top 5 →
// the "Your Top Songs 2026" playlist cover.
import { h } from '../core/dom.js';
import { blurIn, reveal, hide, wait, stagger, animate, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { num, plural, g } from '../core/format.js';
import { coverUrl } from '../ui/cover.js';
import { eq } from '../ui/chrome.js';

const sourceLabel = (s) => (s.source === 'code' ? `Claude Code · ${s.artist}` : `claude.ai${s.artist && s.artist !== 'claude.ai' ? ` · ${s.artist}` : ''}`);

/** A wall of covers; returns the element and the cell nearest the centre. */
function coverWall(titles, cols = 9) {
  const cells = titles.map((t) => h('img.wall-cell', { src: coverUrl(t, 128), alt: '', loading: 'lazy' }));
  const wall = h('div.wall', { style: { '--cols': cols } }, cells);
  return { wall, cells };
}

export const songsIntro = {
  id: 'songs-intro',
  duration: 6100, // = the length of play(): the bar ends as the dive does
  autoNext: true,
  skip: (d) => !d.songs?.count,
  mood: { energy: 0.6, prog: 3 },
  layer: () => layer('none'),
  build({ data }) {
    const n = data.songs.count;
    const t = h('h2.display.c-cyan', `За год у тебя было ${num(n)} ${plural(n, 'сессия и чат', 'сессии и чата', 'сессий и чатов')}`);
    const s = h('p.sub.c-cyan', `Дальше три, в которых ты ${g('написал', 'написала')} больше всего сообщений.`);
    const { wall } = coverWall(data.songs.grid.slice(0, 81));
    wall.classList.add('wall-bg');
    hide(t, s, wall);
    const wrap = h('div.songs-intro', wall, h('div.statement', t, s));
    wrap.refs = { t, s, wall };
    return wrap;
  },
  async play({ el, signal }) {
    const { t, s, wall } = el.querySelector('.songs-intro').refs;
    await wait(250, signal);
    reveal(t, {}, signal);
    await reveal(s, { delay: 500, gap: 30 }, signal);
    await wait(1200, signal);
    animate(t.parentNode, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(14px)' }], { duration: 600 }, signal);
    await animate(wall, [{ opacity: 0, transform: 'scale(.55) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1) rotate(-8deg)' }], { duration: 1300 }, signal);
    // the dive is the way into #3, which opens on the same wall up close (autoNext)
    await animate(wall, [{ transform: 'scale(1) rotate(-8deg)', filter: 'blur(0px)' }, { transform: 'scale(4.2) rotate(0deg)', filter: 'blur(3px)' }], { duration: 1600, easing: EASE_CSS.inOut }, signal);
  },
};

/** One countdown step (#3, #2): dive into the wall, the cover rises out of it. */
function countdownStep(rank) {
  return {
    id: `countdown-${rank}`,
    duration: 7200,
    mood: { energy: rank === 3 ? 0.7 : 0.78 },
    layer: () => layer('none'),
    skip: (d) => !d.songs?.countdown?.find((s) => s.rank === rank),
    build({ data }) {
      const s = data.songs.countdown.find((x) => x.rank === rank);
      // #3 continues the intro's dive, so it opens on the very same wall at the same zoom
      const from = rank === 3 ? 0 : rank * 7;
      const { wall } = coverWall(data.songs.grid.slice(from, from + 81));
      wall.classList.add('wall-bg', 'dim');
      const cover = h('img.cd-cover', { src: coverUrl(s.title, 480), alt: '' });
      const r = h('div.cd-rank', `#${rank}`);
      const title = h('h2.cd-title', s.title);
      const artist = h('p.cd-artist', sourceLabel(s));
      const note = h('p.sub.cd-note', s.note);
      hide(cover, r, title, artist, note);
      const wrap = h('div.countdown', wall, h('div.cd-card', cover, h('div.cd-text', r, title, artist), note));
      wrap.refs = { wall, cover, r, title, artist, note };
      return wrap;
    },
    async play({ el, signal }) {
      const x = el.querySelector('.countdown').refs;
      const enter = rank === 3 ? { transform: 'scale(4.2)', opacity: 1, filter: 'blur(3px)' } : { transform: 'scale(3.4)', opacity: 0.9, filter: 'blur(0px)' };
      animate(x.wall, [enter, { transform: 'scale(1.15)', opacity: 0.12, filter: 'blur(0px)' }], { duration: 1600, easing: EASE_CSS.out }, signal);
      await animate(x.cover, [
        { opacity: 0, transform: 'scale(.12)', filter: 'brightness(.4)' },
        { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' },
      ], { duration: 1100, easing: EASE_CSS.spring }, signal);
      blurIn(x.r, { y: 20 }, signal);
      await reveal(x.title, { delay: 150, gap: 45 }, signal);
      blurIn(x.artist, {}, signal);
      await reveal(x.note, { delay: 300, gap: 30 }, signal);
    },
  };
}
export const countdown3 = countdownStep(3);
export const countdown2 = countdownStep(2);

export const topSong = {
  id: 'top-song',
  skip: (d) => !d.songs?.top5?.length,
  duration: 7500,
  mood: { energy: 0.9, prog: 2 },
  layer: () => layer('blobs', 'party', { amount: 0.55 }),
  build({ data }) {
    const s = data.songs.countdown.find((x) => x.rank === 1) || data.songs.top5[0];
    const label = h('p.label.c-gold', 'Сессия №1');
    const cover = h('div.ts-cover', h('img', { src: coverUrl(s.title, 520), alt: '' }), h('div.ts-shine'));
    const title = h('h2.display.ts-title', s.title);
    const artist = h('p.cd-artist', sourceLabel(s));
    const plays = h('div.ts-plays', eq(4), h('span', `${s.plays} ${plural(s.plays, 'промпт', 'промпта', 'промптов')}`));
    const note = h('p.sub.c-gold.dim', s.note || '');
    hide(label, cover, title, artist, plays, note);
    const wrap = h('div.top-song', label, cover, title, artist, plays, note);
    wrap.refs = { label, cover, title, artist, plays, note };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.top-song').refs;
    reveal(x.label, {}, signal);
    await animate(x.cover, [
      { opacity: 0, transform: 'perspective(800px) rotateY(-70deg) scale(.7)' },
      { opacity: 1, transform: 'perspective(800px) rotateY(0) scale(1)' },
    ], { duration: 1100, easing: EASE_CSS.spring }, signal);
    reveal(x.title, { gap: 45 }, signal);
    await stagger([x.artist, x.plays], { gap: 140, y: 18, delay: 250 }, signal);
    await reveal(x.note, { delay: 200, gap: 30 }, signal);
  },
};

export const topSongs = {
  id: 'top-songs',
  skip: (d) => (d.songs?.top5?.length || 0) < 2,
  duration: 7000,
  mood: { energy: 0.85 },
  layer: () => layer('none'),
  build({ data }) {
    const head = h('p.label.c-cyan', `Топ-${Math.min(5, data.songs.top5.length)} сессий по числу сообщений`);
    const rows = data.songs.top5.map((s, i) => h('div.song-row',
      h('span.song-rank', String(i + 1)),
      h('img', { src: coverUrl(s.title, 120), alt: '' }),
      h('div.song-text', h('b', s.title), h('span', `${sourceLabel(s)} · ${s.plays}`))));
    hide(head, rows);
    const wrap = h('div.top-songs', head, ...rows);
    wrap.refs = { head, rows };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.top-songs').refs;
    reveal(x.head, {}, signal);
    await stagger(x.rows, { gap: 110, y: 70, duration: 900, delay: 250 }, signal);
  },
};
