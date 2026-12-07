// The git step was most of every repeated collect (about 8 of 8.5 s on a real machine): it ran
// `git log --all` in every worktree of a repo, although all of them list the same commits, and
// diffed every Claude commit again on each run, although a commit's line counts never change.
// Target state: one log per repo however many worktrees it has, no diff for a commit already
// counted, and the same numbers as a run without the cache, also when git refuses the
// checkout that would run the log.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const posix = process.platform !== 'win32';
const home = mkdtempSync(join(tmpdir(), 'wrapped-gitruns-'));
after(() => rmSync(home, { recursive: true, force: true }));

// a `git` first on PATH that writes down its arguments and runs the real one
const calls = join(home, 'calls.log');
if (posix) {
  const realGit = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim();
  mkdirSync(join(home, 'bin'));
  writeFileSync(join(home, 'bin', 'git'), `#!/bin/sh\necho "$*" >> '${calls}'\nexec '${realGit}' "$@"\n`);
  chmodSync(join(home, 'bin', 'git'), 0o755);
}
writeFileSync(join(home, 'gitconfig'), '[user]\n\temail = me@example.com\n');
Object.assign(process.env, {
  HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, 'wrapped'), WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: '2026',
  GIT_CONFIG_GLOBAL: join(home, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1', PATH: `${join(home, 'bin')}:${process.env.PATH}`,
});

const app = join(home, 'code', 'app');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { env: { ...process.env, GIT_AUTHOR_DATE: '2026-03-01T10:00:00Z', GIT_COMMITTER_DATE: '2026-03-01T10:00:00Z' } });
function commit(dir, file, lines) {
  writeFileSync(join(dir, file), 'x\n'.repeat(lines));
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', `add ${file}\n\nCo-Authored-By: Claude <noreply@anthropic.com>`);
}
if (posix) {
  mkdirSync(app, { recursive: true });
  git(app, 'init', '-q');
  commit(app, 'a.txt', 2);
  git(app, 'worktree', 'add', '-q', '-b', 'feature', join(home, 'code', 'app-feature'));
  commit(join(home, 'code', 'app-feature'), 'b.txt', 3);
}

const runs = (pattern) => readFileSync(calls, 'utf8').split('\n').filter((l) => pattern.test(l)).length;
const summary = (g) => ({ repos: g.repos.map((r) => r.repo), commits: g.commits, claudeCommits: g.claudeCommits, claudeAdded: g.claudeAdded });

test('one log per repo with worktrees, and no diff twice', { skip: !posix && 'needs a POSIX shell for the git wrapper' }, async () => {
  const { collectGit } = await import('../collector/sources/git.mjs');
  const expected = { repos: ['app'], commits: 2, claudeCommits: 2, claudeAdded: 5 };

  writeFileSync(calls, '');
  assert.deepEqual(summary(await collectGit()), expected);
  assert.equal(runs(/ log .*--all/), 1, 'the worktree ran its own log');
  assert.equal(runs(/--shortstat/), 1);

  writeFileSync(calls, '');
  assert.deepEqual(summary(await collectGit()), expected);
  assert.equal(runs(/--shortstat/), 0, 'commits counted last run were diffed again');

  assert.deepEqual(summary(await collectGit({ fresh: true })), expected);
  assert.equal(runs(/--shortstat/), 1);
});

test('a checkout git refuses does not hide the commits of its repo', { skip: !posix && 'needs a POSIX shell for the git wrapper' }, async () => {
  const { collectGit } = await import('../collector/sources/git.mjs');
  git(app, 'worktree', 'add', '-q', '-b', 'broken', join(home, 'code', 'a-broken')); // sorts first
  writeFileSync(join(app, '.git', 'worktrees', 'a-broken', 'HEAD'), 'not a ref\n');
  assert.deepEqual(summary(await collectGit({ fresh: true })), { repos: ['app'], commits: 2, claudeCommits: 2, claudeAdded: 5 });
});
