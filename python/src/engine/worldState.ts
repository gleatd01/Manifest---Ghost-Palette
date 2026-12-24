import {
  ClientOrb,
  LeaderboardEntry,
  RadarBlip,
  SelfSnapshot
} from '../types/game';
import { DecodedBinaryFrame } from './binaryProtocol';
import {
  calcCameraZoom,
  calcRadius,
  calcSegmentCount,
  calcSegmentSpacing,
  calcSpeed,
  calcTurnRate,
  getSizeTier,
  normalizeAngle,
  stepHeadPoint
} from './physics';

export interface RenderSnake {
  id: string;
  name: string;
  skinId: string;
  isBot: boolean;
  isSelf: boolean;
  mass: number;
  radius: number;
  angle: number;
  boost: boolean;
  pts: [number, number][];
}

interface PendingInput {
  seq: number;
  angle: number;
  boost: boolean;
  dt: number;
  sentAt: number;
}

interface PredictedSelf {
  netId: number;
  name: string;
  skinId: string;
  mass: number;
  radius: number;
  angle: number;
  boost: boolean;
  segments: [number, number][];
  smoothErrX: number;
  smoothErrY: number;
}

interface RemoteSnakeState {
  netId: number;
  name: string;
  skinId: string;
  isBot: boolean;
  mass: number;
  radius: number;
  angle: number;
  boost: boolean;
  speed: number;
  targetHeadX: number;
  targetHeadY: number;
  extrapSec: number;
  segments: [number, number][];
}

function resamplePts(src: [number, number][], count: number): [number, number][] {
  if (src.length === 0) return [];
  if (count <= 1 || src.length === 1) return [[src[0][0], src[0][1]]];
  const out: [number, number][] = new Array(count);
  const srcMax = src.length - 1;
  const dstMax = count - 1;
  for (let i = 0; i < count; i++) {
    const f = (i / dstMax) * srcMax;
    const i0 = Math.floor(f);
    const i1 = Math.min(srcMax, i0 + 1);
    const t = f - i0;
    out[i] = [
      src[i0][0] + (src[i1][0] - src[i0][0]) * t,
      src[i0][1] + (src[i1][1] - src[i0][1]) * t
    ];
  }
  return out;
}

function calcRenderSegmentCount(mass: number): number {
  return Math.min(44, Math.max(14, Math.round(calcSegmentCount(mass) * 0.65)));
}

function followChain(segments: [number, number][], spacing: number) {
  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const curr = segments[i];
    const dx = curr[0] - prev[0];
    const dy = curr[1] - prev[1];
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      const scale = spacing / dist;
      curr[0] = prev[0] + dx * scale;
      curr[1] = prev[1] + dy * scale;
    }
  }
}

function buildInitialChain(x: number, y: number, angle: number, count: number, spacing: number): [number, number][] {
  const segs: [number, number][] = new Array(count);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    segs[i] = [x - cos * i * spacing, y - sin * i * spacing];
  }
  return segs;
}

function adjustSegmentCount(segments: [number, number][], desired: number) {
  while (segments.length < desired) {
    const tail = segments[segments.length - 1];
    segments.push([tail[0], tail[1]]);
  }
  if (segments.length > desired) {
    segments.length = desired;
  }
}

function seqDiff16(a: number, b: number): number {
  return ((a - b) << 16) >> 16;
}

export interface RenderWorld {
  worldRadius: number;
  hideRatio: number;
  fadeStartRatio: number;
  selfMeta: SelfSnapshot | null;
  leaderboard: LeaderboardEntry[];
  radar: RadarBlip[];
  orbs: Map<number, ClientOrb>;
  getCameraTarget(): { x: number; y: number; zoom: number } | null;
  getRenderSnakes(): RenderSnake[];
}

export class ClientWorldState implements RenderWorld {
  public worldRadius = 5200;
  public hideRatio = 0.22;
  public fadeStartRatio = 0.34;
  public selfMeta: SelfSnapshot | null = null;
  public leaderboard: LeaderboardEntry[] = [];
  public radar: RadarBlip[] = [];
  public orbs = new Map<number, ClientOrb>();

  private predictedSelf: PredictedSelf | null = null;
  private remoteSnakes = new Map<number, RemoteSnakeState>();
  private pendingInputs: PendingInput[] = [];
  private lastInputSentAt = 0;

  public reset() {
    this.predictedSelf = null;
    this.remoteSnakes.clear();
    this.orbs.clear();
    this.pendingInputs = [];
    this.selfMeta = null;
    this.leaderboard = [];
    this.radar = [];
  }

  public recordInput(seq: number, angle: number, boost: boolean, dtSec: number) {
    const now = performance.now();
    this.lastInputSentAt = now;
    this.pendingInputs.push({
      seq: seq & 0xffff,
      angle,
      boost,
      dt: Math.min(0.1, Math.max(0.01, dtSec)),
      sentAt: now
    });
    if (this.pendingInputs.length > 48) {
      this.pendingInputs.splice(0, this.pendingInputs.length - 48);
    }
  }

  public applyBinaryFrame(
    frame: DecodedBinaryFrame,
    liveAngle: number,
    liveBoost: boolean
  ): { isFreshSelf: boolean; initialAngle: number; byteLength: number } {
    this.selfMeta = {
      id: String(frame.selfNetId),
      x: frame.selfHeadX,
      y: frame.selfHeadY,
      angle: frame.selfAngle,
      mass: frame.selfMass,
      radius: frame.selfRadius,
      length: frame.selfLength,
      zoom: frame.selfZoom,
      tier: getSizeTier(frame.selfMass),
      kills: frame.selfKills,
      alive: frame.selfAlive,
      boost: frame.selfBoost,
      rank: frame.selfRank,
      totalSnakes: frame.totalSnakes,
      hiddenMicroCount: frame.hiddenMicroCount,
      minVisibleRadius: frame.minVisibleRadius,
      ate: frame.ateCount,
      ateMega: frame.ateMega
    };

    if (frame.hasMeta) {
      if (frame.leaderboard) {
        this.leaderboard = frame.leaderboard.map((e) => ({
          id: String(e.netId),
          name: e.name,
          mass: e.mass,
          isBot: e.isBot,
          isSelf: e.isSelf
        }));
      }
      if (frame.radar) {
        this.radar = frame.radar.map((b, idx) => ({
          id: b.orb ? `o_${idx}` : b.self ? 'self' : `r_${idx}`,
          x: b.x,
          y: b.y,
          r: b.r,
          self: b.self,
          bot: b.bot,
          orb: b.orb
        }));
      }
    }

    // Apply delta orb updates
    if (frame.orbsReset) {
      this.orbs.clear();
    }
    for (let i = 0; i < frame.removedOrbs.length; i++) {
      this.orbs.delete(frame.removedOrbs[i]);
    }
    for (let i = 0; i < frame.addedOrbs.length; i++) {
      const o = frame.addedOrbs[i];
      this.orbs.set(o.id, {
        id: o.id,
        x: o.x,
        y: o.y,
        r: o.r,
        colorIdx: o.colorIdx,
        mega: o.mega,
        loot: o.loot,
        eatenAt: 0
      });
    }

    // Apply delta snake removals
    if (frame.snakesReset) {
      this.remoteSnakes.clear();
    } else {
      for (let i = 0; i < frame.removedSnakes.length; i++) {
        this.remoteSnakes.delete(frame.removedSnakes[i]);
      }
    }

    let isFreshSelf = false;
    let initialAngle = frame.selfAngle;
    let selfAdded = false;

    // Newly visible snakes (full metadata + initial 12-point spine)
    for (let i = 0; i < frame.addedSnakes.length; i++) {
      const s = frame.addedSnakes[i];
      const desiredSegs = calcRenderSegmentCount(s.mass);
      const spacing = ((calcSegmentCount(s.mass) - 1) * calcSegmentSpacing(s.radius)) / Math.max(1, desiredSegs - 1);
      const segs = s.pts.length >= 2
        ? resamplePts(s.pts, desiredSegs)
        : buildInitialChain(s.pts[0]?.[0] ?? 0, s.pts[0]?.[1] ?? 0, s.angle, desiredSegs, spacing);

      if (s.isSelf && frame.selfAlive) {
        selfAdded = true;
        if (!this.predictedSelf || this.predictedSelf.netId !== s.netId) {
          this.predictedSelf = {
            netId: s.netId,
            name: s.name,
            skinId: s.skinId,
            mass: s.mass,
            radius: s.radius,
            angle: s.angle,
            boost: s.boost,
            segments: segs,
            smoothErrX: 0,
            smoothErrY: 0
          };
          this.pendingInputs = [];
          isFreshSelf = true;
          initialAngle = s.angle;
        }
      } else if (!s.isSelf) {
        this.remoteSnakes.set(s.netId, {
          netId: s.netId,
          name: s.name,
          skinId: s.skinId,
          isBot: s.isBot,
          mass: s.mass,
          radius: s.radius,
          angle: s.angle,
          boost: s.boost,
          speed: calcSpeed(s.radius, s.boost),
          targetHeadX: segs[0][0],
          targetHeadY: segs[0][1],
          extrapSec: 0,
          segments: segs
        });
      }
    }

    // 12-byte head-only remote snake updates
    for (let i = 0; i < frame.updatedSnakes.length; i++) {
      const u = frame.updatedSnakes[i];
      if (frame.selfAlive && u.netId === frame.selfNetId) continue;
      const remote = this.remoteSnakes.get(u.netId);
      if (!remote) continue;
      remote.targetHeadX = u.headX;
      remote.targetHeadY = u.headY;
      remote.angle = u.angle;
      remote.boost = u.boost;
      remote.mass = u.mass;
      remote.radius = calcRadius(u.mass);
      remote.speed = calcSpeed(remote.radius, u.boost);
      remote.extrapSec = 0;
      adjustSegmentCount(remote.segments, calcRenderSegmentCount(u.mass));
    }

    // Handle self reconciliation (CS 1.6 input-sequence replay!)
    if (!frame.selfAlive) {
      this.predictedSelf = null;
      this.pendingInputs = [];
    } else if (!selfAdded) {
      if (!this.predictedSelf || this.predictedSelf.netId !== frame.selfNetId) {
        const desiredSegs = calcRenderSegmentCount(frame.selfMass);
        const spacing = ((calcSegmentCount(frame.selfMass) - 1) * calcSegmentSpacing(frame.selfRadius)) / Math.max(1, desiredSegs - 1);
        this.predictedSelf = {
          netId: frame.selfNetId,
          name: 'Self',
          skinId: 'emerald',
          mass: frame.selfMass,
          radius: frame.selfRadius,
          angle: frame.selfAngle,
          boost: frame.selfBoost,
          segments: buildInitialChain(frame.selfHeadX, frame.selfHeadY, frame.selfAngle, desiredSegs, spacing),
          smoothErrX: 0,
          smoothErrY: 0
        };
        this.pendingInputs = [];
        isFreshSelf = true;
        initialAngle = frame.selfAngle;
      } else {
        const self = this.predictedSelf;
        self.mass = frame.selfMass;
        self.radius = frame.selfRadius;
        adjustSegmentCount(self.segments, calcRenderSegmentCount(frame.selfMass));

        // Prune acknowledged inputs using signed 16-bit sequence wraparound math
        while (this.pendingInputs.length > 0 && seqDiff16(this.pendingInputs[0].seq, frame.ackSeq) <= 0) {
          this.pendingInputs.shift();
        }

        // Replay unacknowledged inputs forward from authoritative server head
        let simX = frame.selfHeadX;
        let simY = frame.selfHeadY;
        let simAngle = frame.selfAngle;
        for (let i = 0; i < this.pendingInputs.length; i++) {
          const inp = this.pendingInputs[i];
          const next = stepHeadPoint(
            simX,
            simY,
            simAngle,
            self.mass,
            self.radius,
            inp.angle,
            inp.boost,
            inp.dt
          );
          simX = next.x;
          simY = next.y;
          simAngle = next.angle;
        }

        // Advance any elapsed tail time since last recorded input
        const tailDt = Math.min(0.08, Math.max(0, (performance.now() - this.lastInputSentAt) / 1000));
        if (tailDt > 0.001) {
          const next = stepHeadPoint(
            simX,
            simY,
            simAngle,
            self.mass,
            self.radius,
            liveAngle,
            liveBoost,
            tailDt
          );
          simX = next.x;
          simY = next.y;
        }

        const errX = simX - self.segments[0][0];
        const errY = simY - self.segments[0][1];
        const errDist = Math.hypot(errX, errY);

        if (errDist > Math.max(320, self.radius * 12)) {
          const desiredSegs = self.segments.length;
          const spacing = ((calcSegmentCount(self.mass) - 1) * calcSegmentSpacing(self.radius)) / Math.max(1, desiredSegs - 1);
          self.segments = buildInitialChain(simX, simY, frame.selfAngle, desiredSegs, spacing);
          self.angle = frame.selfAngle;
          self.smoothErrX = 0;
          self.smoothErrY = 0;
        } else {
          self.smoothErrX = errX;
          self.smoothErrY = errY;
        }
      }
    }

    return { isFreshSelf, initialAngle, byteLength: frame.byteLength };
  }

  public step(dt: number, inputAngle: number, inputBoost: boolean) {
    const nowMs = performance.now();

    if (this.predictedSelf && this.predictedSelf.segments.length > 0) {
      const self = this.predictedSelf;

      // Instant 60fps local steering matching server physics
      const diff = normalizeAngle(inputAngle - self.angle);
      const maxTurn = calcTurnRate(self.mass) * dt;
      if (Math.abs(diff) <= maxTurn) {
        self.angle = normalizeAngle(inputAngle);
      } else {
        self.angle = normalizeAngle(self.angle + Math.sign(diff) * maxTurn);
      }

      self.boost = inputBoost && self.mass > 22;
      const speed = calcSpeed(self.radius, self.boost);
      const head = self.segments[0];
      head[0] += Math.cos(self.angle) * speed * dt;
      head[1] += Math.sin(self.angle) * speed * dt;

      // Smoothly bleed out reconciliation residual without fighting turns
      if (Math.abs(self.smoothErrX) > 0.25 || Math.abs(self.smoothErrY) > 0.25) {
        const bleed = 1 - Math.exp(-8 * dt);
        const cx = self.smoothErrX * bleed;
        const cy = self.smoothErrY * bleed;
        head[0] += cx;
        head[1] += cy;
        self.smoothErrX -= cx;
        self.smoothErrY -= cy;
      }

      // Clamp head softly inside arena wall
      const maxR = this.worldRadius - self.radius * 0.5;
      const hDist = Math.hypot(head[0], head[1]);
      if (hDist > maxR && hDist > 0.001) {
        const s = maxR / hDist;
        head[0] *= s;
        head[1] *= s;
      }

      const serverLen = (calcSegmentCount(self.mass) - 1) * calcSegmentSpacing(self.radius);
      const spacing = serverLen / Math.max(1, self.segments.length - 1);
      followChain(self.segments, spacing);

      // Instant local orb hide feedback (restores after 500ms if server disagreed)
      const eatRadius = self.radius * 1.48;
      for (const o of this.orbs.values()) {
        if (o.eatenAt > 0) {
          if (nowMs - o.eatenAt > 500) o.eatenAt = 0;
          continue;
        }
        const odx = head[0] - o.x;
        const ody = head[1] - o.y;
        const reach = eatRadius + o.r;
        if (odx * odx + ody * ody <= reach * reach) {
          o.eatenAt = nowMs;
        }
      }
    }

    // 60fps local kinematics for remote snakes driven by 12-byte head updates
    const pullAlpha = 1 - Math.exp(-18 * dt);
    for (const r of this.remoteSnakes.values()) {
      if (r.segments.length === 0) continue;
      if (r.extrapSec < 0.14) {
        const step = r.speed * dt;
        r.targetHeadX += Math.cos(r.angle) * step;
        r.targetHeadY += Math.sin(r.angle) * step;
        r.extrapSec += dt;
      }
      const head = r.segments[0];
      head[0] += (r.targetHeadX - head[0]) * pullAlpha;
      head[1] += (r.targetHeadY - head[1]) * pullAlpha;
      const serverLen = (calcSegmentCount(r.mass) - 1) * calcSegmentSpacing(r.radius);
      const spacing = serverLen / Math.max(1, r.segments.length - 1);
      followChain(r.segments, spacing);
    }
  }

  public getCameraTarget(): { x: number; y: number; zoom: number } | null {
    if (this.predictedSelf && this.predictedSelf.segments.length > 0) {
      const head = this.predictedSelf.segments[0];
      return {
        x: head[0],
        y: head[1],
        zoom: this.selfMeta ? this.selfMeta.zoom : calcCameraZoom(this.predictedSelf.radius)
      };
    }
    if (this.selfMeta) {
      return {
        x: this.selfMeta.x,
        y: this.selfMeta.y,
        zoom: this.selfMeta.zoom
      };
    }
    return null;
  }

  public getRenderSnakes(): RenderSnake[] {
    const out: RenderSnake[] = [];
    for (const r of this.remoteSnakes.values()) {
      out.push({
        id: String(r.netId),
        name: r.name,
        skinId: r.skinId,
        isBot: r.isBot,
        isSelf: false,
        mass: r.mass,
        radius: r.radius,
        angle: r.angle,
        boost: r.boost,
        pts: r.segments
      });
    }
    if (this.predictedSelf && this.predictedSelf.segments.length > 0) {
      const s = this.predictedSelf;
      out.push({
        id: String(s.netId),
        name: s.name,
        skinId: s.skinId,
        isBot: false,
        isSelf: true,
        mass: s.mass,
        radius: s.radius,
        angle: s.angle,
        boost: s.boost,
        pts: s.segments
      });
    }
    return out;
  }
}
