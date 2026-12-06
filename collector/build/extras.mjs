// Insights ported from nateherkai/claude-wrapped: the receipts, the toolbox, the Claude
// personality and the top-percent estimate. Only numbers and keys go into the data;
// every text is in the app's dictionaries (app/js/i18n/).
// Ported logic: Copyright (c) 2026 Nate Herk, MIT License (see LICENSE-nateherkai).
import { fileURLToPath } from 'node:url';
import { mergeCounts, top } from '../lib/util.mjs';
import { isHiddenProject } from '../lib/config.mjs';

const LANGS = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', ipynb: 'Python', rb: 'Ruby', go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', swift: 'Swift',
  c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++', cs: 'C#', php: 'PHP', scala: 'Scala', dart: 'Dart', lua: 'Lua',
  ex: 'Elixir', exs: 'Elixir', sol: 'Solidity', zig: 'Zig', vue: 'Vue', svelte: 'Svelte',
  html: 'HTML', css: 'CSS', scss: 'CSS', md: 'Markdown', mdx: 'Markdown', json: 'JSON', yaml: 'YAML', yml: 'YAML',
  toml: 'TOML', sql: 'SQL', sh: 'Shell', bash: 'Shell', zsh: 'Shell', ps1: 'PowerShell', dockerfile: 'Docker',
  tf: 'Terraform', hcl: 'Terraform', graphql: 'GraphQL', proto: 'Protobuf',
};
const BUILD = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];
const READ = ['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'LS'];

const clamp = (x) => Math.max(0, Math.min(1, x));
const sumOf = (o, keys) => keys.reduce((n, k) => n + (o[k] || 0), 0);
const median = (xs) => (xs.length ? xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);

// Standard normal CDF (Abramowitz–Stegun), for the log-normal spend model below.
function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const p = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export function buildExtras({ history, transcripts, activity, tokens, git, projects }) {
  const main = transcripts.filter((t) => !t.sub);
  const tools = {}, agents = {}, mcp = {}, exts = {};
  // MCP server and agent names go on screen, so hidden projects stay out of the toolbox
  for (const t of transcripts.filter((x) => !isHiddenProject(x.cwd))) { mergeCounts(tools, t.tools); mergeCounts(agents, t.agents); mergeCounts(mcp, t.mcp); mergeCounts(exts, t.exts); }
  const langs = {};
  for (const [ext, n] of Object.entries(exts)) if (LANGS[ext]) langs[LANGS[ext]] = (langs[LANGS[ext]] || 0) + n;
  const toolTotal = Object.values(tools).reduce((a, b) => a + b, 0);
  const agentTotal = Object.values(agents).reduce((a, b) => a + b, 0);

  const receipts = {
    absolutelyRight: new Set(main.flatMap((t) => t.absolutelyRight || [])).size,
    interrupts: new Set(main.flatMap((t) => t.interrupts || [])).size,
    please: history.please || 0, thanks: history.thanks || 0, sorry: history.sorry || 0, swears: history.swears || 0,
    pushback: history.pushback || 0, caps: history.caps || 0, wow: history.wow || 0, questions: history.questions || 0,
  };

  // ---- personality: twelve archetypes in nateherkai's model, ten fit this data ----------
  const hours = activity.hour, hoursTotal = hours.reduce((a, b) => a + b, 0) || 1;
  const share = (from, to) => { let n = 0; for (let h = from; h !== to; h = (h + 1) % 24) n += hours[h]; return n / hoursTotal; };
  const builds = sumOf(tools, BUILD), reads = sumOf(tools, READ);
  const sessions = Math.max(1, main.length);
  const days = Math.max(1, activity.activeDays);
  // transcripts cover about the last month, history.daily the Claude Code days of the year
  const transcriptDays = Math.max(1, new Set(main.flatMap((t) => t.minutes.map((m) => Math.floor(m / 1440)))).size);
  const codeDays = Math.max(1, Object.keys(history.daily || {}).length || activity.activeDays);
  const medianMin = median(main.map((t) => t.minutes.length).filter(Boolean));
  const slashPrompts = Object.values(history.slashCommands || {}).reduce((a, b) => a + b, 0);
  const traits = {
    build: builds / Math.max(1, builds + reads),
    night: share(21, 4),
    early: share(5, 10),
    delegate: clamp(agentTotal / sessions / 3),
    marathon: clamp(medianMin / 90),
    polite: clamp((receipts.please + receipts.thanks) / Math.max(1, history.prompts) / 0.25),
    toolsmith: clamp(((tools.Skill || 0) + (tools.MCP || 0)) / Math.max(1, toolTotal) / 0.08 + (slashPrompts / Math.max(1, history.prompts + slashPrompts)) * 2),
    shipper: clamp((git?.claudeCommits || 0) / days / 3),
    variety: clamp(projects.count / 25),
    speed: clamp(sessions / transcriptDays / 8),
  };
  traits.research = 1 - traits.build;
  const scores = {
    architect: traits.build * 0.6 + traits.marathon * 0.4,
    owl: traits.night * 1.6,
    lark: traits.early * 1.4,
    delegator: traits.delegate * 1.1,
    shipper: traits.shipper,
    toolsmith: traits.toolsmith * 0.9,
    marathoner: traits.marathon * 0.85,
    speedrunner: (1 - traits.marathon) * 0.45 + traits.speed * 0.45,
    explorer: traits.variety * 0.6 + traits.research * 0.3,
    diplomat: traits.polite * 0.8,
  };
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const meanHour = hours.reduce((a, n, h) => a + n * h, 0) / hoursTotal;
  const code = [
    traits.build >= 0.3 ? 'B' : 'R',
    agentTotal / sessions >= 0.5 ? 'D' : 'S',
    traits.night > traits.early || meanHour >= 15 ? 'O' : 'L',
    medianMin >= 20 ? 'M' : 'Q',
  ].join('');

  // ---- top percent: Anthropic's Claude Code cost docs say about $13 per developer per active
  // day on average, under $30 for 90% of users; modelled as log-normal, median $8.33, σ 1.0.
  const perDay = (tokens.apiCostUSD || 0) / codeDays;
  const raw = perDay > 0 ? (1 - phi(Math.log(perDay / 8.33))) * 100 : 100;
  const topPct = [0.1, 0.5, 1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50].find((b) => raw <= b) ?? null;

  return {
    receipts,
    toolbox: {
      calls: toolTotal,
      top: top(tools, 5).map(([name, n]) => ({ name, n, share: n / (toolTotal || 1) })),
      subagents: agentTotal,
      agentTypes: top(agents, 3).map(([name, n]) => ({ name, n })),
      // Claude Desktop names connectors by UUID: nothing a person would recognise
      mcp: top(mcp, 3).filter(([name]) => !/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(name)).map(([name, n]) => ({ name, n })),
      langs: top(langs, 4).map(([name, n]) => ({ name, n })),
    },
    // no Claude Code sessions: nothing to read a personality from
    personality: main.length === 0 ? null : {
      key: ranked[0],
      runnerUp: ranked[1],
      code,
      traits: { build: traits.build, night: traits.night, delegate: traits.delegate, marathon: traits.marathon },
    },
    spend: { perActiveDay: Math.round(perDay * 100) / 100, topPct },
  };
}

// node collector/build/extras.mjs: the smallest check that the scoring holds together.
// in the Bun binary every module's URL is the entry's, so this would run on every start
if (fileURLToPath(import.meta.url) === process.argv[1] && !process.env.WRAPPED_APP) {
  const hour = Array(24).fill(0); hour[23] = 50; hour[14] = 10;
  const t = { sub: false, tools: { Edit: 90, Read: 10, Agent: 30 }, agents: { Explore: 30 }, mcp: {}, exts: { ts: 5, foo: 9 }, minutes: Array(40).fill(0), interrupts: ['u1', 'u2'], absolutelyRight: ['m1', 'm2', 'm3'] };
  const x = buildExtras({
    history: { prompts: 100, please: 1, thanks: 1, slashCommands: {} },
    transcripts: [t, { ...t, sub: true, interrupts: ['s1'] }, { ...t, session: 'resumed' }],
    activity: { hour, activeDays: 10 }, tokens: { apiCostUSD: 900 }, git: null, projects: { count: 3 },
  });
  console.assert(x.toolbox.langs.length === 1 && x.toolbox.langs[0].name === 'TypeScript', 'unknown extensions dropped');
  console.assert(x.receipts.interrupts === 2 && x.receipts.absolutelyRight === 3, 'main sessions only, copies once');
  console.assert(buildExtras({ history: {}, transcripts: [], activity: { hour, activeDays: 0 }, tokens: {}, git: null, projects: { count: 0 } }).personality === null, 'no sessions, no personality');
  console.assert(x.personality.code === 'BDOM', `code ${x.personality.code}`);
  console.assert(x.spend.topPct === 1, `topPct ${x.spend.topPct}`); // $90/day ≈ top 0.9%
  console.log('extras ok', x.personality.key, x.personality.code, x.spend);
}
