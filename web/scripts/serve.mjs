// Serves ./out the way a static host does: compressed, with a real 404 page.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '../out');
const port = Number(process.argv[2] ?? 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.json': 'application/json' };

http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  if (file.endsWith(path.sep)) file += 'index.html';
  const found = fs.existsSync(file) && fs.statSync(file).isFile();
  if (!found) file = path.join(root, '404.html');
  const ext = path.extname(file);
  const headers = { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': req.url.includes('/_next/static/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
  let body = fs.readFileSync(file);
  if (/html|js|css|svg|txt|json/.test(ext) && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
    body = zlib.gzipSync(body);
    headers['content-encoding'] = 'gzip';
  }
  res.writeHead(found ? 200 : 404, headers).end(body);
}).listen(port, () => console.log(`http://localhost:${port}`));
