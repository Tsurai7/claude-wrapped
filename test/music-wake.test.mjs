// The soundtrack starts only from the home screen. After a reload the player resumes the story
// in the address (#id) and skips home, so there was no sound for the rest of the Wrapped, and
// the sound button only flipped its icon. iOS also pauses the audio on a lock screen or a call,
// and nothing resumed it. Target state: a gesture starts the music when nothing plays yet, the
// sound button turns it on, and coming back to the page, touching it or turning the sound back
// on resumes paused audio. The music also kept playing in a hidden tab: there it pauses, and it
// resumes on return.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Web Audio stand-in: every node accepts any call; the context records resume().
const node = () => new Proxy(function () {}, { get: (t, k) => (k in t ? t[k] : (t[k] = node())), apply: () => node() });
let made;
class FakeAudioContext {
  state = 'suspended'; currentTime = 0; sampleRate = 8; resumes = 0;
  constructor() {
    made.push(this);
    return new Proxy(this, { get: (t, k) => (k in t ? t[k] : node()) });
  }
  resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
}
globalThis.window = { AudioContext: FakeAudioContext };
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
const { createMusic } = await import('../app/js/core/music.js');
const { wakeOnGesture } = await import('../app/js/core/player.js');

beforeEach((t) => { made = []; t.mock.timers.enable({ apis: ['setInterval'] }); });

test('a touch or key after a reload starts the music, but not the sound button or M', () => {
  const page = new EventTarget();
  wakeOnGesture(createMusic(), page);
  const on = (type, extra = {}) => {
    const e = new Event(type);
    for (const [k, value] of Object.entries(extra)) Object.defineProperty(e, k, { value });
    page.dispatchEvent(e);
  };
  on('keydown', { key: 'm' });
  on('pointerup', { target: { closest: (s) => s === '.mute' } });
  assert.equal(made.length, 0);
  on('pointerup');
  assert.equal(made.length, 1);
  assert.equal(made[0].state, 'running');
});

test('the sound button turns the music on when nothing plays yet', () => {
  const music = createMusic();
  assert.equal(music.toggleMute(), false);
  assert.equal(made[0]?.state, 'running');
});

test('paused audio resumes on return to the page and on the next touch', () => {
  const music = createMusic();
  music.wake();
  made[0].state = 'interrupted';
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made[0].state, 'running');
  made[0].state = 'suspended';
  music.wake();
  assert.deepEqual([made.length, made[0].state, made[0].resumes], [1, 'running', 3]);
});

test('turning the sound back on resumes audio iOS paused', () => {
  const music = createMusic();
  music.wake();
  made[0].state = 'interrupted';
  music.toggleMute();
  assert.equal(music.toggleMute(), false);
  assert.equal(made[0].state, 'running');
});

test('a hidden tab pauses the music until the page is back', () => {
  createMusic().wake();
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made[0].state, 'suspended');
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made[0].state, 'running');
});
