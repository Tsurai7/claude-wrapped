// Parsing a transcript keeps only the lines of the chosen year, and the result is cached per
// file. When the cache key had no year, a run for another year (WRAPPED_YEAR) reused the
// previous year's results and showed that year's sessions until `--fresh`.
// Target state: the same untouched files, collected for 2025 and then for 2026, give each
// year its own sessions.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const home = mkdtempSync(join(tmpdir(), 'wrapped-year-'));
after(() => rmSync(home, { recursive: true, force: true }));
const dir = join(home, '.claude', 'projects', '-work-app');
mkdirSync(dir, { recursive: true });
for (const year of [2025, 2026]) {
  const line = { type: 'user', uuid: `u${year}`, timestamp: `${year}-03-01T10:00:00.000Z`, cwd: '/work/app', message: { content: 'fix the login form please' } };
  writeFileSync(join(dir, `s${year}.jsonl`), JSON.stringify(line) + '\n');
}

const mod = pathToFileURL(join(import.meta.dirname, '..', 'collector', 'sources', 'claude-code-transcripts.mjs')).href;
const sessionsFor = (year) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e',
  `const { collectTranscripts } = await import(${JSON.stringify(mod)});
   console.log(JSON.stringify((await collectTranscripts()).map((t) => t.session)));`],
{ env: { ...process.env, HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, 'wrapped'), WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: String(year) }, encoding: 'utf8' }).trim().split('\n').pop());

test('a run for another year does not reuse the cached year', () => {
  assert.deepEqual(sessionsFor(2025), ['s2025']);
  assert.deepEqual(sessionsFor(2026), ['s2026']);
});
