// Full 60fps local Solo AI Arena mirroring backend/services/pythonGame.js rules.
// Runs entirely on-device with zero network delay and full endless-growth + scale-visibility culling.

import {
  ClientOrb,
  DeathSummary,
  LeaderboardEntry,
  ORB_PALETTE,
  RadarBlip,
  SelfSnapshot
} from '../types/game';
import { SKIN_IDS } from './binaryProtocol';
import {
  calcCameraZoom,
  calcRadius,
  calcSegmentCount,
  calcSegmentSpacing,
  calcSpeed,
  calcTurnRate,
  getSizeTier,
  normalizeAngle
} from './physics';
import { RenderSnake, RenderWorld } from './worldState';

export const OFFLINE_WORLD_RADIUS = 5200;
export const OFFLINE_HIDE_RATIO = 0.22;
export const OFFLINE_FADE_START_RATIO = 0.34;
const TARGET_AMBIENT_ORBS = 460;
const MAX_TOTAL_ORBS = 760;

const NPC_NAMES = [
  'MossViper', 'PineCoil', 'RiverFang', 'StarMamba', 'RidgeBoa',
  'SunSerpent', 'JadeSlither', 'CedarNoodle', 'QuartzWorm', 'GlacierCoil',
  'EmberScale', 'CloudDrake', 'OzarkAdder', 'CopperTail', 'EchoWyrm',
  'ThunderKrait', 'SagePython', 'BrambleFang', 'AuroraSlink', 'CanyonCoil',
  'FrostMamba', 'TitanScales', 'NovaSerpent', 'CometTail', 'TimberViper',
  'MesaRattler', 'PeakBoa', 'MeadowFang'
];

type NpcRole = 'small' | 'medium' | 'titan' | 'apex' | 'human';

interface OfflineSnake {
  id: number;
  name: string;
  skinId: string;
  isBot: boolean;
  alive: boolean;
  mass: number;
  peakMass: number;
  radius: number;
  angle: number;
  targetAngle: number;
  boost: boolean;
  kills: number;
  bornAt: number;
  segments: [number, number][];
  aiTimer: number;
  aiBoostTimer: number;
  trailAccum: number;
  lastHiddenCount: number;
  role: NpcRole;
}

export interface OfflineStepEvents {
  ateCount: number;
  ateMega: boolean;
  kills: { victimName: string; victimMass: number }[];
  death: DeathSummary | null;
}

function randomInCircle(maxRadius: number): { x: number; y: number } {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.sqrt(Math.random()) * maxRadius;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist };
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function calcSimSegmentCount(mass: number): number {
  return Math.min(96, calcSegmentCount(mass));
}

function calcSimSpacing(mass: number, radius: number, simCount: number): number {
  const fullLen = (calcSegmentCount(mass) - 1) * calcSegmentSpacing(radius);
  return fullLen / Math.max(1, simCount - 1);
}

function downsamplePts(segments: [number, number][], maxPoints: number): [number, number][] {
  const len = segments.length;
  if (len <= maxPoints) return segments;
  const out: [number, number][] = new Array(maxPoints);
  const step = (len - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    out[i] = segments[Math.min(len - 1, Math.round(i * step))];
  }
  return out;
}

export class OfflineArena implements RenderWorld {
  public worldRadius = OFFLINE_WORLD_RADIUS;
  public hideRatio = OFFLINE_HIDE_RATIO;
  public fadeStartRatio = OFFLINE_FADE_START_RATIO;
  public selfMeta: SelfSnapshot | null = null;
  public leaderboard: LeaderboardEntry[] = [];
  public radar: RadarBlip[] = [];
  public orbs = new Map<number, ClientOrb>();

  private orbValues = new Map<number, number>();
  private snakes = new Map<number, OfflineSnake>();
  private playerId: number | null = null;
  private orbSeq = 1;
  private snakeSeq = 1;
  private metaAccum = 0;
  private seeded = false;

  public startGame(name: string, skinId: string): { initialAngle: number } {
    if (!this.seeded) {
      this.seedOrbs();
      this.ensureNpcPopulation();
      this.seeded = true;
    }

    if (this.playerId !== null) {
      this.snakes.delete(this.playerId);
      this.playerId = null;
    }

    const cleanName = String(name || 'Serpent').trim().slice(0, 20) || 'Serpent';
    const validSkin = (SKIN_IDS as readonly string[]).includes(skinId) ? skinId : 'emerald';
    const pos = randomInCircle(this.worldRadius - 900);
    const player = this.createSnake({
      name: cleanName,
      skinId: validSkin,
      isBot: false,
      mass: 24,
      x: pos.x,
      y: pos.y,
      role: 'human'
    });
    this.playerId = player.id;
    this.snakes.set(player.id, player);

    this.ensureNpcPopulation();
    this.refreshMeta();
    return { initialAngle: player.angle };
  }

  public stopGame() {
    if (this.playerId !== null) {
      this.snakes.delete(this.playerId);
      this.playerId = null;
    }
  }

  public step(dt: number, inputAngle: number, inputBoost: boolean): OfflineStepEvents {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const events: OfflineStepEvents = {
      ateCount: 0,
      ateMega: false,
      kills: [],
      death: null
    };

    if (!this.seeded) {
      this.seedOrbs();
      this.ensureNpcPopulation();
      this.seeded = true;
    }

    this.seedOrbs();
    this.ensureNpcPopulation();

    const player = this.playerId !== null ? this.snakes.get(this.playerId) || null : null;
    if (player && player.alive) {
      player.targetAngle = normalizeAngle(inputAngle);
      player.boost = inputBoost;
    }

    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      const eaten = this.advanceSnake(s, safeDt);
      if (s.id === this.playerId) {
        events.ateCount = eaten.ateCount;
        events.ateMega = eaten.ateMega;
      }
    }

    this.resolveCollisions(events);

    this.metaAccum += safeDt;
    if (this.metaAccum >= 0.25 || events.death !== null) {
      this.metaAccum = 0;
      this.refreshMeta();
    } else {
      this.refreshSelfMetaFast();
    }

    return events;
  }

  public getCameraTarget(): { x: number; y: number; zoom: number } | null {
    const viewer = this.getViewerSnake();
    if (!viewer || viewer.segments.length === 0) return null;
    const head = viewer.segments[0];
    return {
      x: head[0],
      y: head[1],
      zoom: calcCameraZoom(viewer.radius)
    };
  }

  public getRenderSnakes(): RenderSnake[] {
    const viewer = this.getViewerSnake();
    if (!viewer || viewer.segments.length === 0) return [];
    const vHead = viewer.segments[0];
    const zoom = calcCameraZoom(viewer.radius);
    const minVisibleRadius = viewer.radius * this.hideRatio;
    const halfDiag = Math.hypot(1280, 720) / (2 * zoom) + 420;

    const out: RenderSnake[] = [];
    for (const s of this.snakes.values()) {
      if (!s.alive || s.segments.length === 0) continue;
      const isSelf = s.id === this.playerId;
      if (!isSelf && s.radius < minVisibleRadius) continue;

      const sh = s.segments[0];
      const tail = s.segments[s.segments.length - 1];
      const margin = halfDiag + calcSegmentSpacing(s.radius) * calcSegmentCount(s.mass) * 0.55;
      const nearHead = Math.hypot(sh[0] - vHead[0], sh[1] - vHead[1]) <= margin;
      const nearTail = Math.hypot(tail[0] - vHead[0], tail[1] - vHead[1]) <= margin;

      if (isSelf || nearHead || nearTail) {
        out.push({
          id: String(s.id),
          name: s.name,
          skinId: s.skinId,
          isBot: s.isBot,
          isSelf,
          mass: Math.round(s.mass),
          radius: Number(s.radius.toFixed(1)),
          angle: s.angle,
          boost: Boolean(s.boost && s.mass > 22),
          pts: downsamplePts(s.segments, isSelf ? 44 : 30)
        });
      }
    }
    return out;
  }

  private getViewerSnake(): OfflineSnake | null {
    if (this.playerId !== null) {
      const p = this.snakes.get(this.playerId);
      if (p && p.alive) return p;
    }
    let best: OfflineSnake | null = null;
    for (const s of this.snakes.values()) {
      if (s.alive && (!best || s.mass > best.mass)) best = s;
    }
    return best;
  }

  private getPlayerMass(): number {
    if (this.playerId === null) return 0;
    const p = this.snakes.get(this.playerId);
    return p && p.alive ? p.mass : 0;
  }

  private createSnake(opts: {
    name: string;
    skinId: string;
    isBot: boolean;
    mass: number;
    x: number;
    y: number;
    role: NpcRole;
  }): OfflineSnake {
    const safeMass = Math.max(15, opts.mass);
    const radius = calcRadius(safeMass);
    const simCount = calcSimSegmentCount(safeMass);
    const spacing = calcSimSpacing(safeMass, radius, simCount);
    const angle = Math.random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const segments: [number, number][] = new Array(simCount);
    for (let i = 0; i < simCount; i++) {
      segments[i] = [opts.x - cos * i * spacing, opts.y - sin * i * spacing];
    }
    return {
      id: this.snakeSeq++,
      name: opts.name,
      skinId: opts.skinId,
      isBot: opts.isBot,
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
      aiTimer: Math.random() * 1.2,
      aiBoostTimer: 0,
      trailAccum: 0,
      lastHiddenCount: 0,
      role: opts.role
    };
  }

  private spawnOrb(
    kind: 'small' | 'medium' | 'mega' | 'loot' | 'trail',
    forcedPos?: { x: number; y: number },
    forcedValue?: number
  ) {
    if (this.orbs.size >= MAX_TOTAL_ORBS && kind !== 'loot') return;
    const pos = forcedPos || randomInCircle(this.worldRadius - 140);
    const topMass = this.getPlayerMass();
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
      value = Math.max(30, Math.round(Math.max(400, topMass) * 0.028));
      r = Math.min(95, 22 + Math.pow(value, 0.36) * 2.2);
      mega = true;
    } else if (kind === 'loot') {
      value = Math.max(4, Math.round(forcedValue || 8));
      r = Math.min(90, 10 + Math.pow(value, 0.36) * 1.8);
      mega = value >= 28;
    } else {
      value = Math.max(1, Math.round(forcedValue || 1));
      r = Math.min(34, 6 + Math.pow(value, 0.35) * 1.3);
    }

    const id = this.orbSeq++;
    const colorIdx = Math.floor(Math.random() * ORB_PALETTE.length);
    this.orbs.set(id, {
      id,
      x: Math.max(-this.worldRadius + 40, Math.min(this.worldRadius - 40, pos.x)),
      y: Math.max(-this.worldRadius + 40, Math.min(this.worldRadius - 40, pos.y)),
      r,
      colorIdx,
      mega,
      loot: kind === 'loot',
      eatenAt: 0
    });
    this.orbValues.set(id, value);
  }

  private seedOrbs() {
    while (this.orbs.size < TARGET_AMBIENT_ORBS) {
      const roll = Math.random();
      if (roll < 0.72) this.spawnOrb('small');
      else if (roll < 0.94) this.spawnOrb('medium');
      else this.spawnOrb('mega');
    }
  }

  private spawnNpcForRole(role: 'small' | 'medium' | 'titan' | 'apex') {
    const pos = randomInCircle(this.worldRadius - 520);
    const topHuman = Math.max(120, this.getPlayerMass());
    let mass = 30;
    if (role === 'small') mass = 18 + Math.random() * 42;
    else if (role === 'medium') mass = 120 + Math.random() * 520;
    else if (role === 'titan') mass = 900 + Math.random() * 2300;
    else mass = Math.max(1400, topHuman * (0.55 + Math.random() * 0.6));

    const name = NPC_NAMES[(this.snakeSeq + Math.floor(Math.random() * NPC_NAMES.length)) % NPC_NAMES.length];
    const skinId = pickRandom(SKIN_IDS);
    const npc = this.createSnake({ name, skinId, isBot: true, mass, x: pos.x, y: pos.y, role });
    this.snakes.set(npc.id, npc);
  }

  private ensureNpcPopulation() {
    let small = 0;
    let medium = 0;
    let titan = 0;
    let apex = 0;
    for (const s of this.snakes.values()) {
      if (!s.isBot || !s.alive) continue;
      if (s.role === 'small') small++;
      else if (s.role === 'medium') medium++;
      else if (s.role === 'titan') titan++;
      else if (s.role === 'apex') apex++;
    }
    while (small < 10) { this.spawnNpcForRole('small'); small++; }
    while (medium < 8) { this.spawnNpcForRole('medium'); medium++; }
    while (titan < 4) { this.spawnNpcForRole('titan'); titan++; }
    while (apex < 2) { this.spawnNpcForRole('apex'); apex++; }
  }

  private updateNpcSteering(npc: OfflineSnake, dt: number) {
    const head = npc.segments[0];
    if (!head) return;
    npc.aiTimer -= dt;
    if (npc.aiBoostTimer > 0) npc.aiBoostTimer -= dt;

    if (Math.hypot(head[0], head[1]) > this.worldRadius - 420) {
      npc.targetAngle = Math.atan2(-head[1], -head[0]);
      npc.boost = false;
      return;
    }

    const lookDist = Math.max(180, npc.radius * 8.5);
    const lookX = head[0] + Math.cos(npc.angle) * lookDist;
    const lookY = head[1] + Math.sin(npc.angle) * lookDist;
    for (const other of this.snakes.values()) {
      if (!other.alive || other.id === npc.id) continue;
      if (other.radius < npc.radius * this.hideRatio) continue;
      const otherHead = other.segments[0];
      if (!otherHead) continue;
      const maxReach =
        calcSegmentCount(other.mass) * calcSegmentSpacing(other.radius) +
        lookDist +
        npc.radius * 3.5 +
        other.radius * 2.2;
      if (Math.abs(otherHead[0] - head[0]) > maxReach || Math.abs(otherHead[1] - head[1]) > maxReach) {
        continue;
      }
      for (let i = 0; i < other.segments.length; i += 3) {
        const seg = other.segments[i];
        const d = Math.hypot(lookX - seg[0], lookY - seg[1]);
        if (d < npc.radius * 3.5 + other.radius * 2.2) {
          npc.targetAngle = Math.atan2(head[1] - seg[1], head[0] - seg[0]);
          npc.boost = npc.mass > 40 && Math.random() < 0.25;
          npc.aiBoostTimer = 0.5;
          return;
        }
      }
    }

    if (npc.aiTimer <= 0) {
      npc.aiTimer = 0.45 + Math.random() * 0.7;
      let bestOrb: ClientOrb | null = null;
      let bestScore = 0;
      const seekRange = Math.max(520, npc.radius * 18);
      for (const o of this.orbs.values()) {
        const dx = o.x - head[0];
        const dy = o.y - head[1];
        if (Math.abs(dx) > seekRange || Math.abs(dy) > seekRange) continue;
        const d = Math.hypot(dx, dy);
        if (d > seekRange || d < 20) continue;
        const val = this.orbValues.get(o.id) || 2;
        const score = (val * (o.mega || o.loot ? 4 : 1)) / (d + 80);
        if (score > bestScore) {
          bestScore = score;
          bestOrb = o;
        }
      }
      if (bestOrb) {
        npc.targetAngle = Math.atan2(bestOrb.y - head[1], bestOrb.x - head[0]);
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

  private advanceSnake(snake: OfflineSnake, dt: number): { ateCount: number; ateMega: boolean } {
    if (snake.isBot) {
      this.updateNpcSteering(snake, dt);
    }

    const diff = normalizeAngle(snake.targetAngle - snake.angle);
    const maxTurn = calcTurnRate(snake.mass) * dt;
    if (Math.abs(diff) <= maxTurn) {
      snake.angle = snake.targetAngle;
    } else {
      snake.angle = normalizeAngle(snake.angle + Math.sign(diff) * maxTurn);
    }

    const activeBoost = snake.boost && snake.mass > 22;
    if (activeBoost) {
      const burn = Math.max(6, snake.mass * 0.045) * dt;
      snake.mass = Math.max(18, snake.mass - burn);
      snake.trailAccum += burn;
      if (snake.trailAccum >= Math.max(2, snake.radius * 0.25)) {
        const tail = snake.segments[snake.segments.length - 1];
        this.spawnOrb('trail', { x: tail[0], y: tail[1] }, snake.trailAccum * 0.65);
        snake.trailAccum = 0;
      }
    }

    snake.radius = calcRadius(snake.mass);
    const desiredCount = calcSimSegmentCount(snake.mass);
    const spacing = calcSimSpacing(snake.mass, snake.radius, desiredCount);
    const speed = calcSpeed(snake.radius, activeBoost);

    const head = snake.segments[0];
    head[0] += Math.cos(snake.angle) * speed * dt;
    head[1] += Math.sin(snake.angle) * speed * dt;

    for (let i = 1; i < snake.segments.length; i++) {
      const prev = snake.segments[i - 1];
      const curr = snake.segments[i];
      const dx = curr[0] - prev[0];
      const dy = curr[1] - prev[1];
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001) {
        const scale = spacing / dist;
        curr[0] = prev[0] + dx * scale;
        curr[1] = prev[1] + dy * scale;
      }
    }

    while (snake.segments.length < desiredCount) {
      const last = snake.segments[snake.segments.length - 1];
      snake.segments.push([last[0], last[1]]);
    }
    if (snake.segments.length > desiredCount) {
      snake.segments.length = desiredCount;
    }

    // Consume nearby orbs
    let ateCount = 0;
    let ateMega = false;
    const eatRadius = snake.radius * 1.48;
    for (const o of this.orbs.values()) {
      const dx = head[0] - o.x;
      const dy = head[1] - o.y;
      const reach = eatRadius + o.r;
      if (dx * dx + dy * dy <= reach * reach) {
        const value = this.orbValues.get(o.id) || 2;
        snake.mass += value;
        if (snake.mass > snake.peakMass) snake.peakMass = snake.mass;
        this.orbs.delete(o.id);
        this.orbValues.delete(o.id);
        ateCount += 1;
        if (o.mega) ateMega = true;
      }
    }
    snake.radius = calcRadius(snake.mass);
    return { ateCount, ateMega };
  }

  private dropDeathOrbs(snake: OfflineSnake) {
    const totalToDrop = Math.max(12, Math.round(snake.mass * 0.72));
    const maxOrbs = Math.min(45, Math.max(8, Math.round(snake.segments.length * 0.45)));
    const perOrb = Math.max(2, Math.round(totalToDrop / maxOrbs));
    const step = Math.max(1, Math.floor(snake.segments.length / maxOrbs));
    for (let i = 0; i < snake.segments.length && i < maxOrbs * step; i += step) {
      const seg = snake.segments[i];
      const jx = (Math.random() - 0.5) * snake.radius * 0.8;
      const jy = (Math.random() - 0.5) * snake.radius * 0.8;
      this.spawnOrb('loot', { x: seg[0] + jx, y: seg[1] + jy }, perOrb);
    }
  }

  private eliminateSnake(victim: OfflineSnake, killer: OfflineSnake | null, events: OfflineStepEvents) {
    if (!victim.alive) return;
    victim.alive = false;
    this.dropDeathOrbs(victim);

    if (killer && killer.alive && killer.id !== victim.id) {
      killer.kills += 1;
      if (killer.id === this.playerId) {
        events.kills.push({ victimName: victim.name, victimMass: Math.round(victim.mass) });
      }
    }

    if (victim.id === this.playerId) {
      events.death = {
        finalMass: Math.round(victim.mass),
        peakTier: getSizeTier(victim.peakMass),
        kills: victim.kills,
        survivalSec: Math.max(1, Math.round((Date.now() - victim.bornAt) / 1000)),
        killedBy: killer ? killer.name : 'Arena Boundary',
        hiddenMicroCount: victim.lastHiddenCount || 0
      };
    } else if (victim.isBot) {
      this.snakes.delete(victim.id);
    }
  }

  private resolveCollisions(events: OfflineStepEvents) {
    const aliveList = Array.from(this.snakes.values()).filter((s) => s.alive);
    for (const a of aliveList) {
      if (!a.alive) continue;
      const head = a.segments[0];
      if (!head) continue;

      if (Math.hypot(head[0], head[1]) > this.worldRadius - a.radius * 0.5) {
        this.eliminateSnake(a, null, events);
        continue;
      }

      for (const b of aliveList) {
        if (!b.alive || b.id === a.id) continue;
        // Scale-fair rule: invisible micro-snakes cannot eliminate giants
        if (b.radius < a.radius * this.hideRatio) continue;
        const bHead = b.segments[0];
        if (!bHead) continue;
        const hitDist = a.radius * 0.7 + b.radius * 0.84;
        const maxReach = calcSegmentCount(b.mass) * calcSegmentSpacing(b.radius) + hitDist;
        if (Math.abs(head[0] - bHead[0]) > maxReach || Math.abs(head[1] - bHead[1]) > maxReach) {
          continue;
        }
        const hitSq = hitDist * hitDist;
        const stride = b.segments.length > 64 ? 2 : 1;
        let hit = false;
        for (let i = 2; i < b.segments.length; i += stride) {
          const seg = b.segments[i];
          const dx = head[0] - seg[0];
          const dy = head[1] - seg[1];
          if (dx * dx + dy * dy <= hitSq) {
            hit = true;
            break;
          }
        }
        if (hit) {
          this.eliminateSnake(a, b, events);
          break;
        }
      }
    }
  }

  private refreshSelfMetaFast() {
    const viewer = this.getViewerSnake();
    if (!viewer || !this.selfMeta) return;
    const head = viewer.segments[0];
    const minVisibleRadius = viewer.radius * this.hideRatio;
    this.selfMeta = {
      ...this.selfMeta,
      id: String(viewer.id),
      x: Math.round(head[0]),
      y: Math.round(head[1]),
      angle: viewer.angle,
      mass: Math.round(viewer.mass),
      radius: Number(viewer.radius.toFixed(1)),
      length: Math.round(calcSegmentCount(viewer.mass) * calcSegmentSpacing(viewer.radius)),
      zoom: Number(calcCameraZoom(viewer.radius).toFixed(4)),
      tier: getSizeTier(viewer.mass),
      kills: viewer.kills,
      alive: viewer.id === this.playerId ? viewer.alive : false,
      boost: Boolean(viewer.boost && viewer.mass > 22),
      minVisibleRadius: Number(minVisibleRadius.toFixed(1))
    };
  }

  private refreshMeta() {
    const viewer = this.getViewerSnake();
    if (!viewer) return;
    const minVisibleRadius = viewer.radius * this.hideRatio;
    const radar: RadarBlip[] = [];
    let hiddenMicroCount = 0;

    const ranked: OfflineSnake[] = [];
    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      ranked.push(s);
      const isSelf = s.id === viewer.id;
      if (!isSelf && s.radius < minVisibleRadius) {
        hiddenMicroCount += 1;
        continue;
      }
      const sh = s.segments[0];
      radar.push({
        id: isSelf ? 'self' : `r_${s.id}`,
        x: Math.round(sh[0]),
        y: Math.round(sh[1]),
        r: Math.round(s.radius),
        self: isSelf,
        bot: s.isBot
      });
    }
    viewer.lastHiddenCount = hiddenMicroCount;

    for (const o of this.orbs.values()) {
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

    ranked.sort((a, b) => b.mass - a.mass);
    const myRank = ranked.findIndex((s) => s.id === viewer.id) + 1;
    const head = viewer.segments[0];

    this.leaderboard = ranked.slice(0, 10).map((s) => ({
      id: String(s.id),
      name: s.name,
      mass: Math.round(s.mass),
      isBot: s.isBot,
      isSelf: s.id === this.playerId
    }));
    this.radar = radar;
    this.selfMeta = {
      id: String(viewer.id),
      x: Math.round(head[0]),
      y: Math.round(head[1]),
      angle: viewer.angle,
      mass: Math.round(viewer.mass),
      radius: Number(viewer.radius.toFixed(1)),
      length: Math.round(calcSegmentCount(viewer.mass) * calcSegmentSpacing(viewer.radius)),
      zoom: Number(calcCameraZoom(viewer.radius).toFixed(4)),
      tier: getSizeTier(viewer.mass),
      kills: viewer.kills,
      alive: viewer.id === this.playerId ? viewer.alive : false,
      boost: Boolean(viewer.boost && viewer.mass > 22),
      rank: myRank || ranked.length,
      totalSnakes: ranked.length,
      hiddenMicroCount,
      minVisibleRadius: Number(minVisibleRadius.toFixed(1))
    };
  }
}
