// JSONL files are split by hand from large chunks instead of through readline, which cost more
// than parsing. Target state: the lines readline gave, with Windows line ends, blank lines, a
// line across chunks and a last line without a newline (a file cut mid-write), but a line is
// split only at \n: readline also split at U+2028, which JSON keeps unescaped inside strings,
// and both halves of such a line were thrown away as broken JSON.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { lines } from '../collector/lib/jsonl.mjs';

const dir = mkdtempSync(join(tmpdir(), 'wrapped-jsonl-'));
after(() => rmSync(dir, { recursive: true, force: true }));

test('lines are split as readline split them', async () => {
  const file = join(dir, 'a.jsonl');
  writeFileSync(file, '{"a":1}\r\n\n{"b":2}\n\r\n{"c":3');
  const got = [];
  for await (const l of lines(file)) got.push(l);
  assert.deepEqual(got, ['{"a":1}', '{"b":2}', '{"c":3']);
});

test('a line longer than a chunk, with multi-byte characters, stays whole', async () => {
  const file = join(dir, 'b.jsonl');
  const long = JSON.stringify({ t: 'ж'.repeat(3 << 20) }); // 6 MB of two-byte characters
  writeFileSync(file, `{"a":1}\n${long}\r\n{"b":2}`);
  const got = [];
  for await (const l of lines(file)) got.push(l);
  assert.deepEqual(got.map((l) => l.length), [7, long.length, 7]);
  assert.equal(got[1], long);
});

test('U+2028 inside a string does not split the line', async () => {
  const file = join(dir, 'c.jsonl');
  const line = JSON.stringify({ t: 'line one\u2028line two' });
  writeFileSync(file, `${line}\n`);
  const got = [];
  for await (const l of lines(file)) got.push(l);
  assert.deepEqual(got, [line]);
});

test('a character or a CRLF cut by the 4 MB chunk boundary is read whole', async () => {
  const pad = (n) => `{"t":"${'x'.repeat(n - 6)}`; // n bytes of ASCII
  const boundary = 4 << 20;
  for (const first of [`${pad(boundary - 1)}ж"}`, `${pad(boundary - 3)}"}`]) { // ж, then \r, at boundary - 1
    const file = join(dir, 'd.jsonl');
    writeFileSync(file, `${first}\r\n{"b":2}\n`);
    const got = [];
    for await (const l of lines(file)) got.push(l);
    assert.deepEqual(got, [first, '{"b":2}']);
  }
});
