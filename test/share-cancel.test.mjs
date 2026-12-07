// The share button opens the system share sheet. Closing the sheet without sharing still
// downloaded the PNG, so the card landed in Downloads although the user said no. Target state:
// a closed sheet does nothing, and a share the browser refuses (the tap timed out) still
// saves the card, as it does where sharing files is not supported.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { shareFile } from '../app/js/ui/share.js';

let downloads;
globalThis.document = { createElement: () => ({ click: () => downloads++ }) };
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
