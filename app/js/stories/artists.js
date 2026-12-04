// Artists = projects. A holographic trading-card pack: rip the strip off, cards
// #5…#2 fly away on tap, #1 flips over in a burst of sparks.
import { h } from '../core/dom.js';
import { Aborted, blurIn, reveal, hide, wait, stagger, animate, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { num, pct } from '../core/format.js';
import { tr } from '../i18n/index.js';
import { asset, projectSlug } from '../assets.js';
import { coverUrl } from '../ui/cover.js';
import { spark } from '../ui/logo.js';

const CARD_COLORS = ['#d4f25e', '#9a8cff', '#ff6b5c', '#9ff2ed', '#f6c453'];
export const projectImage = (name, size = 360) => asset(`generated/project-${projectSlug(name)}.jpg`, coverUrl(name, size));

function card(p, rank, year) {
  const color = CARD_COLORS[(rank - 1) % CARD_COLORS.length];
  const front = h('div.card-face.card-front', { style: { '--card': color } },
    h('div.card-top', h('span.card-rank', `#${rank}`), h('span.card-kind', p.source === 'web' ? 'claude.ai' : 'Claude Code')),
    h('div.card-portrait', h('img', { src: projectImage(p.name), alt: '' })),
    h('div.card-name', p.name),
    h('div.card-stats',
      h('div', h('small', tr('card.share')), h('b', pct(p.share))),
      h('div', h('small', tr('card.prompts')), h('b', num(p.prompts || 0))),
      h('div', h('small', tr(p.commits ? 'card.commits' : 'card.minutes')), h('b', num(p.commits || p.minutes)))),
    h('div.card-spine', h('span', `${year}`), h('i', 'WRAPPED')),
    h('div.card-glare'));
  const back = h('div.card-face.card-back', h('div.card-back-mark', spark({ size: 120 })), h('div.card-back-text', `${year} WRAPPED`));
  return h('div.card', { dataset: { rank } }, h('div.card-inner', front, back));
}

// A long name (or a wide font: the open Oswald instead of Bitcrusher) would wrap onto a
// second line and push the last stat off the card, so it shrinks onto one line instead.
// A name that already fits keeps the size from the CSS.
function fitName(el) {
  el.classList.add('fit');
  const over = el.scrollWidth / (el.clientWidth || 1);
  if (over <= 1.001) return el.classList.remove('fit');
  const k = Math.max(0.45, Math.floor((0.97 / over) * 100) / 100);
  el.style.setProperty('--fit', String(k));
  if (el.scrollWidth > el.clientWidth + 1) el.classList.add('fit-cut'); // still too long: end with …
}

export const artistsIntro = {
  id: 'artists-intro',
  skip: (d) => !d.projects?.top?.length,
  duration: 5600,
  mood: { energy: 0.5, prog: 0 },
  layer: () => layer('haze', 'haze'),
  build({ data }) {
    const n = data.projects.count;
    const t = h('h2.display.c-lilac', tr('projects.introTitle', { n }));
    const k = Math.min(5, data.projects.top.length);
    const s = h('p.sub.c-lilac', tr('projects.introSub', { k }));
    hide(t, s);
    const wrap = h('div.statement', t, s);
    wrap.refs = { t, s };
    return wrap;
  },
  async play({ el, signal }) {
    const { t, s } = el.querySelector('.statement').refs;
    await wait(250, signal);
    reveal(t, {}, signal);
    await reveal(s, { delay: 500, gap: 30 }, signal);
  },
};

export const pack = {
  id: 'pack',
  skip: (d) => !d.projects?.top?.length,
  duration: 17500,
  mood: { energy: 0.6 },
  layer: () => layer('haze', 'haze', { amount: 0.8 }),
  build({ data }) {
    const year = data.meta.year;
    const top = data.projects.top.slice(0, 5);
    const strip = h('div.pack-strip', h('span', tr('pack.strip')), h('i.perf'));
    const body = h('div.pack-body',
      h('div.pack-title', tr('pack.titleTop', { n: top.length }), h('br'), tr('pack.titleWord', { n: top.length })),
      h('div.pack-sub', tr('pack.sub')),
      h('div.pack-year', String(year)),
      h('div.pack-count', `#1–${top.length}`));
    const packEl = h('div.pack-wrap', { dataset: { nodrag: '' } }, h('div.pack', strip, body));
    const hint = h('div.pack-hint', h('div.swipe-x'), h('span', tr('pack.hint')));
    const cards = top.map((p, i) => card(p, i + 1, year)).reverse(); // #5 on top
    cards[cards.length - 1].classList.add('face-down'); // #1 waits face down at the bottom
    restack(cards);
    const deck = h('div.deck', { dataset: { nodrag: '' } }, cards);
    const sparks = h('div.sparks');
    const caption = h('p.sub.c-lilac.deck-caption', tr('pack.swipe'));
    hide(hint, deck, caption);
    const wrap = h('div.pack-story', deck, sparks, packEl, hint, caption);
    wrap.refs = { packEl, strip, body, hint, cards, deck, sparks, caption };
    return wrap;
  },
  async play({ el, data, signal }) {
    const x = el.querySelector('.pack-story').refs;
    await animate(x.packEl, [{ transform: 'translateY(120%) rotate(6deg)' }, { transform: 'translateY(0) rotate(-2deg)' }], { duration: 1000, easing: EASE_CSS.spring }, signal);
    x.packEl.classList.add('idle');
    await blurIn(x.hint, {}, signal);

    // 1. rip: drag the strip sideways (or tap the pack, or just wait)
    await new Promise((res, rej) => {
      let start = null, done = false;
      const finish = () => { if (!done) { done = true; res(); } };
      x.packEl.addEventListener('pointerdown', (e) => { start = e.clientX; x.packEl.setPointerCapture(e.pointerId); });
      x.packEl.addEventListener('pointermove', (e) => {
        if (start == null) return;
        const dx = Math.max(0, e.clientX - start);
        x.strip.style.transform = `translateX(${dx * 0.5}px) rotate(${dx * 0.04}deg)`;
        if (dx > 90) finish();
      });
      x.packEl.addEventListener('pointerup', (e) => { if (start != null && Math.abs(e.clientX - start) < 8) finish(); start = null; });
      setTimeout(finish, 3000);
      signal.addEventListener('abort', () => rej(new Aborted()), { once: true });
    });
    x.packEl.classList.remove('idle');
    animate(x.hint, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }, signal);
    animate(x.strip, [
      { transform: getComputedStyle(x.strip).transform === 'none' ? 'none' : getComputedStyle(x.strip).transform },
      { transform: 'translate(60%, -260%) rotate(28deg)', opacity: 0 },
    ], { duration: 700, easing: EASE_CSS.in }, signal);
    x.body.classList.add('flash');
    await wait(350, signal);
    // the cards, hidden behind the pack, settle into the fan as it drops away
    await document.fonts?.ready; // measure the names in their real font
    x.cards.forEach((c) => fitName(c.querySelector('.card-name')));
    x.deck.style.opacity = 1;
    x.cards.forEach((c, i) => moveTo(c, { transform: pose(i), opacity: i > 3 ? 0 : 1 },
      { from: { transform: 'translate3d(0, 0, 0) scale(.9)', opacity: i > 3 ? 0 : 1 }, duration: 1000, delay: 150 + i * 50 }, signal));
    // the empty pack drops all the way off the screen, fading only near the edge
    const drop = el.getBoundingClientRect().bottom - x.body.getBoundingClientRect().top + 40; // past the bottom edge
    await animate(x.body, [
      { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { transform: `translateY(${Math.round(drop)}px) rotate(4deg)`, opacity: 0 },
    ], { duration: 950, easing: 'cubic-bezier(.55, 0, .75, .3)' }, signal);
    x.packEl.style.display = 'none';
    blurIn(x.caption, {}, signal);

    // 2. cards #5…#2: swipe (or tap, or wait) and the card is thrown off the deck
    const live = [...x.cards];
    const last = live[live.length - 1];
    while (live.length > 1) {
      const c = live[0];
      const { dir, vx } = await awaitThrow(c, signal, 1400);
      live.shift();
      throwCard(c, dir, vx, signal);
      restack(live, signal, 60);
      await wait(200, signal);
    }

    // 3. #1 flips over: it lifts towards you, turns, sparks fly at the edge-on moment
    animate(x.caption, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }, signal);
    await wait(450, signal);
    const inner = last.querySelector('.card-inner');
    setTimeout(() => { if (!signal.aborted) burst(x.sparks); }, 520);
    await animate(inner, [
      { transform: 'translateZ(0) rotateY(180deg)' },
      { transform: 'translateZ(110px) rotateY(90deg)', offset: 0.5 },
      { transform: 'translateZ(0) rotateY(0deg)' },
    ], { duration: 1150, easing: 'cubic-bezier(.65, 0, .25, 1)' }, signal);
    last.classList.remove('face-down');
    for (const a of inner.getAnimations()) a.cancel();
    animate(last.querySelector('.card-glare'), [{ transform: 'translateX(-130%)' }, { transform: 'translateX(130%)' }], { duration: 1100, easing: EASE_CSS.inOut }, signal);
    // the flipped #1 is the project of the year: say so under the card
    const p = data.projects.top[0];
    for (const a of x.caption.getAnimations()) a.cancel(); // drop the fade-out's fill
    x.caption.textContent = tr('pack.winner', { share: pct(p.share) });
    await reveal(x.caption, { delay: 200, gap: 40 }, signal);
  },
};

// ---- the deck ------------------------------------------------------------------
// Every move starts from where the card is right now (even mid-animation) and is
// committed when it ends, so moves can interrupt each other without a jump.

const SETTLE = 'cubic-bezier(.3, 1.25, .5, 1)'; // short settle with a hint of overshoot

/** Resting pose for a card `depth` cards below the top one. */
const pose = (depth) => {
  const d = Math.min(depth, 3);
  return `translate3d(0, ${(d * 2.8).toFixed(1)}cqw, 0) scale(${(1 - d * 0.055).toFixed(3)})`;
};

function moveTo(el, to, { from, duration = 650, delay = 0, easing = SETTLE } = {}, signal) {
  const cs = getComputedStyle(el);
  const start = from || { transform: cs.transform === 'none' ? 'none' : cs.transform, opacity: cs.opacity };
  for (const a of el.getAnimations()) a.cancel();
  const a = el.animate([start, to], { duration, delay, easing, fill: 'both' });
  signal?.addEventListener('abort', () => a.cancel(), { once: true });
  return a.finished.then(() => { a.commitStyles(); a.cancel(); }, () => {});
}

/** Fan the remaining cards out under the top one; depth shades them. */
function restack(cards, signal, gap = -1) {
  cards.forEach((c, depth) => {
    c.style.zIndex = String(10 - depth);
    c.style.setProperty('--shade', String(Math.min(depth, 3) * 0.16));
    const to = { transform: pose(depth), opacity: depth > 3 ? '0' : '1' };
    if (gap < 0) Object.assign(c.style, to);
    else moveTo(c, to, { duration: 700, delay: depth * gap }, signal);
  });
}

/**
 * The top card follows the finger. Resolves with the throw direction when it is
 * swiped far or fast enough, tapped, or left alone for `idleMs`.
 */
function awaitThrow(card, signal, idleMs) {
  return new Promise((resolve) => {
    let drag = null, idle = 0;
    const done = (r) => {
      clearTimeout(idle);
      card.removeEventListener('pointerdown', down);
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', up);
      card.removeEventListener('pointercancel', up);
      resolve(r);
    };
    const arm = () => { clearTimeout(idle); idle = setTimeout(() => done({ dir: -1, vx: 0 }), idleMs); };
    const down = (e) => {
      clearTimeout(idle);
      for (const a of card.getAnimations()) { a.commitStyles(); a.cancel(); }
      try { card.setPointerCapture(e.pointerId); } catch {}
      card.style.zIndex = '20';
      drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, vx: 0, lx: e.clientX, lt: performance.now() };
    };
    const move = (e) => {
      if (!drag) return;
      const now = performance.now();
      drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
      drag.lx = e.clientX; drag.lt = now;
      drag.dx = e.clientX - drag.x0; drag.dy = e.clientY - drag.y0;
      card.style.transform = `translate3d(${drag.dx}px, ${drag.dy * 0.25}px, 0) rotate(${drag.dx * 0.05}deg)`;
    };
    const up = () => {
      if (!drag) return;
      const { dx, vx } = drag; drag = null;
      const fast = Math.abs(vx) > 0.5, far = Math.abs(dx) > card.offsetWidth * 0.28;
      if (Math.abs(dx) < 6) done({ dir: -1, vx: 0 }); // a tap
      else if (far || fast) done({ dir: Math.sign(fast ? vx : dx), vx });
      else { moveTo(card, { transform: pose(0) }, { duration: 600 }, signal); arm(); } // not enough: back on the deck
    };
    card.addEventListener('pointerdown', down);
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
    signal.addEventListener('abort', () => done({ dir: -1, vx: 0 }), { once: true });
    arm();
  });
}

/** Throws a card off the deck; a faster swipe makes a shorter, harder throw. */
function throwCard(card, dir, vx, signal) {
  card.style.zIndex = '20'; // stays above the deck that restacks under it
  const cs = getComputedStyle(card);
  const from = cs.transform === 'none' ? 'none' : cs.transform;
  for (const a of card.getAnimations()) a.cancel();
  const w = card.offsetWidth;
  const duration = Math.round(Math.max(380, 620 - Math.abs(vx) * 120));
  const a = card.animate([
    { transform: from, opacity: 1 },
    { opacity: 1, offset: 0.6 },
    { transform: `translate3d(${dir * w * 1.7}px, ${-w * 0.12}px, 0) rotate(${dir * 24}deg)`, opacity: 0 },
  ], { duration, easing: 'cubic-bezier(.3, .5, .35, 1)', fill: 'both' });
  signal?.addEventListener('abort', () => a.cancel(), { once: true });
  a.finished.then(() => { card.style.visibility = 'hidden'; }, () => {});
}

/** CSS sparks flying out from the centre. */
function burst(host, n = 34) {
  const colors = ['#fff', '#d4f25e', '#9a8cff', '#9ff2ed', '#f6c453', '#ff6b5c'];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const d = 30 + Math.random() * 40;
    const s = h('i', { style: { background: colors[i % colors.length] } });
    host.append(s);
    s.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}cqw), calc(-50% + ${Math.sin(a) * d}cqw)) scale(.2)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
  }
}

export const topArtists = {
  id: 'top-artists',
  skip: (d) => (d.projects?.top?.length || 0) < 2,
  duration: 7500,
  mood: { energy: 0.85 },
  layer: () => layer('none'),
  build({ data }) {
    const top = data.projects.top.slice(0, 5);
    const collage = h('div.collage', top.map((p, i) => h(`div.collage-item.ci-${i}`, h('img', { src: projectImage(p.name, 300), alt: '' }))));
    const head = h('p.label.c-lilac', tr('projects.top5Head', { n: top.length }));
    const rows = top.map((p, i) => h('div.artist-row', h('span.song-rank', String(i + 1)), h('b', p.name), h('span', pct(p.share))));
    // projects.rest holds at most 15 names; the count is everything beyond the top 5
    const more = Math.max(data.projects.rest?.length || 0, (data.projects.count || 0) - top.length);
    const rest = data.projects.rest?.length
      ? h('p.sub.c-lilac.dim.artists-rest', tr('projects.rest', { more, names: data.projects.rest.slice(0, 6) }))
      : null;
    hide(collage.children, head, rows, rest);
    const wrap = h('div.top-artists', collage, head, ...rows, rest);
    wrap.refs = { collage, head, rows, rest };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.top-artists').refs;
    await stagger(x.collage.children, { gap: 110, y: 30, blur: 10, duration: 700 }, signal);
    await blurIn(x.head, {}, signal);
    await stagger(x.rows, { gap: 90, y: 30 }, signal);
    if (x.rest) await blurIn(x.rest, { delay: 200 }, signal);
  },
};
