// bun scripts/build-bin.mjs [target…]: standalone binaries in dist/, one per platform, with Bun
// built in (no Node, git or npm needed to run them). Without targets: this machine's platform.
// Targets: darwin-arm64 darwin-x64 linux-x64 linux-arm64 windows-x64, or "all".
// Only files tracked by git go in, so local personal data (data/wrapped.json, generated
// pictures, licensed fonts) never ends up in a binary.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ALL = ['darwin-arm64', 'darwin-x64', 'linux-x64', 'linux-arm64', 'windows-x64'];
const here = `${process.platform === 'win32' ? 'windows' : process.platform}-${process.arch}`;
const args = process.argv.slice(2);
const targets = args.includes('all') ? ALL : args.length ? args : [here];
for (const t of targets) if (!ALL.includes(t)) throw new Error(`unknown target ${t}; one of: ${ALL.join(' ')}`);

const ROOT = join(import.meta.dir, '..');
const STAGE = join(ROOT, 'dist', '.stage');
rmSync(STAGE, { recursive: true, force: true });
const tracked = execFileSync('git', ['ls-files', '-z', 'app', 'data/wrapped.sample.json', 'data/wrapped.sample-en.json'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
for (const f of tracked) {
  mkdirSync(dirname(join(STAGE, f)), { recursive: true });
  copyFileSync(join(ROOT, f), join(STAGE, f));
}

for (const t of targets) {
  const outfile = join(ROOT, 'dist', `claude-wrapped-${t}${t.startsWith('windows') ? '.exe' : ''}`);
  const r = await Bun.build({
    // the transcript worker is a second entry point, so new Worker() finds it inside the binary
    entrypoints: [join(ROOT, 'scripts/cli.mjs'), join(ROOT, 'collector/sources/transcript-worker.mjs')],
    compile: { target: `bun-${t}`, outfile, assets: [join(STAGE, 'app'), join(STAGE, 'data')], autoloadDotenv: false, autoloadBunfig: false },
  });
  if (!r.success) { console.error(r.logs.join('\n')); process.exit(1); }
  console.log(`✓ ${outfile}`);
}
rmSync(STAGE, { recursive: true, force: true });
