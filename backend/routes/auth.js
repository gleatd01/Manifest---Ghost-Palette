import express from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { pool } from '../db/index.js';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
    try {
        const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        done(null, result.rows[0]);
    } catch (err) { done(err); }
});

const DEFAULT_ALLOWED_AUTH_HOSTS = [
    'buzzedtop.com',
    'www.buzzedtop.com',
    'ghost.s1.buzzedtop.com',
    'localhost',
    '127.0.0.1'
];

function getAllowedAuthHosts() {
    const hosts = new Set(DEFAULT_ALLOWED_AUTH_HOSTS);
    const extra = process.env.ALLOWED_AUTH_HOSTS || '';
    for (const entry of extra.split(',')) {
        const cleaned = entry.trim().toLowerCase().replace(/:\d+$/, '');
        if (cleaned) hosts.add(cleaned);
    }
    const configuredCallback = process.env.GOOGLE_CALLBACK_URL || '';
    if (configuredCallback && /^https?:\/\//i.test(configuredCallback)) {
        try {
            hosts.add(new URL(configuredCallback).hostname.toLowerCase());
        } catch {
            // Ignore malformed URL env value
        }
    }
    return hosts;
}

export function resolveGoogleCallbackUrl(req) {
    const rawHostHeader = req.get('x-forwarded-host') || req.get('host') || '';
    const rawHost = rawHostHeader.split(',')[0].trim().toLowerCase();
    const hostname = rawHost.replace(/:\d+$/, '');
    const allowedHosts = getAllowedAuthHosts();

    if (!rawHost || !hostname || !allowedHosts.has(hostname)) {
        return process.env.GOOGLE_CALLBACK_URL || '/auth/google/callback';
    }

    const rawProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    const protocol = isLocal
        ? (rawProto === 'https' || req.secure ? 'https' : 'http')
        : 'https';

    return `${protocol}://${rawHost}/auth/google/callback`;
}

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || 'mock',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'mock',
    callbackURL: process.env.GOOGLE_CALLBACK_URL || "/auth/google/callback",
    proxy: true
  },
  async (accessToken, refreshToken, profile, done) => {
      try {
          const userEmail = (profile.emails && profile.emails[0] && profile.emails[0].value) ? profile.emails[0].value : null;
          let result = await pool.query('SELECT * FROM users WHERE google_id = $1', [profile.id]);
          if (result.rows.length > 0) {
              await pool.query('UPDATE users SET email = COALESCE($1, email), google_access_token = $2, google_refresh_token = COALESCE($3, google_refresh_token) WHERE google_id = $4', [userEmail, accessToken, refreshToken, profile.id]);
              const updatedResult = await pool.query('SELECT * FROM users WHERE google_id = $1', [profile.id]);
              return done(null, updatedResult.rows[0]);
          }
          result = await pool.query('INSERT INTO users (google_id, username, email, google_access_token, google_refresh_token) VALUES ($1, $2, $3, $4, $5) RETURNING *', [profile.id, profile.displayName, userEmail, accessToken, refreshToken]);
          return done(null, result.rows[0]);
      } catch (err) { return done(err); }
  }
));

function resolveSafeReturnTo(candidate) {
    if (typeof candidate !== 'string') return null;
    if (candidate === '/') return '/';
    if (candidate.startsWith('/dev')) return '/dev/';
    if (candidate.startsWith('/planner')) return '/planner/';
    if (candidate.startsWith('/taorpg')) return '/taorpg/';
    if (candidate.startsWith('/woodsman')) return '/woodsman/';
    return null;
}

router.get('/google', (req, res, next) => {
    const referer = req.get('Referer') || '';
    const returnTo =
        resolveSafeReturnTo(req.query.returnTo) ||
        (referer.includes('/planner')
            ? '/planner/'
            : referer.includes('/woodsman')
                ? '/woodsman/'
                : referer.includes('/taorpg')
                    ? '/taorpg/'
                    : referer.includes('/dev')
                        ? '/dev/'
                        : '/');
    if (req.session) {
        req.session.returnTo = returnTo;
    }
    passport.authenticate('google', {
        callbackURL: resolveGoogleCallbackUrl(req),
        scope: ['profile', 'email', 'https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive.readonly'],
        accessType: 'offline',
        prompt: 'consent',
        state: returnTo
    })(req, res, next);
});

router.get(
    '/google/callback',
    (req, res, next) => passport.authenticate('google', {
        callbackURL: resolveGoogleCallbackUrl(req),
        failureRedirect: '/'
    })(req, res, next),
    (req, res) => {
        const stateTarget = resolveSafeReturnTo(req.query.state);
        const sessionTarget = resolveSafeReturnTo(req.session && req.session.returnTo);
        if (req.session) delete req.session.returnTo;
        res.redirect(stateTarget || sessionTarget || '/');
    }
);

router.get('/logout', (req, res, next) => {
    const referer = req.get('Referer') || '';
    const redirectTarget =
        resolveSafeReturnTo(req.query.returnTo) ||
        (referer.includes('/planner') ? '/planner/' : referer.includes('/dev') ? '/dev/' : '/');
    req.logout((err) => {
        if (err) return next(err);
        res.redirect(redirectTarget);
    });
});

router.post('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        res.json({ message: 'Logged out' });
    });
});

export default router;
