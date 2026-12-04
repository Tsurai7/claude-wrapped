// Boot: data → language → assets → background → music → player.
import { h } from './core/dom.js';
import { createBackground } from './gl/background.js';
import { createMusic } from './core/music.js';
import { createPlayer } from './core/player.js';
import { storyList } from './stories/index.js';
import { preloadAssets, assetsFor } from './assets.js';
import { setGender } from './core/format.js';
import { Aborted } from './core/anim.js';
import { tr, setLang, getLang, resolveLang, langFromQuery, browserLang } from './i18n/index.js';

// Stories fire off animations without awaiting them; when a story is left mid-way
// they reject with Aborted. That is the expected way to stop, not an error.
window.addEventListener('unhandledrejection', (e) => { if (e.reason instanceof Aborted) e.preventDefault(); });
// A swipe with the mouse must not turn into dragging an image or selecting text.
document.addEventListener('dragstart', (e) => e.preventDefault());
document.addEventListener('selectstart', (e) => e.preventDefault());

async function fetchJSON(url) {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (r.ok) return await r.json();
  } catch {}
  return null;
}

async function loadData() {
  // Your own data first; the committed demo keeps the app demoable without it.
  // ?sample forces the demo (handy for screenshots you want to share);
  // ?data=light opens data/wrapped.light.json (test profiles from npm run sample).
  const q = new URLSearchParams(location.search);
  const named = q.get('data');
  if (named && /^[\w-]+$/.test(named)) {
    const data = await fetchJSON(`../data/wrapped.${named}.json`);
    if (data) return { data, sample: !!data.meta?.sample || named.includes('sample') };
    throw new Error(tr('error.noData'));
  }
  // The demo comes in two languages: ?lang picks one, else the browser's language does.
  const demo = async () => {
    const lang = langFromQuery(location.search) || browserLang();
    const data = (lang === 'en' && (await fetchJSON('../data/wrapped.sample-en.json'))) || (await fetchJSON('../data/wrapped.sample.json'));
    return data && { data, sample: true };
  };
  const own = async () => {
    const data = await fetchJSON('../data/wrapped.json');
    return data && { data, sample: !!data.meta?.sample };
  };
  const found = q.has('sample') ? (await demo()) || (await own()) : (await own()) || (await demo());
  if (found) return found;
  throw new Error(tr('error.noData'));
}

async function boot() {
  const root = document.querySelector('.app');
  const canvas = h('canvas.bg-canvas');
  root.prepend(canvas);

  // until the data says otherwise (only the "no data" message is shown in this one)
  setLang(langFromQuery(location.search) || browserLang());
  const { data, sample } = await loadData();
  // the interface follows the data (meta.lang); ?lang=en|ru overrides it
  setLang(resolveLang(data, location.search));
  document.documentElement.lang = getLang();
  setGender(data.user?.gender);
  // generated pictures illustrate *your* year, so the demo uses generative covers only
  await Promise.all([sample ? null : preloadAssets(assetsFor(data)), document.fonts.ready]);
  if (sample) root.append(h('div.sample-badge', tr('demo.badge')));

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
