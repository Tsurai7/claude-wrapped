// The git step reads `git log --all`, which in a team repo or a clone of someone's project also
// lists colleagues' and upstream commits, many of them co-authored by Claude too. They counted as
// the user's commits and Claude lines. Target state: only commits authored with the user's email
// (the repo's user.email or the global one) count; a repo with no email set keeps all, as before.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const home = mkdtempSync(join(tmpdir(), 'wrapped-git-'));
after(() => rmSync(home, { recursive: true, force: true }));
writeFileSync(join(home, 'gitconfig'), '');
Object.assign(process.env, { HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, 'wrapped'), WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: '2026', GIT_CONFIG_GLOBAL: join(home, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' });

const git = (dir, args, env = {}) => execFileSync('git', ['-C', dir, ...args], { env: { ...process.env, ...env } });
function repo(name, email, authors) {
  const dir = join(home, 'code', name);
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q']);
  if (email) git(dir, ['config', 'user.email', email]);
  authors.forEach((author, i) => {
    writeFileSync(join(dir, `f${i}.txt`), 'a\nb\n'.repeat(i + 1));
    git(dir, ['add', '.']);
    const date = `2026-03-0${i + 1}T10:00:00Z`;
    git(dir, ['commit', '-q', '-m', `change ${i}\n\nCo-Authored-By: Claude <noreply@anthropic.com>`],
      { GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: author, GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: author, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  });
}
repo('team', 'Me@Example.com', ['me@example.com', 'colleague@example.com']);
repo('loose', null, ['someone@example.com', 'other@example.com']);

test("only the user's own commits count, by their git email", async () => {
  const { collectGit } = await import('../collector/sources/git.mjs');
  const g = await collectGit();
  const team = g.repos.find((r) => r.repo === 'team');
  assert.deepEqual({ commits: team.commits, claudeCommits: team.claudeCommits, claudeAdded: team.claudeAdded }, { commits: 1, claudeCommits: 1, claudeAdded: 2 });
  assert.equal(g.repos.find((r) => r.repo === 'loose').commits, 2);
});
