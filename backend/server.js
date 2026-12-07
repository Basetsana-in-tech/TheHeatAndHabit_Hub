import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAiMessage } from './routes/aiMessage.js';
import { handleTranslate } from './routes/translate.js';
import { handleWeather } from './routes/weather.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 60;
const rateBuckets = new Map();

function isRateLimited(req) {
  const ip =
    String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local')
      .split(',')[0]
      .trim();
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { start: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_MAX_REQUESTS;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 16384) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJson(res, 404, { error: 'Frontend not built yet. Run npm run build.' });
  }

  const cleanPath = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.join(DIST_DIR, cleanPath);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname.startsWith('/api/') && isRateLimited(req)) {
    return sendJson(res, 429, { error: 'Too many requests. Please wait a moment.' });
  }

  if (url.pathname === '/api/ai-message' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const out = await handleAiMessage(body, process.env);
      return sendJson(res, out.status, out.body);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request' });
    }
  }

  if (url.pathname === '/api/translate' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const out = await handleTranslate(body, process.env);
      return sendJson(res, out.status, out.body);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request' });
    }
  }

  if (url.pathname === '/api/weather' && req.method === 'GET') {
    try {
      const out = await handleWeather({
        lat: url.searchParams.get('lat'),
        lon: url.searchParams.get('lon'),
      });
      return sendJson(res, out.status, out.body);
    } catch {
      return sendJson(res, 500, { error: 'Weather lookup failed' });
    }
  }

  if (req.method === 'GET') {
    return serveStatic(req, res, url.pathname);
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, () => {
  console.log(`Weather Pal backend & static server listening on http://localhost:${PORT}`);
});
