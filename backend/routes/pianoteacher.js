import express from 'express';
import multer from 'multer';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';
import {
    extractMusicXmlFromBuffer,
    inspectMusicXmlMetadata,
    slugifySongName,
    writeLocalReferenceCopy,
    getLocalReferenceStats,
    seedPianoTeacherSongs
} from '../services/pianoteacherService.js';

const ADMIN_EMAIL = 'taylor.d.gleason@gmail.com';

function ensureAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    if (!req.user.email || req.user.email.toLowerCase() !== ADMIN_EMAIL) {
        return res.status(403).json({ error: 'Access denied: Admin privileges required.' });
    }
    next();
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB per MusicXML / MXL file
        files: 25
    }
});

const PUBLIC_SONG_COLUMNS = `
    id, slug, title, composer, category, source, license,
    difficulty_level, difficulty_order, difficulty_score, skill_focus,
    key_signature, beats_per_measure, bpm, note_count, has_left_hand,
    filename, is_seeded, uploaded_by, created_at, updated_at
`;

// ---------------------------------------------------------------------------
// Public Read-Only Router (/api/pianoteacher)
// ---------------------------------------------------------------------------
export const publicPianoTeacherRouter = express.Router();

publicPianoTeacherRouter.get('/songs', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT ${PUBLIC_SONG_COLUMNS}
             FROM pianoteacher_songs
             ORDER BY difficulty_level ASC, difficulty_order ASC, difficulty_score ASC, id ASC`
        );
        res.json({ songs: result.rows });
    } catch (err) {
        console.error('PianoTeacher fetch catalog error:', err);
        res.status(500).json({ error: 'Failed to load PianoTeacher song catalog' });
    }
});

publicPianoTeacherRouter.get('/songs/:slug/musicxml', async (req, res) => {
    try {
        const slug = String(req.params.slug || '').trim();
        const result = await pool.query(
            'SELECT slug, filename, musicxml FROM pianoteacher_songs WHERE slug = $1',
            [slug]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'MusicXML song not found' });
        }
        res.setHeader('Content-Type', 'application/vnd.recordare.musicxml+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.send(result.rows[0].musicxml);
    } catch (err) {
        console.error('PianoTeacher fetch MusicXML error:', err);
        res.status(500).json({ error: 'Failed to load MusicXML score' });
    }
});

// ---------------------------------------------------------------------------
// Admin-Only Manager Router (/api/admin/pianoteacher)
// ---------------------------------------------------------------------------
export const adminPianoTeacherRouter = express.Router();

adminPianoTeacherRouter.get('/songs', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT ${PUBLIC_SONG_COLUMNS}
             FROM pianoteacher_songs
             ORDER BY difficulty_level ASC, difficulty_order ASC, difficulty_score ASC, id ASC`
        );
        const stats = getLocalReferenceStats();
        res.json({
            songs: result.rows,
            totalInDb: result.rows.length,
            localReferenceCount: stats.localReferenceCount
        });
    } catch (err) {
        console.error('Admin fetch PianoTeacher songs error:', err);
        res.status(500).json({ error: 'Failed to load PianoTeacher database songs' });
    }
});

adminPianoTeacherRouter.post(
    '/songs',
    ensureAuthenticatedOrApiKey,
    ensureAdmin,
    (req, res, next) => {
        const ct = req.headers['content-type'] || '';
        if (ct.includes('multipart/form-data')) {
            return upload.array('files', 25)(req, res, (err) => {
                if (err) {
                    return res.status(400).json({ error: err.message || 'Invalid file upload' });
                }
                next();
            });
        }
        next();
    },
    async (req, res) => {
        const body = req.body || {};
        const items = [];

        if (Array.isArray(req.files) && req.files.length > 0) {
            for (const f of req.files) {
                items.push({ originalName: f.originalname, buffer: f.buffer });
            }
        } else if (typeof body.musicxml === 'string' && body.musicxml.trim()) {
            items.push({
                originalName: body.filename || `${body.title || 'upload'}.musicxml`,
                buffer: Buffer.from(body.musicxml, 'utf8')
            });
        }

        if (items.length === 0) {
            return res.status(400).json({ error: 'Please provide at least one .musicxml, .xml, or .mxl file.' });
        }

        const singleFile = items.length === 1;
        const uploaded = [];
        const errors = [];

        for (const item of items) {
            try {
                const xmlText = extractMusicXmlFromBuffer(item.buffer, item.originalName);
                const fallbackTitle = String(item.originalName || 'Uploaded Song').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
                const meta = inspectMusicXmlMetadata(xmlText, fallbackTitle);

                const title = (singleFile && body.title && String(body.title).trim())
                    ? String(body.title).trim()
                    : meta.title;
                const composer = (singleFile && body.composer !== undefined && String(body.composer).trim())
                    ? String(body.composer).trim()
                    : meta.composer;
                const category = String(body.category || 'Public Domain').trim() || 'Public Domain';
                const source = String(body.source || '').trim();
                const license = String(body.license || 'Public Domain').trim() || 'Public Domain';

                const parsedLvl = parseInt(body.difficulty_level, 10);
                const difficultyLevel = (parsedLvl >= 1 && parsedLvl <= 5) ? parsedLvl : meta.suggestedLevel;

                const parsedOrder = parseInt(body.difficulty_order, 10);
                const difficultyOrder = (singleFile && Number.isFinite(parsedOrder) && parsedOrder > 0)
                    ? parsedOrder
                    : 999;

                const skillFocus = (singleFile && body.skill_focus && String(body.skill_focus).trim())
                    ? String(body.skill_focus).trim()
                    : `${meta.keySignature} • ${meta.beatsPerMeasure === 3 ? '3/4' : meta.beatsPerMeasure === 2 ? '2/4' : '4/4'} (${meta.noteCount} notes)${meta.hasLeftHand ? ' • 2-Hand' : ''}`;

                const slug = (singleFile && body.slug && String(body.slug).trim())
                    ? slugifySongName(body.slug)
                    : slugifySongName(title);
                const filename = `${slug}.musicxml`;

                const dbRes = await pool.query(
                    `INSERT INTO pianoteacher_songs (
                        slug, title, composer, category, source, license,
                        difficulty_level, difficulty_order, difficulty_score, skill_focus,
                        key_signature, beats_per_measure, bpm, note_count, has_left_hand,
                        filename, musicxml, is_seeded, uploaded_by, updated_at
                    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,false,$18,CURRENT_TIMESTAMP)
                    ON CONFLICT (slug) DO UPDATE SET
                        title = EXCLUDED.title,
                        composer = EXCLUDED.composer,
                        category = EXCLUDED.category,
                        source = EXCLUDED.source,
                        license = EXCLUDED.license,
                        difficulty_level = EXCLUDED.difficulty_level,
                        difficulty_order = EXCLUDED.difficulty_order,
                        difficulty_score = EXCLUDED.difficulty_score,
                        skill_focus = EXCLUDED.skill_focus,
                        key_signature = EXCLUDED.key_signature,
                        beats_per_measure = EXCLUDED.beats_per_measure,
                        bpm = EXCLUDED.bpm,
                        note_count = EXCLUDED.note_count,
                        has_left_hand = EXCLUDED.has_left_hand,
                        filename = EXCLUDED.filename,
                        musicxml = EXCLUDED.musicxml,
                        uploaded_by = EXCLUDED.uploaded_by,
                        updated_at = CURRENT_TIMESTAMP
                    RETURNING ${PUBLIC_SONG_COLUMNS}`,
                    [
                        slug, title, composer, category, source, license,
                        difficultyLevel, difficultyOrder, meta.difficultyScore, skillFocus,
                        meta.keySignature, meta.beatsPerMeasure, meta.bpm, meta.noteCount,
                        meta.hasLeftHand, filename, xmlText, req.user.id || null
                    ]
                );

                const localCopy = writeLocalReferenceCopy(slug, xmlText);
                uploaded.push({
                    song: dbRes.rows[0],
                    localReferenceFile: localCopy
                });
            } catch (err) {
                errors.push({ file: item.originalName, error: err.message || 'Failed to import MusicXML' });
            }
        }

        if (uploaded.length === 0) {
            return res.status(400).json({ error: errors[0]?.error || 'No valid MusicXML files uploaded', errors });
        }

        res.status(201).json({ uploaded, errors });
    }
);

adminPianoTeacherRouter.put('/songs/:id', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
        return res.status(400).json({ error: 'Invalid song ID' });
    }
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim() : null;
    const composer = typeof body.composer === 'string' ? body.composer.trim() : null;
    const category = typeof body.category === 'string' ? body.category.trim() : null;
    const source = typeof body.source === 'string' ? body.source.trim() : null;
    const license = typeof body.license === 'string' ? body.license.trim() : null;
    const skillFocus = typeof body.skill_focus === 'string' ? body.skill_focus.trim() : null;
    const lvl = body.difficulty_level !== undefined ? parseInt(body.difficulty_level, 10) : null;
    const difficultyLevel = (lvl !== null && lvl >= 1 && lvl <= 5) ? lvl : null;
    const ord = body.difficulty_order !== undefined ? parseInt(body.difficulty_order, 10) : null;
    const difficultyOrder = (ord !== null && Number.isFinite(ord) && ord >= 1) ? ord : null;

    try {
        const result = await pool.query(
            `UPDATE pianoteacher_songs SET
                title = COALESCE($1, title),
                composer = COALESCE($2, composer),
                category = COALESCE($3, category),
                source = COALESCE($4, source),
                license = COALESCE($5, license),
                skill_focus = COALESCE($6, skill_focus),
                difficulty_level = COALESCE($7, difficulty_level),
                difficulty_order = COALESCE($8, difficulty_order),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $9
             RETURNING ${PUBLIC_SONG_COLUMNS}`,
            [title, composer, category, source, license, skillFocus, difficultyLevel, difficultyOrder, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Song not found' });
        }
        res.json({ success: true, song: result.rows[0] });
    } catch (err) {
        console.error('Admin update PianoTeacher song error:', err);
        res.status(500).json({ error: 'Failed to update song metadata' });
    }
});

adminPianoTeacherRouter.delete('/songs/:id', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
        return res.status(400).json({ error: 'Invalid song ID' });
    }
    try {
        const result = await pool.query(
            'DELETE FROM pianoteacher_songs WHERE id = $1 RETURNING id, slug, title',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Song not found' });
        }
        res.json({ success: true, deleted: result.rows[0] });
    } catch (err) {
        console.error('Admin delete PianoTeacher song error:', err);
        res.status(500).json({ error: 'Failed to delete song' });
    }
});

adminPianoTeacherRouter.get('/songs/:id/download', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
        return res.status(400).json({ error: 'Invalid song ID' });
    }
    try {
        const result = await pool.query(
            'SELECT slug, filename, musicxml FROM pianoteacher_songs WHERE id = $1',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Song not found' });
        }
        const row = result.rows[0];
        const safeName = (row.filename || `${row.slug}.musicxml`).replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Type', 'application/vnd.recordare.musicxml+xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.send(row.musicxml);
    } catch (err) {
        console.error('Admin download PianoTeacher song error:', err);
        res.status(500).json({ error: 'Failed to download MusicXML file' });
    }
});

adminPianoTeacherRouter.post('/sync-local', ensureAuthenticatedOrApiKey, ensureAdmin, async (req, res) => {
    try {
        const overwrite = Boolean(req.body?.overwrite);
        const result = await seedPianoTeacherSongs(pool, { overwrite });
        res.json({ success: true, ...result });
    } catch (err) {
        console.error('Admin sync local MusicXML songs error:', err);
        res.status(500).json({ error: 'Failed to sync local reference MusicXML files' });
    }
});
