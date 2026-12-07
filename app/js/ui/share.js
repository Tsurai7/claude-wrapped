// The summary card as a 1080×1920 PNG, drawn on a canvas (no DOM screenshotting, so
// it looks the same everywhere). Shared through the Web Share API when the browser
// can share files, otherwise downloaded.
import { num, compact } from '../core/format.js';
import { tr } from '../i18n/index.js';

const W = 1080, H = 1920;

const loadImage = (src) => new Promise((res) => {
  const img = new Image();
  img.onload = () => res(img);
  img.onerror = () => res(null);
  img.src = src;
});

function fitText(g, text, maxW) {
  if (g.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/** Greedy word wrap into at most `max` lines (the last one ellipsised). */
function wrapLines(g, text, maxW, max) {
  const lines = [];
  let line = '';
  for (const w of text.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width <= maxW || !line) line = t;
    else { lines.push(line); line = w; }
  }
  lines.push(line);
  if (lines.length > max) lines.splice(max - 1, lines.length, fitText(g, lines.slice(max - 1).join(' '), maxW));
  return lines;
}

function sparkPath(g, cx, cy, r) {
  const rays = [-90, -58, -27, 4, 33, 63, 92, 122, 151, 181, 210, 240];
  g.lineCap = 'round';
  for (const deg of rays) {
    const a = (deg * Math.PI) / 180;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
  }
}

/** Draws the card; `imageSrc` is the #1 project picture. */
export async function renderSummary(data, { imageSrc, accent = '#9a8cff' } = {}) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ink = '#141414';

  g.fillStyle = accent; g.fillRect(0, 0, W, H);
  // grain
  const noise = g.getImageData(0, 0, W, H);
  for (let i = 0; i < noise.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    noise.data[i] += n; noise.data[i + 1] += n; noise.data[i + 2] += n;
  }
  g.putImageData(noise, 0, 0);

  // picture
  const img = imageSrc && (await loadImage(imageSrc));
  const P = { x: 90, y: 150, s: 900 };
  const PIC = 0.98; // picture aspect (height / width)
  g.save();
  g.beginPath(); g.roundRect(P.x, P.y, P.s, P.s * PIC, 24); g.clip();
  if (img) {
    const k = Math.max(P.s / img.width, (P.s * PIC) / img.height);
    g.drawImage(img, P.x + (P.s - img.width * k) / 2, P.y + (P.s * PIC - img.height * k) / 2, img.width * k, img.height * k);
  } else { g.fillStyle = ink; g.fillRect(P.x, P.y, P.s, P.s); }
  g.restore();

  // header
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 7;
  sparkPath(g, 120, 90, 26);
  g.font = '700 40px Evolventa, Onest, sans-serif'; g.textBaseline = 'middle';
  g.fillText(`Claude Wrapped ${data.meta.year}`, 165, 92);

  // two columns
  const colY = P.y + P.s * PIC + 90;
  const cols = [
    [tr('summary.projects'), (data.projects?.top || []).slice(0, 5).map((p) => p.name)],
    [tr('summary.sessions'), (data.songs?.top5 || []).slice(0, 5).map((s) => s.title)],
  ];
  cols.forEach(([head, items], ci) => {
    const x = 90 + ci * 470;
    g.font = '500 34px Evolventa, Onest, sans-serif'; g.textBaseline = 'alphabetic';
    g.fillText(head, x, colY);
    g.font = '700 38px Evolventa, Onest, sans-serif';
    items.forEach((t, i) => g.fillText(fitText(g, `${i + 1} ${t}`, 430), x, colY + 66 + i * 58));
  });

  // stats
  const sy = colY + 66 + 5 * 58 + 70;
  const stats = [
    [tr('summary.minutes'), num(data.minutes.total)],
    [tr('summary.topic'), data.genres?.top?.[0]?.name || ''],
  ];
  stats.forEach(([k, v], i) => {
    const x = 90 + i * 470;
    g.font = '500 34px Evolventa, Onest, sans-serif'; g.fillText(k, x, sy);
    g.font = i ? '700 46px Evolventa, Onest, sans-serif' : '800 74px Travels, Unbounded, sans-serif';
    if (!i) return g.fillText(v, x, sy + 90);
    wrapLines(g, v, 430, 2).forEach((line, j) => g.fillText(line, x, sy + 66 + j * 54));
  });
  g.font = '500 32px Evolventa, Onest, sans-serif';
  const tokens = data.tokens?.total || 0;
  const foot = [tokens >= 1e6 && tr('summary.footTokens', { n: compact(tokens) }), data.commits?.claude && tr('summary.footCommits', { n: data.commits.claude }), data.minutes?.activeDays && tr('summary.footDays', { n: data.minutes.activeDays })].filter(Boolean).join(' · ');
  g.fillText(foot, 90, H - 90);
  return c;
}

// Drawing takes a moment, and Safari opens the share sheet only right after a tap: drawn on the
// tap, the card used the tap up and was downloaded instead. The summary story draws it ahead.
let prepared = null;
export function prepareSummary(data, opts) {
  if (prepared?.data !== data) {
    const file = renderSummary(data, opts)
      .then((canvas) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png')))
      .then((blob) => new File([blob], `claude-wrapped-${data.meta.year}.png`, { type: 'image/png' }));
    file.catch(() => { if (prepared?.file === file) prepared = null; }); // a failed card is drawn again on the next tap
    prepared = { data, file };
  }
  return prepared.file;
}

export async function shareSummary(data, opts) {
  return shareFile(await prepareSummary(data, opts), `Claude Wrapped ${data.meta.year}`);
}

/** The share sheet when the browser can share files (not on plain http), otherwise a download. */
export async function shareFile(file, title) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled'; // the user closed the sheet (rarely: it had no apps to offer)
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}
