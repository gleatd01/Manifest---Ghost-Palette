import express from 'express';
import { pool } from '../db/index.js';
import { ensureAuthenticatedOrApiKey } from '../middleware/auth.js';

const router = express.Router();
const MAX_SAFE_DB_POWER = 9_000_000_000_000_000;
const clampDbPower = (v) => Math.min(MAX_SAFE_DB_POWER, Math.max(0, Math.round(Number(v) || 0)));

const ELEMENTS = ['wood', 'fire', 'earth', 'water', 'metal'];
const ELEMENT_LABELS = { wood: 'Wood', fire: 'Fire', earth: 'Earth', water: 'Water', metal: 'Metal' };
const ELEMENT_OVERCOMES = {
    wood: 'earth',
    earth: 'water',
    water: 'fire',
    fire: 'metal',
    metal: 'wood'
};

const NPC_FIRST_NAMES = [
    'Kael', 'Lyra', 'Rowan', 'Sera', 'Garrick', 'Elena', 'Talia', 'Draven',
    'Alden', 'Nora', 'Silas', 'Freya', 'Corin', 'Vesper', 'Mira', 'Jude'
];
const NPC_LAST_NAMES = [
    'Vance', 'Ashford', 'Thorne', 'Vale', 'Blackwood', 'Mercer', 'Sterling',
    'Voss', 'Calder', 'Hawke', 'Winters', 'Cross', 'Kestrel', 'Hale'
];
const NPC_TITLES = [
    'Rogue Spellblade', 'Ashen Duelist', 'Rift Hunter', 'Order Enforcer',
    'Iron Bastion', 'Storm Seeker', 'Rune Duelist', 'Wandering Warden'
];
const NPC_CLASSES = ['spellblade', 'runemaster', 'archon', 'warden'];
const ELEMENT_ROBES = {
    wood: ['#255a45', '#86efac'],
    fire: ['#7c2d23', '#fdba74'],
    earth: ['#6c5330', '#fcd34d'],
    water: ['#1e4f63', '#67e8f9'],
    metal: ['#475569', '#e2e8f0']
};
const HAIR_COLORS = ['#1d2124', '#2a2420', '#313842', '#cbd5e1', '#3c2a2e'];
const SKIN_TONES = ['#f5e0cc', '#eed4bc', '#f8e6d5', '#e7c6aa'];
const ORNAMENTS = ['none', 'crown', 'ribbon', 'pin', 'halo'];
const EXPRESSIONS = ['calm', 'fierce', 'serene'];

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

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

export function getDisplayName(row) {
    if (row?.username && String(row.username).trim()) return String(row.username).trim();
    if (row?.email && String(row.email).includes('@')) return String(row.email).split('@')[0];
    return `Ascendant #${row?.user_id || row?.id || 0}`;
}

function getRankBadge(realmIndex) {
    if (realmIndex >= 15) return 'Mythic';
    if (realmIndex >= 13) return 'SSS-Rank';
    if (realmIndex >= 11) return 'SS-Rank';
    if (realmIndex >= 9) return 'S-Rank';
    if (realmIndex >= 7) return 'A-Rank';
    if (realmIndex >= 5) return 'B-Rank';
    if (realmIndex >= 4) return 'C-Rank';
    if (realmIndex >= 3) return 'D-Rank';
    if (realmIndex >= 1) return 'E-Rank';
    return 'F-Rank';
}

function makeAvatar(element) {
    const [robeColor, robeTrim] = ELEMENT_ROBES[element] || ELEMENT_ROBES.wood;
    return {
        hairStyle: Math.floor(Math.random() * 4),
        hairColor: pick(HAIR_COLORS),
        robeColor,
        robeTrim,
        skinTone: pick(SKIN_TONES),
        ornament: pick(ORNAMENTS),
        genderPresentation: pick(['m', 'f', 'n']),
        expression: pick(EXPRESSIONS)
    };
}

function rowToPlayerOpponent(row, currentUserId) {
    const save = typeof row.save_json === 'string' ? JSON.parse(row.save_json) : (row.save_json || {});
    const self = Array.isArray(save.cultivators)
        ? save.cultivators.find((c) => c && c.isSelf) || save.cultivators[save.cultivators.length - 1]
        : null;
    const element = ELEMENTS.includes(self?.roots?.[0]) ? self.roots[0] : 'wood';
    const realmIndex = Math.max(0, Math.min(15, Number(row.realm_index) || Number(self?.realmIndex) || 0));
    const displayName = getDisplayName(row);
    return {
        id: `player_${row.user_id}`,
        userId: row.user_id,
        isNpc: false,
        isMe: String(row.user_id) === String(currentUserId),
        displayName,
        title: `${getRankBadge(realmIndex)} Manifest Player`,
        tier: 'Player',
        level: Math.max(1, Number(row.level) || Number(save.level) || 1),
        realmIndex,
        rankBadge: getRankBadge(realmIndex),
        generation: Math.max(1, Number(row.generation) || Number(save.generation) || 3),
        combatPower: Math.max(100, Math.round(Number(row.combat_power) || Number(self?.cultivationPower) || 200)),
        element,
        classId: save.classId || null,
        avatar: self?.avatar || makeAvatar(element),
        rating: Math.max(600, Number(row.arena_rating) || 1000),
        wins: Math.max(0, Number(row.arena_wins) || 0),
        losses: Math.max(0, Number(row.arena_losses) || 0)
    };
}

export function generateNpcOpponents(basePower, baseRealmIndex = 0, baseRating = 1000) {
    const safePower = Math.max(180, Number(basePower) || 300);
    const safeRealm = Math.max(0, Math.min(15, Math.floor(Number(baseRealmIndex) || 0)));
    const safeRating = Math.max(800, Number(baseRating) || 1000);

    const tiers = [
        { key: 'challenger', tier: 'Challenger', minM: 0.76, maxM: 0.88, rOffset: -60, realmDelta: -1 },
        { key: 'rival', tier: 'Rival', minM: 0.92, maxM: 1.04, rOffset: 0, realmDelta: 0 },
        { key: 'elite', tier: 'Elite', minM: 1.06, maxM: 1.18, rOffset: 65, realmDelta: 1 },
        { key: 'bounty', tier: 'Bounty Boss', minM: 1.22, maxM: 1.38, rOffset: 135, realmDelta: 2 }
    ];

    return tiers.map((t, idx) => {
        const mult = t.minM + Math.random() * (t.maxM - t.minM);
        const element = pick(ELEMENTS);
        const realmIndex = Math.max(0, Math.min(15, safeRealm + t.realmDelta));
        const power = Math.max(140, Math.round(safePower * mult));
        const name = `${pick(NPC_FIRST_NAMES)} ${pick(NPC_LAST_NAMES)}`;
        return {
            id: `npc_${t.key}_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
            isNpc: true,
            isMe: false,
            displayName: name,
            title: pick(NPC_TITLES),
            tier: t.tier,
            level: Math.max(1, realmIndex + 1 + idx),
            realmIndex,
            rankBadge: getRankBadge(realmIndex),
            generation: 1 + Math.floor(Math.random() * 4),
            combatPower: power,
            element,
            classId: pick(NPC_CLASSES),
            avatar: makeAvatar(element),
            rating: Math.max(700, Math.round(safeRating + t.rOffset + (Math.random() * 50 - 25))),
            wins: 2 + Math.floor(Math.random() * 14),
            losses: Math.floor(Math.random() * 10)
        };
    });
}

export function simulateArenaBattle({ attacker, defender }) {
    const atkEl = ELEMENTS.includes(attacker.element) ? attacker.element : 'wood';
    const defEl = ELEMENTS.includes(defender.element) ? defender.element : 'wood';
    const atkAdv = ELEMENT_OVERCOMES[atkEl] === defEl;
    const defAdv = ELEMENT_OVERCOMES[defEl] === atkEl;

    const atkPower = Math.max(50, Number(attacker.power) || 100);
    const defPower = Math.max(50, Number(defender.power) || 100);
    const effAtk = atkPower * (atkAdv ? 1.2 : 1.0);
    const effDef = defPower * (defAdv ? 1.18 : 1.0);
    const critChance = Math.max(0, Math.min(75, Number(attacker.critPct) || 8));
    const methodLabel = attacker.methodName || 'Signature Art';

    let atkHp = 100;
    let defHp = 100;
    const logs = [
        {
            round: 0,
            text: `${attacker.name} (${ELEMENT_LABELS[atkEl]}, ${Math.round(atkPower).toLocaleString()} Pwr) enters the Arena vs ${defender.name} (${ELEMENT_LABELS[defEl]}, ${Math.round(defPower).toLocaleString()} Pwr).`,
            tone: 'system'
        }
    ];
    if (atkAdv) {
        logs.push({
            round: 0,
            text: `Elemental Advantage! ${ELEMENT_LABELS[atkEl]} overcomes ${ELEMENT_LABELS[defEl]} (+20% strike power).`,
            tone: 'self'
        });
    } else if (defAdv) {
        logs.push({
            round: 0,
            text: `Elemental Disadvantage: ${ELEMENT_LABELS[defEl]} counters ${ELEMENT_LABELS[atkEl]}.`,
            tone: 'foe'
        });
    }

    for (let round = 1; round <= 6 && atkHp > 0 && defHp > 0; round++) {
        const isCrit = Math.random() * 100 < critChance;
        const atkDmg = Math.max(
            7,
            Math.round((effAtk / Math.max(60, effDef)) * 27 * (0.88 + Math.random() * 0.26) * (isCrit ? 1.55 : 1))
        );
        const defDmg = Math.max(
            6,
            Math.round((effDef / Math.max(60, effAtk)) * 24 * (0.86 + Math.random() * 0.26))
        );

        defHp = Math.max(0, defHp - atkDmg);
        logs.push({
            round,
            text: `Round ${round}: ${isCrit ? '[CRIT!] ' : ''}${methodLabel} deals ${atkDmg}% damage (${defHp}% left).`,
            tone: 'self'
        });
        if (defHp <= 0) break;

        atkHp = Math.max(0, atkHp - defDmg);
        logs.push({
            round,
            text: `Round ${round}: ${defender.name} counters with ${ELEMENT_LABELS[defEl]} for ${defDmg}% (${atkHp}% left).`,
            tone: 'foe'
        });
    }

    const won = defHp <= 0 || atkHp >= defHp;
    const expected = 1 / (1 + Math.pow(10, ((defender.rating || 1000) - (attacker.rating || 1000)) / 400));
    const ratingDelta = won
        ? Math.max(6, Math.min(28, Math.round(24 * (1 - expected))))
        : -Math.max(4, Math.min(18, Math.round(18 * expected)));
    const defenderRatingDelta = defender.isNpc
        ? 0
        : won
            ? -Math.max(2, Math.round(Math.abs(ratingDelta) * 0.5))
            : 6;

    const baseScale = Math.max(1, Math.log10(Math.max(100, defPower)) - 1);
    const tierMult = defender.isNpc
        ? defender.tier === 'Bounty Boss' ? 1.65 : defender.tier === 'Elite' ? 1.3 : defender.tier === 'Rival' ? 1.05 : 0.85
        : 1.45;
    const realmQi = Math.max(80, Number(attacker.realmQi) || 80);

    const rewards = won
        ? {
              stones: Math.round((24 + baseScale * 26) * tierMult),
              qi: Math.round(realmQi * 0.16 * tierMult),
              xp: Math.round((32 + baseScale * 18) * tierMult),
              power: Math.round((10 + baseScale * 10) * tierMult),
              herbs: !defender.isNpc || defender.tier === 'Elite' || defender.tier === 'Bounty Boss'
                  ? (defender.tier === 'Bounty Boss' ? 3 : 2)
                  : 0,
              essence: !defender.isNpc || defender.tier === 'Bounty Boss'
                  ? 2
                  : defender.tier === 'Elite' ? 1 : 0
          }
        : {
              stones: 8,
              qi: Math.round(realmQi * 0.06),
              xp: 12,
              power: 0,
              herbs: 0,
              essence: 0
          };

    logs.push({
        round: 7,
        text: won
            ? `Victory! +${rewards.stones} Stones, +${rewards.xp} XP, +${rewards.power} Power (${ratingDelta >= 0 ? '+' : ''}${ratingDelta} Rating)`
            : `Defeated. Earned +${rewards.stones} Stones & +${rewards.xp} XP sparring insight (${ratingDelta} Rating).`,
        tone: won ? 'victory' : 'defeat'
    });

    return {
        won,
        logs,
        ratingDelta,
        defenderRatingDelta,
        rewards
    };
}

/**
 * GET /api/taorpg/save
 */
router.get('/save', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const result = await pool.query(
            'SELECT save_json, save_version, client_saved_at, arena_rating, arena_wins, arena_losses, updated_at FROM taorpg_saves WHERE user_id = $1',
            [req.user.id]
        );
        if (!result.rows || result.rows.length === 0) {
            return res.json({ save: null, clientSavedAt: 0, updatedAt: null, arena: { rating: 1000, wins: 0, losses: 0 } });
        }
        const row = result.rows[0];
        const save = typeof row.save_json === 'string' ? JSON.parse(row.save_json) : row.save_json;
        return res.json({
            save,
            saveVersion: Number(row.save_version) || 4,
            clientSavedAt: Number(row.client_saved_at) || 0,
            updatedAt: row.updated_at || null,
            arena: {
                rating: Number(row.arena_rating) || 1000,
                wins: Number(row.arena_wins) || 0,
                losses: Number(row.arena_losses) || 0
            }
        });
    } catch (err) {
        console.error('Error loading TaoRPG save:', err);
        return res.status(500).json({ error: 'Failed to load TaoRPG save' });
    }
});

/**
 * PUT /api/taorpg/save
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
                const power = clampDbPower(combatPower);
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

/**
 * GET /api/taorpg/arena/overview
 * Returns caller stats, matched Manifest players, 4 randomized NPC rivals, leaderboard, and recent battles/defenses.
 */
router.get('/arena/overview', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const hintPower = Math.max(150, Number(req.query.power) || 350);
        const hintRealm = Math.max(0, Math.min(15, Number(req.query.realm) || 0));

        const meRes = await pool.query(
            `SELECT s.user_id, s.save_json, s.level, s.generation, s.realm_index, s.combat_power,
                    s.arena_rating, s.arena_wins, s.arena_losses, u.username, u.email
             FROM taorpg_saves s
             JOIN users u ON u.id = s.user_id
             WHERE s.user_id = $1`,
            [req.user.id]
        );
        const meRow = meRes.rows?.[0] || null;
        const me = meRow
            ? {
                  userId: meRow.user_id,
                  displayName: getDisplayName(meRow),
                  rating: Math.max(600, Number(meRow.arena_rating) || 1000),
                  wins: Math.max(0, Number(meRow.arena_wins) || 0),
                  losses: Math.max(0, Number(meRow.arena_losses) || 0),
                  combatPower: Math.max(100, Number(meRow.combat_power) || hintPower),
                  realmIndex: Number(meRow.realm_index) || hintRealm
              }
            : {
                  userId: req.user.id,
                  displayName: getDisplayName(req.user),
                  rating: 1000,
                  wins: 0,
                  losses: 0,
                  combatPower: hintPower,
                  realmIndex: hintRealm
              };

        const playersRes = await pool.query(
            `SELECT s.user_id, s.save_json, s.level, s.generation, s.realm_index, s.combat_power,
                    s.arena_rating, s.arena_wins, s.arena_losses, u.username, u.email
             FROM taorpg_saves s
             JOIN users u ON u.id = s.user_id
             WHERE s.user_id != $1
             ORDER BY ABS(s.combat_power - $2) ASC
             LIMIT 8`,
            [req.user.id, me.combatPower]
        );
        const players = (playersRes.rows || []).map((r) => rowToPlayerOpponent(r, req.user.id));

        const lbRes = await pool.query(
            `SELECT s.user_id, s.save_json, s.level, s.generation, s.realm_index, s.combat_power,
                    s.arena_rating, s.arena_wins, s.arena_losses, u.username, u.email
             FROM taorpg_saves s
             JOIN users u ON u.id = s.user_id
             ORDER BY s.arena_rating DESC, s.combat_power DESC
             LIMIT 25`
        );
        const leaderboard = (lbRes.rows || []).map((r, idx) => ({
            rank: idx + 1,
            ...rowToPlayerOpponent(r, req.user.id)
        }));

        const historyRes = await pool.query(
            `SELECT id, attacker_user_id, attacker_name, defender_user_id, defender_name,
                    defender_is_npc, attacker_power, defender_power, attacker_won, rating_delta, summary, created_at
             FROM taorpg_arena_battles
             WHERE attacker_user_id = $1 OR defender_user_id = $1
             ORDER BY created_at DESC
             LIMIT 15`,
            [req.user.id]
        );
        const recentBattles = (historyRes.rows || []).map((b) => ({
            id: b.id,
            isDefense: String(b.defender_user_id) === String(req.user.id),
            attackerName: b.attacker_name,
            defenderName: b.defender_name,
            defenderIsNpc: Boolean(b.defender_is_npc),
            attackerPower: Number(b.attacker_power) || 0,
            defenderPower: Number(b.defender_power) || 0,
            attackerWon: Boolean(b.attacker_won),
            ratingDelta: Number(b.rating_delta) || 0,
            summary: b.summary || '',
            createdAt: b.created_at
        }));

        const npcs = generateNpcOpponents(me.combatPower, me.realmIndex, me.rating);

        return res.json({ me, players, npcs, leaderboard, recentBattles });
    } catch (err) {
        console.error('Error loading TaoRPG arena overview:', err);
        return res.status(500).json({ error: 'Failed to load arena overview' });
    }
});

/**
 * POST /api/taorpg/arena/battle
 */
router.post('/arena/battle', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const {
            opponentType,
            targetUserId,
            npcSnapshot,
            attackerPower = 300,
            attackerElement = 'wood',
            attackerCritPct = 8,
            attackerMethodName = 'Signature Art',
            attackerName,
            attackerRealmQi = 80
        } = req.body || {};

        if (opponentType !== 'player' && opponentType !== 'npc') {
            return res.status(400).json({ error: 'Invalid opponentType' });
        }

        const atkRes = await pool.query(
            `SELECT s.user_id, s.save_json, s.arena_rating, s.arena_wins, s.arena_losses, s.combat_power, u.username, u.email
             FROM taorpg_saves s
             JOIN users u ON u.id = s.user_id
             WHERE s.user_id = $1`,
            [req.user.id]
        );
        const atkRow = atkRes.rows?.[0] || null;
        const atkDisplay = atkRow ? getDisplayName(atkRow) : (attackerName || getDisplayName(req.user));
        const atkRating = atkRow ? Math.max(600, Number(atkRow.arena_rating) || 1000) : 1000;
        const atkWins = atkRow ? Math.max(0, Number(atkRow.arena_wins) || 0) : 0;
        const atkLosses = atkRow ? Math.max(0, Number(atkRow.arena_losses) || 0) : 0;
        const safeAtkPower = Math.min(
            MAX_SAFE_DB_POWER,
            Math.max(100, Math.round(Number(attackerPower) || Number(atkRow?.combat_power) || 300))
        );

        let defender;
        let defRow = null;

        if (opponentType === 'player') {
            if (!targetUserId || String(targetUserId) === String(req.user.id)) {
                return res.status(400).json({ error: 'Invalid target player' });
            }
            const defRes = await pool.query(
                `SELECT s.user_id, s.save_json, s.level, s.generation, s.realm_index, s.combat_power,
                        s.arena_rating, s.arena_wins, s.arena_losses, u.username, u.email
                 FROM taorpg_saves s
                 JOIN users u ON u.id = s.user_id
                 WHERE s.user_id = $1`,
                [targetUserId]
            );
            defRow = defRes.rows?.[0] || null;
            if (!defRow) {
                return res.status(404).json({ error: 'Target player not found' });
            }
            const opp = rowToPlayerOpponent(defRow, req.user.id);
            defender = {
                isNpc: false,
                userId: opp.userId,
                name: opp.displayName,
                tier: 'Player',
                element: opp.element,
                power: opp.combatPower,
                rating: opp.rating
            };
        } else {
            const rawNpcPower = Number(npcSnapshot?.combatPower) || safeAtkPower;
            const clampedNpcPower = Math.max(
                Math.round(safeAtkPower * 0.5),
                Math.min(Math.round(safeAtkPower * 2.5), Math.round(rawNpcPower))
            );
            const npcEl = ELEMENTS.includes(npcSnapshot?.element) ? npcSnapshot.element : pick(ELEMENTS);
            const npcTier = ['Challenger', 'Rival', 'Elite', 'Bounty Boss'].includes(npcSnapshot?.tier)
                ? npcSnapshot.tier
                : 'Rival';
            defender = {
                isNpc: true,
                userId: null,
                name: String(npcSnapshot?.displayName || 'Wandering Rival').slice(0, 60),
                tier: npcTier,
                element: npcEl,
                power: clampedNpcPower,
                rating: Math.max(600, Math.min(4000, Number(npcSnapshot?.rating) || atkRating))
            };
        }

        const sim = simulateArenaBattle({
            attacker: {
                name: atkDisplay,
                element: attackerElement,
                power: safeAtkPower,
                critPct: attackerCritPct,
                methodName: attackerMethodName,
                rating: atkRating,
                realmQi: attackerRealmQi
            },
            defender
        });

        const nextAtkRating = Math.max(600, atkRating + sim.ratingDelta);
        const nextAtkWins = atkWins + (sim.won ? 1 : 0);
        const nextAtkLosses = atkLosses + (sim.won ? 0 : 1);

        if (atkRow) {
            await pool.query(
                `UPDATE taorpg_saves SET arena_rating = $1, arena_wins = $2, arena_losses = $3, updated_at = CURRENT_TIMESTAMP WHERE user_id = $4`,
                [nextAtkRating, nextAtkWins, nextAtkLosses, req.user.id]
            );
        }

        if (defRow && !defender.isNpc) {
            const nextDefRating = Math.max(600, (Number(defRow.arena_rating) || 1000) + sim.defenderRatingDelta);
            const nextDefWins = (Number(defRow.arena_wins) || 0) + (sim.won ? 0 : 1);
            const nextDefLosses = (Number(defRow.arena_losses) || 0) + (sim.won ? 1 : 0);
            await pool.query(
                `UPDATE taorpg_saves SET arena_rating = $1, arena_wins = $2, arena_losses = $3, updated_at = CURRENT_TIMESTAMP WHERE user_id = $4`,
                [nextDefRating, nextDefWins, nextDefLosses, defRow.user_id]
            );
        }

        const summary = `${atkDisplay} ${sim.won ? 'defeated' : 'fell to'} ${defender.name} (${sim.ratingDelta >= 0 ? '+' : ''}${sim.ratingDelta} Rating)`;
        const battleInsert = await pool.query(
            `INSERT INTO taorpg_arena_battles (
                attacker_user_id, attacker_name, defender_user_id, defender_name,
                defender_is_npc, attacker_power, defender_power, attacker_won, rating_delta, summary
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, created_at`,
            [
                req.user.id,
                atkDisplay,
                defender.userId,
                defender.name,
                defender.isNpc,
                safeAtkPower,
                Math.min(MAX_SAFE_DB_POWER, Math.max(0, Math.round(Number(defender.power) || 0))),
                sim.won,
                sim.ratingDelta,
                summary
            ]
        );

        return res.json({
            battleId: battleInsert.rows?.[0]?.id || Date.now(),
            won: sim.won,
            logs: sim.logs,
            attackerRating: nextAtkRating,
            ratingDelta: sim.ratingDelta,
            attackerWins: nextAtkWins,
            attackerLosses: nextAtkLosses,
            defenderName: defender.name,
            defenderIsNpc: defender.isNpc,
            defenderPower: defender.power,
            rewards: sim.rewards
        });
    } catch (err) {
        console.error('Error resolving TaoRPG arena battle:', err);
        return res.status(500).json({ error: 'Failed to resolve arena battle' });
    }
});

// Server-wide co-op World Bosses (Torn-style endless scaling raid)
const WORLD_BOSS_ROSTER = [
    { name: 'Ashen Leviathan', element: 'fire' },
    { name: 'Void-Forged Behemoth', element: 'earth' },
    { name: 'Sovereign Storm Dragon', element: 'metal' },
    { name: 'Abyssal Tide Serpent', element: 'water' },
    { name: 'World-Root Titan', element: 'wood' }
];

function formatWorldBoss(row) {
    return {
        id: row.id,
        tier: Number(row.tier) || 1,
        name: row.name,
        element: row.element,
        maxHp: Number(row.max_hp) || 25000,
        currentHp: Math.max(0, Number(row.current_hp) || 0),
        defeated: Boolean(row.defeated),
        spawnedAt: row.spawned_at
    };
}

async function getOrSpawnActiveWorldBoss() {
    const activeRes = await pool.query(
        'SELECT * FROM taorpg_world_bosses WHERE defeated = false ORDER BY tier DESC LIMIT 1'
    );
    if (activeRes.rows && activeRes.rows.length > 0) {
        return activeRes.rows[0];
    }
    const statRes = await pool.query(
        'SELECT COUNT(*)::int AS count, COALESCE(MAX(tier), 0)::int AS max_tier FROM taorpg_world_bosses'
    );
    const nextTier = (Number(statRes.rows?.[0]?.max_tier) || 0) + 1;
    const spec = WORLD_BOSS_ROSTER[(nextTier - 1) % WORLD_BOSS_ROSTER.length];
    const maxHp = Math.round(25000 * Math.pow(1.85, nextTier - 1));
    const inserted = await pool.query(
        `INSERT INTO taorpg_world_bosses (tier, name, element, max_hp, current_hp, defeated)
         VALUES ($1, $2, $3, $4, $4, false)
         RETURNING *`,
        [nextTier, spec.name, spec.element, maxHp]
    );
    return inserted.rows[0];
}

/**
 * GET /api/taorpg/world-boss
 */
router.get('/world-boss', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const bossRow = await getOrSpawnActiveWorldBoss();
        const topRes = await pool.query(
            `SELECT user_id, username, total_damage, hits
             FROM taorpg_world_boss_hits
             WHERE boss_id = $1
             ORDER BY total_damage DESC
             LIMIT 10`,
            [bossRow.id]
        );
        const myRes = await pool.query(
            `SELECT total_damage, hits
             FROM taorpg_world_boss_hits
             WHERE boss_id = $1 AND user_id = $2`,
            [bossRow.id, req.user.id]
        );
        const statRes = await pool.query(
            'SELECT COUNT(*)::int AS count, COALESCE(MAX(tier), 0)::int AS max_tier FROM taorpg_world_bosses WHERE defeated = true'
        );
        return res.json({
            boss: formatWorldBoss(bossRow),
            topContributors: (topRes.rows || []).map((r) => ({
                userId: r.user_id,
                username: r.username,
                totalDamage: Number(r.total_damage) || 0,
                hits: Number(r.hits) || 0,
                isMe: String(r.user_id) === String(req.user.id)
            })),
            myContribution: {
                totalDamage: Number(myRes.rows?.[0]?.total_damage) || 0,
                hits: Number(myRes.rows?.[0]?.hits) || 0
            },
            totalDefeated: Number(statRes.rows?.[0]?.count) || 0
        });
    } catch (err) {
        console.error('Error loading World Boss:', err);
        return res.status(500).json({ error: 'Failed to load World Boss' });
    }
});

/**
 * POST /api/taorpg/world-boss/attack
 */
router.post('/world-boss/attack', ensureAuthenticatedOrApiKey, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const {
            attackerPower = 300,
            attackerElement = 'wood',
            attackerCritPct = 8,
            attackerRealmQi = 80,
            energySpent = 10
        } = req.body || {};

        const safeEnergy = energySpent >= 25 ? 25 : 10;
        const safePower = Math.min(MAX_SAFE_DB_POWER, Math.max(100, Math.round(Number(attackerPower) || 300)));
        const safeCrit = Math.max(0, Math.min(75, Number(attackerCritPct) || 8));
        const atkEl = ELEMENTS.includes(attackerElement) ? attackerElement : 'wood';

        const bossRow = await getOrSpawnActiveWorldBoss();
        const hadElementAdv = ELEMENT_OVERCOMES[atkEl] === bossRow.element;
        const isCrit = Math.random() * 100 < safeCrit;
        const energyMult = safeEnergy / 10;
        const variance = 0.88 + Math.random() * 0.28;
        const damage = Math.max(
            50,
            Math.round(safePower * energyMult * variance * (hadElementAdv ? 1.2 : 1.0) * (isCrit ? 1.55 : 1.0))
        );

        const nextHp = Math.max(0, Number(bossRow.current_hp) - damage);
        const killedBoss = nextHp <= 0;
        await pool.query(
            'UPDATE taorpg_world_bosses SET current_hp = $1, defeated = $2, defeated_at = CASE WHEN $2 THEN CURRENT_TIMESTAMP ELSE defeated_at END WHERE id = $3',
            [nextHp, killedBoss, bossRow.id]
        );

        const displayName = getDisplayName(req.user);
        await pool.query(
            `INSERT INTO taorpg_world_boss_hits (boss_id, user_id, username, total_damage, hits)
             VALUES ($1, $2, $3, $4, 1)
             ON CONFLICT (boss_id, user_id) DO UPDATE SET
                total_damage = taorpg_world_boss_hits.total_damage + EXCLUDED.total_damage,
                hits = taorpg_world_boss_hits.hits + 1,
                username = EXCLUDED.username`,
            [bossRow.id, req.user.id, displayName, damage]
        );

        const tierScale = Math.max(1, Number(bossRow.tier) || 1);
        const killMult = killedBoss ? 2.5 : 1.0;
        const rewards = {
            stones: Math.round((45 + tierScale * 35) * energyMult * killMult),
            qi: Math.round(Math.max(80, Number(attackerRealmQi) || 80) * 0.14 * energyMult * killMult),
            xp: Math.round((30 + tierScale * 14) * energyMult * killMult),
            herbs: Math.round((killedBoss ? 5 : 1) * (safeEnergy >= 25 ? 2 : 1)),
            essence: Math.round((killedBoss ? 4 : 1) * (safeEnergy >= 25 ? 2 : 1)),
            power: Math.round((8 + tierScale * 6) * energyMult * killMult)
        };

        const returnedBoss = killedBoss
            ? await getOrSpawnActiveWorldBoss()
            : { ...bossRow, current_hp: nextHp, defeated: false };

        return res.json({
            damage,
            isCrit,
            hadElementAdv,
            killedBoss,
            boss: formatWorldBoss(returnedBoss),
            rewards
        });
    } catch (err) {
        console.error('Error attacking World Boss:', err);
        return res.status(500).json({ error: 'Failed to attack World Boss' });
    }
});

export default router;
