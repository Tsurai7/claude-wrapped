// install.sh is what most people run, piped from curl, so a break there is a broken release.
// Target state: it installs this machine's build into ~/.local/bin, adds exactly one PATH line to
// the shell's rc file however often it runs, and installs nothing when the SHA-256 sum is wrong.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const os = { darwin: 'darwin', linux: 'linux' }[process.platform];
const name = `claude-wrapped-${os}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`;
const bin = '#!/bin/sh\necho 9.9.9\n';
let sums = `${createHash('sha256').update(bin).digest('hex')}  ${name}\n`;

test('install.sh installs, adds PATH once, refuses a bad sum', { skip: !os && 'POSIX only' }, async () => {
  const server = createServer((req, res) => {
    const body = { [`/${name}`]: bin, '/SHA256SUMS': sums }[req.url];
    res.writeHead(body ? 200 : 404).end(body);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  after(() => server.close());
  const home = mkdtempSync(join(tmpdir(), 'wrapped-install-'));
  after(() => rmSync(home, { recursive: true, force: true }));

  const env = { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: home, SHELL: '/bin/zsh', CLAUDE_WRAPPED_URL: `http://127.0.0.1:${server.address().port}` };
  const run = () => new Promise((ok) => execFile('sh', ['install.sh'], { env }, (err, stdout, stderr) => ok({ code: err?.code ?? 0, out: stdout + stderr })));
  const installed = join(home, '.local', 'bin', 'claude-wrapped');
  const rc = join(home, '.zshrc');

  let r = await run();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Installed .* 9\.9\.9/);
  assert.equal(readFileSync(installed, 'utf8'), bin);
  assert.equal(await run().then((x) => x.code), 0);
  assert.equal(readFileSync(rc, 'utf8').match(/\.local\/bin/g).length, 1);

  rmSync(installed);
  sums = sums.replace(/^./, (c) => (c === '0' ? '1' : '0'));
  r = await run();
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /doesn't match its SHA-256 sum/);
  assert.equal(existsSync(installed), false);
});
