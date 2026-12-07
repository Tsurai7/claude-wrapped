#!/usr/bin/env node
// Zero-dependency static server for the app. Serves the project root so the app
// (/app) can read /data/wrapped.json. Binds to 127.0.0.1 unless HOST says otherwise.
import http from 'node:http';
import { stat, realpath, readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { say } from '../collector/lib/i18n.mjs';
import { qrTerminal } from './qr.mjs';

// set by scripts/cli.mjs in the binary: WRAPPED_APP = built-in app and demos, WRAPPED_HOME = own data
const ROOT = process.env.WRAPPED_APP || join(dirname(fileURLToPath(import.meta.url)), '..');
// realpath, to match the per-file realpath check under a symlinked home
const OWN = await realpath(join(process.env.WRAPPED_HOME || ROOT, 'data')).catch(() => join(process.env.WRAPPED_HOME || ROOT, 'data'));
const DEMOS = join(ROOT, 'data');
const PHONE_CMD = process.env.WRAPPED_APP ? 'claude-wrapped phone' : 'npm run phone';
const PORT = Number(process.env.PORT || 5174);
// --phone (npm run phone): open to the Wi-Fi, but only for devices that opened the secret link
// printed below. A new secret every run, so Ctrl+C ends access. This computer gets in via 127.0.0.1.
const PHONE = process.argv.includes('--phone');
const KEY = randomBytes(18).toString('base64url');
const KEY_BYTES = Buffer.from(KEY);
const COOKIE = 'wrapped_key';
// 127.0.0.1 by default. HOST=0.0.0.0 without --phone opens it to the whole Wi-Fi:
// anyone on that network could then load your wrapped.json.
const HOST = PHONE ? '0.0.0.0' : process.env.HOST || '127.0.0.1';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webp': 'image/webp',
};
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; "
  + "connect-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const SECURITY = { 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' };
const APP = join(ROOT, 'app') + sep;
// only the app and data/wrapped*.json are served (never data/raw or caches)
const servable = (file) => file.startsWith(APP) || ([OWN, DEMOS].includes(dirname(file)) && /^wrapped(\.[\w-]+)?\.json$/.test(basename(file)));
// byte lengths: a non-ASCII value of the right character length would make timingSafeEqual throw
const isKey = (v) => { const b = Buffer.from(String(v ?? '')); return b.length === KEY_BYTES.length && timingSafeEqual(b, KEY_BYTES); };
const loopback = (addr) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(addr);
const cookie = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

http.createServer(async (req, res) => {
  // DNS rebinding: a web page that points its own domain at this server must not read
  // wrapped.json. That takes a domain name, so only localhost and bare IPs (a phone on the
  // Wi-Fi opens the computer's IP) are let in, whatever HOST is.
  let name = '';
  try { name = new URL(`http://${req.headers.host}`).hostname; } catch {}
  if (!(name === 'localhost' || /^\d+(\.\d+){3}$/.test(name) || name.startsWith('['))) { res.writeHead(403); return res.end('forbidden'); }
  let url, path;
  try { url = new URL(req.url, 'http://x'); path = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end('bad request'); }
  if (PHONE && !loopback(req.socket.remoteAddress) && !isKey(cookie(req))) {
    if (!isKey(url.searchParams.get('k'))) { res.writeHead(403); return res.end('forbidden'); }
    // swap the link's key for a cookie and drop it from the address bar
    url.searchParams.delete('k');
    // one leading slash: `//host` would send the browser to another site; Lax so a link opened from another app still works
    res.writeHead(302, { location: url.pathname.replace(/^\/+/, '/') + url.search, 'set-cookie': `${COOKIE}=${KEY}; HttpOnly; SameSite=Lax; Path=/` });
    return res.end();
  }
  if (path === '/') { res.writeHead(302, { location: '/app/' }); return res.end(); }
  if (path.endsWith('/')) path += 'index.html';
  let file = normalize(join(ROOT, path));
  if (dirname(file) === DEMOS && OWN !== DEMOS && (await stat(join(OWN, basename(file))).catch(() => null))) file = join(OWN, basename(file));
  if (!servable(file)) { res.writeHead(404); return res.end('not found'); }
  try {
    const s = await stat(file);
    // a symlink inside app/ must not lead to data/raw; realpath fails on files inside the binary
    const builtIn = process.env.WRAPPED_APP && file.startsWith(join(ROOT, sep));
    if (!s.isFile() || (!builtIn && !servable(await realpath(file)))) throw new Error();
    const body = await readFile(file); // files inside the binary can't be streamed
    // a reload asks "changed?" and gets a 304 instead of every file again (a phone on Wi-Fi);
    // from the content, as files inside the binary have no real modification time
    const etag = `"${createHash('sha1').update(body).digest('base64url')}"`;
    const headers = { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', etag, ...SECURITY };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    res.writeHead(200, headers);
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).on('error', (e) => {
  console.error(e.code === 'EADDRINUSE'
    ? say(`Порт ${PORT} занят: останови другой сервер (Ctrl+C) или выбери порт: PORT=5180`, `Port ${PORT} is busy: stop the other server (Ctrl+C) or pick a port: PORT=5180`)
    : e.message);
  process.exit(1);
}).listen(PORT, HOST, () => {
  if (PHONE) return phoneHelp();
  console.log(`Claude Wrapped → http://${HOST === '0.0.0.0' ? say('<ip-этого-компьютера>', '<this-computer-ip>') : HOST}:${PORT}/app/`);
  if (HOST === '127.0.0.1') console.log(say(`На телефоне: ${PHONE_CMD} (телефон в той же Wi-Fi сети)`, `On your phone: ${PHONE_CMD} (the phone on the same Wi-Fi)`));
  // npm start passes --open: the browser opens by itself, nobody has to copy a link
  if (process.argv.includes('--open')) {
    const host = ['0.0.0.0', '::'].includes(HOST) ? '127.0.0.1' : HOST.includes(':') ? `[${HOST}]` : HOST;
    const url = `http://${host}:${PORT}/app/`;
    const [cmd, args] = { darwin: ['open', [url]], win32: ['cmd', ['/c', 'start', '', url]] }[process.platform] || ['xdg-open', [url]];
    execFile(cmd, args, () => {});
  }
});

function phoneHelp() {
  // Wi-Fi/Ethernet first (en*, eth*, wl*), so the QR code, which carries the first link, skips VPN and bridge addresses
  const ips = Object.entries(networkInterfaces())
    .sort(([a], [b]) => /^(en|eth|wl)/.test(b) - /^(en|eth|wl)/.test(a))
    .flatMap(([, list]) => list.filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address));
  if (!ips.length) return console.log(say('Нет подключения к сети: телефону не к чему подключиться.', 'No network connection: there is nothing for the phone to connect to.'));
  const links = ips.map((ip) => `http://${ip}:${PORT}/app/?k=${KEY}`);
  console.log(say('Наведи камеру iPhone на код или открой ссылку на телефоне (та же Wi-Fi сеть):', 'Point the iPhone camera at the code, or open the link on the phone (same Wi-Fi):'));
  console.log(`\n${qrTerminal(links[0])}\n`);
  for (const l of links) console.log(`  ${l}`);
  console.log(say(
    '\nОткроется только по этой ссылке, другие устройства получат отказ. Ctrl+C закрывает доступ; новый запуск даст новую ссылку.',
    '\nOnly this link gets in; other devices are refused. Ctrl+C ends access; the next run makes a new link.',
  ));
}
