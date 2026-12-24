import express from 'express';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';
import { getSiteConfig } from '../config/features.js';
import { getChangelogPosts } from '../services/changelogService.js';

const ADMIN_EMAIL = 'taylor.d.gleason@gmail.com';
const VALID_CATEGORIES = new Set([
    'Announcement',
    'Update',
    'Game Drop',
    'Release',
    'Community',
    'Tip'
]);

function ensureAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    if (!req.user.email || req.user.email.toLowerCase() !== ADMIN_EMAIL) {
        return res.status(403).json({ error: 'Access denied: Admin privileges required.' });
    }
    next();
}

function sanitizeImageUrl(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.length > 2_500_000) return null;
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/') || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
        return trimmed;
    }
    return null;
}

function sanitizeLinkUrl(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.length > 500) return null;
    if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) {
        return trimmed;
    }
    return null;
}

function sanitizeAccent(raw) {
    if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
        return raw.trim();
    }
    return '#38bdf8';
}

function sanitizeCategory(raw) {
    if (typeof raw === 'string' && VALID_CATEGORIES.has(raw.trim())) {
        return raw.trim();
    }
    return 'Announcement';
}

export const publicNewsRouter = express.Router();
export const adminNewsRouter = express.Router();

// Public & logged-in read: News Reel feed (Admin DB posts + optional App Changelog posts)
publicNewsRouter.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, title, summary, category, accent_color, image_url, link_url, link_label,
                    pinned, author_name, created_at, updated_at
             FROM news_posts
             ORDER BY pinned DESC, created_at DESC
             LIMIT 50`
        );
        const adminPosts = result.rows.map((row) => ({ ...row, source: 'admin', app_id: 'admin' }));

        const siteConfig = getSiteConfig();
        const includeChangelogs = siteConfig.features.newsChangelogs && req.query.source !== 'admin';
        const changelogPosts = includeChangelogs ? getChangelogPosts() : [];

        const combined = [...adminPosts, ...changelogPosts].sort((a, b) => {
            // Keep pinned admin posts at the very top, then sort chronologically newest-first
            const aPin = a.pinned ? 1 : 0;
            const bPin = b.pinned ? 1 : 0;
            if (aPin !== bPin) return bPin - aPin;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

        res.json({ posts: combined.slice(0, 60) });
    } catch (err) {
        console.error('Fetch news reel error:', err);
        res.status(500).json({ error: 'Failed to load news reel' });
    }
});

// Admin: Create new post on the News Reel
adminNewsRouter.post('/', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const title = typeof req.body.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
    const summary = typeof req.body.summary === 'string' ? req.body.summary.trim().slice(0, 4000) : '';

    if (!title || !summary) {
        return res.status(400).json({ error: 'Title and story content are required.' });
    }

    const category = sanitizeCategory(req.body.category);
    const accentColor = sanitizeAccent(req.body.accent_color);
    const imageUrl = sanitizeImageUrl(req.body.image_url);
    const linkUrl = sanitizeLinkUrl(req.body.link_url);
    const linkLabel = typeof req.body.link_label === 'string' ? req.body.link_label.trim().slice(0, 80) || null : null;
    const pinned = Boolean(req.body.pinned);
    const authorName = (req.user.username || (req.user.email ? req.user.email.split('@')[0] : 'Admin')).slice(0, 120);

    try {
        const result = await pool.query(
            `INSERT INTO news_posts
                (title, summary, category, accent_color, image_url, link_url, link_label, pinned, author_user_id, author_name)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, title, summary, category, accent_color, image_url, link_url, link_label, pinned, author_name, created_at, updated_at`,
            [title, summary, category, accentColor, imageUrl, linkUrl, linkLabel, pinned, req.user.id, authorName]
        );
        res.status(201).json({ success: true, post: result.rows[0] });
    } catch (err) {
        console.error('Create news post error:', err);
        res.status(500).json({ error: 'Failed to publish news post' });
    }
});

// Admin: Update / pin / unpin existing post
adminNewsRouter.put('/:id', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
        return res.status(400).json({ error: 'Invalid post id' });
    }

    const title = typeof req.body.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
    const summary = typeof req.body.summary === 'string' ? req.body.summary.trim().slice(0, 4000) : '';
    if (!title || !summary) {
        return res.status(400).json({ error: 'Title and story content are required.' });
    }

    const category = sanitizeCategory(req.body.category);
    const accentColor = sanitizeAccent(req.body.accent_color);
    const imageUrl = sanitizeImageUrl(req.body.image_url);
    const linkUrl = sanitizeLinkUrl(req.body.link_url);
    const linkLabel = typeof req.body.link_label === 'string' ? req.body.link_label.trim().slice(0, 80) || null : null;
    const pinned = Boolean(req.body.pinned);

    try {
        const result = await pool.query(
            `UPDATE news_posts
             SET title = $1,
                 summary = $2,
                 category = $3,
                 accent_color = $4,
                 image_url = $5,
                 link_url = $6,
                 link_label = $7,
                 pinned = $8,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $9
             RETURNING id, title, summary, category, accent_color, image_url, link_url, link_label, pinned, author_name, created_at, updated_at`,
            [title, summary, category, accentColor, imageUrl, linkUrl, linkLabel, pinned, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'News post not found' });
        }
        res.json({ success: true, post: result.rows[0] });
    } catch (err) {
        console.error('Update news post error:', err);
        res.status(500).json({ error: 'Failed to update news post' });
    }
});

// Admin: Delete a post
adminNewsRouter.delete('/:id', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
        return res.status(400).json({ error: 'Invalid post id' });
    }
    try {
        const result = await pool.query('DELETE FROM news_posts WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'News post not found' });
        }
        res.json({ success: true, deletedId: id });
    } catch (err) {
        console.error('Delete news post error:', err);
        res.status(500).json({ error: 'Failed to delete news post' });
    }
});
