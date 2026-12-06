#!/usr/bin/env node
// npm run shots: opens the app in headless Chrome at phone size, plays every story to
// its end, saves a screenshot of each to .shots/ (git-ignored) with a gallery
// (.shots/index.html), and checks the layout and the console on the way.
// No dependencies: Chrome DevTools Protocol over Node's built-in WebSocket (Node ≥ 22).
//
//   npm run shots                          your data (data/wrapped.json), else the demo
//   npm run shots -- --data sample         the demo; also: light, code-only (npm run sample)
//   npm run shots -- --data sample-en      the English demo; also: light-en, code-only-en (npm run sample -- --lang en)
//   npm run shots -- --lang en             interface language (?lang=en|ru); default: the language of the data
//   npm run shots -- --only pack,summary   some stories only
//   npm run shots -- --size 375x667        another phone (default 390x844, iPhone 14)
//   npm run shots -- --fast                shorter waits (layout check, not final frames)
//   npm run shots -- --out preview         another folder
// Chrome: set CHROME_PATH if it is not found. Exit code 1 if the page threw errors.
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm, readdir, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { tmpdir, platform } from 'node:os';
import { fileURLToPath } from 'node:url';
import { say } from '../collector/lib/i18n.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
const DATA = opt('data', null);
const LANG = opt('lang', null);
const ONLY = opt('only', '').split(',').filter(Boolean);
const [W, H] = opt('size', '390x844').split('x').map(Number);
const FAST = argv.includes('--fast');
const OUT_NAME = opt('out', '.shots');
// OUT is wiped before every run: only .shots* folders, and the committed preview/ only from the demos
if (!/^(\.shots[\w-]*|preview(\/en)?)$/.test(OUT_NAME) || (OUT_NAME.startsWith('preview') && !/^sample/.test(DATA || ''))) {
  console.error(say(`--out: только .shots, .shots-<имя> или preview (с --data sample…), не «${OUT_NAME}»`, `--out: only .shots, .shots-<name> or preview (with --data sample…), not "${OUT_NAME}"`));
  process.exit(1);
}
const OUT = join(ROOT, OUT_NAME);
const PORT = 5200 + Math.floor(Math.random() * 600);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (typeof WebSocket === 'undefined') { console.error(say('Нужен Node 22 или новее (встроенный WebSocket).', 'Node 22 or newer is needed (built-in WebSocket).')); process.exit(1); }

async function findChrome() {
  const c = [process.env.CHROME_PATH];
  if (platform() === 'darwin') {
    for (const app of ['Google Chrome', 'Google Chrome Canary', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Arc']) c.push(`/Applications/${app}.app/Contents/MacOS/${app}`);
  } else if (platform() === 'win32') {
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      c.push(join(base, 'Google/Chrome/Application/chrome.exe'), join(base, 'Microsoft/Edge/Application/msedge.exe'), join(base, 'Chromium/Application/chrome.exe'));
    }
  } else {
    for (const b of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) for (const d of ['/usr/bin', '/usr/local/bin', '/snap/bin']) c.push(join(d, b));
  }
  for (const p of c.filter(Boolean)) { try { await access(p); return p; } catch {} }
  return null;
}

// ---- minimal CDP client ---------------------------------------------------------
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const handlers = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    } else if (m.method) handlers.forEach((h) => h(m));
  });
  const ready = new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  return {
    ready,
    send: (method, params = {}, sessionId) => new Promise((res, rej) => {
      const i = ++id;
      pending.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
    }),
    on: (h) => handlers.push(h),
    close: () => ws.close(),
  };
}

// Layout audit of the visible story (from the accessibility pass): text under 12 px,
// faint text, text outside the screen, under the top bar or under the "Next" button.
const MSG = {
  small: say('мелкий текст ', 'small text '), faint: say('бледный текст a=', 'faint text a='), bar: say('под верхней панелью', 'under the top bar'),
  next: say('под кнопкой «Дальше»', 'under the “Next” button'), vert: say('за краем по вертикали', 'off screen vertically'),
  horiz: say('за краем по горизонтали', 'off screen horizontally'), open: say(' «', ' “'), close: say('»', '”'),
};
const AUDIT = `(() => {
  const MSG = ${JSON.stringify(MSG)};
  const quoted = (t) => MSG.open + t + MSG.close;
  const app = document.querySelector('.app');
  const story = [...document.querySelectorAll('.story')].at(-1);
  if (!story) return ['no story'];
  const skip = '.marquee-row, .coins, .artifact-wall, .deck, .pack-wrap, .sparks, .card, .goo, .wall, .party-covers';
  const alphaOf = (el) => { let a = 1; for (let e = el; e && e !== app; e = e.parentElement) a *= parseFloat(getComputedStyle(e).opacity); return a; };
  const sr = story.getBoundingClientRect();
  const issues = [];
  const bar = document.querySelector('.bar-center');
  const barBottom = bar && app.dataset.chrome !== 'none' ? bar.getBoundingClientRect().bottom + 6 : 0;
  const next = document.querySelector('.next.show');
  const nr = next ? next.getBoundingClientRect() : null;
  for (const el of story.querySelectorAll('*')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || el.closest(skip)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const fs = parseFloat(cs.fontSize);
    const m = cs.color.match(/[\\d.]+/g).map(Number);
    const a = (m[3] ?? 1) * alphaOf(el);
    const txt = el.textContent.trim().slice(0, 30);
    if (a < 0.05) continue;
    if (fs < 11.5) issues.push(MSG.small + fs.toFixed(1) + 'px' + quoted(txt));
    if (a < 0.6) issues.push(MSG.faint + a.toFixed(2) + quoted(txt));
    if (r.top < barBottom && r.bottom > sr.top + 4) issues.push(MSG.bar + quoted(txt));
    if (nr && r.left < nr.right && r.right > nr.left && r.top < nr.bottom && r.bottom > nr.top - 12) issues.push(MSG.next + quoted(txt));
    if (r.top < sr.top - 1 || r.bottom > sr.bottom + 1) issues.push(MSG.vert + quoted(txt));
    if (r.left < sr.left - 1 || r.right > sr.right + 1) issues.push(MSG.horiz + quoted(txt));
  }
  return [...new Set(issues)];
})()`;

// ---- run --------------------------------------------------------------------------
const chromePath = await findChrome();
if (!chromePath) { console.error(say('Chrome не найден. Укажи путь: CHROME_PATH=/path/to/chrome npm run shots', 'Chrome was not found. Set the path: CHROME_PATH=/path/to/chrome npm run shots')); process.exit(1); }

const server = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'ignore' });
const profile = await mkdtemp(join(tmpdir(), 'wrapped-chrome-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

const cleanup = async () => { chrome.kill(); server.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {}); };
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, async () => { await cleanup(); process.exit(130); });

try {
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    const t = setTimeout(() => rej(new Error(say('Chrome не ответил за 20 с', 'Chrome did not answer in 20 s'))), 20000);
    chrome.stderr.on('data', (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); res(m[1]); }
    });
  });
  const c = cdp(wsUrl);
  await c.ready;
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => c.send(m, p, s);

  const errors = [];
  c.on((m) => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    // optional project pictures are probed at boot (app/js/assets.js): their 404 is expected
    if (m.method === 'Log.entryAdded' && /\/assets\/img\/generated\//.test(m.params.entry.url || '')) return;
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`.trim());
  });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const eval_ = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  // ?data=sample, not ?sample: ?sample picks the demo by language, this run must not depend on the browser's
  const params = [DATA && `data=${DATA}`, LANG && `lang=${LANG}`].filter(Boolean);
  const query = params.length ? `?${params.join('&')}` : '';
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/app/${query}` });
  for (let i = 0; i < 100; i++) {
    if (await eval_(`!!window.wrapped || !!document.querySelector('.fatal')`).catch(() => false)) break;
    await sleep(200);
  }
  const fatal = await eval_(`document.querySelector('.fatal')?.textContent || ''`);
  if (fatal) throw new Error(say(`приложение не запустилось: ${fatal}`, `the app did not start: ${fatal}`));
  const info = await eval_(`({ sample: !!document.querySelector('.sample-badge'), lang: document.documentElement.lang, stories: wrapped.stories.map((s) => ({ id: s.id, duration: s.duration || 6000, autoNext: !!s.autoNext })) })`);
  const stories = info.stories.filter((st) => !ONLY.length || ONLY.includes(st.id));

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const report = [];
  const t0 = Date.now();
  for (const [i, st] of stories.entries()) {
    const n = String(info.stories.findIndex((x) => x.id === st.id) + 1).padStart(2, '0');
    await eval_(`wrapped.goTo(${JSON.stringify(st.id)})`);
    // the end of the story; autoNext stories hand over to the next one at their end
    const wait = FAST ? 3500 : Math.min(st.duration, 19000) - (st.autoNext ? 900 : 250);
    await sleep(Math.max(2200, wait));
    // let running entrance animations finish so the audit measures final opacity
    await eval_(`Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity && a.playState === 'running').map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))])`);
    const issues = await eval_(AUDIT);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    const file = `${n}-${st.id}.jpeg`;
    await writeFile(join(OUT, file), Buffer.from(data, 'base64'));
    report.push({ n, id: st.id, file, issues });
    process.stdout.write(`${n} ${st.id}${issues.length ? `  ⚠ ${issues.length}` : ''}\n`);
    if (i === stories.length - 1) break;
  }

  // the gallery is in the language of the screens
  const en = info.lang === 'en';
  const html = `<!DOCTYPE html><html lang="${en ? 'en' : 'ru'}"><head><meta charset="utf-8"><title>Claude Wrapped: ${en ? 'screens' : 'экраны'}</title>
<style>body{margin:0;padding:24px;background:#1b1b1b;color:#eee;font:14px system-ui,sans-serif}h1{font-size:18px;font-weight:600}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:20px}figure{margin:0}img{width:100%;border-radius:10px;display:block}
figcaption{margin-top:6px;color:#aaa}.w{color:#ffb36b;font-size:12px;margin-top:4px}</style></head><body>
<h1>${stories.length} ${en ? 'screens' : 'экранов'}, ${W}×${H}${info.sample ? (en ? ', demo data' : ', демо-данные') : ''}</h1><div class="g">
${report.map((r) => `<figure><a href="${r.file}"><img src="${r.file}" loading="lazy" alt=""></a><figcaption>${r.n} · #${r.id}</figcaption>${r.issues.map((x) => `<div class="w">⚠ ${x.replace(/</g, '&lt;')}</div>`).join('')}</figure>`).join('\n')}
</div></body></html>`;
  await writeFile(join(OUT, 'index.html'), html);
  const uniqueErrors = [...new Set(errors)];
  await writeFile(join(OUT, 'report.json'), JSON.stringify({ size: `${W}x${H}`, data: DATA || 'own', errors: uniqueErrors, stories: report }, null, 1));

  const flagged = report.filter((r) => r.issues.length);
  console.log(say(`\n${report.length} экранов за ${Math.round((Date.now() - t0) / 1000)} с → ${join(OUT, 'index.html')}`, `\n${report.length} screens in ${Math.round((Date.now() - t0) / 1000)} s → ${join(OUT, 'index.html')}`));
  for (const r of flagged) console.log(`⚠ #${r.id}: ${r.issues.join('; ')}`);
  if (uniqueErrors.length) console.log(`${say('✗ ошибки в консоли', '✗ console errors')} (${uniqueErrors.length}):\n  ${uniqueErrors.join('\n  ')}`);
  else console.log(say('✓ ошибок в консоли нет', '✓ no console errors'));
  await cleanup();
  process.exit(uniqueErrors.length ? 1 : 0);
} catch (e) {
  console.error(`✗ ${e.message}`);
  await cleanup();
  process.exit(1);
}
