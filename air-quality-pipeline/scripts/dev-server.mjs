// Local preview of the dashboard. No AWS account needed.
//
//   node scripts/dev-server.mjs           # serves web/ with web/dev-fixtures/dashboard.json
//   node scripts/dev-server.mjs --live    # builds dashboard.json from the real Open-Meteo API
//
// Sends the same Content-Security-Policy as CloudFront so CSP problems show up locally.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { run } from '../src/ingest/app.mjs';

const { values } = parseArgs({
  options: { live: { type: 'boolean', default: false }, port: { type: 'string', default: '5173' } },
});

const WEB_DIR = fileURLToPath(new URL('../web/', import.meta.url));
const FIXTURE = join(WEB_DIR, 'dev-fixtures', 'dashboard.json');
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

async function buildLiveDashboard() {
  const objects = new Map();
  const storage = {
    async put({ key, body }) {
      objects.set(key, body);
    },
    async getText() {
      return null;
    },
  };
  await run(
    { mode: 'hourly' },
    {
      config: { dataBucket: 'local', webBucket: 'local', dashboardKey: 'data/dashboard.json' },
      storage,
      now: () => new Date(),
      fetchImpl: fetch,
      log: () => {},
      emit: () => {},
    },
  );
  return objects.get('data/dashboard.json');
}

let liveCache = null;
let refresh = null;
async function dashboardJson() {
  if (!values.live) return readFile(FIXTURE, 'utf8');
  if (!liveCache || Date.now() - liveCache.at > 10 * 60_000) {
    refresh ??= buildLiveDashboard()
      .then((body) => { liveCache = { at: Date.now(), body }; })
      .finally(() => { refresh = null; });
    await refresh;
  }
  return liveCache.body;
}

const server = createServer(async (req, res) => {
  const headers = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/data/dashboard.json') {
      const body = await dashboardJson();
      res.writeHead(200, { ...headers, 'Content-Type': TYPES['.json'], 'X-AQI-Data-Mode': values.live ? 'preview' : 'fixture' });
      return res.end(body);
    }
    const rel = path === '/' ? 'index.html' : path.slice(1);
    const file = normalize(join(WEB_DIR, rel));
    if (!file.startsWith(WEB_DIR.replace(/[\\/]$/, '') + sep)) throw Object.assign(new Error('forbidden'), { code: 'ENOENT' });
    const body = await readFile(file);
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch (err) {
    const notFound = err.code === 'ENOENT' || err.code === 'EISDIR';
    res.writeHead(notFound ? 404 : 500, { ...headers, 'Content-Type': 'text/plain' });
    res.end(notFound ? 'Not found' : `Error: ${err.message}`);
    if (!notFound) console.error(err);
  }
});

server.listen(Number(values.port), '127.0.0.1', () => {
  console.log(`dashboard: http://localhost:${server.address().port}  (${values.live ? 'live API data' : 'fixture data'})`);
});
