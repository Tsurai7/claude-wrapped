// Intro: a ring draws itself, the gradient spark grows out of it while sound-wave
// arcs swell from the centre, then the spark dissolves and the greeting resolves.
import { h, svg } from '../core/dom.js';
import { tween, wait, reveal, animate, hide, ease, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { spark } from '../ui/logo.js';
import { tr } from '../i18n/index.js';

export const intro = {
  id: 'intro',
  track: false,
  duration: 6800,
  mood: { energy: 0.3, prog: 0 },
  layer: () => layer('arcs', 'indigoLime', { amount: 0 }),
  build({ data }) {
    const ring = svg('svg', { viewBox: '0 0 100 100', class: 'intro-ring' },
      svg('circle', { cx: 50, cy: 50, r: 44, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 2.2, 'stroke-linecap': 'round', pathLength: 1 }));
    const mark = spark({ size: 160, gradient: ['#f7c948', '#9bd04a', '#5a6cff', '#7b4dff'], grow: 0, stroke: 0.2 });
    mark.classList.add('intro-spark');
    const hello = h('h1.display.xl.c-lilac.intro-hello', tr('intro.hello', { name: data.user.name, year: data.meta.year }));
    hide(hello);
    const wrap = h('div.intro', h('div.intro-mark', ring, mark), hello);
    wrap.refs = { ring, mark, hello };
    return wrap;
  },
  async play({ el, layer: L, signal }) {
    const { ring, mark, hello } = el.querySelector('.intro').refs;
    const circle = ring.querySelector('circle');
    circle.style.strokeDasharray = '1';
    circle.style.strokeDashoffset = '1';
    await wait(350, signal);
    // 1. the ring draws itself
    await tween(800, (k) => { circle.style.strokeDashoffset = String(1 - k); }, { easing: ease.inOutCubic, signal });
    // 2. the spark grows out of the ring, the arcs swell
    animate(ring, [{ opacity: 1, transform: 'rotate(-90deg) scale(1)' }, { opacity: 0, transform: 'rotate(-90deg) scale(1.3)' }], { duration: 700 }, signal);
    tween(2400, (k) => { L.amount = k; }, { easing: ease.outCubic, signal });
    animate(mark, [{ transform: 'rotate(-40deg) scale(.6)', filter: 'blur(10px)' }, { transform: 'rotate(0deg) scale(1)', filter: 'blur(0px)' }], { duration: 1200, easing: EASE_CSS.out }, signal);
    await tween(1100, (k) => mark.setGrow(k), { easing: ease.outBack, signal });
    await animate(mark, [{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(45deg) scale(1.18)' }], { duration: 1700, easing: EASE_CSS.inOut }, signal);
    // 3. the mark dissolves into the greeting
    animate(mark, [{ opacity: 1, transform: 'rotate(45deg) scale(1.18)', filter: 'blur(0px)' }, { opacity: 0, transform: 'rotate(70deg) scale(1.6)', filter: 'blur(18px)' }], { duration: 700, easing: EASE_CSS.in }, signal);
    await wait(350, signal);
    await reveal(hello, { gap: 70 }, signal);
  },
};
