// The standalone binary keeps the user's data in WRAPPED_HOME (~/.claude-wrapped). The server
// checks every file's realpath so a symlink can't lead to data/raw, and a home reached through a
// symlink (macOS /var → /private/var, a moved home folder) made that check refuse the user's own
// wrapped.json. Target state: own data is served from a symlinked home, the demos still come from
// the app when there is no own copy, and nothing else in data/ is served.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const real = mkdtempSync(join(tmpdir(), 'wrapped-home-'));
mkdirSync(join(real, 'data', 'raw'), { recursive: true });
writeFileSync(join(real, 'data', 'wrapped.json'), JSON.stringify({ meta: { own: true } }));
writeFileSync(join(real, 'data', 'raw', 'claude-web.json'), '{}');
const linkDir = mkdtempSync(join(tmpdir(), 'wrapped-link-'));
const link = join(linkDir, 'home');
symlinkSync(real, link, process.platform === 'win32' ? 'junction' : 'dir'); // a dir symlink needs admin rights on Windows
after(() => { rmSync(real, { recursive: true, force: true }); rmSync(linkDir, { recursive: true, force: true }); });

const PORT = String(5400 + Math.floor(Math.random() * 500));
const env = { ...process.env, PORT, WRAPPED_HOME: link, WRAPPED_LANG: 'en' };
delete env.HOST;
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env });
after(() => server.kill());
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('Claude Wrapped →') && resolve());
  server.on('exit', (c) => reject(new Error(`server exited with ${c}`)));
});
const get = (p) => fetch(`http://127.0.0.1:${PORT}${p}`);

test('own data is served from a home reached through a symlink', async () => {
  const r = await get('/data/wrapped.json');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).meta.own, true);
});

test('the demos come from the app when the home has no copy', async () => {
  const r = await get('/data/wrapped.sample.json');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).meta.sample, true);
});

test('nothing else in the home data folder is served', async () => {
  assert.equal((await get('/data/raw/claude-web.json')).status, 404);
});
