// A resumed session's transcript repeats the prompts of the session it continues, and each
// repeated prompt is counted for whichever file comes first. readdir returns files in a
// different order on different file systems and runtimes (Node and Bun disagreed on the same
// Mac), so without a fixed order the same history gave different minutes, sessions and topics.
// Target state: transcripts come back in path order, whatever order readdir returns.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const home = mkdtempSync(join(tmpdir(), 'wrapped-order-'));
after(() => rmSync(home, { recursive: true, force: true }));
const dir = join(home, '.claude', 'projects', '-work-app');
mkdirSync(dir, { recursive: true });
for (const [i, name] of ['a', 'b', 'c'].entries()) {
  const line = { type: 'user', uuid: 'same-prompt', timestamp: `2026-03-0${i + 1}T10:00:00.000Z`, cwd: '/work/app', message: { content: 'fix the login form please' } };
  writeFileSync(join(dir, `${name}.jsonl`), JSON.stringify(line) + '\n');
}
Object.assign(process.env, { HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, 'wrapped'), WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: '2026' });

// readdir in reverse order, as another file system could return it
const fsp = createRequire(import.meta.url)('node:fs/promises');
const readdir = fsp.readdir;
fsp.readdir = async (...a) => (await readdir(...a)).reverse();
syncBuiltinESMExports();

test('transcripts come back in path order whatever readdir returns', async () => {
  const { collectTranscripts } = await import('../collector/sources/claude-code-transcripts.mjs');
  const sessions = (await collectTranscripts({ fresh: true })).map((t) => t.session);
  assert.deepEqual(sessions, ['a', 'b', 'c']);
});
