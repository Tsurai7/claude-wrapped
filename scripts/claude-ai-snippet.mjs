#!/usr/bin/env node
// npm run claude-ai: prepares the claude.ai export for the browser console.
// Paste the snippet into DevTools on https://claude.ai: it reads your account through
// the site's own API (read-only), aggregates it in the page and downloads
// claude-web.json. `npm run collect` then picks the file up from ~/Downloads.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { YEAR } from '../collector/lib/util.mjs';
import { say } from '../collector/lib/i18n.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = await readFile(join(ROOT, 'collector/browser/claude-ai-extract.js'), 'utf8');
const fn = src.replace(/const YEAR = '\d{4}';/, `const YEAR = '${YEAR}';`);

const snippet = `// Claude Wrapped: ${say('выгрузка claude.ai (только чтение, данные не уходят со страницы)', 'claude.ai export (read-only, the data does not leave the page)')}
(async () => {
  const extract = ${fn.trim()};
  console.log(${JSON.stringify(say(`Claude Wrapped: собираю беседы ${YEAR} года, это 10–60 секунд…`, `Claude Wrapped: collecting your ${YEAR} conversations, this takes 10–60 seconds…`))});
  const data = await extract();
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'claude-web.json' });
  document.body.append(a); a.click(); a.remove();
  console.log(${JSON.stringify(say('Готово: claude-web.json скачан (', 'Done: claude-web.json downloaded ('))} + data.year.conversations + ${JSON.stringify(say(' бесед). Запусти npm run collect.', ' conversations). Now run npm run collect.'))});
})();
`;

await mkdir(join(ROOT, '.tmp'), { recursive: true });
const out = join(ROOT, '.tmp', 'claude-ai-console.js');
await writeFile(out, snippet);

let copied = false;
// On Windows clip.exe reads its input in the console code page (866 or 1251) and garbles
// Cyrillic, so PowerShell copies the UTF-8 file instead.
const copiers = process.platform === 'win32'
  ? [['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Set-Clipboard -Value (Get-Content -Raw -Encoding UTF8 -LiteralPath '${out.replace(/'/g, "''")}')`], null]]
  : [['pbcopy', [], snippet], ['wl-copy', [], snippet], ['xclip', ['-selection', 'clipboard'], snippet]];
for (const [cmd, args, input] of copiers) {
  try { execFileSync(cmd, args, { input: input ?? '', stdio: ['pipe', 'ignore', 'ignore'] }); copied = true; break; } catch {}
}

console.log(say(`
Выгрузка claude.ai (${YEAR}):
  1. Открой https://claude.ai в браузере, где ты залогинен.
  2. Открой консоль: Cmd+Option+J (Mac) или Ctrl+Shift+J (Windows/Linux).
  3. ${copied ? 'Сниппет уже в буфере обмена: вставь его' : `Вставь содержимое файла ${out}`} и нажми Enter.
     Chrome может попросить сначала набрать «allow pasting»: набери и вставь ещё раз.
  4. Скачается claude-web.json. Перекладывать его не нужно: npm run collect сам найдёт
     его в «Загрузках» и перенесёт в data/raw/.
Файл сниппета: ${out}`, `
claude.ai export (${YEAR}):
  1. Open https://claude.ai in the browser where you are logged in.
  2. Open the console: Cmd+Option+J (Mac) or Ctrl+Shift+J (Windows/Linux).
  3. ${copied ? 'The snippet is already in your clipboard: paste it' : `Paste the contents of ${out}`} and press Enter.
     Chrome may ask you to type "allow pasting" first: type it and paste again.
  4. claude-web.json downloads. Leave it where it is: npm run collect finds it in
     Downloads and moves it to data/raw/.
Snippet file: ${out}`));
