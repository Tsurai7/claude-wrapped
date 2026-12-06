#!/usr/bin/env node
// Zero-dependency static server for the app. Serves the project root so the app
// (/app) can read /data/wrapped.json. Binds to 127.0.0.1 unless HOST says otherwise.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, extname, normalize, dirname, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { say } from '../collector/lib/i18n.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 5174);
// 127.0.0.1 by default. HOST=0.0.0.0 opens it to your Wi-Fi (to try it on a phone):
// anyone on that network could then load your wrapped.json.
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webp': 'image/webp',
};

http.createServer(async (req, res) => {
  // DNS rebinding: a web page that points its own domain at 127.0.0.1 must not read wrapped.json.
  const host = String(req.headers.host || '').replace(/:\d+$/, '');
  if (HOST !== '0.0.0.0' && !['127.0.0.1', 'localhost', '[::1]'].includes(host)) { res.writeHead(403); return res.end('forbidden'); }
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end('bad request'); }
  if (path === '/') { res.writeHead(302, { location: '/app/' }); return res.end(); }
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(ROOT, path));
  // only the app and data/wrapped*.json are served (never data/raw or caches)
  const dataFile = dirname(file) === join(ROOT, 'data') && /^wrapped(\.[\w-]+)?\.json$/.test(basename(file));
  if (!dataFile && !file.startsWith(join(ROOT, 'app') + sep)) { res.writeHead(404); return res.end('not found'); }
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).listen(PORT, HOST, () => {
  console.log(`Claude Wrapped → http://${HOST === '0.0.0.0' ? say('<ip-этого-компьютера>', '<this-computer-ip>') : HOST}:${PORT}/app/`);
  // npm start passes --open: the browser opens by itself, nobody has to copy a link
  if (process.argv.includes('--open')) {
    const url = `http://127.0.0.1:${PORT}/app/`;
    const [cmd, args] = { darwin: ['open', [url]], win32: ['cmd', ['/c', 'start', '', url]] }[process.platform] || ['xdg-open', [url]];
    execFile(cmd, args, () => {});
  }
});
