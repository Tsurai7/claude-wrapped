// The server sent every file with no-cache and no validator, so each reload, on a phone over
// Wi-Fi too, downloaded all of the app's files again. Target state: an unchanged file is
// answered with 304 and no body, and a changed one is sent in full.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const home = mkdtempSync(join(tmpdir(), 'wrapped-etag-'));
mkdirSync(join(home, 'data'));
writeFileSync(join(home, 'data', 'wrapped.json'), '{"v":1}');
after(() => rmSync(home, { recursive: true, force: true }));

const PORT = String(5900 + Math.floor(Math.random() * 90));
const env = { ...process.env, PORT, WRAPPED_HOME: home, WRAPPED_LANG: 'en' };
delete env.HOST;
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env });
after(() => server.kill());
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('Claude Wrapped →') && resolve());
  server.on('exit', (c) => reject(new Error(`server exited with ${c}`)));
});
const get = (p, headers = {}) => fetch(`http://127.0.0.1:${PORT}${p}`, { headers });

test('an unchanged file is answered with 304', async () => {
  const first = await get('/app/js/main.js');
  const etag = first.headers.get('etag');
  assert.ok(etag, 'no ETag');
  const again = await get('/app/js/main.js', { 'if-none-match': etag });
  assert.equal(again.status, 304);
  assert.equal(await again.text(), '');
});

test('a changed file is sent again', async () => {
  const etag = (await get('/data/wrapped.json')).headers.get('etag');
  writeFileSync(join(home, 'data', 'wrapped.json'), '{"v":2}');
  const r = await get('/data/wrapped.json', { 'if-none-match': etag });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).v, 2);
});
