// Git: the user's commits of the year in local repos, and which of them Claude co-authored
// (a "Co-Authored-By: Claude …" trailer). Repos are found under a few common roots.
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { readdir, readFile, realpath } from 'node:fs/promises';
import { join, basename, resolve } from 'node:path';
import { HOME, RAW, YEAR, readJSON, writeJSON } from '../lib/util.mjs';
import { config, isHiddenProject } from '../lib/config.mjs';

const run = promisify(execFile);
// Where to look for repositories: wrapped.config.json → gitRoots, or the usual folders.
const ROOTS = config.gitRoots || ['Desktop', 'Developer', 'Projects', 'code', 'src', 'dev', 'repos', 'work', 'git', 'GitHub'].map((d) => join(HOME, d));
const MAX_DEPTH = 4;
const IGNORE = new Set(['node_modules', '.venv', 'venv', 'Library', 'dist', 'build', '.next', 'Pods', 'DerivedData']);

async function findRepos() {
  const repos = new Set();
  async function walk(dir, depth) {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    if (entries.some((e) => e.name === '.git')) repos.add(dir);
    if (depth >= MAX_DEPTH) return;
    for (const e of entries) {
      if (e.isDirectory() && !e.name.startsWith('.') && !IGNORE.has(e.name)) await walk(join(dir, e.name), depth + 1);
    }
  }
  for (const r of ROOTS) await walk(r, 0);
  return [...repos].filter((dir) => !isHiddenProject(dir));
}

// Worktrees of one repo share its commits, and `git log --all` in any of them lists all of them
// (and every worktree's HEAD): one log per shared store is enough. A worktree's .git is a file
// naming its folder inside the main .git, and that folder's `commondir` points to the store.
async function storeOf(dir) {
  const dotGit = join(dir, '.git');
  const link = await readFile(dotGit, 'utf8').catch(() => null); // a folder: the repo's own store
  if (link === null) return realpath(dotGit).catch(() => dotGit);
  const gitDir = resolve(dir, link.replace(/^gitdir:\s*/, '').trim());
  const common = await readFile(join(gitDir, 'commondir'), 'utf8').catch(() => null);
  const store = common ? resolve(gitDir, common.trim()) : gitDir;
  return realpath(store).catch(() => store);
}

// A commit's line counts don't change between runs, so diffs from earlier runs are kept by
// hash. (A new diff.algorithm or a deepened shallow clone can move them: `--fresh` recounts.)
const LINES_CACHE = join(RAW, '.cache', 'git-lines.json');

const SEP = '\u001e';
const FORMAT = `--format=${SEP}%H%x09%aI%x09%aE%x09%B`;

const GIT_ENV = { ...process.env, GIT_NO_LAZY_FETCH: '1' };

function gitLog(dir, args, input) {
  // a repo's own .git/config could make git run a program: gpg.program for signed commits, or
  // remote.*.uploadpack when a partial clone fetches missing files for a diff (GIT_NO_LAZY_FETCH)
  const p = run('git', ['-C', dir, 'log', '--no-show-signature', '--no-textconv', '--no-ext-diff', ...args, FORMAT], {
    maxBuffer: 256 * 1024 * 1024,
    env: GIT_ENV,
  });
  // git can exit before reading stdin; the EPIPE would otherwise crash the collector
  if (input != null) p.child.stdin.on('error', () => {}).end(input);
  return p.then((r) => r.stdout, () => null);
}

function parse(stdout) {
  return stdout.split(SEP).filter(Boolean).map((chunk) => {
    const [head, ...rest] = chunk.split('\n');
    const [hash, date, email = ''] = head.split('\t');
    const body = [head.split('\t').slice(3).join('\t'), ...rest].join('\n');
    const stat = body.match(/(\d+) insertions?\(\+\)/);
    const del = body.match(/(\d+) deletions?\(-\)/);
    return {
      hash,
      date,
      email: email.toLowerCase(),
      claude: /co-authored-by:\s*claude/i.test(body),
      added: stat ? +stat[1] : 0,
      removed: del ? +del[1] : 0,
    };
  });
}

// A few git processes at a time; results keep the order of `items`.
async function pool(items, fn, n = Math.min(8, availableParallelism())) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

function summarize(dir, own) {
  const claude = own.filter((c) => c.claude);
  return {
    repo: basename(dir),
    path: dir,
    commits: own.length,
    claudeCommits: claude.length,
    claudeAdded: claude.reduce((n, c) => n + c.added, 0),
    claudeRemoved: claude.reduce((n, c) => n + c.removed, 0),
    firstClaudeCommit: claude.map((c) => c.date).sort()[0] || null,
  };
}

export async function collectGit({ fresh = false } = {}) {
  const repos = await findRepos();
  repos.sort();
  // Pass 1, no diffs: diffing every commit of every worktree was most of the time.
  const stores = await Promise.all(repos.map(storeOf));
  const byStore = new Map();
  stores.forEach((s, i) => byStore.set(s, [...(byStore.get(s) || []), i]));
  const logs = repos.map(() => '');
  // git can refuse one checkout (a broken worktree, "dubious ownership"): the next one lists the same commits
  await pool([...byStore.values()], async (checkouts) => {
    for (const i of checkouts) {
      const out = await gitLog(repos[i], ['--all', `--since=${YEAR}-01-01`, `--until=${YEAR + 1}-01-01`]);
      if (out !== null) { logs[i] = out; return; }
    }
  });
  // Worktrees and clones share history: count every commit once, globally (first repo in sorted order wins).
  const seen = new Set();
  const firsts = logs.map((out) => parse(out).filter((c) => !seen.has(c.hash) && seen.add(c.hash)));
  // `--all` also lists colleagues' and upstream commits: keep the ones authored with the user's
  // email for that repo, or the global one; a repo with neither keeps all, as before.
  // The repo's email is looked up only where another author is left: a git process per repo
  // costs seconds on some machines.
  const email = (args) => run('git', args, { env: GIT_ENV }).then((r) => r.stdout.trim().toLowerCase(), () => '');
  const globalEmail = await email(['config', '--global', '--includes', 'user.email']);
  const owns = await pool(repos.map((dir, i) => [dir, firsts[i]]), async ([dir, commits]) => {
    if (!commits.some((c) => c.email !== globalEmail)) return commits;
    const mine = new Set([await email(['-C', dir, 'config', 'user.email']), globalEmail].filter(Boolean));
    return mine.size ? commits.filter((c) => mine.has(c.email)) : commits;
  });
  // Pass 2: line counts are only reported for Claude commits, so diff just those, once each.
  // Only real hashes go back to git: a message containing the separator byte parses into a fake
  // commit, and its text on stdin would make git fail for the whole repo.
  const HASH = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
  const known = (!fresh && (await readJSON(LINES_CACHE))?.lines) || {};
  const lines = {};
  await pool(repos.map((dir, i) => [dir, owns[i].filter((c) => c.claude && HASH.test(c.hash))]), async ([dir, claude]) => {
    const todo = claude.filter((c) => !known[c.hash]);
    if (todo.length) {
      const out = await gitLog(dir, ['--no-walk=unsorted', '--stdin', '--shortstat'], todo.map((c) => c.hash).join('\n') + '\n');
      for (const d of parse(out || '')) known[d.hash] = [d.added, d.removed];
    }
    for (const c of claude) {
      const n = known[c.hash]; // missing when git failed: asked again next run
      [c.added, c.removed] = n || [0, 0];
      if (n) lines[c.hash] = n;
    }
  });
  await writeJSON(LINES_CACHE, { lines }, false); // this run's commits only, so it doesn't grow forever
  const stats = repos.map((dir, i) => summarize(dir, owns[i])).filter((r) => r.commits > 0);
  stats.sort((a, b) => b.claudeCommits - a.claudeCommits);
  const sum = (k) => stats.reduce((n, r) => n + r[k], 0);
  return {
    reposScanned: repos.length,
    reposActive: stats.length,
    commits: sum('commits'),
    claudeCommits: sum('claudeCommits'),
    claudeAdded: sum('claudeAdded'),
    claudeRemoved: sum('claudeRemoved'),
    repos: stats.slice(0, 25),
  };
}
