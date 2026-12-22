import express from 'express';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';
import { getOnlineWoodsmanPlayers, getZoneOnlineCounts } from '../services/woodsmanSocket.js';

const router = express.Router();
const VALID_CLASSES = new Set(['woodsman', 'hunter', 'hiker', 'offgrid']);

function safeParseJson(val, fallback = {}) {
    if (!val) return fallback;
    if (typeof val === 'object') return val;
    try {
        return JSON.parse(val);
    } catch {
        return fallback;
    }
}

router.get('/me', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT user_id, char_name, class_id, level, realm_index, combat_power,
                    zone_id, enhancement_points, pvp_wins, pvp_losses, pvp_rating,
                    save_json, updated_at
             FROM woodsman_characters
             WHERE user_id = $1`,
            [req.user.id]
        );
        const row = result.rows[0] || null;
        if (row) {
            row.save_json = safeParseJson(row.save_json, null);
        }
        res.json({
            user: {
                id: req.user.id,
                username: req.user.username || (req.user.email ? req.user.email.split('@')[0] : `Player${req.user.id}`)
            },
            character: row,
            onlineCounts: getZoneOnlineCounts()
        });
    } catch (err) {
        console.error('Woodsman GET /me error:', err);
        res.status(500).json({ error: 'Failed to load character' });
    }
});

router.put('/save', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const save = req.body?.save_json || req.body;
        if (!save || typeof save !== 'object' || Array.isArray(save)) {
            return res.status(400).json({ error: 'Valid save_json object is required.' });
        }
        const charName = String(save.charName || req.user.username || `Trailblazer${req.user.id}`).trim().slice(0, 80);
        const classId = VALID_CLASSES.has(save.classId) ? save.classId : 'woodsman';
        const level = Math.max(1, Math.min(999, Math.round(Number(save.level) || 1)));
        const realmIndex = Math.max(0, Math.min(20, Math.round(Number(save.realmIndex) || 0)));
        const combatPower = Math.max(1, Math.min(99_999_999, Math.round(Number(save.combatPower) || 100)));
        const zoneId = String(save.zoneId || 'homestead_outpost').trim().slice(0, 64);
        const enhancementPoints = Math.max(0, Math.min(99_999_999, Math.round(Number(save.enhancementPoints) || 0)));

        const normalizedSave = {
            ...save,
            charName,
            classId,
            level,
            realmIndex,
            combatPower,
            zoneId,
            enhancementPoints
        };

        const result = await pool.query(
            `INSERT INTO woodsman_characters (
                user_id, char_name, class_id, level, realm_index, combat_power,
                zone_id, enhancement_points, save_json, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CURRENT_TIMESTAMP)
            ON CONFLICT (user_id) DO UPDATE SET
                char_name = EXCLUDED.char_name,
                class_id = EXCLUDED.class_id,
                level = EXCLUDED.level,
                realm_index = EXCLUDED.realm_index,
                combat_power = EXCLUDED.combat_power,
                zone_id = EXCLUDED.zone_id,
                enhancement_points = EXCLUDED.enhancement_points,
                save_json = EXCLUDED.save_json,
                updated_at = CURRENT_TIMESTAMP
            RETURNING updated_at`,
            [
                req.user.id,
                charName,
                classId,
                level,
                realmIndex,
                combatPower,
                zoneId,
                enhancementPoints,
                JSON.stringify(normalizedSave)
            ]
        );
        res.json({ ok: true, updatedAt: result.rows[0]?.updated_at || new Date().toISOString() });
    } catch (err) {
        console.error('Woodsman PUT /save error:', err);
        res.status(500).json({ error: 'Failed to save character' });
    }
});

router.get('/players', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT user_id, char_name, class_id, level, realm_index, combat_power,
                    zone_id, pvp_wins, pvp_losses, pvp_rating, save_json, updated_at
             FROM woodsman_characters
             ORDER BY combat_power DESC, level DESC
             LIMIT 50`
        );
        const onlineList = getOnlineWoodsmanPlayers();
        const onlineByUser = new Map(onlineList.map(p => [String(p.userId), p]));

        const players = result.rows.map((row) => {
            const save = safeParseJson(row.save_json, {});
            const equipped = save.equipped && typeof save.equipped === 'object' ? save.equipped : {};
            const weapon = equipped.mainHand || null;
            const live = onlineByUser.get(String(row.user_id));
            return {
                userId: row.user_id,
                charName: live?.charName || row.char_name,
                classId: live?.classId || row.class_id,
                level: live?.level || row.level,
                realmIndex: live?.realmIndex ?? row.realm_index,
                combatPower: live?.combatPower || row.combat_power,
                zoneId: live?.zoneId || row.zone_id,
                pvpWins: row.pvp_wins || 0,
                pvpLosses: row.pvp_losses || 0,
                pvpRating: row.pvp_rating || 1000,
                online: Boolean(live),
                equippedCount: Object.values(equipped).filter(Boolean).length,
                weaponName: weapon?.name || null,
                weaponRarity: weapon?.rarity || null
            };
        });

        res.json({ players, onlineCounts: getZoneOnlineCounts() });
    } catch (err) {
        console.error('Woodsman GET /players error:', err);
        res.status(500).json({ error: 'Failed to load players' });
    }
});

router.get('/players/:userId', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const targetId = parseInt(req.params.userId, 10);
        if (!Number.isFinite(targetId)) {
            return res.status(400).json({ error: 'Invalid player ID' });
        }
        const result = await pool.query(
            `SELECT user_id, char_name, class_id, level, realm_index, combat_power,
                    zone_id, pvp_wins, pvp_losses, pvp_rating, save_json, updated_at
             FROM woodsman_characters
             WHERE user_id = $1`,
            [targetId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const row = result.rows[0];
        const save = safeParseJson(row.save_json, {});
        const onlineByUser = new Map(getOnlineWoodsmanPlayers().map(p => [String(p.userId), p]));
        // Public snapshot only — never expose private tokens, email, or full bag
        res.json({
            userId: row.user_id,
            charName: row.char_name,
            classId: row.class_id,
            level: row.level,
            realmIndex: row.realm_index,
            combatPower: row.combat_power,
            zoneId: row.zone_id,
            pvpWins: row.pvp_wins || 0,
            pvpLosses: row.pvp_losses || 0,
            pvpRating: row.pvp_rating || 1000,
            online: onlineByUser.has(String(row.user_id)),
            equipped: save.equipped || {},
            baseStats: save.baseStats || {},
            appearance: save.appearance || {},
            updatedAt: row.updated_at
        });
    } catch (err) {
        console.error('Woodsman GET /players/:userId error:', err);
        res.status(500).json({ error: 'Failed to inspect player' });
    }
});

router.post('/duel/result', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const body = req.body || {};
        const won = Boolean(body.won);
        const opponentUserId = Number.isFinite(Number(body.opponentUserId)) ? Number(body.opponentUserId) : null;
        const opponentName = String(body.opponentName || 'Frontier Rival').trim().slice(0, 80);
        const opponentPower = Math.max(1, Math.round(Number(body.opponentPower) || 100));

        const meRes = await pool.query(
            `SELECT char_name, combat_power, enhancement_points, pvp_wins, pvp_losses, pvp_rating
             FROM woodsman_characters
             WHERE user_id = $1`,
            [req.user.id]
        );
        const me = meRes.rows[0];
        const challengerName = me?.char_name || req.user.username || `Trailblazer${req.user.id}`;
        const challengerPower = Math.max(1, Math.round(Number(me?.combat_power || body.challengerPower || 100)));
        const enhancementReward = won ? 100 : 15;
        const ratingDelta = won ? 22 : -10;
        const nextWins = (me?.pvp_wins || 0) + (won ? 1 : 0);
        const nextLosses = (me?.pvp_losses || 0) + (won ? 0 : 1);
        const nextRating = Math.max(400, (me?.pvp_rating || 1000) + ratingDelta);
        const nextEp = (me?.enhancement_points || 0) + enhancementReward;

        await pool.query(
            `INSERT INTO woodsman_duels (
                challenger_user_id, challenger_name, opponent_user_id, opponent_name,
                challenger_power, opponent_power, challenger_won, enhancement_reward, rating_delta
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [
                req.user.id,
                challengerName,
                opponentUserId,
                opponentName,
                challengerPower,
                opponentPower,
                won,
                enhancementReward,
                ratingDelta
            ]
        );

        if (me) {
            await pool.query(
                `UPDATE woodsman_characters
                 SET enhancement_points = $1,
                     pvp_wins = $2,
                     pvp_losses = $3,
                     pvp_rating = $4,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = $5`,
                [nextEp, nextWins, nextLosses, nextRating, req.user.id]
            );
        }

        res.json({
            ok: true,
            won,
            enhancementReward,
            enhancementPoints: nextEp,
            ratingDelta,
            pvpWins: nextWins,
            pvpLosses: nextLosses,
            pvpRating: nextRating
        });
    } catch (err) {
        console.error('Woodsman POST /duel/result error:', err);
        res.status(500).json({ error: 'Failed to record duel result' });
    }
});

router.get('/duels/recent', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, challenger_user_id, challenger_name, opponent_user_id, opponent_name,
                    challenger_power, opponent_power, challenger_won, enhancement_reward, rating_delta, created_at
             FROM woodsman_duels
             WHERE challenger_user_id = $1 OR opponent_user_id = $1
             ORDER BY id DESC
             LIMIT 15`,
            [req.user.id]
        );
        res.json({ duels: result.rows });
    } catch (err) {
        console.error('Woodsman GET /duels/recent error:', err);
        res.status(500).json({ error: 'Failed to load recent duels' });
    }
});

router.get('/chat/:zoneId', ensureAuthenticatedOrApiKey, async (req, res) => {
    try {
        const zoneId = String(req.params.zoneId || 'world').slice(0, 64);
        const result = await pool.query(
            `SELECT id, zone_id, user_id, char_name, message, msg_type, created_at
             FROM woodsman_chat
             WHERE zone_id = $1 OR zone_id = 'world'
             ORDER BY id DESC
             LIMIT 30`,
            [zoneId]
        );
        res.json({ messages: result.rows.slice().reverse() });
    } catch (err) {
        console.error('Woodsman GET /chat/:zoneId error:', err);
        res.status(500).json({ error: 'Failed to load chat history' });
    }
});

export default router;
