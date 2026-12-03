// Planner API + static file server. No framework, no native dependencies.
//
//   GET  /api/health
//   GET  /api/state                 -> { rev, state }
//   PUT  /api/state  { rev, state } -> { rev }   (409 + current copy if the stored one is newer)
//   GET  /api/:collection           -> filtered list (areaId, projectId, goalId, status, date, from, to…)
//   GET  /api/:collection/:id       -> one item
//
// In production it also serves the built front-end from ../dist.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, readState, writeState, listCollection, getItem, COLLECTIONS } from './db.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const DB_FILE = process.env.PLANNER_DB || path.join(root, '..', 'data', 'planner.db');
const DIST = path.join(root, '..'); // the build is written to the repository root (see vite.config.js)
const MAX_BODY = 20 * 1024 * 1024;

const db = openDb(DB_FILE);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}

async function handleApi(req, res, url) {
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'health') return send(res, 200, { ok: true });
  if (parts[0] === 'state') {
    if (req.method === 'GET') return send(res, 200, readState(db));
    if (req.method === 'PUT') {
      const body = await readBody(req);
      const current = readState(db);
      const rev = Number(body.rev) || Date.now();
      if (current.state && current.rev > rev) return send(res, 409, current);
      writeState(db, body.state, rev);
      return send(res, 200, { rev });
    }
    return send(res, 405, { error: 'Method not allowed' });
  }
  if (COLLECTIONS[parts[0]] && req.method === 'GET') {
    if (parts[1]) {
      const item = getItem(db, parts[0], decodeURIComponent(parts[1]));
      return item ? send(res, 200, item) : send(res, 404, { error: 'Not found' });
    }
    return send(res, 200, listCollection(db, parts[0], Object.fromEntries(url.searchParams)));
  }
  return send(res, 404, { error: 'Not found' });
}

function serveStatic(req, res, url) {
  let file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  const rel = path.relative(DIST, file);
  // Only the built front-end is public: index.html, favicon and assets/.
  const allowed = rel === 'favicon.svg' || rel === 'index.html' || (rel.startsWith('assets' + path.sep) && !rel.includes('..'));
  if (!allowed || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Run "npm run build" first, or use "npm run dev".'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api')) return await handleApi(req, res, url);
    serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    send(res, e.status || 500, { error: e.message || 'Server error' });
  }
});

server.listen(PORT, () => console.log(`Planner API on http://localhost:${PORT}  (database: ${DB_FILE})`));
