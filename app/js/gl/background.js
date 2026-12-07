// One WebGL canvas behind the story stack. Each story describes a "layer" (scene,
// palette, params). The canvas never cuts between layers: a new layer crossfades in
// over the old one while both drift a little in the swipe direction. Two stories in
// a row with the same scene and palette share one layer, so the shapes keep moving
// instead of restarting.
import { VERT, FRAG } from './shaders.js';
import { PALETTES, BG, hexToRgb } from './palettes.js';
import { landCanvas } from './land.js';

export const SCENES = { none: 0, arcs: 1, blobs: 2, ribbon: 3, portal: 4, haze: 5, globe: 6 };

const FADE_MS = 1100;
const DRIFT = 0.16; // screen heights a layer travels while it fades

/** A layer is a plain mutable object: stories tween its fields directly. */
export function layer(scene = 'none', palette = 'indigoLime', extra = {}) {
  return { scene, palette, amount: 1, params: [0, 0, 0, 0], fx: 1, start: performance.now(), ...extra };
}

const sameLook = (a, b) => a && b && a.scene === b.scene && a.fx === b.fx && (a.scene === 'none' || a.palette === b.palette);
const smooth = (t) => t * t * (3 - 2 * t);

export function createBackground(canvas, { landUrl, scale = 1 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  let current = null; // the layer on screen (B)
  let leaving = null; // the layer fading out (A)
  let fade = null;    // { t0, dir }

  /**
   * Make `next` the background. Returns the layer the story should animate: when the
   * look is unchanged it is the layer already on screen, eased towards the new
   * amount and params, so nothing restarts.
   */
  function show(next, { dir = 1, instant = false } = {}) {
    if (sameLook(current, next)) {
      current.goal = { amount: next.amount, params: [...next.params] };
      return current;
    }
    leaving = instant ? null : current;
    current = next;
    current.start = performance.now();
    fade = leaving ? { t0: performance.now(), dir } : null;
    return current;
  }

  if (!gl) {
    canvas.style.background = BG;
    return { draw() {}, show, resize() {}, ready: Promise.resolve(), fallback: true };
  }

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };

  const U = {};
  let tex, land = null; // the land picture, kept to upload again into a new context
  const uploadLand = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, land);
  };
  // Every GL object belongs to one context, so a restored context needs all of them again.
  function init() {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const names = ['uRes', 'uClock', 'uBg', 'uBeat', 'uLand', 'uMix'];
    for (const s of ['A', 'B']) for (const n of ['uScene', 'uPal', 'uTime', 'uAmount', 'uParams', 'uShift', 'uFx']) names.push(n + s);
    for (const n of names) U[n] = gl.getUniformLocation(prog, n);

    // Land texture: black until the TopoJSON arrives.
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (land) uploadLand();
    gl.uniform1i(U.uLand, 0);
    gl.uniform3fv(U.uBg, hexToRgb(BG));
  }
  init();
  const ready = landUrl
    ? landCanvas(landUrl).then((c) => { land = c; uploadLand(); }).catch((e) => console.warn('land texture', e))
    : Promise.resolve();

  // A phone takes the context away under memory pressure or after switching apps (iOS often).
  // Without preventDefault the browser never gives it back and the background stays black.
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; lastStill = null; });

  const palCache = new Map();
  const pal = (name) => {
    if (!palCache.has(name)) palCache.set(name, new Float32Array((PALETTES[name] || PALETTES.indigoLime).flatMap(hexToRgb)));
    return palCache.get(name);
  };

  let dpr = 1;
  // The size is read only after a change: reading it every frame can force a layout.
  let sized = false;
  new ResizeObserver(() => { sized = false; }).observe(canvas);
  window.addEventListener('resize', () => { sized = false; }); // also a zoom
  // A window moved to a screen with another pixel ratio keeps its size and fires neither.
  const watchRatio = () => window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
    .addEventListener('change', () => { sized = false; watchRatio(); }, { once: true });
  watchRatio();
  function resize() {
    sized = true;
    dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  const setLayer = (slot, L, now, shift) => {
    gl.uniform1i(U['uScene' + slot], L ? SCENES[L.scene] ?? 0 : 0);
    gl.uniform1f(U['uFx' + slot], L?.fx ?? 1);
    if (!L) return;
    gl.uniform3fv(U['uPal' + slot], pal(L.palette));
    gl.uniform1f(U['uTime' + slot], (now - L.start) / 1000);
    gl.uniform1f(U['uAmount' + slot], L.amount);
    gl.uniform4fv(U['uParams' + slot], L.params);
    gl.uniform1f(U['uShift' + slot], shift);
  };

  // A shared layer eases towards the next story's amount / params.
  const approach = (L, dt) => {
    if (!L?.goal) return;
    const k = 1 - Math.exp(-dt * 3.2);
    L.amount += (L.goal.amount - L.amount) * k;
    L.params = L.params.map((v, i) => v + (L.goal.params[i] - v) * k);
    if (Math.abs(L.goal.amount - L.amount) < 1e-3 && L.params.every((v, i) => Math.abs(L.goal.params[i] - v) < 1e-4)) L.goal = null;
  };

  const t0 = performance.now();
  let last = t0;
  let lastStill = null;
  function draw(beat = 0) {
    if (lost) return;
    if (!sized) resize();
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    approach(current, dt);

    let mix = 1, shiftA = 0, shiftB = 0;
    if (fade) {
      const t = Math.min(1, (now - fade.t0) / FADE_MS);
      mix = smooth(t);
      // the old layer drifts away in the swipe direction, the new one settles in
      // (GL y points up: a negative shift moves the picture up the screen)
      shiftA = -fade.dir * DRIFT * mix;
      shiftB = fade.dir * DRIFT * (1 - mix);
      if (t >= 1) { fade = null; leaving = null; mix = 1; shiftA = shiftB = 0; }
    }

    // An empty scene changes only with the grain, re-rolled 24 times a second (never at fx 0):
    // the other frames would paint the same picture again.
    if (!fade && current?.scene === 'none') {
      const still = `${current.start}:${current.fx}:${current.fx ? Math.floor(((now - t0) / 1000) * 24) : 0}:${canvas.width}x${canvas.height}`;
      if (still === lastStill) return;
      lastStill = still;
    } else lastStill = null;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uClock, (now - t0) / 1000);
    gl.uniform1f(U.uBeat, beat);
    gl.uniform1f(U.uMix, leaving ? mix : 1);
    setLayer('A', leaving, now, shiftA);
    setLayer('B', current, now, shiftB);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { draw, show, resize, ready, fallback: false };
}
