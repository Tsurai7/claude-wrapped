// The twin city's clocks. In a half-hour time zone (India +5:30, Iran, Newfoundland) the
// twin's peak hour is fractional, and the screen showed "13.5:00" and "8.5 часов"; a 21 or 22
// hour difference read "21 часов". Target state: the twin's clock is a real time of day and
// the difference has the right number format and word form in both languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { twinTimes } from '../app/js/stories/twin.js';
import { setLang, tr } from '../app/js/i18n/index.js';

const NBSP = '\u00a0';
// Kolkata (+5.5), busiest at 22:12; the twin city is UTC−3, where it is 13:42
const india = { twin: { yourPeak: 22, twinPeak: 13.5 }, persona: { peakTime: '22:12' } };

test('a half-hour zone gives the twin a real time and an 8.5 hour difference', () => {
  setLang('ru');
  const t = twinTimes(india);
  assert.deepEqual([t.mine, t.theirs, tr('twin.hours', { n: t.hours })], ['22:12', '13:42', '8,5 часа']);
  setLang('en');
  const e = twinTimes(india);
  assert.deepEqual([e.theirs, tr('twin.hours', { n: e.hours })], [`1:42${NBSP}PM`, '8.5 hours']);
});

test('a peak earlier in the day than the twin\'s wraps around midnight', () => {
  setLang('ru');
  const t = twinTimes({ twin: { yourPeak: 2, twinPeak: 20 }, persona: { peakTime: '02:30' } });
  assert.deepEqual([t.theirs, tr('twin.hours', { n: t.hours })], ['20:30', '6 часов']);
});

test('whole-hour differences take the Russian word form of the number', () => {
  setLang('ru');
  assert.deepEqual([1, 4, 11, 21, 22].map((n) => tr('twin.hours', { n })), ['1 час', '4 часа', '11 часов', '21 час', '22 часа']);
});
