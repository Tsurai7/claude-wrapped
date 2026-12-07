// Claude Code transcripts: ~/.claude/projects/<cwd-slug>/<session>.jsonl
// (+ <session>/subagents/agent-*.jsonl). Several GB, so every file is streamed,
// heavy lines are skipped without parsing, and per-file results are cached by
// year+size+mtime in data/raw/.cache so re-runs only read what changed.
import { readdir, stat } from 'node:fs/promises';
import { availableParallelism, setPriority } from 'node:os';
import { Worker } from 'node:worker_threads';
import { join, basename, extname } from 'node:path';
import { lines, tryParse } from '../lib/jsonl.mjs';
import { HOME, RAW, YEAR, bump, mergeCounts, readJSON, writeJSON, log } from '../lib/util.mjs';

const PROJECTS = join(HOME, '.claude', 'projects');
const CACHE = join(RAW, '.cache', 'transcripts.json');
const CACHE_VERSION = 10;
const PROMPT_MAX = 4000; // a pasted log is not worth caching whole
// Claude's catchphrase, in either language of the Wrapped.
const ABSOLUTELY_RIGHT = /absolutely right|(?:абсолютно|совершенно|полностью) прав(?:а|ы)?(?!\p{L})/iu;
// Wrappers the apps put around typed text (<system-reminder>, <pasted_content>, <ide_selection>…)
// have a - or _ in their name; Map<string> or <br> typed in a prompt has neither, so it stays.
const WRAP = '[a-z]\\w*[-_][\\w-]*';
const PAIRED = new RegExp(`<(${WRAP})\\b[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi');
const UNCLOSED = new RegExp(`<${WRAP}\\b[^>]*>[\\s\\S]*$`, 'i');
// ponytail: only the first 20k chars are cleaned, the regexes are quadratic on hostile input
const stripWrappers = (t) => t.slice(0, 20_000).replace(PAIRED, ' ').replace(UNCLOSED, ' ').replace(/\s+/g, ' ').trim();

// Line prefixes we never need: request blobs/shapes and file-history snapshots
// make up most of the bytes.
const SKIP_PREFIXES = ['{"type":"api-request', '{"type":"file-history', '{"type":"queue-operation'];
// Attachment lines (files and context the app attached) are half of all bytes and never read.
// They start with parentUuid, so SKIP_PREFIXES misses them, but their "attachment" key comes
// within ~100 chars. Text can't fake it: a quote inside a JSON string is escaped.
const isAttachment = (line) => line.lastIndexOf('"attachment":{', 160) !== -1;
const HEAVY = 200_000; // a user line this big is a tool result carrying images
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);

async function listTranscripts() {
  const out = [];
  async function walk(dir, depth) {
    for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const p = join(dir, e.name);
      if (e.isDirectory() && depth < 4) await walk(p, depth + 1);
      else if (e.isFile() && e.name.endsWith('.jsonl')) out.push(p);
    }
  }
  await walk(PROJECTS, 0);
  // readdir order varies by file system and runtime; a resumed session's repeated prompts count for the first file
  return out.sort();
}

/** First word of each command in a shell line: "cd x && npm run dev | tee" → ["npm", "tee"]. */
function shellWords(cmd = '') {
  return cmd
    .split(/&&|\|\||;|\|/)
    .map((s) => s.trim().replace(/^(\w+=\S+\s+)+/, '').split(/\s+/)[0])
    .filter((w) => w && w !== 'cd' && /^[\w./-]+$/.test(w))
    .map((w) => basename(w));
}

function extOf(path = '') {
  const e = extname(path).slice(1).toLowerCase();
  return e || basename(path).toLowerCase();
}

export async function parseFile(path) {
  const r = {
    session: basename(path, '.jsonl'),
    sub: /[\\/]subagents[\\/]/.test(path),
    cwd: null, title: null, start: null, end: null,
    minutes: new Set(), // epoch minutes with activity (cheap to union later)
    prompts: 0, images: 0, assistantMsgs: 0, outChars: 0, compactions: 0,
    bash: {}, files: new Set(), skills: {},
    // by message id: a resumed session's file repeats the replies of the one it continues,
    // so collectTranscripts counts each reply once across files
    replies: {},
    webSearches: 0, cost: 0, linesAdded: 0, linesRemoved: 0, models: {},
    // ids, not counts: a resumed session's file repeats the lines of the one it continues
    interrupts: [], absolutelyRight: [],
    texts: [], // [epoch ms, prompt, uuid] typed by the user in the main session
  };
  const seen = new Set();
  const touch = (ts) => {
    const ms = Date.parse(ts);
    if (!ms || new Date(ms).getFullYear() !== YEAR) return false;
    if (!r.start || ms < r.start) r.start = ms;
    if (!r.end || ms > r.end) r.end = ms;
    r.minutes.add(Math.floor(ms / 60000));
    return true;
  };

  for await (let line of lines(path)) {
    if (SKIP_PREFIXES.some((p) => line.startsWith(p))) continue;
    // a typed prompt with a pasted screenshot is this big too: drop the image bytes, keep the prompt
    if (line.length > HEAVY && line.includes('"type":"user"') && !line.includes('"tool_result"')) {
      line = line.replace(/"data":"[A-Za-z0-9+/=]{1000,}"/g, '"data":""');
    }
    // a reply this big (a long file written in one go) still carries its usage
    if (line.length > HEAVY && !line.includes('"type":"assistant"')) {
      const ts = line.slice(-3000).match(/"timestamp":"([^"]+)"/) || line.slice(0, 3000).match(/"timestamp":"([^"]+)"/);
      if (ts) touch(ts[1]);
      continue;
    }
    if (isAttachment(line)) continue; // after the heavy check, which still takes a time from a huge one
    const d = tryParse(line);
    if (!d) continue;

    switch (d.type) {
      case 'ai-title': r.title = d.aiTitle || r.title; break;
      case 'summary': r.title = r.title || d.summary; break;
      case 'cost-state':
        r.cost = d.totalCostUSD || 0;
        r.linesAdded = d.totalLinesAdded || 0;
        r.linesRemoved = d.totalLinesRemoved || 0;
        break;
      case 'system': if (d.subtype === 'compact_boundary') r.compactions++; touch(d.timestamp); break;
      case 'user': {
        if (!touch(d.timestamp)) break;
        r.cwd = r.cwd || d.cwd;
        const c = d.message?.content;
        const blocks = typeof c === 'string' ? [{ type: 'text', text: c }] : Array.isArray(c) ? c : [];
        if (blocks.some((b) => b.type === 'tool_result') || d.isMeta) break;
        const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
        if (text.includes('[Request interrupted by user')) { r.interrupts.push(d.uuid || d.timestamp); break; }
        // Typed prompts, in history.jsonl's shape: sessions run from the desktop app or the
        // SDK never reach history.jsonl, so collectHistory falls back to these. Turns that
        // a program wrote (origin sdk, host_synthetic, peer, task notifications) are left out.
        const origin = d.origin?.kind ?? d.turnOrigin;
        const typedHere = !r.sub && !d.isSidechain && (!origin || origin === 'human');
        const cmd = text.match(/<command-name>\s*(\/?[^<\s]+)\s*<\/command-name>/);
        if (cmd && typedHere) {
          const args = text.match(/<command-args>([\s\S]*?)<\/command-args>/)?.[1].trim();
          r.texts.push([Date.parse(d.timestamp), `${cmd[1].startsWith('/') ? '' : '/'}${cmd[1]}${args ? ` ${args}` : ''}`.slice(0, PROMPT_MAX), d.uuid]);
        }
        if (/^\s*<(local-command|command-name|command-message|bash-|task-notification|system-reminder)/.test(text)) break;
        r.images += blocks.filter((b) => b.type === 'image').length;
        r.prompts++;
        if (!typedHere || d.isCompactSummary) break;
        const typed = stripWrappers(text);
        if (typed && !typed.startsWith('This session is being continued')) r.texts.push([Date.parse(d.timestamp), typed.slice(0, PROMPT_MAX), d.uuid]);
        break;
      }
      case 'assistant': {
        if (!touch(d.timestamp)) break;
        const m = d.message || {};
        const id = m.id || d.requestId || d.uuid;
        const model = m.model;
        if (!model || model === '<synthetic>') break;
        // one reply is written as one line per content block, each with the same id and usage
        const reply = (r.replies[id] ||= { model });
        if (!seen.has(id)) {
          seen.add(id);
          r.assistantMsgs++;
          bump(r.models, model);
          const u = m.usage || {};
          reply.tokens = [u.input_tokens || 0, u.output_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0, u.output_tokens_details?.thinking_tokens || 0];
          r.webSearches += u.server_tool_use?.web_search_requests || 0;
        }
        for (const b of m.content || []) {
          if (b.type === 'text') {
            r.outChars += (b.text || '').length;
            if (ABSOLUTELY_RIGHT.test(b.text || '') && !r.absolutelyRight.includes(id)) r.absolutelyRight.push(id);
          }
          if (b.type !== 'tool_use') continue;
          const name = b.name || '?';
          const input = b.input || {};
          if (name.startsWith('mcp__')) {
            bump((reply.mcp ||= {}), name.split('__')[1]);
            bump((reply.tools ||= {}), 'MCP');
          } else bump((reply.tools ||= {}), name);
          if (name === 'Bash') for (const w of shellWords(input.command)) bump(r.bash, w);
          if (EDIT_TOOLS.has(name) && (input.file_path || input.notebook_path)) {
            const p = input.file_path || input.notebook_path;
            r.files.add(p);
            bump((reply.exts ||= {}), extOf(p));
          }
          if (name === 'Skill') bump(r.skills, input.skill || input.command);
          if (name === 'Agent' || name === 'Task') bump((reply.agents ||= {}), input.subagent_type || 'general-purpose');
        }
        break;
      }
    }
  }
  return { ...r, minutes: [...r.minutes], files: [...r.files] };
}

/**
 * Parses `todo` ([path, size] pairs) and calls done(path, data) for each. JSON.parse of a few
 * GB is CPU-bound, so a first run spreads the files over worker threads, biggest first so no
 * worker is left with one huge file at the end. It stays gentle on the machine: half the
 * cores at most, at low priority, so the rest of the computer stays responsive. A handful
 * of changed files parse inline.
 */
// in the Bun binary all modules share one URL
const WORKER = process.env.WRAPPED_APP
  ? join(process.env.WRAPPED_APP, 'collector', 'sources', 'transcript-worker.mjs')
  : new URL('./transcript-worker.mjs', import.meta.url);

async function parseAll(todo, done) {
  const workers = todo.length < 40 ? 1 : Math.min(4, Math.floor(availableParallelism() / 2));
  if (workers < 2) {
    for (const [path] of todo) done(path, await parseFile(path));
    return;
  }
  // nice 10 for the rest of this process, git children included (it can't be raised back without root)
  try { setPriority(10); } catch {}
  const queue = todo.slice().sort((a, b) => b[1] - a[1]).map(([path]) => path);
  await Promise.all(Array.from({ length: workers }, () => new Promise((resolve, reject) => {
    const w = new Worker(WORKER);
    const next = () => (queue.length ? w.postMessage(queue.shift()) : w.terminate().then(resolve));
    w.on('message', ({ path, data }) => { done(path, data); next(); });
    // one failed file fails the step, as before; stop the other workers instead of parsing on
    w.on('error', (e) => { queue.length = 0; reject(e); });
    next();
  })));
}

export async function collectTranscripts({ fresh = false } = {}) {
  const files = await listTranscripts();
  const cache = (!fresh && (await readJSON(CACHE))) || {};
  const byFile = cache.version === CACHE_VERSION ? cache.files || {} : {};
  const keys = {}, todo = [];
  const t0 = Date.now();

  for (const f of files) {
    const s = await stat(f);
    // parsing keeps only YEAR's lines, so a file read for another year must be read again
    keys[f] = `${YEAR}:${s.size}:${s.mtimeMs}`;
    if (byFile[f]?.key !== keys[f]) todo.push([f, s.size]);
  }
  const parsedNow = {};
  const total = todo.reduce((n, [, size]) => n + size, 0);
  let parsed = 0, bytes = 0;
  const sizes = Object.fromEntries(todo);
  await parseAll(todo, (f, data) => {
    parsedNow[f] = { key: keys[f], data };
    parsed++; bytes += sizes[f];
    if (parsed % 100 === 0) log(`transcripts ${parsed}/${todo.length}, ${(bytes / 2 ** 30).toFixed(2)} of ${(total / 2 ** 30).toFixed(2)} GB parsed`);
  });
  // in file order, as before: workers finish in any order
  const next = Object.fromEntries(files.map((f) => [f, parsedNow[f] || byFile[f]]));
  await writeJSON(CACHE, { version: CACHE_VERSION, files: next }, false);
  log(`transcripts: ${files.length} files, ${parsed} parsed (${(bytes / 2 ** 30).toFixed(2)} GB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const counted = new Set();
  return Object.values(next).map((x) => x.data).filter((x) => x.start).map(({ replies, ...t }) => {
    const out = { ...t, tokens: {}, tools: {}, agents: {}, mcp: {}, exts: {} };
    for (const [id, x] of Object.entries(replies)) {
      if (counted.has(id)) continue;
      counted.add(id);
      if (x.tokens) {
        const k = (out.tokens[x.model] ||= { in: 0, out: 0, cacheRead: 0, cacheWrite: 0, thinking: 0 });
        ['in', 'out', 'cacheRead', 'cacheWrite', 'thinking'].forEach((f, i) => { k[f] += x.tokens[i]; });
      }
      for (const f of ['tools', 'agents', 'mcp', 'exts']) mergeCounts(out[f], x[f]);
    }
    return out;
  });
}
