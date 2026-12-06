#!/usr/bin/env node
// Entry of the standalone binary (scripts/build-bin.mjs): `claude-wrapped` collects the data and
// opens the browser, `claude-wrapped phone` collects it and prints the phone link and QR code.
// A binary has no project folder to write to, so the data and wrapped.config.json live in
// ~/.claude-wrapped (owner-only, like data/ in the project folder).
import { homedir } from 'node:os';
import { join } from 'node:path';
import pkg from '../package.json' with { type: 'json' };

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === '--version' || cmd === '-v') { console.log(pkg.version); process.exit(0); }
if ((cmd && cmd !== 'phone') || rest.length) {
  console.log(`Claude Wrapped ${pkg.version}

  claude-wrapped          collect your data and open it in the browser
  claude-wrapped phone    the same, plus a QR code for your phone on the same Wi-Fi
  claude-wrapped --version

Data and settings: ~/.claude-wrapped (wrapped.config.json there, see the README).`);
  process.exit(cmd === '--help' || cmd === '-h' ? 0 : 1);
}

process.env.WRAPPED_HOME ||= join(homedir(), '.claude-wrapped');
// Bun only: the built-in copy of app/ and the demos (import.meta.dir is undefined in Node)
if (import.meta.dir) process.env.WRAPPED_APP ||= import.meta.dir;
// Collect, then serve in the same process. The collector lowers this process's priority while
// it parses (it can't be raised back), which a local static server doesn't notice.
await import('../collector/index.mjs');
process.argv.splice(2, Infinity, cmd === 'phone' ? '--phone' : '--open');
await import('./serve.mjs');
