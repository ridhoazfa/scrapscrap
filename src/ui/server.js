// ============================================================
// server.js — Standalone Lead Studio HTTP Server
// ScrapScrap Open Source Suite
//
// Zero-dependency native Node HTTP server providing REST API
// and serving the Apple-grade Lead Studio interface on port 3800.
// ============================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const store = require('../data/store');
const validator = require('../core/validator');

const { NICHE_KEYWORDS_BY_LOCALE } = require('../core/niches');
const countries = require('../../countries.json');

const PORT = parseInt(process.env.PORT, 10) || 3800;
// Loopback by default: the API has no login, so it must not be reachable from the network.
// Set HOST=0.0.0.0 only on a network you trust.
const HOST = process.env.HOST || '127.0.0.1';
const IS_LOOPBACK = HOST === 'localhost' || HOST === '::1' || /^127\.\d+\.\d+\.\d+$/.test(HOST);
// Host names this server answers to. Anything else is a DNS-rebinding attempt.
// On a network bind, add your own names with ALLOWED_HOSTS=name1,name2.
const ALLOWED_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
if (!IS_LOOPBACK) {
  const own = Object.values(os.networkInterfaces()).flat().map(i => i.address.replace(/%.*$/, ''));
  for (const name of [HOST, os.hostname(), ...own, ...(process.env.ALLOWED_HOSTS || '').split(',')]) {
    if (name.trim()) ALLOWED_HOSTS.add(name.trim().toLowerCase());
  }
}
const LOG_LIMIT = 200;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};

const META = {
  countries: countries.map(c => ({ name: c.name, cities: (c.splits || []).flat() })),
  niches: Object.entries(NICHE_KEYWORDS_BY_LOCALE).map(([slug, locales]) => ({ slug, label: (locales.en && locales.en[0]) || slug }))
};

/**
 * Blocks requests a hostile web page could send to this local server:
 * cross-origin calls (CSRF) and DNS-rebinding hosts that point at loopback.
 */
function isTrustedRequest(req) {
  const host = String(req.headers.host || '');
  const hostname = host.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  if (!ALLOWED_HOSTS.has(hostname.toLowerCase())) return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch (_) {
    return false;
  }
}

function pushLog(line) {
  // The engine colours its terminal output; the Studio shows plain text.
  activeScraperLog.push(String(line).replace(/\x1b\[[0-9;]*m/g, ''));
  if (activeScraperLog.length > LOG_LIMIT) activeScraperLog.shift();
}
const PUBLIC_DIR = path.join(__dirname, 'public');

let activeScraperProcess = null;
let activeScraperLog = [];
let activeRun = null;
let lastExit = null; // { code, stoppedByUser } of the most recent run

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { ...SECURITY_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 10 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  // No CORS headers on purpose: only the Studio page served from this origin may call the API.
  if (!isTrustedRequest(req)) {
    return sendJson(res, 403, { error: 'Cross-origin or untrusted host request refused' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, 'http://localhost');
  } catch (_) {
    return sendJson(res, 400, { error: 'Bad request URL' });
  }
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams);

  try {
    // ── API Routes ──────────────────────────────────────────────
    if (pathname === '/api/stats' && req.method === 'GET') {
      const stats = store.getStats();
      return sendJson(res, 200, {
        ...stats,
        isScraperActive: !!activeScraperProcess,
        run: activeScraperProcess ? activeRun : null,
        lastExit,
        recentLogs: activeScraperLog
      });
    }

    if (pathname === '/api/meta' && req.method === 'GET') {
      return sendJson(res, 200, META);
    }

    if (pathname === '/api/leads' && req.method === 'GET') {
      const results = store.queryLeads(query);
      return sendJson(res, 200, results);
    }

    if (pathname.startsWith('/api/leads/') && req.method === 'PUT') {
      const id = pathname.replace('/api/leads/', '').trim();
      const body = await parseJsonBody(req);
      const updated = store.updateLead(id, body);
      if (!updated) return sendJson(res, 404, { error: 'Lead not found' });
      return sendJson(res, 200, { success: true, lead: updated });
    }

    if (pathname.startsWith('/api/leads/') && req.method === 'DELETE') {
      const id = pathname.replace('/api/leads/', '').trim();
      const deleted = store.deleteLead(id);
      if (!deleted) return sendJson(res, 404, { error: 'Lead not found' });
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/verify' && req.method === 'POST') {
      const body = await parseJsonBody(req);
      const rawEmail = (body.email || '').trim();
      const clean = validator.cleanEmailAddress(rawEmail);
      if (!clean) {
        return sendJson(res, 200, {
          email: rawEmail,
          deliverable: false,
          reason: 'Syntax invalid, blacklisted role, or dummy address'
        });
      }

      const domain = clean.split('@')[1];
      const hasMx = await validator.verifyDomainMx(domain);
      return sendJson(res, 200, {
        email: clean,
        deliverable: hasMx,
        mxRecords: hasMx,
        domain
      });
    }

    if (pathname === '/api/export/csv' && req.method === 'GET') {
      const results = store.queryLeads({ ...query, limit: 100000 });
      const csv = store.exportToCsv(results.leads);
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="scrapscrap-leads.csv"'
      });
      res.end(csv);
      return;
    }

    if (pathname === '/api/scrape/start' && req.method === 'POST') {
      if (activeScraperProcess) {
        return sendJson(res, 400, { error: 'A scraper job is already running' });
      }

      let body = {};
      try {
        body = await parseJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid JSON payload: ' + err.message });
      }

      const sanitizeStr = (s, maxLen = 256) => String(s || '').replace(/[\r\n\0]/g, '').slice(0, maxLen).trim();
      const cities = sanitizeStr(body.city || body.cities || 'Jakarta');
      const country = sanitizeStr(body.country || 'indonesia');
      const niche = sanitizeStr(body.niche || 'Gym');
      const num = (v, fallback, max) => { const n = Number(v); return String(Number.isFinite(n) && n >= 0 ? Math.min(n, max) : fallback); };
      const minRating = num(body.minRating, 4.0, 5);
      const minReviews = num(body.minReviews, 100, 1e6);
      const headless = (body.headless === false || body.headless === 'false') ? 'false' : 'true';

      activeScraperLog = [`[STUDIO] Starting scraper run: ${cities} (${niche}) [Mode: ${headless === 'true' ? 'Headless' : 'Visual Window'}]...`];

      const envCopy = {
        ...process.env,
        SCRAPER_CITIES: cities,
        SCRAPER_COUNTRY: country,
        SCRAPER_NICHES: niche,
        SCRAPER_MIN_RATING: minRating,
        SCRAPER_MIN_REVIEWS: minReviews,
        SCRAPER_HEADLESS: headless,
        SCRAPER_RUN_ID: `studio-${Date.now().toString().slice(-4)}`
      };

      activeRun = {
        country,
        niche,
        cities: cities.split(',').map(c => c.trim()).filter(Boolean),
        startedAt: new Date().toISOString()
      };

      const cliPath = path.join(__dirname, '../cli.js');
      lastExit = null;
      // cli.js with no arguments launches the Studio itself, so the targets go in as arguments.
      const child = spawn(process.execPath, [cliPath, '--cities', cities], {
        env: envCopy,
        cwd: path.join(__dirname, '../../')
      });
      activeScraperProcess = child;

      const onOutput = prefix => data => {
        if (activeScraperProcess !== child) return; // a stopped run must not write into the next run's log
        for (const l of data.toString().split('\n')) {
          if (l.trim()) pushLog(prefix + l.trim());
        }
      };
      child.stdout.on('data', onOutput(''));
      child.stderr.on('data', onOutput('[ERR] '));

      child.on('error', err => {
        pushLog(`[STUDIO] Could not start scraper: ${err.message}`);
        if (activeScraperProcess === child) activeScraperProcess = null;
      });

      child.on('close', code => {
        // A stopped run can close after the next one has started; never touch the newer run.
        if (activeScraperProcess !== child) return;
        pushLog(`[STUDIO] Scraper process completed (exit code ${code}).`);
        lastExit = { code, stoppedByUser: false };
        activeScraperProcess = null;
      });

      return sendJson(res, 200, { success: true, message: 'Scraper started' });
    }

    if (pathname === '/api/scrape/stop' && req.method === 'POST') {
      if (activeScraperProcess) {
        try {
          if (process.platform === 'win32') {
            const { execSync } = require('child_process');
            execSync(`taskkill /pid ${activeScraperProcess.pid} /T /F >nul 2>&1`);
          } else {
            process.kill(-activeScraperProcess.pid, 'SIGINT');
          }
        } catch (_) {
          try { activeScraperProcess.kill('SIGINT'); } catch (__) {}
        }
        activeScraperProcess = null;
        lastExit = { code: null, stoppedByUser: true };
        pushLog('[STUDIO] Scraper process terminated by user.');
      }
      return sendJson(res, 200, { success: true, message: 'Scraper stopped' });
    }

    // ── Static Files ────────────────────────────────────────────
    let cleanPath = pathname || '/';
    try { cleanPath = decodeURIComponent(cleanPath); } catch (_) {}
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 404, { error: 'Not found' });
    }
    if (cleanPath.indexOf('\0') !== -1) {
      res.writeHead(400);
      return res.end('Bad Request');
    }

    const resolvedPublic = path.resolve(PUBLIC_DIR);
    let filePath = path.resolve(resolvedPublic, '.' + path.normalize('/' + (cleanPath === '/' ? 'index.html' : cleanPath)));
    if (!filePath.startsWith(resolvedPublic + path.sep) && filePath !== path.join(resolvedPublic, 'index.html')) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentTypes = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2'
      };
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': contentTypes[ext] || 'text/plain', 'Cache-Control': 'no-cache' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // Fallback to index.html for SPA client navigation
    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      fs.createReadStream(indexPath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    console.error('[HTTP ERROR]', err);
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n============================================================`);
  console.log(`  ScrapScrap Lead Studio running at:`);
  console.log(`  -> http://${IS_LOOPBACK ? 'localhost' : HOST}:${PORT}`);
  if (!IS_LOOPBACK) console.log('  WARNING: reachable from the network and has no login.');
  console.log(`============================================================\n`);
});

module.exports = server;
