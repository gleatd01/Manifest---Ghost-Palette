// Real-time Socket.IO multiplayer namespace (/woodsman) authenticated via Manifest session.

const BOSS_CONFIGS = {
    appalachian_hollow: { name: 'Briar-Back Village Brute', maxHp: 1400 },
    pine_barrens_mire: { name: 'Jersey Mire Fiend', maxHp: 2800 },
    ozark_spirit_caverns: { name: 'Obsidian Cavern Grizzly', maxHp: 4600 },
    great_plains_steppe: { name: 'Prairie Thunderbird', maxHp: 7200 },
    rocky_timberline: { name: 'Avalanche Yeti Patriarch', maxHp: 11000 },
    yellowstone_rift: { name: 'Caldera Spirit Wyrm', maxHp: 16500 },
    cascadia_canopy: { name: 'Ancient Redwood Guardian', maxHp: 24000 },
    mojave_canyon: { name: 'Star-Jade Sand Sovereign', maxHp: 34000 },
    denali_frostpeak: { name: 'Frost-Dao Wendigo Emperor', maxHp: 48000 },
    frontier_rift: { name: 'Ley-Line Frontier Titan', maxHp: 72000 }
};

const VALID_CLASSES = new Set(['woodsman', 'hunter', 'hiker', 'offgrid']);
const BOSS_RESPAWN_MS = 40_000;

const onlinePlayers = new Map(); // socketId -> player state
const zoneBosses = new Map(); // zoneId -> { name, hp, maxHp, alive, respawnAt, contributors: Map<userId, number>, timer }
let woodsmanNs = null;

function wrapExpressMiddleware(mw) {
    return (socket, next) => mw(socket.request, {}, next);
}

function getOrCreateZoneBoss(zoneId) {
    const cfg = BOSS_CONFIGS[zoneId];
    if (!cfg) return null;
    let state = zoneBosses.get(zoneId);
    if (!state) {
        state = {
            zoneId,
            name: cfg.name,
            hp: cfg.maxHp,
            maxHp: cfg.maxHp,
            alive: true,
            respawnAt: 0,
            contributors: new Map(),
            timer: null
        };
        zoneBosses.set(zoneId, state);
    }
    return state;
}

function serializeBoss(state) {
    if (!state) return null;
    return {
        zoneId: state.zoneId,
        name: state.name,
        hp: state.hp,
        maxHp: state.maxHp,
        alive: state.alive,
        respawnAt: state.respawnAt
    };
}

function getPlayersInZone(zoneId, excludeSocketId = null) {
    const list = [];
    for (const [sid, p] of onlinePlayers.entries()) {
        if (sid === excludeSocketId) continue;
        if (p.zoneId === zoneId) list.push({ ...p });
    }
    return list;
}

export function getOnlineWoodsmanPlayers() {
    const byUser = new Map();
    for (const p of onlinePlayers.values()) {
        byUser.set(String(p.userId), { ...p });
    }
    return Array.from(byUser.values());
}

export function getZoneOnlineCounts() {
    const counts = {};
    for (const p of onlinePlayers.values()) {
        counts[p.zoneId] = (counts[p.zoneId] || 0) + 1;
    }
    return counts;
}

function broadcastWorldCounts() {
    if (!woodsmanNs) return;
    woodsmanNs.emit('world:counts', {
        total: onlinePlayers.size,
        zones: getZoneOnlineCounts()
    });
}

function findSocketsByUserId(userId) {
    const matches = [];
    for (const [sid, p] of onlinePlayers.entries()) {
        if (String(p.userId) === String(userId)) {
            matches.push(sid);
        }
    }
    return matches;
}

export function initWoodsmanSocket(io, sessionMiddleware, passport, pool) {
    const ns = io.of('/woodsman');
    woodsmanNs = ns;

    // Share Express session + Passport auth with Socket.IO /woodsman namespace
    ns.use(wrapExpressMiddleware(sessionMiddleware));
    ns.use(wrapExpressMiddleware(passport.initialize()));
    ns.use(wrapExpressMiddleware(passport.session()));
    ns.use((socket, next) => {
        const user = socket.request?.user;
        if (!user || !user.id) {
            return next(new Error('Manifest login required'));
        }
        socket.data.user = user;
        next();
    });

    ns.on('connection', (socket) => {
        const user = socket.data.user;
        const userId = user.id;

        socket.on('zone:join', (payload = {}) => {
            const zoneId = String(payload.zoneId || 'homestead_outpost').slice(0, 64);
            const prev = onlinePlayers.get(socket.id);
            if (prev && prev.zoneId && prev.zoneId !== zoneId) {
                socket.leave(`zone:${prev.zoneId}`);
                socket.to(`zone:${prev.zoneId}`).emit('player:left', { socketId: socket.id, userId });
            }

            const classId = VALID_CLASSES.has(payload.classId) ? payload.classId : 'woodsman';
            const player = {
                socketId: socket.id,
                userId,
                charName: String(payload.charName || user.username || `Trailblazer${userId}`).slice(0, 32),
                classId,
                level: Math.max(1, Math.min(999, Math.round(Number(payload.level) || 1))),
                realmIndex: Math.max(0, Math.min(20, Math.round(Number(payload.realmIndex) || 0))),
                combatPower: Math.max(1, Math.round(Number(payload.combatPower) || 100)),
                zoneId,
                x: Number.isFinite(Number(payload.x)) ? Number(payload.x) : 220,
                y: Number.isFinite(Number(payload.y)) ? Number(payload.y) : 480,
                vx: 0,
                vy: 0,
                facing: payload.facing === -1 ? -1 : 1,
                anim: 'idle',
                hp: Math.max(0, Number(payload.hp) || 100),
                maxHp: Math.max(1, Number(payload.maxHp) || 100),
                appearance: payload.appearance && typeof payload.appearance === 'object' ? payload.appearance : {}
            };

            onlinePlayers.set(socket.id, player);
            socket.join(`zone:${zoneId}`);

            const boss = getOrCreateZoneBoss(zoneId);
            socket.emit('zone:roster', {
                zoneId,
                players: getPlayersInZone(zoneId, socket.id),
                boss: serializeBoss(boss)
            });

            socket.to(`zone:${zoneId}`).emit('player:joined', player);
            broadcastWorldCounts();
        });

        socket.on('player:state', (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            if (!p) return;
            if (Number.isFinite(Number(payload.x))) p.x = Number(payload.x);
            if (Number.isFinite(Number(payload.y))) p.y = Number(payload.y);
            if (Number.isFinite(Number(payload.vx))) p.vx = Number(payload.vx);
            if (Number.isFinite(Number(payload.vy))) p.vy = Number(payload.vy);
            if (payload.facing === -1 || payload.facing === 1) p.facing = payload.facing;
            if (typeof payload.anim === 'string') p.anim = payload.anim.slice(0, 20);
            if (Number.isFinite(Number(payload.hp))) p.hp = Math.max(0, Number(payload.hp));
            if (Number.isFinite(Number(payload.maxHp))) p.maxHp = Math.max(1, Number(payload.maxHp));
            if (Number.isFinite(Number(payload.level))) p.level = Math.max(1, Math.min(999, Math.round(Number(payload.level))));
            if (Number.isFinite(Number(payload.realmIndex))) p.realmIndex = Math.max(0, Math.min(20, Math.round(Number(payload.realmIndex))));
            if (Number.isFinite(Number(payload.combatPower))) p.combatPower = Math.max(1, Math.round(Number(payload.combatPower)));
            if (payload.appearance && typeof payload.appearance === 'object') p.appearance = payload.appearance;

            socket.to(`zone:${p.zoneId}`).emit('player:moved', {
                socketId: p.socketId,
                userId: p.userId,
                x: p.x,
                y: p.y,
                vx: p.vx,
                vy: p.vy,
                facing: p.facing,
                anim: p.anim,
                hp: p.hp,
                maxHp: p.maxHp,
                level: p.level,
                realmIndex: p.realmIndex,
                combatPower: p.combatPower,
                appearance: p.appearance
            });
        });

        socket.on('player:skill', (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            if (!p) return;
            socket.to(`zone:${p.zoneId}`).emit('player:skill', {
                socketId: p.socketId,
                userId: p.userId,
                skillId: String(payload.skillId || 'strike').slice(0, 40),
                x: Number.isFinite(Number(payload.x)) ? Number(payload.x) : p.x,
                y: Number.isFinite(Number(payload.y)) ? Number(payload.y) : p.y,
                facing: payload.facing === -1 ? -1 : 1,
                color: String(payload.color || '#f59e0b').slice(0, 24)
            });
        });

        socket.on('boss:damage', (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            const zoneId = String(payload.zoneId || p?.zoneId || '');
            const boss = getOrCreateZoneBoss(zoneId);
            if (!boss || !boss.alive) return;

            const rawDmg = Number(payload.damage) || 0;
            if (rawDmg <= 0) return;
            // Clamp single hit to 35% of boss max HP to prevent accidental one-shots or spam
            const clampedDmg = Math.max(1, Math.min(Math.round(rawDmg), Math.round(boss.maxHp * 0.35)));
            boss.hp = Math.max(0, boss.hp - clampedDmg);
            boss.contributors.set(String(userId), (boss.contributors.get(String(userId)) || 0) + clampedDmg);

            ns.to(`zone:${zoneId}`).emit('boss:hp', {
                ...serializeBoss(boss),
                lastAttacker: p?.charName || user.username || 'Player',
                lastDamage: clampedDmg,
                isCrit: Boolean(payload.isCrit)
            });

            if (boss.hp <= 0) {
                boss.alive = false;
                boss.respawnAt = Date.now() + BOSS_RESPAWN_MS;
                const contributors = Array.from(boss.contributors.entries()).map(([uid, dmg]) => ({
                    userId: uid,
                    damage: dmg
                }));
                ns.to(`zone:${zoneId}`).emit('boss:defeated', {
                    zoneId,
                    name: boss.name,
                    respawnAt: boss.respawnAt,
                    contributors
                });
                if (boss.timer) clearTimeout(boss.timer);
                boss.timer = setTimeout(() => {
                    boss.hp = boss.maxHp;
                    boss.alive = true;
                    boss.respawnAt = 0;
                    boss.contributors.clear();
                    boss.timer = null;
                    ns.to(`zone:${zoneId}`).emit('boss:respawned', serializeBoss(boss));
                }, BOSS_RESPAWN_MS);
            }
        });

        socket.on('chat:send', async (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            const rawMsg = typeof payload.message === 'string' ? payload.message.trim() : '';
            if (!rawMsg) return;
            const message = rawMsg.slice(0, 240);
            const zoneId = payload.zoneId === 'world'
                ? 'world'
                : String(payload.zoneId || p?.zoneId || 'homestead_outpost').slice(0, 64);
            const charName = p?.charName || user.username || `Trailblazer${userId}`;

            let savedRow = {
                id: Date.now(),
                zone_id: zoneId,
                user_id: userId,
                char_name: charName,
                message,
                msg_type: 'chat',
                created_at: new Date().toISOString()
            };

            if (pool) {
                try {
                    const res = await pool.query(
                        `INSERT INTO woodsman_chat (zone_id, user_id, char_name, message, msg_type)
                         VALUES ($1, $2, $3, $4, 'chat')
                         RETURNING id, zone_id, user_id, char_name, message, msg_type, created_at`,
                        [zoneId, userId, charName, message]
                    );
                    if (res.rows[0]) savedRow = res.rows[0];
                } catch (e) {
                    // Continue live broadcast even if DB log write fails
                }
            }

            if (zoneId === 'world') {
                ns.emit('chat:message', savedRow);
            } else {
                ns.to(`zone:${zoneId}`).emit('chat:message', savedRow);
            }
        });

        socket.on('loot:announce', async (payload = {}) => {
            const rarity = String(payload.rarity || '').toLowerCase();
            if (!['epic', 'legendary', 'mythic'].includes(rarity)) return;
            const p = onlinePlayers.get(socket.id);
            const itemName = String(payload.itemName || 'Frontier Relic').slice(0, 100);
            const zoneId = String(payload.zoneId || p?.zoneId || 'world').slice(0, 64);
            const charName = p?.charName || user.username || `Trailblazer${userId}`;
            const message = `[${rarity.toUpperCase()}] ${charName} found ${itemName}!`;

            let savedRow = {
                id: Date.now(),
                zone_id: 'world',
                user_id: userId,
                char_name: charName,
                message,
                msg_type: 'loot',
                rarity,
                created_at: new Date().toISOString()
            };

            if (pool) {
                try {
                    const res = await pool.query(
                        `INSERT INTO woodsman_chat (zone_id, user_id, char_name, message, msg_type)
                         VALUES ('world', $1, $2, $3, 'loot')
                         RETURNING id, zone_id, user_id, char_name, message, msg_type, created_at`,
                        [userId, charName, message]
                    );
                    if (res.rows[0]) savedRow = { ...res.rows[0], rarity };
                } catch (e) {
                    // Non-fatal
                }
            }
            ns.emit('chat:message', savedRow);
        });

        socket.on('duel:challenge', (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            if (!p || !payload.targetUserId) return;
            const targets = findSocketsByUserId(payload.targetUserId);
            for (const sid of targets) {
                ns.to(sid).emit('duel:invite', {
                    challengerUserId: userId,
                    challengerName: p.charName,
                    challengerClass: p.classId,
                    challengerLevel: p.level,
                    challengerPower: p.combatPower,
                    zoneId: p.zoneId
                });
            }
        });

        socket.on('duel:accept', (payload = {}) => {
            const p = onlinePlayers.get(socket.id);
            if (!p || !payload.challengerUserId) return;
            const targets = findSocketsByUserId(payload.challengerUserId);
            for (const sid of targets) {
                ns.to(sid).emit('duel:accepted', {
                    opponentUserId: userId,
                    opponentName: p.charName,
                    opponentClass: p.classId,
                    opponentLevel: p.level,
                    opponentPower: p.combatPower,
                    zoneId: p.zoneId
                });
            }
        });

        socket.on('disconnect', () => {
            const prev = onlinePlayers.get(socket.id);
            onlinePlayers.delete(socket.id);
            if (prev?.zoneId) {
                socket.to(`zone:${prev.zoneId}`).emit('player:left', { socketId: socket.id, userId });
            }
            broadcastWorldCounts();
        });
    });

    return ns;
}
