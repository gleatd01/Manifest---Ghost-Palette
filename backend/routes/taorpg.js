import express from 'express';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';

const router = express.Router();

export function isValidTaoRpgSave(save) {
    if (!save || typeof save !== 'object' || Array.isArray(save)) return false;
    return (
        Array.isArray(save.cultivators) &&
        save.cultivators.length > 0 &&
        save.cultivators.some((c) => c && typeof c === 'object' && c.isSelf) &&
        typeof save.qi === 'number' &&
        Number.isFinite(save.qi) &&
        typeof save.spiritStones === 'number' &&
        Number.isFinite(save.spiritStones) &&
        typeof save.generation === 'number' &&
        Number.isFinite(save.generation)
    );
}

/**
 * GET /api/taorpg/save
 * Loads the authenticated user's TaoRPG cloud save from Manifest PostgreSQL.
 */
router.get('/save', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const result = await pool.query(
            'SELECT save_json, save_version, client_saved_at, updated_at FROM taorpg_saves WHERE user_id = $1',
            [req.user.id]
        );
        if (!result.rows || result.rows.length === 0) {
            return res.json({ save: null, clientSavedAt: 0, updatedAt: null });
        }
        const row = result.rows[0];
        const save = typeof row.save_json === 'string' ? JSON.parse(row.save_json) : row.save_json;
        return res.json({
            save,
            saveVersion: Number(row.save_version) || 4,
            clientSavedAt: Number(row.client_saved_at) || 0,
            updatedAt: row.updated_at || null
        });
    } catch (err) {
        console.error('Error loading TaoRPG save:', err);
        return res.status(500).json({ error: 'Failed to load TaoRPG save' });
    }
});

/**
 * PUT /api/taorpg/save
 * Saves the authenticated user's full TaoRPG state to Manifest PostgreSQL.
 * Guards against stale overwrites (returns 409 Conflict with serverSave unless force: true).
 */
router.put('/save', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const { save, force = false, combatPower = 0 } = req.body || {};
        if (!isValidTaoRpgSave(save)) {
            return res.status(400).json({ error: 'Invalid TaoRPG save payload' });
        }

        const clientSavedAt =
            Number.isFinite(Number(save.lastSavedAt)) && Number(save.lastSavedAt) > 0
                ? Math.floor(Number(save.lastSavedAt))
                : Date.now();

        if (!force) {
            const existingRes = await pool.query(
                'SELECT save_json, client_saved_at FROM taorpg_saves WHERE user_id = $1',
                [req.user.id]
            );
            if (existingRes.rows && existingRes.rows.length > 0) {
                const existing = existingRes.rows[0];
                const serverSavedAt = Number(existing.client_saved_at) || 0;
                if (serverSavedAt > clientSavedAt + 2000) {
                    const serverSave =
                        typeof existing.save_json === 'string'
                            ? JSON.parse(existing.save_json)
                            : existing.save_json;
                    return res.status(409).json({
                        conflict: true,
                        serverSave,
                        serverSavedAt
                    });
                }
            }
        }

        const saveVersion = Math.max(1, Math.floor(Number(save.version) || 4));
        const level = Math.max(1, Math.floor(Number(save.level) || 1));
        const generation = Math.max(1, Math.floor(Number(save.generation) || 3));
        const self = save.cultivators.find((c) => c && c.isSelf);
        const realmIndex = Math.max(0, Math.floor(Number(self?.realmIndex) || 0));
        const power = Math.max(0, Math.round(Number(combatPower) || 0));
        const serialized = JSON.stringify({ ...save, lastSavedAt: clientSavedAt });

        const result = await pool.query(
            `INSERT INTO taorpg_saves (
                user_id, save_json, save_version, level, generation, realm_index, combat_power, client_saved_at, updated_at
             )
             VALUES ($1, $2::jsonb, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
             ON CONFLICT (user_id) DO UPDATE SET
                save_json = EXCLUDED.save_json,
                save_version = EXCLUDED.save_version,
                level = EXCLUDED.level,
                generation = EXCLUDED.generation,
                realm_index = EXCLUDED.realm_index,
                combat_power = EXCLUDED.combat_power,
                client_saved_at = EXCLUDED.client_saved_at,
                updated_at = CURRENT_TIMESTAMP
             RETURNING updated_at`,
            [req.user.id, serialized, saveVersion, level, generation, realmIndex, power, clientSavedAt]
        );

        return res.json({
            success: true,
            clientSavedAt,
            updatedAt: result.rows?.[0]?.updated_at || new Date().toISOString()
        });
    } catch (err) {
        console.error('Error saving TaoRPG save:', err);
        return res.status(500).json({ error: 'Failed to save TaoRPG save' });
    }
});

export default router;
