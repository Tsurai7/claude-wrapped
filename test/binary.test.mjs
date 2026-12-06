// The standalone app under Bun: WRAPPED_BIN=dist/claude-wrapped-<platform> (compiled) and
// WRAPPED_BUN=<path to bun> (plain `bun scripts/cli.mjs`); each is skipped without its variable.
// Code that works under Node broke there: the transcript worker wasn't found inside the binary,
// the self-checks of extras.mjs and qr.mjs ran on every start (a failing assert would stop the
// app), and plain `bun scripts/cli.mjs` took itself for the binary and served nothing.
// Target state: it collects with its workers (50 transcripts, above the inline limit of 40),
// runs no self-check, writes the data to WRAPPED_HOME, and serves the app and that data.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const runners = [
  ['compiled binary', process.env.WRAPPED_BIN && [resolve(process.env.WRAPPED_BIN), 'phone']],
  ['bun scripts/cli.mjs', process.env.WRAPPED_BUN && [process.env.WRAPPED_BUN, 'scripts/cli.mjs', 'phone']],
];

for (const [label, cmd] of runners) {
  test(`${label}: collects with workers and serves the app and the data`, { skip: !cmd && 'set WRAPPED_BIN or WRAPPED_BUN' }, async () => {
    const home = mkdtempSync(join(tmpdir(), 'wrapped-bin-'));
    after(() => rmSync(home, { recursive: true, force: true }));
    const dir = join(home, '.claude', 'projects', '-work-app');
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 50; i++) {
      const at = (m) => new Date(Date.UTC(2026, 2, 1 + (i % 28), 9, m)).toISOString();
      const lines = [
        { type: 'user', uuid: `u${i}`, timestamp: at(0), cwd: '/work/app', message: { content: `make the chart number ${i} faster` } },
        { type: 'assistant', uuid: `a${i}`, timestamp: at(5), message: { id: `m${i}`, model: 'claude-opus-5-5', usage: { input_tokens: 100, output_tokens: 50 }, content: [{ type: 'text', text: 'done' }] } },
      ];
      writeFileSync(join(dir, `s${String(i).padStart(2, '0')}.jsonl`), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    }
    const PORT = String(5900 + Math.floor(Math.random() * 90));
    const env = { ...process.env, HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, '.claude-wrapped'), WRAPPED_LANG: 'en', WRAPPED_YEAR: '2026', PORT };
    delete env.HOST;
    const p = spawn(cmd[0], cmd.slice(1), { env });
    after(() => p.kill());
    let out = '';
    await new Promise((ok, fail) => {
      const t = setTimeout(() => fail(new Error(`no phone link in time:\n${out}`)), 60_000);
      const on = (d) => { out += d; if (/Only this link|No network connection/.test(out)) { clearTimeout(t); ok(); } };
      p.stdout.on('data', on); p.stderr.on('data', on);
      p.on('exit', (c) => fail(new Error(`exited with ${c}:\n${out}`)));
    });
    assert.match(out, /transcripts: 50 files, 50 parsed/);
    assert.match(out, /Claude Code transcripts ✓/);
    assert.doesNotMatch(out, /self-check|extras ok/);
    assert.ok(existsSync(join(home, '.claude-wrapped', 'data', 'wrapped.json')));
    const data = await (await fetch(`http://127.0.0.1:${PORT}/data/wrapped.json`)).json();
    assert.equal(data.meta.sample, undefined);
    assert.ok(data.words.prompts >= 50);
    const page = await fetch(`http://127.0.0.1:${PORT}/app/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<html/);
  });
}
