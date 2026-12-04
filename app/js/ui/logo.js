// Claude's spark, drawn from rays so it can be animated: rays grow from the centre,
// and the whole mark can take a gradient fill (the intro's yellow → green → violet).
import { svg } from '../core/dom.js';

// Ray angles (deg) and lengths: deliberately irregular, like the hand-drawn mark.
const RAYS = [
  [-90, 1], [-58, 0.86], [-27, 0.97], [4, 0.84], [33, 1], [63, 0.9], [92, 0.95],
  [122, 0.86], [151, 1], [181, 0.88], [210, 0.97], [240, 0.84],
];

let uid = 0;

/**
 * @param {object} o
 * @param {string[]} [o.gradient] colours for a diagonal gradient; otherwise currentColor
 * @param {number} [o.grow] 0..1 ray length factor (animate it via setGrow)
 */
export function spark({ size = 28, gradient = null, grow = 1, stroke = 0.17 } = {}) {
  const id = `g${uid++}`;
  const root = svg('svg', { viewBox: '-1.15 -1.15 2.3 2.3', width: size, height: size, class: 'spark', 'aria-hidden': 'true' });
  let paint = 'currentColor';
  if (gradient) {
    const g = svg('linearGradient', { id, x1: '-1', y1: '-1', x2: '1', y2: '1', gradientUnits: 'userSpaceOnUse' });
    gradient.forEach((c, i) => g.append(svg('stop', { offset: i / (gradient.length - 1), 'stop-color': c })));
    root.append(svg('defs', {}, g));
    paint = `url(#${id})`;
  }
  const lines = RAYS.map(([deg, len]) => {
    const l = svg('line', { x1: 0, y1: 0, 'stroke-width': stroke, 'stroke-linecap': 'round', stroke: paint });
    l.dataset.deg = deg; l.dataset.len = len;
    root.append(l);
    return l;
  });
  root.append(svg('circle', { r: stroke * 0.9, fill: paint }));

  const setGrow = (k) => {
    for (const l of lines) {
      const a = (l.dataset.deg * Math.PI) / 180;
      const r = l.dataset.len * k;
      l.setAttribute('x2', (Math.cos(a) * r).toFixed(4));
      l.setAttribute('y2', (Math.sin(a) * r).toFixed(4));
    }
  };
  setGrow(grow);
  root.setGrow = setGrow;
  return root;
}
