import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import http from 'http';
import https from 'https';
import { Server } from 'socket.io';
import session from 'express-session';
import passport from 'passport';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDB, pool } from './db/index.js';
import { swaggerUi, swaggerSpecs } from './config/swagger.js';

import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import tasksRoutes from './routes/tasks.js';
import topicsRoutes from './routes/topics.js';
import settingsRoutes from './routes/settings.js';
import integrationsRoutes from './routes/integrations.js';
import adminRoutes from './routes/admin.js';
import taorpgRoutes from './routes/taorpg.js';
import woodsmanRoutes from './routes/woodsman.js';
import { publicPianoTeacherRouter, adminPianoTeacherRouter } from './routes/pianoteacher.js';
import { publicNewsRouter, adminNewsRouter } from './routes/news.js';
import bibleRoutes from './routes/bible.js';
import { getSiteConfig } from './config/features.js';
import { initWoodsmanSocket } from './services/woodsmanSocket.js';
import { initPythonGame, getPythonArenaInfo } from './services/pythonGame.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
    pingInterval: 15000,
    pingTimeout: 30000,
    perMessageDeflate: false,
    maxHttpBufferSize: 1e6
});
const PORT = process.env.PORT || 3000;

app.set('io', io); // make io available in routes via req.app.get('io')

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET || 'ghost_palette_secret_key',
    resave: false,
    saveUninitialized: false,
    proxy: true
});
app.use(sessionMiddleware);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs));
app.use(passport.initialize());
app.use(passport.session());

initWoodsmanSocket(io, sessionMiddleware, passport, pool);
initPythonGame(io, sessionMiddleware, passport);
initDB();

app.use('/auth', authRoutes);
app.use('/api', usersRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api', integrationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/taorpg', taorpgRoutes);
app.use('/api/woodsman', woodsmanRoutes);
app.get('/api/python/info', (req, res) => {
    res.json({
        ...getPythonArenaInfo(),
        user: req.user
            ? {
                  id: req.user.id,
                  username: req.user.username || (req.user.email ? req.user.email.split('@')[0] : null)
              }
            : null
    });
});

app.use('/api/pianoteacher', publicPianoTeacherRouter);
app.use('/api/admin/pianoteacher', adminPianoTeacherRouter);
app.use('/api/news', publicNewsRouter);
app.use('/api/admin/news', adminNewsRouter);
app.use('/api/bible', bibleRoutes);
app.get('/api/config/features', (req, res) => {
    res.json(getSiteConfig());
});

// Static Worship Direct Bible API, QR Code Generator & Embeddable HTML Widgets (/bible/en/kjv.json, asv.json, kjv.html, asv.html, /qr.html)
app.get('/qr.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../bible/qr.html'));
});
app.use('/bible', express.static(path.join(__dirname, '../bible'), {
    setHeaders: (res, filePath) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        if (filePath.endsWith('.json')) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
        }
    }
}));

// Temporary standalone side project: /piano/ (completely independent, safe to delete)
const PIANO_BACKING_MP3_URL = 'https://cs1.mp3.pm/download/39536746/Q3RrODJRN2ZsWlVsL1kwY0k3bWl5dHBOd3J0VjhUZzNUdnM2cktvVDMvSlNWOWRxMVFBUlJGNVZRYU1GUzlkbXlubkc3V3U4UGNsTW5mUXhET3lRdDVYd1NudnR0Y2FMTFluS2NST21CbHpBWjFFdDhOaGRhc2RWN2ZNZjN2SUY/For_King_And_Country_-_Little_Drummer_Boy_(mp3.pm).mp3';

function streamPianoMp3(targetUrl, req, res, redirectsLeft = 3) {
    let parsed;
    try {
        parsed = new URL(targetUrl);
    } catch (err) {
        if (!res.headersSent) res.status(502).send('Invalid MP3 upstream URL');
        return;
    }

    const client = parsed.protocol === 'http:' ? http : https;
    const headers = {
        'User-Agent': 'PianoTrainer/1.0'
    };
    if (req.headers.range) {
        headers.Range = req.headers.range;
    }

    const upstreamReq = client.request(parsed, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers }, (upstreamRes) => {
        const status = upstreamRes.statusCode || 502;
        if ([301, 302, 303, 307, 308].includes(status) && upstreamRes.headers.location && redirectsLeft > 0) {
            upstreamRes.resume();
            const nextUrl = new URL(upstreamRes.headers.location, parsed).toString();
            streamPianoMp3(nextUrl, req, res, redirectsLeft - 1);
            return;
        }

        if (status !== 200 && status !== 206) {
            upstreamRes.resume();
            if (!res.headersSent) res.status(502).send(`Upstream audio returned ${status}`);
            return;
        }

        res.status(status);
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        if (upstreamRes.headers['content-length']) {
            res.setHeader('Content-Length', upstreamRes.headers['content-length']);
        }
        if (upstreamRes.headers['content-range']) {
            res.setHeader('Content-Range', upstreamRes.headers['content-range']);
        }

        if (req.method === 'HEAD') {
            upstreamRes.resume();
            res.end();
            return;
        }

        upstreamRes.pipe(res);
    });

    upstreamReq.on('error', () => {
        if (!res.headersSent) {
            res.status(502).send('Could not fetch backing track MP3');
        }
    });

    req.on('close', () => {
        upstreamReq.destroy();
    });

    upstreamReq.end();
}

app.get('/piano/backing-track.mp3', (req, res) => {
    streamPianoMp3(PIANO_BACKING_MP3_URL, req, res);
});
app.head('/piano/backing-track.mp3', (req, res) => {
    streamPianoMp3(PIANO_BACKING_MP3_URL, req, res);
});

app.use('/piano', (req, res, next) => {
    if (req.originalUrl === '/piano') {
        return res.redirect(302, '/piano/');
    }
    next();
}, express.static(path.join(__dirname, '../piano'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));

// PianoTeacher Studio: /pianoteacher/ (shared verified MusicXML served from DB + device-only user uploads in IndexedDB)
app.use('/pianoteacher', (req, res, next) => {
    if (req.originalUrl === '/pianoteacher') {
        return res.redirect(302, '/pianoteacher/');
    }
    next();
}, express.static(path.join(__dirname, '../pianoteacher'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        } else if (filePath.endsWith('.musicxml')) {
            res.setHeader('Content-Type', 'application/vnd.recordare.musicxml+xml; charset=utf-8');
        }
    }
}));

// Typing Quest Studio: /typing/ (public kid-friendly learn-to-type game with stories, comics & client-side OCR)
app.use('/typing', (req, res, next) => {
    if (req.originalUrl === '/typing') {
        return res.redirect(302, '/typing/');
    }
    next();
}, express.static(path.join(__dirname, '../typing/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/typing/assets/*', (req, res) => res.status(404).end());
app.get(['/typing', '/typing/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../typing/dist', 'index.html'));
});

// Python.io: /python/ (real-time multiplayer snake.io arena with endless growth & scale visibility culling)
app.use('/python', (req, res, next) => {
    if (req.originalUrl === '/python') {
        return res.redirect(302, '/python/');
    }
    next();
}, express.static(path.join(__dirname, '../python/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/python/assets/*', (req, res) => res.status(404).end());
app.get(['/python', '/python/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../python/dist', 'index.html'));
});

// Genesis Worlds: /cosmos/ (Big Bang genesis, Newtonian gravity, comet collision shattering & planet claiming)
app.use('/cosmos', (req, res, next) => {
    if (req.originalUrl === '/cosmos') {
        return res.redirect(302, '/cosmos/');
    }
    next();
}, express.static(path.join(__dirname, '../cosmos/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/cosmos/assets/*', (req, res) => res.status(404).end());
app.get(['/cosmos', '/cosmos/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../cosmos/dist', 'index.html'));
});

// Liberty Quest: /history/ (Sequential K-12 U.S. History Mastery Game, COPPA-safe ad wrapper & School Mode)
app.use('/history', (req, res, next) => {
    if (req.originalUrl === '/history') {
        return res.redirect(302, '/history/');
    }
    next();
}, express.static(path.join(__dirname, '../history/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/history/assets/*', (req, res) => res.status(404).end());
app.get(['/history', '/history/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../history/dist', 'index.html'));
});

// Apex Math: /math/ (Sequential K-12 Procedural Math Mastery Game, COPPA-safe ad wrapper & School Mode)
app.use('/math', (req, res, next) => {
    if (req.originalUrl === '/math') {
        return res.redirect(302, '/math/');
    }
    next();
}, express.static(path.join(__dirname, '../math/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/math/assets/*', (req, res) => res.status(404).end());
app.get(['/math', '/math/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../math/dist', 'index.html'));
});

// Manifest Planner: /planner/ (separated Task List, Calendar Schedule, Agenda, Gantt & Study Mode app)
app.use('/planner', (req, res, next) => {
    if (req.originalUrl === '/planner') {
        return res.redirect(302, '/planner/');
    }
    next();
}, express.static(path.join(__dirname, '../planner/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/planner/assets/*', (req, res) => res.status(404).end());
app.get(['/planner', '/planner/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../planner/dist', 'index.html'));
});

// Protected Xianxia Lineage & Cultivation Idle RPG: /taorpg/ (requires Manifest login)
const TAORPG_PUBLIC_PWA_PATHS = new Set([
    '/manifest.json',
    '/sw.js',
    '/icon-180.png',
    '/icon-192.png',
    '/icon-512.png'
]);

function ensureTaoRpgAuth(req, res, next) {
    if (TAORPG_PUBLIC_PWA_PATHS.has(req.path)) {
        return next();
    }
    if (req.isAuthenticated && req.isAuthenticated()) {
        return next();
    }
    const wantsJson = req.headers.accept && req.headers.accept.includes('application/json');
    if (req.path.startsWith('/assets/') || wantsJson) {
        return res.status(401).json({
            error: 'Manifest login required',
            loginUrl: '/auth/google?returnTo=/taorpg/'
        });
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    return res.status(401).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Manifest Login Required • TaoRPG</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Georgia, serif;
      background:
        radial-gradient(circle at 20% 15%, rgba(31, 122, 92, 0.10), transparent 45%),
        radial-gradient(circle at 80% 85%, rgba(184, 134, 45, 0.12), transparent 50%),
        linear-gradient(180deg, #f4f1ea 0%, #e6e2d8 100%);
      color: #1f2421;
    }
    .scroll-card {
      width: 100%;
      max-width: 420px;
      background: rgba(250, 248, 243, 0.94);
      border: 1.5px solid rgba(55, 61, 56, 0.28);
      border-radius: 18px;
      padding: 36px 28px;
      text-align: center;
      box-shadow: 0 20px 50px rgba(31, 36, 33, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.7);
    }
    .emblem { margin-bottom: 14px; }
    h1 { margin: 0 0 8px 0; font-size: 1.5rem; letter-spacing: 0.02em; }
    .subtitle { margin: 0 0 20px 0; font-size: 0.92rem; line-height: 1.5; color: #4b544e; }
    .seal {
      display: inline-block;
      font-size: 0.72rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #b53a2d;
      border: 1px solid rgba(181, 58, 45, 0.45);
      background: rgba(181, 58, 45, 0.07);
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 14px;
      font-weight: 700;
    }
    .actions { display: flex; flex-direction: column; gap: 10px; margin-top: 22px; }
    a.btn-primary {
      display: block;
      text-decoration: none;
      background: linear-gradient(135deg, #1f7a5c, #175d46);
      color: #f9f7f2;
      font-weight: 700;
      padding: 12px 18px;
      border-radius: 12px;
      box-shadow: 0 6px 16px rgba(31, 122, 92, 0.25);
    }
    a.btn-primary:hover { filter: brightness(1.06); }
    a.btn-secondary {
      display: block;
      text-decoration: none;
      color: #373d38;
      border: 1px solid rgba(55, 61, 56, 0.25);
      background: rgba(230, 226, 216, 0.55);
      font-weight: 600;
      font-size: 0.9rem;
      padding: 10px 18px;
      border-radius: 12px;
    }
    a.btn-secondary:hover { background: rgba(230, 226, 216, 0.9); }
  </style>
</head>
<body>
  <main class="scroll-card">
    <div class="emblem">
      <svg width="72" height="72" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#ebe6da" stroke="#1f7a5c" stroke-width="2" />
        <circle cx="40" cy="40" r="29" stroke="#b8862d" stroke-width="1.2" stroke-dasharray="4 3" />
        <path d="M40 16C52 16 62 27 62 40C62 53 52 64 40 64C46 64 51 58.6 51 52C51 45.4 46 40 40 40C34 40 29 34.6 29 28C29 21.4 34 16 40 16Z" fill="#1f2421" opacity="0.88" />
        <circle cx="40" cy="28" r="3.5" fill="#f4f1ea" />
        <circle cx="40" cy="52" r="3.5" fill="#1f7a5c" />
      </svg>
    </div>
    <div class="seal">Mountain Gate Sealed</div>
    <h1>Manifest Login Required</h1>
    <p class="subtitle">The Xianxia Lineage &amp; Cultivation realm at <strong>/taorpg/</strong> is bound to your Manifest account. Sign in to unseal the sect gate and resume your bloodline.</p>
    <div class="actions">
      <a class="btn-primary" href="/auth/google?returnTo=/taorpg/">Login with Manifest (Google)</a>
      <a class="btn-secondary" href="/">Return to Manifest</a>
    </div>
  </main>
</body>
</html>`);
}

app.use('/taorpg', (req, res, next) => {
    if (req.originalUrl === '/taorpg') {
        return res.redirect(302, '/taorpg/');
    }
    next();
}, ensureTaoRpgAuth, express.static(path.join(__dirname, '../taorpg/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/taorpg/assets/*', ensureTaoRpgAuth, (req, res) => res.status(404).end());
app.get(['/taorpg', '/taorpg/*'], ensureTaoRpgAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../taorpg/dist', 'index.html'));
});

// Protected Frontier Survival 2D Platformer ARPG: /woodsman/ (requires Manifest login)
const WOODSMAN_PUBLIC_PWA_PATHS = new Set([
    '/manifest.json',
    '/sw.js',
    '/icon-180.png',
    '/icon-192.png',
    '/icon-512.png'
]);

function ensureWoodsmanAuth(req, res, next) {
    if (WOODSMAN_PUBLIC_PWA_PATHS.has(req.path)) {
        return next();
    }
    if (req.isAuthenticated && req.isAuthenticated()) {
        return next();
    }
    const wantsJson = req.headers.accept && req.headers.accept.includes('application/json');
    if (req.path.startsWith('/assets/') || wantsJson) {
        return res.status(401).json({
            error: 'Manifest login required',
            loginUrl: '/auth/google?returnTo=/woodsman/'
        });
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    return res.status(401).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Manifest Login Required • Woodsman: Frontier Dao</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Georgia, serif;
      background:
        radial-gradient(circle at 20% 20%, rgba(217, 155, 67, 0.16), transparent 45%),
        radial-gradient(circle at 80% 80%, rgba(45, 138, 92, 0.18), transparent 50%),
        linear-gradient(180deg, #161410 0%, #241e16 100%);
      color: #f4ead6;
    }
    .camp-card {
      width: 100%;
      max-width: 440px;
      background: rgba(31, 26, 19, 0.96);
      border: 2px solid #b58940;
      border-radius: 16px;
      padding: 36px 28px;
      text-align: center;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(245, 208, 128, 0.25);
    }
    .badge {
      display: inline-block;
      font-size: 0.72rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #fbbf24;
      border: 1px solid rgba(251, 191, 36, 0.45);
      background: rgba(251, 191, 36, 0.08);
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 14px;
      font-weight: 700;
    }
    h1 { margin: 0 0 10px 0; font-size: 1.55rem; color: #fde68a; }
    .subtitle { margin: 0 0 24px 0; font-size: 0.92rem; line-height: 1.5; color: #d6cbb3; }
    .actions { display: flex; flex-direction: column; gap: 10px; }
    a.btn-primary {
      display: block;
      text-decoration: none;
      background: linear-gradient(135deg, #d97706, #92400e);
      color: #fffbeb;
      font-weight: 700;
      padding: 12px 18px;
      border-radius: 10px;
      border: 1px solid #fbbf24;
    }
    a.btn-secondary {
      display: block;
      text-decoration: none;
      color: #d6cbb3;
      border: 1px solid rgba(214, 203, 179, 0.28);
      background: rgba(255, 255, 255, 0.05);
      font-weight: 600;
      font-size: 0.9rem;
      padding: 10px 18px;
      border-radius: 10px;
    }
  </style>
</head>
<body>
  <main class="camp-card">
    <div style="margin-bottom: 12px;">
      <svg width="72" height="72" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="72" height="72" rx="18" fill="#1e2d23" stroke="#d4a04a" stroke-width="3"/>
        <path d="M40 16L58 46H22L40 16Z" fill="#2d6a4f" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M40 28L53 52H27L40 28Z" fill="#40916c" stroke="#111" stroke-width="2" stroke-linejoin="round"/>
        <rect x="36" y="52" width="8" height="12" fill="#7c4a21" stroke="#111" stroke-width="2"/>
        <path d="M22 28L34 40M30 22L20 32" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="57" cy="22" r="5" fill="#fbbf24" stroke="#111" stroke-width="1.5"/>
      </svg>
    </div>
    <div class="badge">Frontier Trailhead</div>
    <h1>Manifest Login Required</h1>
    <p class="subtitle"><strong>Woodsman: Frontier Dao</strong> is a live multiplayer 2D platformer ARPG bound to your Manifest account. Sign in to join your friends on the trail.</p>
    <div class="actions">
      <a class="btn-primary" href="/auth/google?returnTo=/woodsman/">Login with Manifest (Google)</a>
      <a class="btn-secondary" href="/">Return to Manifest</a>
    </div>
  </main>
</body>
</html>`);
}

app.use('/woodsman', (req, res, next) => {
    if (req.originalUrl === '/woodsman') {
        return res.redirect(302, '/woodsman/');
    }
    next();
}, ensureWoodsmanAuth, express.static(path.join(__dirname, '../woodsman/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/woodsman/assets/*', ensureWoodsmanAuth, (req, res) => res.status(404).end());
app.get(['/woodsman', '/woodsman/*'], ensureWoodsmanAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../woodsman/dist', 'index.html'));
});

// Serve development environment build at /dev
app.use('/dev', express.static(path.join(__dirname, '../dev/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/dev/assets/*', (req, res) => res.status(404).end());
app.get(['/dev', '/dev/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../dev/dist', 'index.html'));
});

// Update path to serve frontend build output from the correct directory relative to backend
app.use(express.static(path.join(__dirname, '../frontend/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/assets/*', (req, res) => res.status(404).end());
app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

server.listen(PORT, () => console.log(`[v30.4 Handwriting] Server Running. Port: ${PORT}`));
