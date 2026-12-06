#!/usr/bin/env node
// Standalone binary entry (scripts/build-bin.mjs).
import { homedir } from 'node:os';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import pkg from '../package.json' with { type: 'json' };

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === '--version' || cmd === '-v') { console.log(pkg.version); process.exit(0); }
if ((cmd && cmd !== 'phone') || rest.length) {
  console.log(`Claude Wrapped ${pkg.version}

  claude-wrapped          collect your data and open it in the browser
  claude-wrapped phone    the same, plus a QR code for your phone on the same Wi-Fi
  claude-wrapped --version

Data and settings: ~/.claude-wrapped (wrapped.config.json; a claude.ai export goes in data/raw/claude-web.json).`);
  process.exit(cmd === '--help' || cmd === '-h' ? 0 : 1);
}

process.env.WRAPPED_HOME ||= join(homedir(), '.claude-wrapped');
// compiled only: plain `bun scripts/cli.mjs` has no app/ next to it
if (import.meta.dir && existsSync(join(import.meta.dir, 'app'))) process.env.WRAPPED_APP ||= import.meta.dir;
// the collector's lowered priority stays for the server too; fine for a local static server
await import('../collector/index.mjs');
process.argv.splice(2, Infinity, cmd === 'phone' ? '--phone' : '--open');
await import('./serve.mjs');
