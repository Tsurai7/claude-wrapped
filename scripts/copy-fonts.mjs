#!/usr/bin/env node
// npm run fonts (optional): the original look uses TT Travels Next (display),
// Evolventa (body) and Bitcrusher (card numbers). They are not free to redistribute,
// so the repo ships open fonts (Unbounded, Onest, Oswald) and this script plugs in
// your own copies if you have them: it searches FONTS_DIR (default ./fonts, then
// ~/assets/FONTS), copies what it finds to app/assets/fonts/local (git-ignored) and
// writes app/styles/local-fonts.css with only those faces.
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { say } from '../collector/lib/i18n.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DST = join(ROOT, 'app/assets/fonts/local');
const CSS = join(ROOT, 'app/styles/local-fonts.css');
const DIRS = [process.env.FONTS_DIR, join(ROOT, 'fonts'), join(homedir(), 'assets/FONTS')].filter(Boolean);

// [family, weight, style, file-name pattern]
const FACES = [
  ['Travels', 600, 'normal', /travels next.*demibold\.(ttf|otf)$/i],
  ['Travels', 700, 'normal', /travels next.*(?<!extra|semi|demi)bold\.(ttf|otf)$/i],
  ['Travels', 800, 'normal', /travels next.*extrabold\.(ttf|otf)$/i],
  ['Travels', 900, 'normal', /travels next.*black\.(ttf|otf)$/i],
  ['Travels', 900, 'italic', /travels next.*black italic\.(ttf|otf)$/i],
  ['Evolventa', 400, 'normal', /evolventa-regular\.(ttf|otf)$/i],
  ['Evolventa', 700, 'normal', /evolventa-bold\.(ttf|otf)$/i],
  ['Bitcrusher', 700, 'normal', /bitcrusher.*condensed.*\.(ttf|otf)$/i],
];

async function walk(dir, depth = 0, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = join(dir, e.name);
    if (e.isDirectory() && depth < 3) await walk(p, depth + 1, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

const files = (await Promise.all(DIRS.map((d) => walk(d)))).flat();
await mkdir(DST, { recursive: true });
let css = '/* Written by scripts/copy-fonts.mjs: only the faces found on this machine. */\n';
let found = 0;
for (const [family, weight, style, re] of FACES) {
  const src = files.find((f) => re.test(f.split(/[\\/]/).pop()) && !/outline/i.test(f));
  if (!src) continue;
  const name = `${family.toLowerCase()}-${weight}${style === 'italic' ? 'i' : ''}${extname(src).toLowerCase()}`;
  await copyFile(src, join(DST, name));
  const format = extname(src).toLowerCase() === '.otf' ? 'opentype' : 'truetype';
  css += `@font-face { font-family: '${family}'; font-weight: ${weight}; font-style: ${style}; font-display: block; src: url(../assets/fonts/local/${name}) format('${format}'); }\n`;
  found++;
}
await writeFile(CSS, css);
console.log(found
  ? say(`шрифты: подключено ${found} из ${FACES.length} → app/styles/local-fonts.css`, `fonts: plugged in ${found} of ${FACES.length} → app/styles/local-fonts.css`)
  : say(`своих шрифтов не нашлось (искал в ${DIRS.join(', ')}): используются открытые Unbounded, Onest, Oswald`, `no fonts of your own found (looked in ${DIRS.join(', ')}): the open Unbounded, Onest and Oswald are used`));
