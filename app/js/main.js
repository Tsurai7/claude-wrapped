// Boot: data → assets → background → music → player.
import { h } from './core/dom.js';
import { createBackground } from './gl/background.js';
import { createMusic } from './core/music.js';
import { createPlayer } from './core/player.js';
import { storyList } from './stories/index.js';
import { preloadAssets, assetsFor } from './assets.js';
import { setGender } from './core/format.js';
import { Aborted } from './core/anim.js';

// Stories fire off animations without awaiting them; when a story is left mid-way
// they reject with Aborted. That is the expected way to stop, not an error.
window.addEventListener('unhandledrejection', (e) => { if (e.reason instanceof Aborted) e.preventDefault(); });
// A swipe with the mouse must not turn into dragging an image or selecting text.
document.addEventListener('dragstart', (e) => e.preventDefault());
document.addEventListener('selectstart', (e) => e.preventDefault());

async function loadData() {
  // Your own data first; the committed sample keeps the app demoable without it.
  // ?sample forces the demo data (handy for screenshots you want to share);
  // ?data=light opens data/wrapped.light.json (test profiles from npm run sample).
  const q = new URLSearchParams(location.search);
  const named = q.get('data');
  const urls = named && /^[\w-]+$/.test(named) ? [`../data/wrapped.${named}.json`] : ['../data/wrapped.json', '../data/wrapped.sample.json'];
  if (q.has('sample')) urls.reverse();
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (r.ok) { const data = await r.json(); return { data, sample: !!data.meta?.sample || url.includes('sample') }; }
    } catch {}
  }
  throw new Error('Нет данных: запусти `npm run collect`.');
}

async function boot() {
  const root = document.querySelector('.app');
  const canvas = h('canvas.bg-canvas');
  root.prepend(canvas);

  const { data, sample } = await loadData();
  setGender(data.user?.gender);
  // generated pictures illustrate *your* year, so the demo uses generative covers only
  await Promise.all([sample ? null : preloadAssets(assetsFor(data)), document.fonts.ready]);
  if (sample) root.append(h('div.sample-badge', 'демо-данные'));

  const bg = createBackground(canvas, { landUrl: 'assets/geo/land-110m.json' });
  const music = createMusic();
  const stories = storyList(data);
  window.wrapped = createPlayer({ root, stories, data, bg, music });
  document.body.classList.add('ready');
}

boot().catch((e) => {
  console.error(e);
  document.querySelector('.app').append(h('div.fatal', e.message));
});
