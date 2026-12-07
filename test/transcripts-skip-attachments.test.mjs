// Attachment lines (files and context Claude Code attached to a turn) are about half of all
// transcript bytes, and the collector never uses them, yet each one was JSON-parsed. Target
// state: they are skipped without parsing, and nothing else is: a prompt that quotes an
// "attachment" key in its text still counts.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

Object.assign(process.env, { WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: '2026' });
const { parseFile } = await import('../collector/sources/claude-code-transcripts.mjs');
const dir = mkdtempSync(join(tmpdir(), 'wrapped-attach-'));
after(() => rmSync(dir, { recursive: true, force: true }));

const ts = '2026-03-01T10:00:00.000Z';
const head = { parentUuid: 'p', isSidechain: false };
const file = join(dir, 's.jsonl');
writeFileSync(file, [
  { ...head, attachment: { type: 'file', content: 'x'.repeat(5000) }, type: 'attachment', uuid: 'a1', timestamp: ts },
  { ...head, agentId: 'agent-1', attachment: { type: 'todo' }, type: 'attachment', uuid: 'a2', timestamp: ts },
  { type: 'user', uuid: 'u1', timestamp: ts, cwd: '/w', message: { content: 'why does {"attachment":{"type":"file"}} break the parser' } },
].map((l) => JSON.stringify(l)).join('\n') + '\n');

test('attachment lines are skipped unparsed, prompts that mention them are not', async () => {
  const parse = JSON.parse;
  let parsed = 0;
  JSON.parse = (...a) => { parsed++; return parse(...a); };
  try {
    const r = await parseFile(file);
    assert.equal(r.prompts, 1);
  } finally {
    JSON.parse = parse;
  }
  assert.equal(parsed, 1, 'an attachment line was parsed');
});
