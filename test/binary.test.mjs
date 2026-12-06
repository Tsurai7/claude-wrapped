// The standalone binary (WRAPPED_BIN=dist/claude-wrapped-<platform>, skipped without it). Inside
// a Bun binary every module shares one URL, files can't be streamed and realpath fails, so code
// that works under Node can break there: the transcript worker was first not found at all.
// Target state: the binary collects with its workers (50 transcripts, above the inline limit of
// 40), writes the data to WRAPPED_HOME, and serves the app and that data.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const BIN = process.env.WRAPPED_BIN && resolve(process.env.WRAPPED_BIN);

test('the binary collects with workers and serves the app and the data', { skip: !BIN && 'set WRAPPED_BIN to a built binary' }, async () => {
  const home = mkdtempSync(join(tmpdir(), 'wrapped-bin-'));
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
  const p = spawn(BIN, ['phone'], { env });
  after(() => p.kill());
  let out = '';
  await new Promise((ok, fail) => {
    const t = setTimeout(() => fail(new Error(`no phone link in time:\n${out}`)), 60_000);
    const on = (d) => { out += d; if (out.includes('Only this link')) { clearTimeout(t); ok(); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
    p.on('exit', (c) => fail(new Error(`binary exited with ${c}:\n${out}`)));
  });
  assert.match(out, /transcripts: 50 files, 50 parsed/);
  assert.match(out, /Claude Code transcripts ✓/);
  assert.ok(existsSync(join(home, '.claude-wrapped', 'data', 'wrapped.json')));
  const data = await (await fetch(`http://127.0.0.1:${PORT}/data/wrapped.json`)).json();
  assert.equal(data.meta.sample, undefined);
  assert.ok(data.words.prompts >= 50);
  const page = await fetch(`http://127.0.0.1:${PORT}/app/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<html/);
});
