// A resumed session's transcript repeats the replies of the session it continues, and a
// subagent's file can repeat replies too. Tokens, tools, agents, MCP servers and file types were
// summed per file, so every repeated reply counted again: on one real machine 24% of all tokens
// came from such copies. Target state: each reply counts once across all files, wherever it repeats.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const home = mkdtempSync(join(tmpdir(), 'wrapped-resumed-'));
after(() => rmSync(home, { recursive: true, force: true }));
const dir = join(home, '.claude', 'projects', '-work-app');
mkdirSync(join(dir, 'b', 'subagents'), { recursive: true });
Object.assign(process.env, { HOME: home, USERPROFILE: home, WRAPPED_HOME: join(home, 'wrapped'), WRAPPED_NO_CONFIG: '1', WRAPPED_YEAR: '2026' });

const reply = (id, minute, block) => ({ type: 'assistant', uuid: `${id}-${minute}`, timestamp: `2026-03-01T10:${minute}:00.000Z`, cwd: '/work/app',
  message: { id, model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 100 }, content: [block] } });
const bash = { type: 'tool_use', name: 'Bash', input: { command: 'npm test' } };
const edit = { type: 'tool_use', name: 'Edit', input: { file_path: '/work/app/a.ts' } };
const agent = { type: 'tool_use', name: 'Agent', input: { subagent_type: 'Explore' } };
// one reply is written as one line per content block
const m1 = [reply('m1', '00', { type: 'text', text: 'running it' }), reply('m1', '00', bash)];
const m2 = reply('m2', '10', edit);
const m3 = reply('m3', '20', agent);
const write = (path, lines) => writeFileSync(join(dir, path), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
write('a.jsonl', m1);
write('b.jsonl', [...m1, m2, m3]); // resumed from a
write(join('b', 'subagents', 'agent-1.jsonl'), [m2]);

test('a reply repeated in other files counts once', async () => {
  const { collectTranscripts } = await import('../collector/sources/claude-code-transcripts.mjs');
  const all = await collectTranscripts({ fresh: true });
  const sum = (f) => all.reduce((acc, t) => { for (const [k, v] of Object.entries(t[f])) acc[k] = (acc[k] || 0) + (typeof v === 'number' ? v : v.out); return acc; }, {});
  assert.deepEqual(sum('tokens'), { 'claude-opus-5-5': 300 });
  assert.deepEqual(sum('tools'), { Bash: 1, Edit: 1, Agent: 1 });
  assert.deepEqual(sum('exts'), { ts: 1 });
  assert.deepEqual(sum('agents'), { Explore: 1 });
  assert.equal(all.find((t) => t.session === 'a').tokens['claude-opus-5-5'].in, 10);
});
