// The background redrew the whole screen on every animation frame, also on the eleven stories
// with an empty scene, where the picture changes only when the film grain is re-rolled (24
// times a second) or not at all (the start screen, without grain). That cost a phone's battery
// for nothing. Target state: an empty scene is drawn only when its picture changes, and every
// other scene, a crossfade, a resize, a new pixel ratio and a restored context still draw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackground, layer } from '../app/js/gl/background.js';

let draws = 0;
const gl = new Proxy({}, { get: (_, k) => (...args) => { if (k === 'drawArrays') draws++; return args.length ? {} : 1; } });
const canvas = Object.assign(new EventTarget(), { clientWidth: 4, clientHeight: 4, width: 0, height: 0, style: {}, getContext: () => gl });
let onResize = null;
let ratio = new EventTarget();
globalThis.window = {
  devicePixelRatio: 1,
  addEventListener: (type, fn) => { if (type === 'resize') onResize = fn; },
  matchMedia: () => (ratio = new EventTarget()),
};
globalThis.ResizeObserver = class { observe() {} };
let now = 0;
globalThis.performance = { now: () => now };

// 60 frames a second for `seconds`; returns how many of them drew
function run(bg, seconds) {
  const before = draws;
  for (let i = 0; i < seconds * 60; i++) { now += 1000 / 60; bg.draw(); }
  return draws - before;
}

test('an empty scene is drawn only when its picture changes', () => {
  const bg = createBackground(canvas);
  bg.show(layer('none', 'indigoLime', { fx: 0 }), { instant: true }); // the start screen
  assert.equal(run(bg, 1), 1);
  bg.show(layer('none'), { instant: true }); // grain
  const grain = run(bg, 1);
  assert.ok(grain >= 24 && grain <= 25, `${grain} draws`); // the new layer, then each grain change
  canvas.clientWidth = 8;
  onResize();
  assert.equal(run(bg, 1 / 60), 1, 'a resize must redraw');
  window.devicePixelRatio = 2; // the window moved to another screen, same size
  ratio.dispatchEvent(new Event('change'));
  assert.equal(run(bg, 1 / 60), 1, 'a new pixel ratio must redraw');
  assert.equal(canvas.width, 16);
});

test('moving scenes and crossfades draw every frame', () => {
  const bg = createBackground(canvas);
  bg.show(layer('blobs'), { instant: true });
  assert.equal(run(bg, 1), 60);
  bg.show(layer('none'));
  assert.equal(run(bg, 1), 60, 'the crossfade into an empty scene');
});

test('a still screen is drawn again on a restored context', () => {
  const bg = createBackground(canvas);
  bg.show(layer('none', 'indigoLime', { fx: 0 }), { instant: true });
  run(bg, 1);
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(run(bg, 1), 1);
});
