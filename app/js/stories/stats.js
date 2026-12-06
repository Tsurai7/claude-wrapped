// Stories Spotify doesn't have, in the same visual language: tokens, what it would have
// cost on the API, /usage, the phrase and the word of the year, co-authored commits,
// artifacts, and the model "line-up".
import { h, svg } from '../core/dom.js';
import { blurIn, reveal, hide, wait, stagger, animate, tween, ease, EASE_CSS } from '../core/anim.js';
import { layer } from '../gl/background.js';
import { num, dec, usd, pct } from '../core/format.js';
import { tr } from '../i18n/index.js';
import { statement, countIn, fitHero } from './templates.js';

// "38,5 миллиарда" / "38.5 billion" for billions, "450 миллионов" / "450 million" below a billion.
const tokenScale = (n) => (n >= 1e9
  ? { v: n / 1e9, digits: 1, unit: (v) => tr('tokens.unitBillion', { v }) }
  : { v: n / 1e6, digits: n >= 1e7 ? 0 : 1, unit: (v) => tr('tokens.unitMillion', { v }) });

export const tokens = {
  id: 'tokens',
  skip: (d) => !(d.tokens?.total >= 1e6),
  duration: 7000,
  mood: { energy: 0.75, prog: 1 },
  layer: () => layer('blobs', 'ember'),
  build({ data }) {
    const t = data.tokens;
    const l = h('p.label.c-ember', tr('tokens.label'));
    const n = h('div.hero-num.c-ember.tok-num', '0');
    const sc = tokenScale(t.total);
    const unit = h('p.tok-unit.c-ember', sc.unit(sc.v));
    const out = t.output >= 1e6 ? h('b', tr('tokens.millions', { n: num(Math.round(t.output / 1e6)) })) : h('b', num(t.output));
    const c = t.output ? h('p.sub.c-ember', tr('tokens.outPre'), out, tr('tokens.outPost')) : null;
    hide(l, n, unit, c);
    const wrap = h('div.bignum.tokens', l, n, unit, c);
    wrap.refs = { l, n, unit, c, v: sc.v, digits: sc.digits };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.tokens').refs;
    reveal(x.l, {}, signal);
    await wait(300, signal);
    await countIn(x.n, x.v, { format: (v) => dec(v, x.digits), signal });
    await reveal(x.unit, { gap: 60 }, signal);
    if (x.c) await reveal(x.c, { delay: 150, gap: 25 }, signal);
  },
};

export const cost = {
  id: 'cost',
  skip: (d) => !(d.tokens?.apiCostUSD >= 1),
  duration: 8000,
  mood: { energy: 0.8, prog: 2 },
  layer: () => layer('arcs', 'ember', { params: [1.1, 0, 0, 0] }),
  build({ data }) {
    const t = data.tokens, u = data.user;
    const paid = (u.planPrice || 0) * 12;
    const ratio = paid ? t.apiCostUSD / paid : 0;
    const l = h('p.label.c-gold', tr('cost.label'));
    const n = h('div.hero-num.c-gold.cost-num', '$0');
    const c = ratio >= 1.05
      ? h('p.sub.c-gold', `${tr('cost.plan', { plan: u.plan, paid: usd(paid) })} `,
        h('b', tr('cost.paidOff', { ratio: dec(ratio, 0, 1) })))
      : paid
        ? h('p.sub.c-gold', tr('cost.plan', { plan: u.plan, paid: usd(paid) }))
        : h('p.sub.c-gold', tr('cost.noPlan'));
    if (data.spend?.topPct) c.append(h('br'), tr('cost.top', { pct: dec(data.spend.topPct, 0, 1) }));
    const coins = h('div.coins', Array.from({ length: 14 }, (_, i) => h('i', { style: { left: `${4 + ((i * 37) % 92)}%`, animationDelay: `${(i * 0.23) % 2.2}s` } }, '$')));
    hide(l, n, c, coins);
    const wrap = h('div.bignum.cost', coins, l, n, c);
    wrap.refs = { l, n, c, coins, v: t.apiCostUSD };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.cost').refs;
    reveal(x.l, {}, signal);
    await wait(300, signal);
    await countIn(x.n, x.v, { format: (v) => usd(v), signal });
    x.coins.style.opacity = 1;
    x.coins.classList.add('rain');
    await reveal(x.c, { delay: 150, gap: 30 }, signal);
  },
};

export const usage = {
  id: 'usage',
  skip: (d) => !d.usage?.checks,
  duration: 8500,
  mood: { energy: 0.7, prog: 0 },
  layer: () => layer('none'),
  build({ data }) {
    const u = data.usage;
    const l = h('p.label.c-cyan', tr('usage.label'));
    const n = h('div.hero-num.c-cyan', '0');
    const unit = h('p.tok-unit.c-cyan', tr('usage.times', { n: u.checks }));
    // weekly-limit history as a line that draws itself
    const pts = (u.samples || []).slice().sort((a, b) => a[0] - b[0]);
    let chart = null;
    if (pts.length > 2) {
      const t0 = pts[0][0], t1 = pts[pts.length - 1][0];
      const W = 300, H = 90;
      const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${((t - t0) / (t1 - t0 || 1) * W).toFixed(1)},${(H - (v / 100) * H).toFixed(1)}`).join(' ');
      const path = svg('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', pathLength: 1 });
      chart = h('div.usage-chart.c-cyan',
        svg('svg', { viewBox: `0 -6 ${W} ${H + 12}`, preserveAspectRatio: 'none' },
          svg('line', { x1: 0, x2: W, y1: 0, y2: 0, class: 'limit' }), path),
        h('div.usage-legend', h('span', tr('usage.legend')), h('span.limit-tag', '100%')));
      chart.refs = { path };
    }
    const grid = h('div.mini-stats',
      [[u.clears, 'usage.clears'], [u.resumes, 'usage.resumes'], [u.modelSwitches, 'usage.models'], [u.weeklyMaxed, 'usage.maxed']]
        .filter(([v]) => v > 0)
        .map(([v, key]) => h('div', h('b', num(v)), h('span', tr(key, { n: v })))));
    hide(l, n, unit, chart, grid.children);
    const wrap = h('div.bignum.usage', l, n, unit, chart, grid);
    wrap.refs = { l, n, unit, chart, grid, v: u.checks };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.usage').refs;
    reveal(x.l, {}, signal);
    await wait(300, signal);
    await countIn(x.n, x.v, { ms: 2000, format: num, signal });
    await reveal(x.unit, {}, signal);
    if (x.chart) {
      x.chart.style.opacity = 1;
      const p = x.chart.refs.path;
      p.style.strokeDasharray = '1';
      await tween(1400, (k) => { p.style.strokeDashoffset = String(1 - k); }, { easing: ease.inOutCubic, signal });
    }
    await stagger(x.grid.children, { gap: 100, y: 20 }, signal);
  },
};

export const mantra = {
  id: 'mantra',
  skip: (d) => !d.words?.mantra || d.words.mantra.n < 3,
  duration: 9000,
  mood: { energy: 0.55, prog: 3 },
  layer: () => layer('ribbon', 'haze', { amount: 0.7 }),
  build({ data }) {
    const w = data.words;
    const l = h('p.label.c-lilac', tr('mantra.label'));
    const quote = h('blockquote.mantra-text', tr('mantra.quote', { text: w.mantra.text }));
    const times = h('div.mantra-times', `×${num(w.mantra.n)}`);
    const wy = w.wordOfYear || { word: '', n: 0 };
    const wl = h('p.label.c-coral.word-label', wy.word ? tr('word.label') : '');
    const word = h('div.word-of-year', wy.word);
    fitHero(word, wy.word, 18); // an 11-letter word at 18cqw would overflow the phone width
    const wn = h('p.sub.c-coral', wy.word ? tr('word.times', { n: wy.n }) : '');
    hide(l, quote, times, wl, word, wn);
    const wrap = h('div.mantra', l, quote, times, wl, word, wn);
    wrap.refs = { l, quote, times, wl, word, wn };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.mantra').refs;
    reveal(x.l, {}, signal);
    await reveal(x.quote, { delay: 300, gap: 90 }, signal);
    await animate(x.times, [{ opacity: 0, transform: 'scale(2.2) rotate(-12deg)' }, { opacity: 1, transform: 'scale(1) rotate(-6deg)' }], { duration: 500, easing: EASE_CSS.spring }, signal);
    await wait(700, signal);
    reveal(x.wl, {}, signal);
    await animate(x.word, [{ opacity: 0, transform: 'scale(.6)', filter: 'blur(16px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 800, easing: EASE_CSS.spring, delay: 250 }, signal);
    await reveal(x.wn, {}, signal);
  },
};

export const commits = {
  id: 'commits',
  duration: 8000,
  mood: { energy: 0.85, prog: 0 },
  layer: () => layer('ribbon', 'mint'),
  skip: (d) => !d.commits?.claude,
  build({ data }) {
    const c = data.commits;
    const l = h('p.label.c-mint', tr('commits.label'));
    const n = h('div.hero-num.c-mint', '0');
    const unit = h('p.tok-unit.c-mint', tr('commits.unit', { n: c.claude }));
    const diff = h('div.diff', h('span.add', `+${num(c.added)}`), h('span.del', `−${num(c.removed)}`), h('small.diff-unit', tr('commits.lines')));
    // show repos under the project's display name (a folder may be "untitled folder")
    const repoName = (repo) => data.projects.top.find((p) => p.path?.endsWith(`/${repo}`))?.name || repo;
    const most = c.top?.[0] ? ` ${tr('commits.most', { repo: repoName(c.top[0].repo), n: num(c.top[0].commits) })}` : '';
    const share = h('p.sub.c-mint', `${tr('commits.share', { share: pct(c.claude / (c.total || c.claude)), repos: c.repos })}${most}`);
    hide(l, n, unit, diff, share);
    const wrap = h('div.bignum.commits', l, n, unit, diff, share);
    wrap.refs = { l, n, unit, diff, share, v: c.claude };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.commits').refs;
    reveal(x.l, {}, signal);
    await wait(300, signal);
    await countIn(x.n, x.v, { format: num, signal });
    await reveal(x.unit, {}, signal);
    await blurIn(x.diff, { y: 20 }, signal);
    await reveal(x.share, { delay: 150, gap: 30 }, signal);
  },
};

export const artifacts = {
  id: 'artifacts',
  duration: 7500,
  mood: { energy: 0.7 },
  layer: () => layer('none'),
  skip: (d) => !d.artifacts?.count,
  build({ data }) {
    const a = data.artifacts;
    const titles = a.titles.length ? a.titles : [tr('artifacts.fallback')];
    const lines = [0, 1, 2, 3, 4, 5].map((i) => {
      const row = titles.filter((_, j) => j % 6 === i);
      const items = [...row, ...row, ...row].map((t) => h('span', t));
      return h(`div.marquee-row${i % 2 ? '.rev' : ''}`, { style: { animationDuration: `${38 + i * 5}s` } }, items);
    });
    const wall = h('div.artifact-wall', lines);
    const n = h('div.hero-num.c-lime.art-num', String(a.count));
    const l = h('h2.display.c-lime', tr('artifacts.title', { n: a.count }));
    const k = h('p.sub.c-lime', Object.entries(a.kinds).sort((x, y) => y[1] - x[1]).map(([kind, n]) => tr('artifacts.kind', { kind, n })).join(', ') + '.');
    hide(wall, n, l, k);
    const wrap = h('div.artifacts', wall, h('div.art-front', n, l, k));
    wrap.refs = { wall, n, l, k };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.artifacts').refs;
    animate(x.wall, [{ opacity: 0 }, { opacity: 0.16 }], { duration: 1200 }, signal);
    await animate(x.n, [{ opacity: 0, transform: 'scale(.5)', filter: 'blur(12px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 800, easing: EASE_CSS.spring }, signal);
    reveal(x.l, {}, signal);
    await reveal(x.k, { delay: 400, gap: 40 }, signal);
  },
};

const MODEL_NAMES = (id) => id.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/-(\d+)$/, ' $1').replace(/^\w/, (c) => c.toUpperCase());

export const lineup = {
  id: 'lineup',
  skip: (d) => !d.models?.length,
  duration: 7500,
  mood: { energy: 0.75, prog: 2 },
  layer: () => layer('none'),
  build({ data }) {
    const models = (data.models || []).slice(0, 5);
    const skills = data.skills?.top?.slice(0, 3) || [];
    const l = h('p.label.c-gold', tr('lineup.label'));
    const bars = models.map((m) => h('div.bar-row',
      h('div.bar-name', MODEL_NAMES(m.model)),
      h('div.bar-track', h('div.bar-fill', { style: { '--w': `${Math.max(2, m.share * 100)}%` } })),
      h('div.bar-val', pct(m.share))));
    const sk = skills.length ? h('p.sub.c-gold', tr('lineup.skills'), skills.map((s, i) => [h('b', `/${s.name}`), ` ×${s.n}${i < skills.length - 1 ? ', ' : '.'}`]).flat()) : null;
    hide(l, bars, sk);
    const wrap = h('div.lineup', l, ...bars, sk);
    wrap.refs = { l, bars, sk };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.lineup').refs; // also plays the toolbox
    reveal(x.l, {}, signal);
    x.bars.forEach((b, i) => setTimeout(() => b.classList.add('grow'), 400 + i * 120));
    await stagger(x.bars, { gap: 120, y: 24, delay: 250 }, signal);
    await wait(700, signal);
    if (x.sk) await reveal(x.sk, { gap: 40 }, signal);
  },
};

// ---- from nateherkai/claude-wrapped: the receipts and Claude's toolbox -------------

const RECEIPTS = ['please', 'thanks', 'pushback', 'interrupts', 'sorry', 'swears', 'wow', 'caps'];

export const receipts = {
  id: 'receipts',
  skip: (d) => !(d.receipts?.absolutelyRight > 0) && RECEIPTS.every((k) => !(d.receipts?.[k] > 0)),
  duration: 8500,
  mood: { energy: 0.65, prog: 1 },
  layer: () => layer('none'),
  build({ data }) {
    const r = data.receipts;
    const l = h('p.label.c-coral', tr('receipts.label'));
    const n = r.absolutelyRight ? h('div.hero-num.c-coral', '0') : null;
    const unit = r.absolutelyRight ? h('p.tok-unit.c-coral', tr('receipts.right', { n: r.absolutelyRight })) : null;
    const grid = h('div.mini-stats.receipts-grid',
      RECEIPTS.filter((k) => r[k] > 0).slice(0, 6).map((k) => h('div', h('b', num(r[k])), h('span', tr(`receipts.${k}`, { n: r[k] })))));
    hide(l, n, unit, grid.children);
    const wrap = h('div.bignum.receipts', l, n, unit, grid);
    wrap.refs = { l, n, unit, grid, v: r.absolutelyRight };
    return wrap;
  },
  async play({ el, signal }) {
    const x = el.querySelector('.receipts').refs;
    reveal(x.l, {}, signal);
    await wait(300, signal);
    if (x.n) {
      await countIn(x.n, x.v, { ms: 1400, format: num, signal });
      await reveal(x.unit, {}, signal);
    }
    await stagger(x.grid.children, { gap: 110, y: 20 }, signal);
  },
};

export const toolbox = {
  id: 'toolbox',
  skip: (d) => !(d.toolbox?.top?.length >= 2),
  duration: 8000,
  mood: { energy: 0.8, prog: 2 },
  layer: () => layer('none'),
  build({ data }) {
    const t = data.toolbox;
    const l = h('p.label.c-mint', tr('toolbox.label', { n: num(t.calls) }));
    const bars = t.top.map((x) => h('div.bar-row',
      h('div.bar-name', x.name),
      h('div.bar-track', h('div.bar-fill', { style: { '--w': `${Math.max(2, x.share * 100)}%` } })),
      h('div.bar-val', pct(x.share))));
    const langs = t.langs.slice(0, 3).map((x) => x.name);
    const s = [
      t.subagents ? tr('toolbox.agents', { n: t.subagents, type: t.agentTypes[0]?.name }) : '',
      t.mcp[0] ? tr('toolbox.mcp', { name: t.mcp[0].name }) : '',
      langs.length ? tr('toolbox.langs', { list: langs }) : '',
    ].filter(Boolean).join(' ');
    const sk = s ? h('p.sub.c-mint', s) : null;
    hide(l, bars, sk);
    const wrap = h('div.lineup.toolbox', l, ...bars, sk);
    wrap.refs = { l, bars, sk };
    return wrap;
  },
  play: lineup.play,
};
