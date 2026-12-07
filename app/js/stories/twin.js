// The "twin" city: where your peak hour falls in the middle of a normal working day.
// The heat-map globe turns from your city to that one and zooms in → facts → the
// time difference, shown as two bubbles that merge.
import { h } from '../core/dom.js';
import { blurIn, reveal, hide, wait, stagger, tween, ease, animate, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { statement } from './templates.js';
import { monthYear, clock } from '../core/format.js';
import { tr } from '../i18n/index.js';

const rad = (deg) => (deg * Math.PI) / 180;
// Globe framing: the whole globe for the question, then a big globe low on the screen
// with its horizon under the text. The view is tilted so the twin city sits 55° above
// the globe's centre, which puts it at 75% of the screen height, where the pin is.
// The overview faces your own longitude (data.place.lon), so the globe starts at home.
const overview = (d) => [rad(d?.place?.lon ?? 30), -rad(12), 0.62, -0.33]; // under the centred question
const close = (t) => [rad(t.lon), -rad(t.lat - 55), 1.4, -0.66];
const pad = (n) => String(n).padStart(2, '0');
// Your busiest minute of the day, the same moment on the twin's clock and the difference in
// hours. Counted in minutes: from a half-hour zone (India, Iran) the twin is 8.5 hours away.
export function twinTimes(data) {
  const t = data.twin, p = data.persona;
  const shift = Math.round((((t.yourPeak - t.twinPeak) % 24 + 24) % 24) * 60);
  const [hh, mm] = (p?.peakTime || `${pad(t.yourPeak)}:00`).split(':').map(Number);
  const theirs = (hh * 60 + mm - shift + 1440) % 1440;
  return { mine: clock(hh, mm), theirs: clock(Math.floor(theirs / 60), theirs % 60), hours: shift / 60 };
}

export const twinIntro = {
  ...statement({
    id: 'twin-intro',
    scene: 'globe', palette: 'globe', color: 'c-cyan',
    title: () => tr('twin.introTitle'),
    sub: () => tr('twin.introSub'),
    mood: { energy: 0.5, prog: 1 },
  }),
  skip: (d) => !d.twin,
  layer: (d) => layer('globe', 'globe', { params: overview(d) }),
};

export const twin = {
  id: 'twin',
  duration: 9500,
  mood: { energy: 0.65 },
  skip: (d) => !d.twin,
  layer: (d) => layer('globe', 'globe', { params: overview(d) }),
  build({ data }) {
    const t = data.twin;
    const pin = h('div.twin-pin');
    const { mine, theirs, hours } = twinTimes(data);
    const l = h('p.label.c-cyan', tr('twin.label'));
    const city = h('h2.display.c-cyan', `${t.city}, ${t.country}`);
    const facts = h('div.facts',
      [[tr('twin.factMine'), mine], [tr('twin.factTheirs'), theirs],
        [tr('twin.factDiff'), tr('twin.hours', { n: hours })], [tr('twin.factFirst'), t.joined ? monthYear(t.joined) : '']]
        .filter(([, v]) => v)
        .map(([k, v]) => h('div.fact', h('small', k), h('b', v))));
    hide(pin, l, city, facts.children);
    const wrap = h('div.twin', pin, h('div.twin-text', l, city, facts));
    wrap.refs = { pin, l, city, facts };
    return wrap;
  },
  async play({ el, layer: L, data, signal }) {
    const x = el.querySelector('.twin').refs;
    const t = data.twin;
    L.goal = null; // this story drives the camera itself
    const from = [...L.params];
    const to = close(t);
    await wait(250, signal);
    await tween(2800, (k) => { L.params = from.map((v, i) => v + (to[i] - v) * k); }, { easing: ease.inOutCubic, signal });
    await animate(x.pin, [{ opacity: 0, transform: 'translate(-50%, -50%) scale(3)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 500, easing: EASE_CSS.spring }, signal);
    reveal(x.l, {}, signal);
    await reveal(x.city, { delay: 200 }, signal);
    await stagger(x.facts.children, { gap: 110, y: 24 }, signal);
  },
};

export const twinConnect = {
  id: 'twin-connect',
  duration: 8000,
  mood: { energy: 0.7 },
  skip: (d) => !d.twin,
  layer: (d) => layer('globe', 'globe', { params: d?.twin ? close(d.twin) : overview(d) }),
  build({ data }) {
    const t = data.twin;
    const { mine, theirs: twinTime } = twinTimes(data);
    const me = h('div.avatar-bubble.me', h('span', (data.user.name || '?')[0]), h('small', data.place.city, h('br'), mine));
    const tw = h('div.avatar-bubble.tw', h('span', '?'), h('small', t.city, h('br'), twinTime));
    const goo = h('div.goo', me, tw);
    const l = h('p.label.c-cyan', tr('twin.pair', { a: data.place.city, b: t.city }));
    const s = h('p.sub.c-cyan', `${tr('twin.when', { mine, city: t.city, theirs: twinTime })} `,
      h('b', tr('twin.normal')));
    hide(goo, l, s);
    const wrap = h('div.twin-connect', goo, l, s);
    wrap.refs = { goo, me, tw, l, s };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.twin-connect').refs;
    x.goo.style.opacity = 1;
    animate(x.me, [{ transform: 'translateX(-60cqw)' }, { transform: 'translateX(0)' }], { duration: 1100, easing: EASE_CSS.spring }, signal);
    await animate(x.tw, [{ transform: 'translateX(60cqw)' }, { transform: 'translateX(0)' }], { duration: 1100, easing: EASE_CSS.spring }, signal);
    x.goo.classList.add('linked');
    await wait(500, signal);
    reveal(x.l, {}, signal);
    await reveal(x.s, { delay: 250, gap: 30 }, signal);
  },
};
