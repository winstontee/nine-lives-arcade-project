// Local copy of the live site: static files plus the leaderboard on a throwaway store. Usage: node dev/server.mjs [port]
import http from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import { BlobsServer } from '@netlify/blobs/server';
const port = Number(process.argv[2] || 8100), root = path.resolve(import.meta.dirname, '../site'), token = 'local', siteID = 'local';
const store = await fs.mkdtemp(path.join(os.tmpdir(), 'arcade-blobs-')), blobs = new BlobsServer({ directory: store, token }), { port: bp } = await blobs.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${bp}`, uncachedEdgeURL: `http://localhost:${bp}`, url: `http://localhost:${bp}`, token, siteID })).toString('base64');
const { default: scores } = await import('../netlify/functions/scores.mjs');
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml' };
// The "/*" headers from netlify.toml, so security rules that would break a game break it here first.
const toml = await fs.readFile(path.resolve(import.meta.dirname, '../netlify.toml'), 'utf8');
const site = Object.fromEntries([...(toml.split('for = "/*"')[1] || '').split('[[')[0].matchAll(/^\s*([\w-]+) = "(.*)"$/gm)].map(m => [m[1], m[2]]));
http.createServer(async (q, s) => {
  for (const [k, v] of Object.entries(site)) s.setHeader(k, v);
  const u = new URL(q.url, `http://localhost:${port}`);
  try {
    if (u.pathname === '/api/scores' || u.pathname === '/api/board') {
      const chunks = []; for await (const c of q) chunks.push(c);
      const r = await scores(new Request(u, { method: q.method, headers: { 'content-type': 'application/json' }, body: q.method === 'GET' || q.method === 'HEAD' ? undefined : Buffer.concat(chunks) }), { ip: q.headers['x-test-ip'] || '127.0.0.1' });
      s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text());
    }
    let f = path.join(root, decodeURIComponent(u.pathname)); if (!f.startsWith(root)) throw 0;
    if ((await fs.stat(f)).isDirectory()) { if (!u.pathname.endsWith('/')) { s.writeHead(301, { location: u.pathname + '/' + u.search }); return s.end(); } f = path.join(f, 'index.html'); }
    const b = await fs.readFile(f); s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); s.end(b);
  } catch (e) { const b = await fs.readFile(path.join(root, '404.html')).catch(() => 'Not found'); s.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); s.end(b); }
}).listen(port, () => console.log('http://localhost:' + port));
