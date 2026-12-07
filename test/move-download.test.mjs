// `npm run collect` adopts the claude.ai export from ~/Downloads. It copied the file, so chat
// titles and the year's first prompt stayed in Downloads, although the snippet says the file is
// moved and personal data belongs only in data/. Target state: the export is moved, also when
// Downloads is on another disk than the data folder.
import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

process.env.WRAPPED_NO_CONFIG = '1';
const { moveFile } = await import('../collector/lib/util.mjs');
const dir = mkdtempSync(join(tmpdir(), 'wrapped-move-'));
after(() => rmSync(dir, { recursive: true, force: true }));

function check(name) {
  const from = join(dir, `${name}-download.json`), to = join(dir, `${name}-raw.json`);
  writeFileSync(from, '{"year":{}}');
  return async () => {
    await moveFile(from, to);
    assert.equal(existsSync(from), false, 'the export is still in Downloads');
    assert.equal(readFileSync(to, 'utf8'), '{"year":{}}');
  };
}

test('the export leaves Downloads', async () => { await check('same-disk')(); });

test('the export leaves Downloads on another disk too', async () => {
  const run = check('other-disk');
  mock.method(fs, 'rename', async () => { throw Object.assign(new Error('cross-device link'), { code: 'EXDEV' }); });
  syncBuiltinESMExports();
  try { await run(); } finally { mock.restoreAll(); syncBuiltinESMExports(); }
});
