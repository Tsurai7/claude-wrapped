#!/usr/bin/env node
// npm run collect — gathers every local source, merges the browser export of
// claude.ai (data/raw/claude-web.json, see collector/browser/), and writes
// data/wrapped.json for the app. Personal data stays in data/ (git-ignored).
import { join } from 'node:path';
import { readdir, stat, mkdir, copyFile } from 'node:fs/promises';
import { collectTranscripts } from './sources/claude-code-transcripts.mjs';
import { collectHistory } from './sources/claude-code-history.mjs';
import { collectLocalConfig } from './sources/local-config.mjs';
import { collectGit } from './sources/git.mjs';
import { buildWrapped } from './build/wrapped.mjs';
import { ROOT, DATA, RAW, HOME, YEAR, readJSON, writeJSON, exists, moveFile, log } from './lib/util.mjs';
import { say } from './lib/i18n.mjs';

const args = new Set(process.argv.slice(2));
const t0 = Date.now();

const step = async (label, fn) => {
  const t = Date.now();
  try {
    const v = await fn();
    log(`${label} ✓ ${((Date.now() - t) / 1000).toFixed(1)}s`);
    return v;
  } catch (e) {
    log(`${label} ✗ ${e.message}`);
    return null;
  }
};

const [[history, transcripts], config, git] = await Promise.all([
  (async () => {
    const transcripts = await step('Claude Code transcripts', () => collectTranscripts({ fresh: args.has('--fresh') }));
    // Prompts of sessions that history.jsonl missed (desktop app, SDK), in its shape. A resumed
    // session's file repeats the prompts it continues: oldest session first, each uuid once.
    const seen = new Set();
    const extra = (transcripts || []).filter((t) => !t.sub).sort((a, b) => a.start - b.start).flatMap((t) =>
      (t.texts || []).filter(([, , id]) => !id || (!seen.has(id) && seen.add(id)))
        .map(([timestamp, display]) => ({ display, timestamp, project: t.cwd, sessionId: t.session })));
    return [await step('Claude Code history', () => collectHistory(extra)), transcripts];
  })(),
  step('local config', collectLocalConfig),
  args.has('--no-git') ? null : step('git', () => collectGit({ fresh: args.has('--fresh') })),
]);
// claude.ai export: data/raw/claude-web.json, or the newest claude-web*.json that the
// console snippet (npm run claude-ai) saved to ~/Downloads, moved into data/raw.
async function adoptDownload() {
  const target = join(RAW, 'claude-web.json');
  const dir = join(HOME, 'Downloads');
  const files = (await readdir(dir).catch(() => [])).filter((f) => /^claude-web.*\.json$/.test(f));
  let best = null;
  for (const f of files) {
    const s = await stat(join(dir, f));
    if (!best || s.mtimeMs > best.mtimeMs) best = { f, mtimeMs: s.mtimeMs };
  }
  const current = (await exists(target)) ? (await stat(target)).mtimeMs : 0;
  // only a download made after `npm run claude-ai`: any website can drop a claude-web.json there
  const snippet = join(ROOT, '.tmp', 'claude-ai-console.js');
  const since = (await exists(snippet)) ? (await stat(snippet)).mtimeMs : Infinity;
  if (best && best.mtimeMs > Math.max(current, since)) {
    await mkdir(RAW, { recursive: true });
    const from = join(dir, best.f);
    // chat titles and prompts stay only in data/; on Windows the browser or an antivirus can
    // still hold the download, and then it is copied, as before, rather than stop the run
    const moved = await moveFile(from, target).then(() => true, () => copyFile(from, target).then(() => false));
    log(moved
      ? say(`claude.ai export: перенесён из ~/Downloads/${best.f}`, `claude.ai export: moved from ~/Downloads/${best.f}`)
      : say(`claude.ai export: скопирован из ~/Downloads/${best.f}, удали его оттуда сам`, `claude.ai export: copied from ~/Downloads/${best.f}, delete it there yourself`));
  }
}
await adoptDownload();
const web = await readJSON(join(RAW, 'claude-web.json'));
const artifacts = await readJSON(join(RAW, 'artifacts.json'));
log(web ? `claude.ai export ✓ (${web.year?.conversations} conversations)` : say('claude.ai export — нет (npm run claude-ai, см. README)', 'claude.ai export: none (npm run claude-ai, see README)'));
log(artifacts ? `artifacts ✓ (${artifacts.artifacts.length})` : say('artifacts list — нет (необязательно, см. skills/claude-wrapped)', 'artifacts list: none (optional, see skills/claude-wrapped)'));
if (!history?.prompts && !web) log(say('⚠ Нет ни истории Claude Code, ни выгрузки claude.ai: итоги будут пустыми.', '⚠ Neither Claude Code history nor a claude.ai export was found: the Wrapped will be empty.'));

const wrapped = buildWrapped({
  history: history || { sessions: [], prompts: 0, phrases: [], topWords: [], minuteOfDay: Array(1440).fill(0) },
  transcripts: transcripts || [],
  config,
  git,
  web,
  artifacts,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  utcOffsetH: -new Date().getTimezoneOffset() / 60,
});

await writeJSON(join(DATA, 'wrapped.json'), wrapped);
log(`data/wrapped.json written in ${((Date.now() - t0) / 1000).toFixed(1)}s (lang: ${wrapped.meta.lang})`);
