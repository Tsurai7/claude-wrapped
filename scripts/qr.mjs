// Minimal QR encoder for the phone link: byte mode, error correction level L, versions 1–6
// (up to 134 bytes, enough for a LAN URL). No dependencies. `node scripts/qr.mjs` runs a self-check.
import { pathToFileURL } from 'node:url';

// [total codewords, EC codewords per block, blocks] for level L, versions 1–6
const VERSIONS = [null, [26, 7, 1], [44, 10, 1], [70, 15, 1], [100, 20, 1], [134, 26, 1], [172, 18, 2]];

// GF(256) with the QR polynomial 0x11D
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++, x = (x << 1) ^ (x & 0x80 ? 0x11d : 0)) { EXP[i] = x; LOG[x] = i; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function ecc(data, n) {
  let gen = [1]; // product of (x - a^i), highest power first
  for (let i = 0; i < n; i++) gen = [...gen, 0].map((c, j) => c ^ (j ? mul(gen[j - 1], EXP[i]) : 0));
  const rem = new Array(n).fill(0);
  for (const b of data) {
    const f = b ^ rem.shift();
    rem.push(0);
    for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f);
  }
  return rem;
}

function codewords(bytes, version) {
  const [total, ecLen, blocks] = VERSIONS[version];
  const dataLen = total - ecLen * blocks;
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(0b0100, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, dataLen * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b));
  for (let pad = 0xec; data.length < dataLen; pad ^= 0xec ^ 0x11) data.push(pad);
  const per = dataLen / blocks; // equal blocks for versions 1–6
  const split = Array.from({ length: blocks }, (_, i) => data.slice(i * per, (i + 1) * per));
  const ecs = split.map((d) => ecc(d, ecLen));
  const out = [];
  for (let i = 0; i < per; i++) for (const d of split) out.push(d[i]);
  for (let i = 0; i < ecLen; i++) for (const e of ecs) out.push(e[i]);
  return { out, split, ecs };
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function formatBits(mask) {
  const data = (0b01 << 3) | mask; // level L
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) & 1 ? 0x537 : 0);
  return ((data << 10) | rem) ^ 0x5412;
}

function build(version, words, mask) {
  const size = version * 4 + 17;
  const dark = Array.from({ length: size }, () => new Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, v) => { dark[y][x] = v; fixed[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && y >= 0 && x < size && y < size) set(x, y, d !== 2 && d !== 4);
    }
  }
  if (version > 1) {
    const c = size - 7;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  const f = formatBits(mask), bit = (i) => ((f >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
      if (fixed[y][x]) continue;
      const b = k < words.length * 8 && ((words[k >>> 3] >>> (7 - (k & 7))) & 1) === 1;
      k++;
      dark[y][x] = b !== MASKS[mask](x, y);
    }
  }
  return dark;
}

function penalty(m) {
  const n = m.length;
  let p = 0, darkCount = 0;
  const lines = [...m, ...m[0].map((_, x) => m.map((row) => row[x]))];
  for (const line of lines) {
    for (let i = 0, run = 1; i < n; i++, run++) {
      if (i === n - 1 || line[i] !== line[i + 1]) { if (run >= 5) p += run - 2; run = 0; }
    }
    const s = line.map(Number).join('');
    p += 40 * ((s.match(/(?=10111010000|00001011101)/g) || []).length);
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) darkCount++;
    if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  return p + 10 * Math.floor(Math.abs((darkCount * 100) / (n * n) - 50) / 5);
}

export function qrMatrix(text) {
  const bytes = [...Buffer.from(text, 'utf8')];
  const version = VERSIONS.findIndex((v) => v && v[0] - v[1] * v[2] - 2 >= bytes.length);
  if (version < 1) throw new Error('QR: text too long');
  const { out } = codewords(bytes, version);
  let best;
  for (let mask = 0; mask < 8; mask++) {
    const m = build(version, out, mask), score = penalty(m);
    if (!best || score < best.score) best = { m, score };
  }
  return best.m;
}

// Two modules per character row with explicit black/white colours, so it scans in dark and light terminals.
export function qrTerminal(text) {
  const m = qrMatrix(text), q = 4, n = m.length + 2 * q;
  const at = (x, y) => x >= q && y >= q && x < n - q && y < n - q && m[y - q][x - q];
  const rows = [];
  for (let y = 0; y < n; y += 2) {
    let line = '';
    for (let x = 0; x < n; x++) line += `\x1b[${at(x, y) ? 30 : 97};${at(x, y + 1) ? 40 : 107}m▀`;
    rows.push(line + '\x1b[0m');
  }
  return rows.join('\n');
}

// not in the Bun binary, where every module's URL is the entry's
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && !process.env.WRAPPED_APP) {
  const assert = (await import('node:assert')).strict;
  // every block's codewords + EC must be a Reed–Solomon codeword: zero syndromes
  for (const len of [10, 60, 134]) {
    const v = VERSIONS.findIndex((x) => x && x[0] - x[1] * x[2] - 2 >= len);
    const { split, ecs } = codewords(new Array(len).fill(0x61), v);
    split.forEach((d, b) => {
      for (let i = 0; i < VERSIONS[v][1]; i++) assert.equal([...d, ...ecs[b]].reduce((s, c) => mul(s, EXP[i]) ^ c, 0), 0);
    });
  }
  assert.equal(formatBits(0).toString(2).padStart(15, '0'), '111011111000100'); // L, mask 0, from the spec's table
  const m = qrMatrix('http://192.168.1.23:5174/app/?k=abcdefghijklmnopqrstuvwx');
  assert.equal(m.length, 33); // 56 bytes → version 4
  assert.ok(m[0].slice(0, 7).every(Boolean) && m[6].slice(0, 7).every(Boolean)); // finder edge
  assert.throws(() => qrMatrix('x'.repeat(135)));
  console.log('qr self-check ok');
}
