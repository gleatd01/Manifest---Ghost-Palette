// Server-authoritative real-time multiplayer Snake.io arena (/python Socket.IO namespace).
// Supports continuous uncapped growth, dynamic zoom-out, multi-scale NPC ecosystem,
// and strict size-based visibility culling (giant snakes stop seeing & colliding with micro-snakes).

export const WORLD_RADIUS = 5200;
export const HIDE_RATIO = 0.22;        // Snakes smaller than 22% of your radius vanish completely
export const FADE_START_RATIO = 0.34;  // Snakes fade smoothly from 34% down to 22%
const TICK_MS = 66;                    // 15Hz authoritative simulation & compact binary broadcast (~3.5 KB/s)
const META_TICK_STRIDE = 10;           // Send leaderboard & radar every 10th tick (~1.5Hz)
const RECONNECT_GRACE_MS = 8000;       // Keep disconnected player snake alive briefly for seamless reconnect
const TARGET_NPC_COUNT = 24;
const TARGET_AMBIENT_ORBS = 460;
const MAX_TOTAL_ORBS = 760;

export const SKIN_IDS = [
    'emerald', 'coral', 'cosmic', 'gold', 'cyber',
    'candy', 'aurora', 'magma', 'rainbow', 'amethyst'
];
const VALID_SKIN_IDS = new Set(SKIN_IDS);

const NPC_NAMES = [
    'MossViper', 'PineCoil', 'RiverFang', 'StarMamba', 'RidgeBoa',
    'SunSerpent', 'JadeSlither', 'CedarNoodle', 'QuartzWorm', 'GlacierCoil',
    'EmberScale', 'CloudDrake', 'OzarkAdder', 'CopperTail', 'EchoWyrm',
    'ThunderKrait', 'SagePython', 'BrambleFang', 'AuroraSlink', 'CanyonCoil',
    'FrostMamba', 'TitanScales', 'NovaSerpent', 'CometTail', 'TimberViper',
    'MesaRattler', 'PeakBoa', 'MeadowFang'
];

export function calcRadius(mass) {
    return 11 + Math.pow(Math.max(0, mass - 10), 0.44) * 2.15;
}

export function calcSegmentSpacing(radius) {
    return Math.max(8, radius * 0.56);
}

export function calcSegmentCount(mass) {
    return Math.min(180, Math.round(14 + Math.pow(Math.max(10, mass), 0.42) * 3.8));
}

export function calcCameraZoom(radius) {
    return Math.max(0.06, Math.min(1.15, Math.pow(17 / Math.max(10, radius), 0.78) * 1.05));
}

export function calcSpeed(radius, boosting) {
    const base = 225 + Math.pow(Math.max(0, radius - 11), 0.52) * 12;
    return boosting ? base * 1.72 : base;
}

export function getSizeTier(mass) {
    if (mass < 80) return 'Hatchling';
    if (mass < 250) return 'Viper';
    if (mass < 750) return 'Boa';
    if (mass < 2200) return 'Anaconda';
    if (mass < 6500) return 'Titan Python';
    if (mass < 18000) return 'Sky Wyrm';
    if (mass < 50000) return 'World Serpent';
    return 'Cosmic Leviathan';
}

function normalizeAngle(a) {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
}

function randomInCircle(maxRadius) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * maxRadius;
    return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist };
}

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function sanitizeToken(raw) {
    if (typeof raw !== 'string') return null;
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return cleaned.length >= 6 ? cleaned : null;
}

function encodeAngleByte(rad) {
    return Math.round(((normalizeAngle(rad) + Math.PI) / (Math.PI * 2)) * 255) & 0xff;
}

function decodeAngleByte(byte) {
    return (byte / 255) * (Math.PI * 2) - Math.PI;
}

function clampInt16(n) {
    return Math.max(-32000, Math.min(32000, Math.round(n)));
}

function allocateNetId() {
    for (let attempt = 0; attempt < 65535; attempt++) {
        const candidate = netIdSeq;
        netIdSeq = netIdSeq >= 65535 ? 1 : netIdSeq + 1;
        let inUse = false;
        for (const s of snakes.values()) {
            if (s.netId === candidate) {
                inUse = true;
                break;
            }
        }
        if (!inUse) return candidate;
    }
    return 1;
}

function createSnakeEntity({ id, name, skinId, isBot, mass, x, y, socketId = null, clientToken = null }) {
    const safeMass = Math.max(15, mass);
    const radius = calcRadius(safeMass);
    const spacing = calcSegmentSpacing(radius);
    const count = calcSegmentCount(safeMass);
    const angle = Math.random() * Math.PI * 2;
    const validSkinId = VALID_SKIN_IDS.has(skinId) ? skinId : 'emerald';
    const skinIdx = Math.max(0, SKIN_IDS.indexOf(validSkinId));
    const segments = [];
    for (let i = 0; i < count; i++) {
        segments.push({
            x: x - Math.cos(angle) * i * spacing,
            y: y - Math.sin(angle) * i * spacing
        });
    }
    return {
        id,
        netId: allocateNetId(),
        socketId,
        clientToken,
        disconnectedAt: null,
        ateCount: 0,
        ateMega: false,
        lastInputSeq: 0,
        name: String(name || 'Serpent').trim().slice(0, 20) || 'Serpent',
        skinId: validSkinId,
        skinIdx,
        isBot,
        alive: true,
        mass: safeMass,
        peakMass: safeMass,
        radius,
        angle,
        targetAngle: angle,
        boost: false,
        kills: 0,
        bornAt: Date.now(),
        segments,
        aiTimer: Math.random() * 1.5,
        aiBoostTimer: 0,
        trailAccum: 0,
        lastHiddenCount: 0,
        role: isBot ? 'normal' : 'human'
    };
}

function downsampleSegments(segments, maxPoints) {
    const len = segments.length;
    const out = [];
    if (len <= maxPoints) {
        for (let i = 0; i < len; i++) {
            out.push(Math.round(segments[i].x), Math.round(segments[i].y));
        }
        return out;
    }
    const step = (len - 1) / (maxPoints - 1);
    for (let i = 0; i < maxPoints; i++) {
        const pt = segments[Math.min(len - 1, Math.round(i * step))];
        out.push(Math.round(pt.x), Math.round(pt.y));
    }
    return out;
}

export const ORB_PALETTE = [
    '#4ade80', '#38bdf8', '#facc15', '#fb7185',
    '#c084fc', '#fb923c', '#2dd4bf', '#a3e635'
];

// Core simulation state
const snakes = new Map();             // id -> snake
const orbs = new Map();               // id -> orb
const humanBySocket = new Map();      // socketId -> id
const humanByToken = new Map();       // clientToken -> id
const clientNetStateBySocket = new Map(); // socketId -> { knownOrbs: Set<number>, knownSnakes: Set<number> }
let orbSeq = 1;
let npcSeq = 1;
let playerSeq = 1;
let netIdSeq = 1;
let tickCounter = 0;
let tickHandle = null;
let pythonNs = null;
let lastTickMs = Date.now();
let lastTickTime = Date.now();

function hasActiveHumans() {
    if (humanBySocket.size > 0) return true;
    for (const s of snakes.values()) {
        if (!s.isBot && s.alive && s.disconnectedAt !== null) {
            return true;
        }
    }
    return false;
}

function spawnOrb(kind = 'small', forcedPos = null, forcedValue = null, forcedColor = null) {
    if (orbs.size >= MAX_TOTAL_ORBS && kind !== 'loot') return null;
    const pos = forcedPos || randomInCircle(WORLD_RADIUS - 140);
    const topHumanMass = getTopHumanMass();
    let value = 2;
    let r = 8;
    let mega = false;

    if (kind === 'small') {
        value = 1 + Math.floor(Math.random() * 3);
        r = 7 + value * 1.4;
    } else if (kind === 'medium') {
        value = 6 + Math.floor(Math.random() * 9);
        r = 12 + value * 0.45;
    } else if (kind === 'mega') {
        value = Math.max(30, Math.round(Math.max(400, topHumanMass) * 0.028));
        r = Math.min(95, 22 + Math.pow(value, 0.36) * 2.2);
        mega = true;
    } else if (kind === 'loot') {
        value = Math.max(4, Math.round(forcedValue || 8));
        r = Math.min(90, 10 + Math.pow(value, 0.36) * 1.8);
        mega = value >= 28;
    } else if (kind === 'trail') {
        value = Math.max(1, Math.round(forcedValue || 1));
        r = Math.min(34, 6 + Math.pow(value, 0.35) * 1.3);
    }

    const colorIdx = forcedColor
        ? Math.max(0, ORB_PALETTE.indexOf(forcedColor))
        : Math.floor(Math.random() * ORB_PALETTE.length);
    const orb = {
        id: orbSeq++,
        x: Math.max(-WORLD_RADIUS + 40, Math.min(WORLD_RADIUS - 40, pos.x)),
        y: Math.max(-WORLD_RADIUS + 40, Math.min(WORLD_RADIUS - 40, pos.y)),
        value,
        r,
        colorIdx,
        color: forcedColor || ORB_PALETTE[colorIdx],
        mega,
        loot: kind === 'loot'
    };
    orbs.set(orb.id, orb);
    return orb;
}

function getTopHumanMass() {
    let best = 0;
    for (const s of snakes.values()) {
        if (!s.isBot && s.alive && s.mass > best) {
            best = s.mass;
        }
    }
    return best;
}

function seedOrbs() {
    while (orbs.size < TARGET_AMBIENT_ORBS) {
        const roll = Math.random();
        if (roll < 0.72) spawnOrb('small');
        else if (roll < 0.94) spawnOrb('medium');
        else spawnOrb('mega');
    }
}

function spawnNpcForRole(role) {
    const pos = randomInCircle(WORLD_RADIUS - 520);
    const topHuman = Math.max(120, getTopHumanMass());
    let mass = 30;
    if (role === 'small') mass = 18 + Math.random() * 42;
    else if (role === 'medium') mass = 120 + Math.random() * 520;
    else if (role === 'titan') mass = 900 + Math.random() * 2300;
    else if (role === 'apex') mass = Math.max(1400, topHuman * (0.55 + Math.random() * 0.6));

    const name = NPC_NAMES[(npcSeq + Math.floor(Math.random() * NPC_NAMES.length)) % NPC_NAMES.length];
    const skinArr = Array.from(VALID_SKIN_IDS);
    const skinId = pickRandom(skinArr);
    const id = `npc_${npcSeq++}`;
    const npc = createSnakeEntity({ id, name, skinId, isBot: true, mass, x: pos.x, y: pos.y });
    npc.role = role;
    snakes.set(id, npc);
    return npc;
}

function ensureNpcPopulation() {
    const counts = { small: 0, medium: 0, titan: 0, apex: 0 };
    for (const s of snakes.values()) {
        if (!s.isBot || !s.alive) continue;
        counts[s.role] = (counts[s.role] || 0) + 1;
    }
    while (counts.small < 10) { spawnNpcForRole('small'); counts.small++; }
    while (counts.medium < 8) { spawnNpcForRole('medium'); counts.medium++; }
    while (counts.titan < 4) { spawnNpcForRole('titan'); counts.titan++; }
    while (counts.apex < 2) { spawnNpcForRole('apex'); counts.apex++; }
}

function dropDeathOrbs(snake) {
    const totalToDrop = Math.max(12, Math.round(snake.mass * 0.72));
    const maxOrbs = Math.min(45, Math.max(8, Math.round(snake.segments.length * 0.45)));
    const perOrb = Math.max(2, Math.round(totalToDrop / maxOrbs));
    const step = Math.max(1, Math.floor(snake.segments.length / maxOrbs));
    for (let i = 0; i < snake.segments.length && i < maxOrbs * step; i += step) {
        const seg = snake.segments[i];
        const jx = (Math.random() - 0.5) * snake.radius * 0.8;
        const jy = (Math.random() - 0.5) * snake.radius * 0.8;
        spawnOrb('loot', { x: seg.x + jx, y: seg.y + jy }, perOrb);
    }
}

function eliminateSnake(victim, killer) {
    if (!victim.alive) return;
    victim.alive = false;
    dropDeathOrbs(victim);

    if (killer && killer.alive && killer.id !== victim.id) {
        killer.kills += 1;
        if (!killer.isBot && killer.socketId && pythonNs) {
            pythonNs.to(killer.socketId).emit('python:kill', {
                victimName: victim.name,
                victimMass: Math.round(victim.mass),
                kills: killer.kills
            });
        }
    }

    if (!victim.isBot && victim.socketId && pythonNs) {
        const survivalSec = Math.max(1, Math.round((Date.now() - victim.bornAt) / 1000));
        pythonNs.to(victim.socketId).emit('python:dead', {
            finalMass: Math.round(victim.mass),
            peakTier: getSizeTier(victim.peakMass),
            kills: victim.kills,
            survivalSec,
            killedBy: killer ? killer.name : 'Arena Boundary',
            hiddenMicroCount: victim.lastHiddenCount || 0
        });
    } else if (!victim.isBot && !victim.socketId && victim.disconnectedAt !== null) {
        if (victim.clientToken && humanByToken.get(victim.clientToken) === victim.id) {
            humanByToken.delete(victim.clientToken);
        }
        snakes.delete(victim.id);
    } else if (victim.isBot) {
        snakes.delete(victim.id);
    }
}

function updateNpcSteering(npc, dt) {
    const head = npc.segments[0];
    if (!head) return;
    npc.aiTimer -= dt;
    if (npc.aiBoostTimer > 0) npc.aiBoostTimer -= dt;

    const distFromCenter = Math.hypot(head.x, head.y);
    if (distFromCenter > WORLD_RADIUS - 420) {
        npc.targetAngle = Math.atan2(-head.y, -head.x);
        npc.boost = false;
        return;
    }

    // Avoid visible rival snake bodies ahead
    const lookDist = Math.max(180, npc.radius * 8.5);
    const lookX = head.x + Math.cos(npc.angle) * lookDist;
    const lookY = head.y + Math.sin(npc.angle) * lookDist;
    for (const other of snakes.values()) {
        if (!other.alive || other.id === npc.id) continue;
        // Respect same scale rule: NPC also doesn't dodge micro-snakes it cannot see
        if (other.radius < npc.radius * HIDE_RATIO) continue;
        const otherHead = other.segments[0];
        if (!otherHead) continue;
        const maxReach = other.segments.length * calcSegmentSpacing(other.radius) + lookDist + npc.radius * 3.5 + other.radius * 2.2;
        if (Math.abs(otherHead.x - head.x) > maxReach || Math.abs(otherHead.y - head.y) > maxReach) continue;
        for (let i = 0; i < other.segments.length; i += 4) {
            const seg = other.segments[i];
            const d = Math.hypot(lookX - seg.x, lookY - seg.y);
            if (d < npc.radius * 3.5 + other.radius * 2.2) {
                npc.targetAngle = Math.atan2(head.y - seg.y, head.x - seg.x);
                npc.boost = npc.mass > 40 && Math.random() < 0.25;
                npc.aiBoostTimer = 0.5;
                return;
            }
        }
    }

    if (npc.aiTimer <= 0) {
        npc.aiTimer = 0.45 + Math.random() * 0.7;
        let bestOrb = null;
        let bestScore = 0;
        const seekRange = Math.max(520, npc.radius * 18);
        for (const o of orbs.values()) {
            const d = Math.hypot(o.x - head.x, o.y - head.y);
            if (d > seekRange || d < 20) continue;
            const score = (o.value * (o.mega || o.loot ? 4 : 1)) / (d + 80);
            if (score > bestScore) {
                bestScore = score;
                bestOrb = o;
            }
        }
        if (bestOrb) {
            npc.targetAngle = Math.atan2(bestOrb.y - head.y, bestOrb.x - head.x);
            npc.boost = Boolean((bestOrb.mega || bestOrb.loot) && npc.mass > 55 && Math.random() < 0.35);
        } else {
            npc.targetAngle = normalizeAngle(npc.angle + (Math.random() - 0.5) * 1.4);
            npc.boost = false;
        }
    }
    if (npc.aiBoostTimer <= 0 && !npc.boost) {
        npc.boost = false;
    }
}

function advanceSnake(snake, dt) {
    if (!snake.alive || snake.segments.length === 0) return;

    if (snake.isBot) {
        updateNpcSteering(snake, dt);
    }

    // Smooth turn rate (massive snakes turn slightly more majestically)
    const diff = normalizeAngle(snake.targetAngle - snake.angle);
    const maxTurn = (5.2 - Math.min(2.0, Math.log10(Math.max(10, snake.mass)) * 0.45)) * dt;
    if (Math.abs(diff) <= maxTurn) {
        snake.angle = snake.targetAngle;
    } else {
        snake.angle = normalizeAngle(snake.angle + Math.sign(diff) * maxTurn);
    }

    const canBoost = snake.boost && snake.mass > 22;
    const activeBoost = canBoost;
    if (activeBoost) {
        const burn = Math.max(6, snake.mass * 0.045) * dt;
        snake.mass = Math.max(18, snake.mass - burn);
        snake.trailAccum += burn;
        if (snake.trailAccum >= Math.max(2, snake.radius * 0.25)) {
            const tail = snake.segments[snake.segments.length - 1];
            spawnOrb('trail', { x: tail.x, y: tail.y }, snake.trailAccum * 0.65);
            snake.trailAccum = 0;
        }
    }

    snake.radius = calcRadius(snake.mass);
    const spacing = calcSegmentSpacing(snake.radius);
    const desiredCount = calcSegmentCount(snake.mass);
    const speed = calcSpeed(snake.radius, activeBoost);

    const head = snake.segments[0];
    head.x += Math.cos(snake.angle) * speed * dt;
    head.y += Math.sin(snake.angle) * speed * dt;

    // Follow-the-leader chain keeps spacing proportional to current thickness
    for (let i = 1; i < snake.segments.length; i++) {
        const prev = snake.segments[i - 1];
        const curr = snake.segments[i];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001) {
            const scale = spacing / dist;
            curr.x = prev.x + dx * scale;
            curr.y = prev.y + dy * scale;
        }
    }

    // Grow segment chain as mass rises
    while (snake.segments.length < desiredCount) {
        const last = snake.segments[snake.segments.length - 1];
        snake.segments.push({ x: last.x, y: last.y });
    }
    if (snake.segments.length > desiredCount) {
        snake.segments.length = desiredCount;
    }

    // Eat nearby orbs
    const eatRadius = snake.radius * 1.48;
    for (const o of orbs.values()) {
        const dx = head.x - o.x;
        const dy = head.y - o.y;
        const reach = eatRadius + o.r;
        if (dx * dx + dy * dy <= reach * reach) {
            snake.mass += o.value;
            if (snake.mass > snake.peakMass) snake.peakMass = snake.mass;
            orbs.delete(o.id);
            snake.ateCount = (snake.ateCount || 0) + 1;
            if (o.mega) snake.ateMega = true;
        }
    }
    snake.radius = calcRadius(snake.mass);
}

function resolveCollisions() {
    const aliveList = Array.from(snakes.values()).filter((s) => s.alive);
    for (const a of aliveList) {
        if (!a.alive) continue;
        const head = a.segments[0];
        if (!head) continue;

        // Arena wall elimination
        if (Math.hypot(head.x, head.y) > WORLD_RADIUS - a.radius * 0.5) {
            eliminateSnake(a, null);
            continue;
        }

        // Snake-vs-snake body collision (scale-fair: giant cannot be killed by invisible micro-snakes!)
        for (const b of aliveList) {
            if (!b.alive || b.id === a.id) continue;
            if (b.radius < a.radius * HIDE_RATIO) {
                continue; // Too tiny to see -> cannot kill giant `a`!
            }
            const bHead = b.segments[0];
            if (!bHead) continue;
            const startIdx = 2; // Skip very tip of opponent head for fair dodging
            const hitDist = a.radius * 0.7 + b.radius * 0.84;
            const maxReach = b.segments.length * calcSegmentSpacing(b.radius) + hitDist;
            if (Math.abs(head.x - bHead.x) > maxReach || Math.abs(head.y - bHead.y) > maxReach) continue;
            const hitSq = hitDist * hitDist;
            let hit = false;
            const stride = b.segments.length > 90 ? 2 : 1;
            for (let i = startIdx; i < b.segments.length; i += stride) {
                const seg = b.segments[i];
                const dx = head.x - seg.x;
                const dy = head.y - seg.y;
                if (dx * dx + dy * dy <= hitSq) {
                    hit = true;
                    break;
                }
            }
            if (hit) {
                eliminateSnake(a, b);
                break;
            }
        }
    }
}

export function buildClientSnapshot(viewer, viewWidth = 1280, viewHeight = 720, options = {}) {
    const {
        knownOrbs = null,
        forceFullOrbs = false,
        includeMeta = true,
        precomputedRanked = null,
        precomputedLeaderboard = null
    } = options;

    const head = viewer.segments[0] || { x: 0, y: 0 };
    const zoom = calcCameraZoom(viewer.radius);
    const minVisibleRadius = viewer.radius * HIDE_RATIO;
    const halfDiag = Math.hypot(viewWidth, viewHeight) / (2 * zoom) + 260;

    const visibleSnakes = [];
    const radar = includeMeta ? [] : null;
    let hiddenMicroCount = 0;

    for (const s of snakes.values()) {
        if (!s.alive) continue;
        const isSelf = s.id === viewer.id;
        if (!isSelf && s.radius < minVisibleRadius) {
            hiddenMicroCount += 1;
            continue;
        }

        const sh = s.segments[0];
        if (!sh) continue;

        if (radar && (isSelf || s.mass > 0)) {
            radar.push({
                id: s.id,
                x: Math.round(sh.x),
                y: Math.round(sh.y),
                r: Math.round(s.radius),
                self: isSelf,
                bot: s.isBot
            });
        }

        // Viewport bounding cull
        const margin = halfDiag + s.segments.length * calcSegmentSpacing(s.radius) * 0.55;
        const nearHead = Math.hypot(sh.x - head.x, sh.y - head.y) <= margin;
        const tail = s.segments[s.segments.length - 1] || sh;
        const nearTail = Math.hypot(tail.x - head.x, tail.y - head.y) <= margin;

        if (isSelf || nearHead || nearTail) {
            visibleSnakes.push({
                id: s.id,
                name: s.name,
                skinId: s.skinId,
                isBot: s.isBot,
                isSelf,
                mass: Math.round(s.mass),
                radius: Number(s.radius.toFixed(1)),
                angle: Number(s.angle.toFixed(3)),
                boost: Boolean(s.boost && s.mass > 22),
                pts: downsampleSegments(s.segments, 24)
            });
        }
    }

    viewer.lastHiddenCount = hiddenMicroCount;

    // Cull orbs outside view OR too microscopic to see at current zoom, then delta-encode
    const visibleOrbs = [];
    for (const o of orbs.values()) {
        if (Math.abs(o.x - head.x) > halfDiag || Math.abs(o.y - head.y) > halfDiag) continue;
        if (!o.mega && !o.loot && o.r * zoom < 1.65) continue;
        visibleOrbs.push(o);
        if (visibleOrbs.length >= 160) break;
    }

    const oa = [];
    const od = [];
    if (knownOrbs) {
        if (forceFullOrbs) knownOrbs.clear();
        const seen = new Set();
        for (let i = 0; i < visibleOrbs.length; i++) {
            const o = visibleOrbs[i];
            seen.add(o.id);
            if (!knownOrbs.has(o.id)) {
                oa.push([
                    o.id,
                    Math.round(o.x),
                    Math.round(o.y),
                    Number(o.r.toFixed(1)),
                    o.colorIdx ?? 0,
                    (o.mega ? 1 : 0) | (o.loot ? 2 : 0)
                ]);
                knownOrbs.add(o.id);
            }
        }
        for (const id of knownOrbs) {
            if (!seen.has(id) || !orbs.has(id)) {
                od.push(id);
                knownOrbs.delete(id);
            }
        }
    } else {
        for (let i = 0; i < visibleOrbs.length; i++) {
            const o = visibleOrbs[i];
            oa.push([
                o.id,
                Math.round(o.x),
                Math.round(o.y),
                Number(o.r.toFixed(1)),
                o.colorIdx ?? 0,
                (o.mega ? 1 : 0) | (o.loot ? 2 : 0)
            ]);
        }
    }

    // Mega orbs also appear on radar on meta ticks
    if (radar) {
        for (const o of orbs.values()) {
            if (o.mega) {
                radar.push({
                    id: `o_${o.id}`,
                    x: Math.round(o.x),
                    y: Math.round(o.y),
                    r: Math.round(o.r),
                    orb: true
                });
            }
        }
    }

    const ranked = precomputedRanked || Array.from(snakes.values())
        .filter((s) => s.alive)
        .sort((a, b) => b.mass - a.mass);

    const myRank = ranked.findIndex((s) => s.id === viewer.id) + 1;

    const snap = {
        worldRadius: WORLD_RADIUS,
        hideRatio: HIDE_RATIO,
        fadeStartRatio: FADE_START_RATIO,
        self: {
            id: viewer.id,
            x: Math.round(head.x),
            y: Math.round(head.y),
            angle: Number(viewer.angle.toFixed(3)),
            mass: Math.round(viewer.mass),
            radius: Number(viewer.radius.toFixed(1)),
            length: Math.round(viewer.segments.length * calcSegmentSpacing(viewer.radius)),
            zoom: Number(zoom.toFixed(4)),
            tier: getSizeTier(viewer.mass),
            kills: viewer.kills,
            alive: viewer.alive,
            boost: Boolean(viewer.boost && viewer.mass > 22),
            rank: myRank || ranked.length,
            totalSnakes: ranked.length,
            hiddenMicroCount,
            minVisibleRadius: Number(minVisibleRadius.toFixed(1)),
            ate: viewer.ateCount || 0,
            ateMega: Boolean(viewer.ateMega)
        },
        snakes: visibleSnakes,
        oa,
        od
    };

    if (forceFullOrbs || !knownOrbs) {
        snap.orbsReset = true;
    }

    if (includeMeta) {
        const baseLb = precomputedLeaderboard || ranked.slice(0, 10).map((s) => ({
            id: s.id,
            name: s.name,
            mass: Math.round(s.mass),
            isBot: s.isBot
        }));
        snap.leaderboard = baseLb.map((e) => ({ ...e, isSelf: e.id === viewer.id }));
        snap.radar = radar;
    }

    return snap;
}

export function buildBinaryClientFrame(viewer, viewWidth = 1280, viewHeight = 720, options = {}) {
    const {
        netState = null,
        forceReset = false,
        includeMeta = true,
        precomputedRanked = null,
        precomputedLeaderboard = null,
        overrideSelfAlive = null,
        overrideSelfNetId = null,
        ackSeq = 0
    } = options;

    const knownOrbs = netState ? netState.knownOrbs : null;
    const knownSnakes = netState ? netState.knownSnakes : null;
    if (forceReset) {
        if (knownOrbs) knownOrbs.clear();
        if (knownSnakes) knownSnakes.clear();
    }

    const head = viewer.segments[0] || { x: 0, y: 0 };
    const zoom = calcCameraZoom(viewer.radius);
    const minVisibleRadius = viewer.radius * HIDE_RATIO;
    const halfDiag = Math.hypot(viewWidth, viewHeight) / (2 * zoom) + 260;

    const addedSnakes = [];
    const updatedSnakes = [];
    const seenSnakeNetIds = new Set();
    const radar = includeMeta ? [] : null;
    let hiddenMicroCount = 0;

    for (const s of snakes.values()) {
        if (!s.alive) continue;
        const isSelf = s.id === viewer.id;
        if (!isSelf && s.radius < minVisibleRadius) {
            hiddenMicroCount += 1;
            continue;
        }

        const sh = s.segments[0];
        if (!sh) continue;

        if (radar && (isSelf || s.mass > 0)) {
            radar.push({
                x: sh.x,
                y: sh.y,
                r: s.radius,
                flags: (isSelf ? 1 : 0) | (s.isBot ? 2 : 0)
            });
        }

        const margin = halfDiag + s.segments.length * calcSegmentSpacing(s.radius) * 0.55;
        const nearHead = Math.hypot(sh.x - head.x, sh.y - head.y) <= margin;
        const tail = s.segments[s.segments.length - 1] || sh;
        const nearTail = Math.hypot(tail.x - head.x, tail.y - head.y) <= margin;

        if (isSelf || nearHead || nearTail) {
            const nid = s.netId || 1;
            seenSnakeNetIds.add(nid);
            const boost = Boolean(s.boost && s.mass > 22);
            if (!knownSnakes || !knownSnakes.has(nid)) {
                const nameBuf = Buffer.from(String(s.name || 'Serpent').slice(0, 20), 'utf8').subarray(0, 255);
                const flatPts = downsampleSegments(s.segments, 12);
                addedSnakes.push({
                    netId: nid,
                    skinIdx: s.skinIdx ?? 0,
                    flags: (s.isBot ? 1 : 0) | (isSelf ? 2 : 0) | (boost ? 4 : 0),
                    angleByte: encodeAngleByte(s.angle),
                    mass: Math.max(0, Math.round(s.mass)),
                    radius10: Math.min(65535, Math.round(s.radius * 10)),
                    nameBuf,
                    flatPts,
                    ptCount: flatPts.length >> 1
                });
                if (knownSnakes) knownSnakes.add(nid);
            } else {
                updatedSnakes.push({
                    netId: nid,
                    headX: clampInt16(sh.x),
                    headY: clampInt16(sh.y),
                    angleByte: encodeAngleByte(s.angle),
                    flags: boost ? 1 : 0,
                    mass: Math.max(0, Math.round(s.mass))
                });
            }
        }
    }

    const removedSnakes = [];
    if (knownSnakes) {
        for (const nid of knownSnakes) {
            if (!seenSnakeNetIds.has(nid)) {
                removedSnakes.push(nid);
                knownSnakes.delete(nid);
            }
        }
    }

    viewer.lastHiddenCount = hiddenMicroCount;

    // Viewport/zoom orb culling + delta tracking
    const visibleOrbs = [];
    for (const o of orbs.values()) {
        if (Math.abs(o.x - head.x) > halfDiag || Math.abs(o.y - head.y) > halfDiag) continue;
        if (!o.mega && !o.loot && o.r * zoom < 1.65) continue;
        visibleOrbs.push(o);
        if (visibleOrbs.length >= 160) break;
    }

    const oa = [];
    const od = [];
    if (knownOrbs) {
        const seenOrbs = new Set();
        for (let i = 0; i < visibleOrbs.length; i++) {
            const o = visibleOrbs[i];
            seenOrbs.add(o.id);
            if (!knownOrbs.has(o.id)) {
                oa.push(o);
                knownOrbs.add(o.id);
            }
        }
        for (const id of knownOrbs) {
            if (!seenOrbs.has(id) || !orbs.has(id)) {
                od.push(id);
                knownOrbs.delete(id);
            }
        }
    } else {
        for (let i = 0; i < visibleOrbs.length; i++) {
            oa.push(visibleOrbs[i]);
        }
    }

    if (radar) {
        for (const o of orbs.values()) {
            if (o.mega) {
                radar.push({ x: o.x, y: o.y, r: o.r, flags: 4 });
            }
        }
    }

    const ranked = precomputedRanked || Array.from(snakes.values())
        .filter((s) => s.alive)
        .sort((a, b) => b.mass - a.mass);
    const myRank = ranked.findIndex((s) => s.id === viewer.id) + 1;

    const lbItems = includeMeta
        ? (precomputedLeaderboard || ranked.slice(0, 10).map((s) => ({
            netId: s.netId || 1,
            id: s.id,
            name: s.name,
            mass: Math.round(s.mass),
            isBot: s.isBot
        }))).slice(0, 255).map((e) => ({
            netId: e.netId || 1,
            mass: Math.max(0, Math.round(e.mass)),
            flags: (e.isBot ? 1 : 0) | (e.id === viewer.id ? 2 : 0),
            nameBuf: Buffer.from(String(e.name || 'Serpent').slice(0, 20), 'utf8').subarray(0, 255)
        }))
        : [];

    const rmSnakes = removedSnakes.slice(0, 255);
    const addSnakes = addedSnakes.slice(0, 255);
    const updSnakes = updatedSnakes.slice(0, 255);
    const radarItems = radar ? radar.slice(0, 65535) : [];

    // Compute exact total buffer length
    let totalBytes = 32; // Header
    totalBytes += 1 + rmSnakes.length * 2;
    totalBytes += 1;
    for (let i = 0; i < addSnakes.length; i++) {
        totalBytes += 12 + addSnakes[i].nameBuf.length + 1 + addSnakes[i].ptCount * 4;
    }
    totalBytes += 1 + updSnakes.length * 12;
    totalBytes += 2 + od.length * 4;
    totalBytes += 2 + oa.length * 11;
    if (includeMeta) {
        totalBytes += 1;
        for (let i = 0; i < lbItems.length; i++) {
            totalBytes += 8 + lbItems[i].nameBuf.length;
        }
        totalBytes += 2 + radarItems.length * 6;
    }

    const buf = Buffer.allocUnsafe(totalBytes);
    let off = 0;

    const selfAlive = overrideSelfAlive !== null ? overrideSelfAlive : viewer.alive;
    const selfBoost = Boolean(viewer.boost && viewer.mass > 22);
    const resetOrbsFlag = forceReset || !knownOrbs;
    const resetSnakesFlag = forceReset || !knownSnakes;
    const headerFlags =
        (selfAlive ? 1 : 0) |
        (selfBoost ? 2 : 0) |
        (viewer.ateMega ? 4 : 0) |
        (resetOrbsFlag ? 8 : 0) |
        (resetSnakesFlag ? 16 : 0) |
        (includeMeta ? 32 : 0);

    // 32-byte Header
    buf.writeUInt8(1, off); off += 1;
    buf.writeUInt8(headerFlags, off); off += 1;
    buf.writeUInt16LE(ackSeq & 0xffff, off); off += 2;
    buf.writeUInt16LE((overrideSelfNetId ?? viewer.netId ?? 1) & 0xffff, off); off += 2;
    buf.writeInt16LE(clampInt16(head.x), off); off += 2;
    buf.writeInt16LE(clampInt16(head.y), off); off += 2;
    buf.writeUInt8(encodeAngleByte(viewer.angle), off); off += 1;
    buf.writeUInt8(Math.min(255, viewer.ateCount || 0), off); off += 1;
    buf.writeUInt32LE(Math.max(0, Math.round(viewer.mass)), off); off += 4;
    buf.writeUInt16LE(Math.min(65535, Math.round(viewer.radius * 10)), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, Math.round(zoom * 10000)), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, viewer.kills || 0), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, myRank || ranked.length), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, ranked.length), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, hiddenMicroCount), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, Math.round(viewer.segments.length * calcSegmentSpacing(viewer.radius))), off); off += 2;
    buf.writeUInt16LE(Math.min(65535, Math.round(minVisibleRadius * 10)), off); off += 2;

    // Removed snakes
    buf.writeUInt8(rmSnakes.length, off); off += 1;
    for (let i = 0; i < rmSnakes.length; i++) {
        buf.writeUInt16LE(rmSnakes[i] & 0xffff, off); off += 2;
    }

    // Added snakes
    buf.writeUInt8(addSnakes.length, off); off += 1;
    for (let i = 0; i < addSnakes.length; i++) {
        const s = addSnakes[i];
        buf.writeUInt16LE(s.netId & 0xffff, off); off += 2;
        buf.writeUInt8(s.skinIdx & 0xff, off); off += 1;
        buf.writeUInt8(s.flags & 0xff, off); off += 1;
        buf.writeUInt8(s.angleByte & 0xff, off); off += 1;
        buf.writeUInt32LE(s.mass, off); off += 4;
        buf.writeUInt16LE(s.radius10, off); off += 2;
        buf.writeUInt8(s.nameBuf.length, off); off += 1;
        s.nameBuf.copy(buf, off); off += s.nameBuf.length;
        buf.writeUInt8(s.ptCount, off); off += 1;
        for (let p = 0; p < s.ptCount; p++) {
            buf.writeInt16LE(clampInt16(s.flatPts[p * 2]), off); off += 2;
            buf.writeInt16LE(clampInt16(s.flatPts[p * 2 + 1]), off); off += 2;
        }
    }

    // Updated snakes (12 bytes each: head-only!)
    buf.writeUInt8(updSnakes.length, off); off += 1;
    for (let i = 0; i < updSnakes.length; i++) {
        const u = updSnakes[i];
        buf.writeUInt16LE(u.netId & 0xffff, off); off += 2;
        buf.writeInt16LE(u.headX, off); off += 2;
        buf.writeInt16LE(u.headY, off); off += 2;
        buf.writeUInt8(u.angleByte & 0xff, off); off += 1;
        buf.writeUInt8(u.flags & 0xff, off); off += 1;
        buf.writeUInt32LE(u.mass, off); off += 4;
    }

    // Removed orbs
    buf.writeUInt16LE(od.length, off); off += 2;
    for (let i = 0; i < od.length; i++) {
        buf.writeUInt32LE(od[i] >>> 0, off); off += 4;
    }

    // Added orbs (11 bytes each)
    buf.writeUInt16LE(oa.length, off); off += 2;
    for (let i = 0; i < oa.length; i++) {
        const o = oa[i];
        buf.writeUInt32LE(o.id >>> 0, off); off += 4;
        buf.writeInt16LE(clampInt16(o.x), off); off += 2;
        buf.writeInt16LE(clampInt16(o.y), off); off += 2;
        buf.writeUInt16LE(Math.min(65535, Math.round(o.r * 10)), off); off += 2;
        buf.writeUInt8(((o.colorIdx ?? 0) & 0x0f) | (o.mega ? 16 : 0) | (o.loot ? 32 : 0), off); off += 1;
    }

    // Optional meta
    if (includeMeta) {
        buf.writeUInt8(lbItems.length, off); off += 1;
        for (let i = 0; i < lbItems.length; i++) {
            const e = lbItems[i];
            buf.writeUInt16LE(e.netId & 0xffff, off); off += 2;
            buf.writeUInt32LE(e.mass, off); off += 4;
            buf.writeUInt8(e.flags & 0xff, off); off += 1;
            buf.writeUInt8(e.nameBuf.length, off); off += 1;
            e.nameBuf.copy(buf, off); off += e.nameBuf.length;
        }

        buf.writeUInt16LE(radarItems.length, off); off += 2;
        for (let i = 0; i < radarItems.length; i++) {
            const b = radarItems[i];
            buf.writeInt16LE(clampInt16(b.x), off); off += 2;
            buf.writeInt16LE(clampInt16(b.y), off); off += 2;
            buf.writeUInt8(Math.min(255, Math.round(b.r / 2)), off); off += 1;
            buf.writeUInt8(b.flags & 0xff, off); off += 1;
        }
    }

    return buf;
}

function stepSimulation() {
    const now = Date.now();
    const dt = Math.min(0.1, Math.max(0.01, (now - lastTickMs) / 1000));
    lastTickMs = now;
    lastTickTime = now;
    tickCounter += 1;

    seedOrbs();
    ensureNpcPopulation();

    for (const s of snakes.values()) {
        if (!s.isBot && s.disconnectedAt !== null && now - s.disconnectedAt > RECONNECT_GRACE_MS) {
            if (s.clientToken && humanByToken.get(s.clientToken) === s.id) {
                humanByToken.delete(s.clientToken);
            }
            snakes.delete(s.id);
            continue;
        }
        if (s.alive) {
            s.ateCount = 0;
            s.ateMega = false;
            advanceSnake(s, dt);
        }
    }
    resolveCollisions();

    if (pythonNs && humanBySocket.size > 0) {
        const includeMeta = tickCounter % META_TICK_STRIDE === 0;
        const ranked = Array.from(snakes.values())
            .filter((s) => s.alive)
            .sort((a, b) => b.mass - a.mass);
        const precomputedLeaderboard = includeMeta
            ? ranked.slice(0, 10).map((s) => ({
                netId: s.netId || 1,
                id: s.id,
                name: s.name,
                mass: Math.round(s.mass),
                isBot: s.isBot
            }))
            : null;
        const fallbackTarget = ranked[0] || null;

        for (const [socketId, snakeId] of humanBySocket.entries()) {
            const sock = pythonNs.sockets.get(socketId);
            if (!sock || !sock.connected) continue;
            // Skip tick cleanly without mutating delta tracking if transport is backpressured
            if (sock.conn?.transport?.writable === false) continue;
            const viewer = snakes.get(snakeId);
            if (!viewer) continue;

            let netState = clientNetStateBySocket.get(socketId);
            let forceReset = false;
            if (!netState) {
                netState = { knownOrbs: new Set(), knownSnakes: new Set() };
                clientNetStateBySocket.set(socketId, netState);
                forceReset = true;
            }

            const target = viewer.alive ? viewer : (fallbackTarget || viewer);
            const frameBuf = buildBinaryClientFrame(target, 1280, 720, {
                netState,
                forceReset,
                includeMeta,
                precomputedRanked: ranked,
                precomputedLeaderboard,
                overrideSelfAlive: viewer.alive ? null : false,
                overrideSelfNetId: viewer.alive ? null : viewer.netId,
                ackSeq: viewer.lastInputSeq || 0
            });
            sock.emit('b', frameBuf);
        }
    }
}

function startLoopIfNeeded() {
    if (tickHandle) return;
    seedOrbs();
    ensureNpcPopulation();
    lastTickMs = Date.now();
    tickHandle = setInterval(() => {
        if (!hasActiveHumans()) {
            clearInterval(tickHandle);
            tickHandle = null;
            return;
        }
        try {
            stepSimulation();
        } catch (err) {
            console.error('[Python.io] Simulation tick error:', err);
        }
    }, TICK_MS);
}

export function getPythonArenaInfo() {
    let aliveHumans = 0;
    let aliveBots = 0;
    let topMass = 0;
    for (const s of snakes.values()) {
        if (!s.alive) continue;
        if (s.isBot) aliveBots++;
        else aliveHumans++;
        if (s.mass > topMass) topMass = s.mass;
    }
    return {
        worldRadius: WORLD_RADIUS,
        hideRatio: HIDE_RATIO,
        fadeStartRatio: FADE_START_RATIO,
        onlineHumans: aliveHumans,
        npcCount: aliveBots || TARGET_NPC_COUNT,
        topMass: Math.round(topMass),
        lastTickAt: lastTickTime
    };
}

export function initPythonGame(io, sessionMiddleware, passport) {
    const ns = io.of('/python');
    pythonNs = ns;

    if (sessionMiddleware) {
        ns.use((socket, next) => sessionMiddleware(socket.request, {}, next));
    }
    if (passport) {
        ns.use((socket, next) => passport.initialize()(socket.request, {}, next));
        ns.use((socket, next) => passport.session()(socket.request, {}, next));
    }

    ns.on('connection', (socket) => {
        const manifestUser = socket.request?.user || null;

        const spawnPlayer = (payload = {}) => {
            const clientToken = sanitizeToken(payload.clientToken);

            const existingId = humanBySocket.get(socket.id);
            if (existingId) {
                const old = snakes.get(existingId);
                if (old?.clientToken && humanByToken.get(old.clientToken) === existingId) {
                    humanByToken.delete(old.clientToken);
                }
                snakes.delete(existingId);
                humanBySocket.delete(socket.id);
            }
            if (clientToken) {
                const tokenId = humanByToken.get(clientToken);
                if (tokenId) {
                    const old = snakes.get(tokenId);
                    if (old?.socketId) humanBySocket.delete(old.socketId);
                    snakes.delete(tokenId);
                    humanByToken.delete(clientToken);
                }
            }

            const defaultName = manifestUser?.username || `Python${Math.floor(100 + Math.random() * 899)}`;
            const name = String(payload.name || defaultName).trim().slice(0, 20) || defaultName;
            const skinId = VALID_SKIN_IDS.has(payload.skinId) ? payload.skinId : 'emerald';
            const pos = randomInCircle(WORLD_RADIUS - 900);
            const id = `p_${playerSeq++}_${socket.id.slice(0, 6)}`;

            const snake = createSnakeEntity({
                id,
                name,
                skinId,
                isBot: false,
                mass: 24,
                x: pos.x,
                y: pos.y,
                socketId: socket.id,
                clientToken
            });
            snakes.set(id, snake);
            humanBySocket.set(socket.id, id);
            if (clientToken) humanByToken.set(clientToken, id);
            startLoopIfNeeded();

            const netState = { knownOrbs: new Set(), knownSnakes: new Set() };
            clientNetStateBySocket.set(socket.id, netState);

            socket.emit('python:joined', {
                id,
                netId: snake.netId,
                name: snake.name,
                skinId: snake.skinId,
                resumed: false,
                worldRadius: WORLD_RADIUS,
                hideRatio: HIDE_RATIO,
                fadeStartRatio: FADE_START_RATIO
            });
            socket.emit('b', buildBinaryClientFrame(snake, 1280, 720, {
                netState,
                forceReset: true,
                includeMeta: true,
                ackSeq: snake.lastInputSeq || 0
            }));
        };

        const resumePlayer = (payload = {}) => {
            const clientToken = sanitizeToken(payload.clientToken);
            let id = humanBySocket.get(socket.id);
            let snake = id ? snakes.get(id) : null;

            if ((!snake || !snake.alive) && clientToken) {
                id = humanByToken.get(clientToken);
                snake = id ? snakes.get(id) : null;
            }

            if (snake && !snake.isBot && snake.alive) {
                if (snake.socketId && snake.socketId !== socket.id) {
                    humanBySocket.delete(snake.socketId);
                    clientNetStateBySocket.delete(snake.socketId);
                }
                snake.socketId = socket.id;
                snake.disconnectedAt = null;
                humanBySocket.set(socket.id, snake.id);
                if (clientToken) {
                    snake.clientToken = clientToken;
                    humanByToken.set(clientToken, snake.id);
                }
                startLoopIfNeeded();

                const netState = { knownOrbs: new Set(), knownSnakes: new Set() };
                clientNetStateBySocket.set(socket.id, netState);

                socket.emit('python:joined', {
                    id: snake.id,
                    netId: snake.netId,
                    name: snake.name,
                    skinId: snake.skinId,
                    resumed: true,
                    worldRadius: WORLD_RADIUS,
                    hideRatio: HIDE_RATIO,
                    fadeStartRatio: FADE_START_RATIO
                });
                socket.emit('b', buildBinaryClientFrame(snake, 1280, 720, {
                    netState,
                    forceReset: true,
                    includeMeta: true,
                    ackSeq: snake.lastInputSeq || 0
                }));
                return;
            }

            spawnPlayer(payload);
        };

        socket.on('python:join', spawnPlayer);
        socket.on('python:respawn', spawnPlayer);
        socket.on('python:resume', resumePlayer);

        socket.on('python:ping', (clientTs, ack) => {
            if (typeof ack === 'function') ack(clientTs);
            else socket.emit('python:pong', clientTs);
        });

        // 4-byte binary input: [uint16LE seq, uint8 angleByte, uint8 flags]
        socket.on('i', (raw) => {
            const id = humanBySocket.get(socket.id);
            const snake = id ? snakes.get(id) : null;
            if (!snake || !snake.alive || !raw) return;
            const buf = Buffer.isBuffer(raw)
                ? raw
                : raw instanceof ArrayBuffer
                    ? Buffer.from(raw)
                    : ArrayBuffer.isView(raw)
                        ? Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength)
                        : null;
            if (!buf || buf.length < 4) return;
            const seq = buf.readUInt16LE(0);
            const angle = decodeAngleByte(buf.readUInt8(2));
            const boost = (buf.readUInt8(3) & 1) !== 0;
            snake.targetAngle = normalizeAngle(angle);
            snake.boost = boost;
            snake.lastInputSeq = seq;
        });

        // Legacy JSON input fallback
        socket.on('python:input', (payload = {}) => {
            const id = humanBySocket.get(socket.id);
            const snake = id ? snakes.get(id) : null;
            if (!snake || !snake.alive) return;
            if (Number.isFinite(Number(payload.angle))) {
                snake.targetAngle = normalizeAngle(Number(payload.angle));
            }
            if (typeof payload.boost === 'boolean') {
                snake.boost = payload.boost;
            }
            if (Number.isFinite(Number(payload.seq))) {
                snake.lastInputSeq = Number(payload.seq) & 0xffff;
            }
        });

        socket.on('python:leave', () => {
            const id = humanBySocket.get(socket.id);
            humanBySocket.delete(socket.id);
            clientNetStateBySocket.delete(socket.id);
            if (id) {
                const snake = snakes.get(id);
                if (snake?.clientToken && humanByToken.get(snake.clientToken) === id) {
                    humanByToken.delete(snake.clientToken);
                }
                snakes.delete(id);
            }
        });

        socket.on('disconnect', () => {
            const id = humanBySocket.get(socket.id);
            humanBySocket.delete(socket.id);
            clientNetStateBySocket.delete(socket.id);
            if (!id) return;
            const snake = snakes.get(id);
            if (snake && snake.alive && snake.clientToken) {
                snake.socketId = null;
                snake.boost = false;
                snake.disconnectedAt = Date.now();
            } else {
                if (snake?.clientToken && humanByToken.get(snake.clientToken) === id) {
                    humanByToken.delete(snake.clientToken);
                }
                snakes.delete(id);
            }
        });
    });

    return ns;
}
