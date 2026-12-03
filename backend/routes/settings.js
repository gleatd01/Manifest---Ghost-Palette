import express from 'express';
import crypto from 'crypto';
import stream from 'stream';
import { google } from 'googleapis';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';

const router = express.Router();

const HANDWRITING_MODEL_FILENAME = 'manifest-handwriting-model.json';

async function getDriveClientForUser(user) {
    if (!user || !user.google_access_token) return null;
    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
        access_token: user.google_access_token,
        refresh_token: user.google_refresh_token
    });
    return google.drive({ version: 'v3', auth: oauth2Client });
}

async function getOrCreateManifestFolder(drive) {
    const folderName = 'manifest-ghost';
    const queryResponse = await drive.files.list({
        q: `mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`,
        fields: 'files(id, name)',
        spaces: 'drive'
    });
    if (queryResponse.data.files && queryResponse.data.files.length > 0) {
        return queryResponse.data.files[0].id;
    }
    const folder = await drive.files.create({
        resource: { name: folderName, mimeType: 'application/vnd.google-apps.folder' },
        fields: 'id'
    });
    return folder.data.id;
}

/**
 * @swagger
 * /api/settings/keys:
 *   post:
 *     summary: Generate a new API Key for Microsoft Power Automate / Outlook integration
 *     security:
 *       - CookieAuth: []
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - keyName
 *             properties:
 *               keyName:
 *                 type: string
 *                 example: "Power Automate Flow Key"
 *     responses:
 *       201:
 *         description: Key generated successfully. Returns cleartext API key (only shown once).
 *       500:
 *         description: DB error
 */
router.post('/keys', ensureAuthenticatedOrApiKey, async (req, res) => {
    const { keyName } = req.body;
    try {
        const cleartextKey = 'app_pp_' + crypto.randomBytes(24).toString('hex');
        const secureHash = crypto.createHash('sha256').update(cleartextKey).digest('hex');
        await pool.query('INSERT INTO user_api_keys (user_id, key_name, api_key_hash) VALUES ($1, $2, $3)', [req.user.id, keyName.trim(), secureHash]);
        res.status(201).json({ key: cleartextKey });
    } catch (err) { res.status(500).json({ error: 'DB Error' }); }
});

/**
 * @swagger
 * /api/settings/keys:
 *   get:
 *     summary: List all active API Keys for the current user
 *     security:
 *       - CookieAuth: []
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: List of API keys
 */
router.get('/keys', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const result = await pool.query('SELECT id, key_name, created_at FROM user_api_keys WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'DB Error' }); }
});

/**
 * @swagger
 * /api/settings/keys/{id}:
 *   delete:
 *     summary: Revoke an existing API Key
 *     security:
 *       - CookieAuth: []
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Key revoked
 */
router.delete('/keys/:id', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        await pool.query('DELETE FROM user_api_keys WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'DB Error' }); }
});

/**
 * GET /api/settings/handwriting-model
 * Loads the user's personalized handwriting ML calibration & weights.
 * Checks Google Drive (manifest-ghost/manifest-handwriting-model.json) first, falling back to DB cache.
 */
router.get('/handwriting-model', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const userRes = await pool.query(
            'SELECT drive_handwriting_model_id, handwriting_model_json FROM users WHERE id = $1',
            [req.user.id]
        );
        const row = userRes.rows[0] || {};
        let driveFileId = row.drive_handwriting_model_id || null;

        // Try loading from user's Google Drive files first so edits/syncs in Drive are authoritative
        try {
            const drive = await getDriveClientForUser(req.user);
            if (drive) {
                if (!driveFileId) {
                    const folderId = await getOrCreateManifestFolder(drive);
                    const fileList = await drive.files.list({
                        q: `name='${HANDWRITING_MODEL_FILENAME}' and '${folderId}' in parents and trashed=false`,
                        fields: 'files(id, name, modifiedTime)',
                        spaces: 'drive'
                    });
                    if (fileList.data.files && fileList.data.files.length > 0) {
                        driveFileId = fileList.data.files[0].id;
                        await pool.query('UPDATE users SET drive_handwriting_model_id = $1 WHERE id = $2', [driveFileId, req.user.id]);
                    }
                }
                if (driveFileId) {
                    const driveRes = await drive.files.get({ fileId: driveFileId, alt: 'media' }, { responseType: 'text' });
                    const parsed = typeof driveRes.data === 'string' ? JSON.parse(driveRes.data) : driveRes.data;
                    return res.json({ model: parsed, source: 'google-drive', driveFileId });
                }
            }
        } catch (driveErr) {
            console.warn('Google Drive handwriting model fetch fell back to DB:', driveErr.message);
        }

        if (row.handwriting_model_json) {
            return res.json({
                model: JSON.parse(row.handwriting_model_json),
                source: 'database',
                driveFileId
            });
        }

        res.json({ model: null, source: 'none', driveFileId: null });
    } catch (err) {
        console.error('Error loading handwriting model:', err);
        res.status(500).json({ error: 'Failed to load handwriting model' });
    }
});

/**
 * PUT /api/settings/handwriting-model
 * Saves the user's handwriting calibration samples & baked client-side ML weights
 * into their Google Drive (manifest-ghost/manifest-handwriting-model.json) AND DB cache.
 */
router.put('/handwriting-model', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const { model } = req.body;
        if (!model || typeof model !== 'object') {
            return res.status(400).json({ error: 'Missing model payload' });
        }

        const serialized = JSON.stringify(model);
        let driveFileId = null;
        let savedToDrive = false;

        // 1. Persist to user's Google Drive manifest-ghost folder
        try {
            const drive = await getDriveClientForUser(req.user);
            if (drive) {
                const folderId = await getOrCreateManifestFolder(drive);
                const userRes = await pool.query('SELECT drive_handwriting_model_id FROM users WHERE id = $1', [req.user.id]);
                driveFileId = userRes.rows[0]?.drive_handwriting_model_id || null;

                if (!driveFileId) {
                    const existing = await drive.files.list({
                        q: `name='${HANDWRITING_MODEL_FILENAME}' and '${folderId}' in parents and trashed=false`,
                        fields: 'files(id)',
                        spaces: 'drive'
                    });
                    if (existing.data.files && existing.data.files.length > 0) {
                        driveFileId = existing.data.files[0].id;
                    }
                }

                const bufferStream = new stream.PassThrough();
                bufferStream.end(Buffer.from(serialized, 'utf-8'));

                if (driveFileId) {
                    await drive.files.update({
                        fileId: driveFileId,
                        media: { mimeType: 'application/json', body: bufferStream }
                    });
                } else {
                    const created = await drive.files.create({
                        requestBody: { name: HANDWRITING_MODEL_FILENAME, parents: [folderId] },
                        media: { mimeType: 'application/json', body: bufferStream },
                        fields: 'id'
                    });
                    driveFileId = created.data.id;
                }
                savedToDrive = true;
            }
        } catch (driveErr) {
            console.warn('Google Drive handwriting model save failed (saved to DB fallback):', driveErr.message);
        }

        // 2. Always persist to DB cache as well so offline/token-expired sessions still work
        await pool.query(
            'UPDATE users SET handwriting_model_json = $1, drive_handwriting_model_id = COALESCE($2, drive_handwriting_model_id) WHERE id = $3',
            [serialized, driveFileId, req.user.id]
        );

        res.json({
            success: true,
            savedToDrive,
            driveFileId,
            fileName: HANDWRITING_MODEL_FILENAME
        });
    } catch (err) {
        console.error('Error saving handwriting model:', err);
        res.status(500).json({ error: 'Failed to save handwriting model' });
    }
});

export default router;
