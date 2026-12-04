// Generative "album covers" for sessions and conversations: the same title always
// gets the same cover. Six compositions × a set of curated palettes, plus grain.

const PALETTES = [
  ['#16161a', '#ff5b3a', '#ffd166', '#f6efe0'],
  ['#0d1b2a', '#3a86ff', '#8ecae6', '#ffbe0b'],
  ['#1a1033', '#7b5cff', '#ff4fa3', '#ffd6f0'],
  ['#0f2018', '#2fbf71', '#d8f45a', '#f2ffe0'],
  ['#2b0f0f', '#e63946', '#f1a208', '#fdf0d5'],
  ['#101820', '#00b4d8', '#ff7f51', '#f9f7f3'],
  ['#1b1b1b', '#c8b6ff', '#3d348b', '#f7b801'],
  ['#20113a', '#ff6b35', '#f7c59f', '#2ec4b6'],
  ['#0b0b0b', '#f4f1de', '#e07a5f', '#81b29a'],
  ['#14213d', '#fca311', '#e5e5e5', '#d00000'],
];

function rng(seedStr) {
  let s = 2166136261;
  for (const ch of seedStr) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s = Math.imul(s ^ (s >>> 13), 3266489909);
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
}

const STYLES = {
  arcs(g, S, r, [bg, a, b, c]) {
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    const cx = S * (0.2 + r() * 0.6), cy = S * (r() < 0.5 ? 1.05 : -0.05);
    for (let i = 9; i > 0; i--) {
      g.beginPath(); g.arc(cx, cy, (i / 9) * S * 1.1, 0, Math.PI * 2);
      g.fillStyle = [a, b, c, bg][i % 4]; g.fill();
    }
  },
  stripes(g, S, r, [bg, a, b, c]) {
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    g.save(); g.translate(S / 2, S / 2); g.rotate((r() - 0.5) * 1.6);
    const w = S * (0.08 + r() * 0.08);
    for (let x = -S; x < S; x += w * 2) { g.fillStyle = [a, b, c][Math.floor(r() * 3)]; g.fillRect(x, -S, w, S * 2); }
    g.restore();
  },
  blobs(g, S, r, [bg, a, b, c]) {
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    for (const col of [a, b, c, a]) {
      const x = r() * S, y = r() * S, rad = S * (0.3 + r() * 0.45);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, 'transparent');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
  },
  grid(g, S, r, [bg, a, b, c]) {
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    const n = 3 + Math.floor(r() * 2), cell = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = [a, b, c][Math.floor(r() * 3)];
      const x = i * cell + cell / 2, y = j * cell + cell / 2;
      if (r() < 0.5) { g.beginPath(); g.arc(x, y, cell * 0.4, 0, Math.PI * 2); g.fill(); }
      else g.fillRect(x - cell * 0.4, y - cell * 0.4, cell * 0.8, cell * 0.8);
    }
  },
  letter(g, S, r, [bg, a, b], title) {
    g.fillStyle = a; g.fillRect(0, 0, S, S);
    g.fillStyle = bg;
    g.font = `900 ${S * 0.95}px Unbounded, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((title.trim()[0] || '·').toUpperCase(), S * (0.45 + r() * 0.1), S * 0.56);
    g.fillStyle = b; g.fillRect(0, S * (0.82 + r() * 0.08), S, S * 0.04);
  },
  sun(g, S, r, [bg, a, b, c]) {
    const sky = g.createLinearGradient(0, 0, 0, S);
    sky.addColorStop(0, bg); sky.addColorStop(1, c);
    g.fillStyle = sky; g.fillRect(0, 0, S, S);
    const sunG = g.createLinearGradient(0, S * 0.25, 0, S * 0.7);
    sunG.addColorStop(0, b); sunG.addColorStop(1, a);
    g.fillStyle = sunG; g.beginPath(); g.arc(S / 2, S * 0.62, S * 0.3, Math.PI, 0); g.fill();
    g.fillStyle = bg;
    for (let i = 0; i < 6; i++) g.fillRect(0, S * (0.45 + i * 0.035 + i * i * 0.003), S, 2 + i);
    g.fillRect(0, S * 0.62, S, S);
    g.strokeStyle = a; g.lineWidth = 1.5;
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, S * 0.62 + i * i * 2.5); g.lineTo(S, S * 0.62 + i * i * 2.5); g.stroke(); }
  },
};

const cache = new Map();

/** Data-URL cover for a title. */
export function coverUrl(title = '', size = 240) {
  const key = `${size}:${title}`;
  if (cache.has(key)) return cache.get(key);
  const r = rng(title || 'claude');
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const styles = Object.keys(STYLES);
  const style = styles[Math.floor(r() * styles.length)];
  const pal = PALETTES[Math.floor(r() * PALETTES.length)];
  STYLES[style](g, size, r, pal, title);
  // grain
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const url = c.toDataURL('image/jpeg', 0.86);
  cache.set(key, url);
  return url;
}
