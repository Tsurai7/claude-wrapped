// The "age by your prompts" is worked out from Claude Code prompts. Someone who used only
// claude.ai has none, yet both age screens were shown with the formula's starting value
// ("Age by your prompts: 34"). Target state: without Claude Code prompts both age screens
// are left out, and with prompts they stay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storyList } from '../app/js/stories/index.js';

const sample = JSON.parse(readFileSync(new URL('../data/wrapped.sample-en.json', import.meta.url), 'utf8'));
const ageScreens = (data) => storyList(data).map((s) => s.id).filter((id) => id.startsWith('age'));

test('the age screens need Claude Code prompts', () => {
  assert.deepEqual(ageScreens(sample), ['age-intro', 'age']);
  assert.deepEqual(ageScreens({ ...sample, words: { ...sample.words, prompts: 0 } }), []);
});
