// Lines over 200 KB are skipped without parsing, because a user line that big is a tool
// result carrying images. A reply of Claude's can be that big too (a long file written in one
// Write call), and skipping it dropped its tokens, its model and its tool use from the year.
// Target state: a reply over the limit counts like any other; a tool result over it is still skipped.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

process.env.WRAPPED_NO_CONFIG = '1';
process.env.WRAPPED_YEAR = '2026';
const dir = mkdtempSync(join(tmpdir(), 'wrapped-heavy-'));
after(() => rmSync(dir, { recursive: true, force: true }));

test('a reply over 200 KB keeps its usage', async () => {
  const big = 'x'.repeat(250_000);
  const lines = [
    { type: 'assistant', uuid: 'a1', timestamp: '2026-03-01T10:00:00.000Z', message: { id: 'm1', model: 'claude-opus-5-5', usage: { input_tokens: 100, output_tokens: 60000 }, content: [{ type: 'tool_use', name: 'Write', input: { file_path: '/work/app/big.ts', content: big } }] } },
    { type: 'user', uuid: 'u1', timestamp: '2026-03-01T10:01:00.000Z', message: { content: [{ type: 'tool_result', content: [{ type: 'image', source: { data: big } }] }] } },
  ];
  const path = join(dir, 's.jsonl');
  writeFileSync(path, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const { parseFile } = await import('../collector/sources/claude-code-transcripts.mjs');
  const r = await parseFile(path);
  assert.deepEqual(r.tokens['claude-opus-5-5'], { in: 100, out: 60000, cacheRead: 0, cacheWrite: 0, thinking: 0 });
  assert.equal(r.tools.Write, 1);
  assert.deepEqual(r.files, ['/work/app/big.ts']);
  assert.equal(r.prompts, 0);
});
