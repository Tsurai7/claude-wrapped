// Tokens and the API-equivalent cost of the year.
//
// Exact numbers exist for two windows only:
//  • Claude Code's stats cache (first weeks of use), priced with the price table
//    Claude Code caches locally;
//  • the transcripts still on disk (the last ~30 days), where Claude Code itself
//    wrote the session cost.
// The months in between are extrapolated from the prompt count (cost per prompt and
// tokens per prompt of the measured windows) and flagged `estimated`.

import { YEAR } from '../lib/util.mjs';

const FAMILY_FALLBACK = {
  opus: { inputTokens: 5, outputTokens: 25, promptCacheReadTokens: 0.5, promptCacheWriteTokens: 6.25 },
  sonnet: { inputTokens: 3, outputTokens: 15, promptCacheReadTokens: 0.3, promptCacheWriteTokens: 3.75 },
  haiku: { inputTokens: 1, outputTokens: 5, promptCacheReadTokens: 0.1, promptCacheWriteTokens: 1.25 },
  fable: { inputTokens: 8, outputTokens: 40, promptCacheReadTokens: 0.2, promptCacheWriteTokens: 10 },
};

function priceFor(model, prices) {
  if (prices[model]) return prices[model];
  const base = Object.keys(prices).find((k) => model.startsWith(k) || k.startsWith(model));
  if (base) return prices[base];
  const fam = Object.keys(FAMILY_FALLBACK).find((f) => model.includes(f));
  return FAMILY_FALLBACK[fam || 'opus'];
}

const costOf = (u, p) =>
  ((u.in || 0) * p.inputTokens +
    (u.out || 0) * p.outputTokens +
    (u.cacheRead || 0) * p.promptCacheReadTokens +
    (u.cacheWrite || 0) * p.promptCacheWriteTokens) / 1e6;

const sumTokens = (u) => (u.in || 0) + (u.out || 0) + (u.cacheRead || 0) + (u.cacheWrite || 0);

export function buildTokens({ config, transcripts, history, web }) {
  const prices = config?.prices || {};
  const byModel = {}; // model → { in, out, cacheRead, cacheWrite }
  const add = (model, u) => {
    const t = (byModel[model] ||= { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 });
    for (const k of Object.keys(t)) t[k] += u[k] || 0;
  };

  // Window B: transcripts on disk (exact, the last weeks).
  let costB = 0, tokensB = 0, fromB = Infinity;
  for (const t of transcripts || []) {
    costB += t.cost || 0;
    fromB = Math.min(fromB, t.start);
    for (const [model, u] of Object.entries(t.tokens || {})) { add(model, u); tokensB += sumTokens(u); }
  }

  // Window A: Claude Code's stats cache. Its totals are not split by year, so only the
  // share of its daily tokens that falls inside the year and before window B is kept
  // (otherwise last year or the same weeks as the transcripts would be counted).
  const sc = config?.statsCache || {};
  const yearStart = Date.UTC(YEAR, 0, 1), yearEnd = Date.UTC(YEAR + 1, 0, 1);
  const daily = sc.dailyTokens || [];
  const dayIn = (d) => { const t = Date.parse(d); return t >= yearStart && t < yearEnd && t < fromB; };
  const allDaily = daily.reduce((n, [, v]) => n + v, 0);
  const keepA = allDaily ? daily.filter(([d]) => dayIn(d)).reduce((n, [, v]) => n + v, 0) / allDaily
    : sc.from && new Date(sc.from).getFullYear() === YEAR ? 1 : 0;
  let costA = 0, tokensA = 0;
  for (const [model, u] of Object.entries(sc.modelUsage || {})) {
    const usage = { in: u.inputTokens * keepA, out: u.outputTokens * keepA, cacheRead: u.cacheReadInputTokens * keepA, cacheWrite: u.cacheCreationInputTokens * keepA };
    add(model, usage);
    costA += costOf(usage, priceFor(model, prices));
    tokensA += sumTokens(usage);
  }
  const kept = daily.filter(([d]) => dayIn(d)).map(([d]) => d).sort();
  const fromA = keepA > 0 && kept.length ? Date.parse(kept[0]) : keepA > 0 && sc.from ? Math.max(Date.parse(sc.from), yearStart) : null;
  const toA = keepA > 0 && kept.length ? Date.parse(kept[kept.length - 1]) + 86_400_000 : keepA > 0 && sc.to ? Date.parse(sc.to) + 86_400_000 : null;

  // Prompts inside / outside the measured windows.
  let measuredPrompts = 0, gapPrompts = 0;
  for (const s of history?.sessions || []) {
    for (const ts of s.times) {
      const inA = fromA && ts >= fromA && ts < toA;
      const inB = ts >= fromB;
      if (inA || inB) measuredPrompts++;
      else gapPrompts++;
    }
  }
  const measuredCost = costA + costB;
  const measuredTokens = tokensA + tokensB;
  const perPromptCost = measuredPrompts ? measuredCost / measuredPrompts : 0;
  const perPromptTokens = measuredPrompts ? measuredTokens / measuredPrompts : 0;
  const estCost = gapPrompts * perPromptCost;
  const estTokens = gapPrompts * perPromptTokens;

  // claude.ai: no token counts are exposed; ~4 characters per token.
  const webTokens = Math.round(((web?.year?.humanChars || 0) + (web?.year?.assistantChars || 0)) / 4);

  const models = Object.entries(byModel)
    .map(([model, u]) => ({ model, output: u.out, total: sumTokens(u) }))
    .sort((a, b) => b.output - a.output);
  const outSum = models.reduce((n, m) => n + m.output, 0) || 1;

  return {
    total: Math.round(measuredTokens + estTokens + webTokens),
    measured: Math.round(measuredTokens),
    estimatedPart: Math.round(estTokens),
    claudeAi: webTokens,
    output: Math.round(models.reduce((n, m) => n + m.output, 0)),
    cacheRead: Math.round(Object.values(byModel).reduce((n, u) => n + u.cacheRead, 0)),
    apiCostUSD: Math.round(measuredCost + estCost),
    measuredCostUSD: Math.round(measuredCost),
    estimated: gapPrompts > 0,
    windows: {
      statsCache: fromA ? { from: new Date(fromA).toISOString().slice(0, 10), to: new Date(toA - 86_400_000).toISOString().slice(0, 10) } : null,
      transcripts: Number.isFinite(fromB) ? { from: new Date(fromB).toISOString().slice(0, 10) } : null,
      measuredPrompts, gapPrompts,
    },
    models: models.filter((m) => m.output > 0).slice(0, 6).map((m) => ({ ...m, output: Math.round(m.output), total: Math.round(m.total), share: m.output / outSum })),
  };
}
