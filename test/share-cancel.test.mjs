// The share button opens the system share sheet. Closing the sheet without sharing still
// downloaded the PNG, so the card landed in Downloads although the user said no. Target state:
// a closed sheet does nothing, and a share the browser refuses (the tap timed out) still
// saves the card, as it does where sharing files is not supported. The card is drawn ahead of
// the tap, and a drawing that failed is tried again rather than kept.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { shareFile, prepareSummary } from '../app/js/ui/share.js';

let downloads, canvases = 0;
// a canvas without a 2D context, as a phone short of memory can give
globalThis.document = { createElement: (tag) => (tag === 'canvas' ? (canvases++, { getContext: () => null }) : { click: () => downloads++ }) };
const shareRejects = (name) => Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { canShare: () => true, share: () => Promise.reject(new DOMException('no', name)) },
});
const file = new File(['png'], 'claude-wrapped-2026.png', { type: 'image/png' });

beforeEach((t) => { downloads = 0; t.mock.timers.enable({ apis: ['setTimeout'] }); });

test('closing the share sheet does not download the card', async () => {
  shareRejects('AbortError');
  assert.equal(await shareFile(file, 'Claude Wrapped 2026'), 'cancelled');
  assert.equal(downloads, 0);
});

test('a share the browser refuses still saves the card', async () => {
  shareRejects('NotAllowedError');
  assert.equal(await shareFile(file, 'Claude Wrapped 2026'), 'downloaded');
  assert.equal(downloads, 1);
});

test('a card that failed to draw is drawn again on the next try', async () => {
  const data = { meta: { year: 2026 } };
  await assert.rejects(prepareSummary(data));
  await assert.rejects(prepareSummary(data));
  assert.equal(canvases, 2);
});
