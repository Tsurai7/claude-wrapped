// Git: commits of the year in local repos, and which of them Claude co-authored
// (a "Co-Authored-By: Claude …" trailer). Repos are found under a few common roots.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readdir } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { HOME, YEAR } from '../lib/util.mjs';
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

async function repoStats(dir, seen) {
  const SEP = '\u001e';
  const { stdout } = await run(
    'git',
    // a repo's own .git/config could make git run a program (gpg.program for signed commits)
    ['-C', dir, 'log', '--no-show-signature', '--no-textconv', '--no-ext-diff', '--all', `--since=${YEAR}-01-01`, `--until=${YEAR + 1}-01-01`, `--format=${SEP}%H%x09%aI%x09%B`, '--shortstat'],
    { maxBuffer: 256 * 1024 * 1024 },
  ).catch(() => ({ stdout: '' }));
  const commits = stdout.split(SEP).filter(Boolean).map((chunk) => {
    const [head, ...rest] = chunk.split('\n');
    const [hash, date] = head.split('\t');
    const body = [head.split('\t').slice(2).join('\t'), ...rest].join('\n');
    const stat = body.match(/(\d+) insertions?\(\+\)/);
    const del = body.match(/(\d+) deletions?\(-\)/);
    return {
      hash,
      date,
      claude: /co-authored-by:\s*claude/i.test(body),
      added: stat ? +stat[1] : 0,
      removed: del ? +del[1] : 0,
    };
  });
  // Worktrees and clones share history: count every commit once, globally.
  const own = commits.filter((c) => !seen.has(c.hash) && seen.add(c.hash));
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

export async function collectGit() {
  const repos = await findRepos();
  const seen = new Set();
  const stats = [];
  for (const dir of repos.sort()) stats.push(await repoStats(dir, seen)); // sequential: `seen` is shared
  stats.splice(0, stats.length, ...stats.filter((r) => r.commits > 0));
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
