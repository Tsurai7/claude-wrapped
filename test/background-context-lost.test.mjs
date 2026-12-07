// Phones (iOS often) take the WebGL context away under memory pressure or after switching
// apps. The background didn't handle that: the browser never gave the context back and the
// background stayed black for the rest of the Wrapped. Target state: a lost context is asked
// back, nothing is drawn while it is gone, and once it returns the program and buffers are
// built again and drawing goes on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackground } from '../app/js/gl/background.js';

// WebGL stand-in: every call succeeds and is counted by name.
const calls = {};
const gl = new Proxy({}, { get: (_, k) => (...args) => { calls[k] = (calls[k] || 0) + 1; return args.length ? {} : 1; } });
const canvas = Object.assign(new EventTarget(), { clientWidth: 4, clientHeight: 4, width: 0, height: 0, style: {}, getContext: () => gl });
globalThis.window = { devicePixelRatio: 1, addEventListener() {} };
globalThis.ResizeObserver = class { observe() {} };

test('the background survives a lost WebGL context', () => {
  const bg = createBackground(canvas);
  bg.draw();
  assert.deepEqual([calls.createProgram, calls.drawArrays], [1, 1]);

  const lost = new Event('webglcontextlost', { cancelable: true });
  canvas.dispatchEvent(lost);
  assert.equal(lost.defaultPrevented, true, 'without preventDefault the context never comes back');
  bg.draw();
  assert.equal(calls.drawArrays, 1);

  canvas.dispatchEvent(new Event('webglcontextrestored'));
  bg.draw();
  assert.deepEqual([calls.createProgram, calls.drawArrays], [2, 2]);
  assert.equal(calls.uniform3fv, 2, 'the background colour is set once per context');
});
