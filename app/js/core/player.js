// Story player: a vertical stack of full-screen stories, like Wrapped 2026.
// Swipe / wheel / keys move between them. The content slides; the WebGL background
// stays put and crossfades to the next story's scene, so there is no seam. Each story
// is rebuilt on entry so its animation replays from the start.
import { h } from './dom.js';
import { tween, ease, blurIn, Aborted } from './anim.js';
import { layer as makeLayer } from '../gl/background.js';
import { topBar } from '../ui/chrome.js';
import { screenNav } from '../ui/screens.js';
import { tr } from '../i18n/index.js';

const SLIDE_MS = 720;
const SETTLE_MS = 520;

const muteKey = (e) => e.key === 'm' || e.key === 'ь';

/**
 * Home starts the music, but a reload resumes mid-story (#id) and skips it: then any touch or
 * key starts it. pointerup, not pointerdown: a touch counts as a user gesture only when it ends.
 * The sound button and the M key are left to toggleMute, which starts the music itself.
 */
export function wakeOnGesture(music, target = window) {
  const wake = (e) => { if (!muteKey(e) && !e.target?.closest?.('.mute')) music.wake(); };
  for (const type of ['pointerup', 'keydown']) target.addEventListener(type, wake, true);
}

export function createPlayer({ root, stories, data, bg, music }) {
  const stage = h('div.stage');
  const progress = h('div.progress', h('div.progress-fill'));
  const next = h('button.next', { type: 'button', 'aria-label': tr('nav.next'), onclick: () => go(index + 1) },
    h('span.next-label', tr('nav.next')), h('span.next-circle', arrowDown()));
  const cta = h('div.cta');
  const nav = screenNav({ stories, onGo: (i) => go(i) });
  const bar = topBar({ onBack: () => go(index - 1), onMute: () => music.toggleMute(), menu: nav.toggle });
  root.append(stage, bar.el, progress, next, cta, nav.list);
  root.after(nav.rail); // beside the app, not inside it

  let index = -1;
  let current = null; // { story, el, abort, ctx }
  let busy = false;

  wakeOnGesture(music);

  (function loop() {
    bg.draw(music.pulse());
    requestAnimationFrame(loop);
  })();

  const H = () => stage.clientHeight || window.innerHeight;

  function mount(i) {
    const story = stories[i];
    const abort = new AbortController();
    const ctx = { data, layer: null, signal: abort.signal, music, player: api, root };
    const el = h(`section.story.story-${story.id}`, { dataset: { id: story.id } });
    el.append(story.build(ctx));
    stage.append(el);
    return { i, story, el, abort, ctx };
  }

  function unmount(rec) {
    rec.abort.abort();
    rec.el.remove();
  }

  // A slide fades as it travels away from the centre, so the two never fight.
  const place = (rec, y) => {
    const k = Math.min(1, Math.abs(y) / H());
    rec.el.style.transform = y ? `translate3d(0, ${y.toFixed(1)}px, 0)` : '';
    rec.el.style.opacity = k ? String(1 - k * 0.85) : '';
  };

  function start(rec, dir = 1, instant = false) {
    const { story, ctx } = rec;
    ctx.layer = bg.show(story.layer ? story.layer(data) : makeLayer('none'), { dir, instant });
    root.dataset.chrome = story.chrome || 'full';
    bar.setTrack(story.track === false ? null : trackFor(rec.i));
    bar.setBackVisible(rec.i > 0);
    nav.set(rec.i, story.chrome !== 'none');
    music.setMood(story.mood || { energy: 0.5 });
    history.replaceState(null, '', `#${story.id}`);

    // Progress bar runs for the story's duration; "Next" appears at the end.
    const fill = progress.firstChild;
    fill.getAnimations().forEach((a) => a.cancel());
    next.classList.remove('show');
    cta.replaceChildren();
    const dur = story.duration || 6000;
    if (story.chrome !== 'none') {
      fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur, easing: 'linear', fill: 'both' });
    }
    const showNext = () => {
      if (current !== rec || rec.i >= stories.length - 1 || story.chrome === 'none') return;
      next.classList.add('show');
      if (story.cta) {
        const b = h('button.pill-btn', { type: 'button', onclick: () => story.cta.onClick(ctx) }, story.cta.label);
        cta.replaceChildren(b);
        blurIn(b, { y: 8 });
      }
    };
    const played = (story.play ? story.play({ ...ctx, el: rec.el }) : Promise.resolve()).catch((e) => { if (!(e instanceof Aborted)) console.error(e); });
    // `autoNext`: the story's last animation is the way into the next one (the dive into
    // the cover wall), so it moves on by itself without a slide instead of showing "Next".
    if (story.autoNext) {
      played.then(() => { if (current === rec && !rec.abort.signal.aborted) go(rec.i + 1, { instant: true }); });
      return;
    }
    Promise.all([played, new Promise((r) => setTimeout(r, dur))]).then(showNext);
  }

  function trackFor(i) {
    const songs = data.songs?.top5?.length ? data.songs.grid : [];
    if (!songs.length) return null;
    const title = songs[(i * 7) % Math.min(songs.length, 40)];
    return title;
  }

  // ---- navigation -----------------------------------------------------------
  async function go(target, { instant = false } = {}) {
    if (busy || target < 0 || target >= stories.length || target === index) return;
    busy = true;
    try {
      const dir = target > index ? 1 : -1;
      const prev = current;
      const rec = mount(target);
      const h0 = H();
      if (prev && !instant) {
        prev.abort.abort();
        place(rec, dir * h0);
        // the background starts changing together with the slide
        current = rec;
        index = target;
        start(rec, dir);
        await tween(SLIDE_MS, (k) => {
          place(prev, -dir * h0 * k);
          place(rec, dir * h0 * (1 - k));
        }, { easing: ease.outQuint });
        place(rec, 0);
        unmount(prev);
      } else {
        place(rec, 0);
        if (prev) unmount(prev);
        current = rec;
        index = target;
        start(rec, dir, true);
      }
    } catch (e) {
      console.error(e); // a broken story must not freeze navigation
    } finally {
      busy = false;
    }
  }

  // Finger / mouse drag with the neighbour following, then settle or snap back.
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (busy || drag || !current || e.target.closest('[data-nodrag], button, a, input')) return;
    drag = { y0: e.clientY, t0: performance.now(), dy: 0, nb: null, id: e.pointerId, vy: 0, lt: performance.now(), ly: e.clientY };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dy = e.clientY - drag.y0;
    const now = performance.now();
    drag.vy = (e.clientY - drag.ly) / Math.max(1, now - drag.lt); // px/ms, recent
    drag.lt = now; drag.ly = e.clientY;
    if (Math.abs(drag.dy) < 8 && !drag.nb) return;
    const dir = drag.dy < 0 ? 1 : -1;
    const ti = index + dir;
    if (!drag.nb || drag.nb.dir !== dir) {
      if (drag.nb) unmount(drag.nb.rec);
      drag.nb = ti >= 0 && ti < stories.length ? { dir, rec: mount(ti) } : { dir, rec: null };
    }
    const h0 = H();
    const dy = drag.nb.rec ? drag.dy : drag.dy * 0.25; // rubber band at the ends
    place(current, dy);
    if (drag.nb.rec) place(drag.nb.rec, dy + dir * h0);
  });
  async function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.nb) return;
    const h0 = H();
    const flick = performance.now() - d.lt < 80 ? d.vy : 0; // a pause before release is not a flick
    const commit = e.type === 'pointerup' && d.nb.rec
      && (Math.abs(d.dy) > h0 * 0.18 || (Math.abs(flick) > 0.45 && Math.sign(flick) === Math.sign(d.dy)));
    busy = true;
    const from = d.dy;
    try {
      if (commit) {
        const dir = d.nb.dir;
        const prev = current;
        prev.abort.abort();
        current = d.nb.rec;
        index = current.i;
        start(current, dir);
        await tween(SETTLE_MS, (k) => {
          const y = from + (-dir * h0 - from) * k;
          place(prev, y);
          place(current, y + dir * h0);
        }, { easing: ease.outQuint });
        unmount(prev);
        place(current, 0);
      } else {
        await tween(SETTLE_MS * 0.8, (k) => {
          const y = from * (1 - k);
          place(current, y);
          if (d.nb.rec) place(d.nb.rec, y + d.nb.dir * h0);
        }, { easing: ease.outQuint });
        if (d.nb.rec) unmount(d.nb.rec);
      }
    } finally {
      busy = false;
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  let wheelLock = 0;
  root.addEventListener('wheel', (e) => {
    if (e.target.closest('[data-scroll]')) return;
    e.preventDefault();
    const now = performance.now();
    if (now < wheelLock || Math.abs(e.deltaY) < 12) return;
    wheelLock = now + SLIDE_MS + 200;
    go(index + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (nav.open) return; // keys belong to the screen list then
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button')) return; // a focused button handles them
    if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(index + 1); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(index - 1); }
    if (muteKey(e)) bar.setMuted(music.toggleMute());
  });

  const api = {
    go,
    next: () => go(index + 1),
    prev: () => go(index - 1),
    goTo: (id) => go(stories.findIndex((s) => s.id === id)),
    get index() { return index; },
    /** Stories call this when their own beat is done early (shows "Next" now). */
    stories,
  };

  const fromHash = stories.findIndex((s) => s.id === location.hash.slice(1));
  go(fromHash > 0 ? fromHash : 0, { instant: true });
  return api;
}

function arrowDown() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.innerHTML = '<path d="M12 4v15m0 0-6.5-6.5M12 19l6.5-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  return s;
}
