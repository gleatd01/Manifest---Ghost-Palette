import {
  ClientOrb,
  LeaderboardEntry,
  PythonStateSnapshot,
  RadarBlip,
  SelfSnapshot,
  SnakeSnapshot
} from '../types/game';
import {
  calcCameraZoom,
  calcSegmentCount,
  calcSegmentSpacing,
  calcSpeed,
  calcTurnRate,
  normalizeAngle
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

interface PredictedSelf {
  id: string;
  name: string;
  skinId: string;
  mass: number;
  radius: number;
  angle: number;
  boost: boolean;
  segments: [number, number][];
  targetHeadX: number;
  targetHeadY: number;
  hasAuthTarget: boolean;
}

interface RemoteSnakeState {
  meta: SnakeSnapshot;
  smoothPts: [number, number][];
  targetPts: [number, number][];
  angle: number;
  speed: number;
  extrapSec: number;
}

function unpackFlatPts(flat: number[]): [number, number][] {
  const count = flat.length >> 1;
  const out: [number, number][] = new Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = [flat[i * 2], flat[i * 2 + 1]];
  }
  return out;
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

export class ClientWorldState {
  public worldRadius = 5200;
  public hideRatio = 0.22;
  public fadeStartRatio = 0.34;
  public selfMeta: SelfSnapshot | null = null;
  public leaderboard: LeaderboardEntry[] = [];
  public radar: RadarBlip[] = [];
  public orbs = new Map<number, ClientOrb>();

  private predictedSelf: PredictedSelf | null = null;
  private remoteSnakes = new Map<string, RemoteSnakeState>();

  public reset() {
    this.predictedSelf = null;
    this.remoteSnakes.clear();
    this.orbs.clear();
    this.selfMeta = null;
    this.leaderboard = [];
    this.radar = [];
  }

  public applySnapshot(
    snap: PythonStateSnapshot,
    rttMs: number
  ): { isFreshSelf: boolean; initialAngle: number } {
    this.worldRadius = snap.worldRadius;
    this.hideRatio = snap.hideRatio;
    this.fadeStartRatio = snap.fadeStartRatio;
    this.selfMeta = snap.self;

    if (snap.leaderboard) this.leaderboard = snap.leaderboard;
    if (snap.radar) this.radar = snap.radar;

    // Apply delta orb updates
    if (snap.orbsReset) {
      this.orbs.clear();
    }
    if (snap.od) {
      for (let i = 0; i < snap.od.length; i++) {
        this.orbs.delete(snap.od[i]);
      }
    }
    if (snap.oa) {
      for (let i = 0; i < snap.oa.length; i++) {
        const [id, x, y, r, colorIdx, flags] = snap.oa[i];
        this.orbs.set(id, {
          id,
          x,
          y,
          r,
          colorIdx,
          mega: (flags & 1) !== 0,
          loot: (flags & 2) !== 0,
          eatenAt: 0
        });
      }
    }

    let isFreshSelf = false;
    let initialAngle = snap.self.angle ?? 0;
    const seenRemoteIds = new Set<string>();

    for (let i = 0; i < snap.snakes.length; i++) {
      const sn = snap.snakes[i];
      if (sn.isSelf && snap.self.alive) {
        const authPts = unpackFlatPts(sn.pts);
        if (authPts.length === 0) continue;
        const desiredSegs = calcRenderSegmentCount(sn.mass);

        if (!this.predictedSelf || this.predictedSelf.id !== sn.id) {
          this.predictedSelf = {
            id: sn.id,
            name: sn.name,
            skinId: sn.skinId,
            mass: sn.mass,
            radius: sn.radius,
            angle: sn.angle,
            boost: sn.boost,
            segments: resamplePts(authPts, desiredSegs),
            targetHeadX: authPts[0][0],
            targetHeadY: authPts[0][1],
            hasAuthTarget: false
          };
          isFreshSelf = true;
          initialAngle = sn.angle;
        } else {
          const self = this.predictedSelf;
          self.mass = sn.mass;
          self.radius = sn.radius;
          self.name = sn.name;
          self.skinId = sn.skinId;

          // Adjust segment count smoothly as snake grows/shrinks
          while (self.segments.length < desiredSegs) {
            const tail = self.segments[self.segments.length - 1];
            self.segments.push([tail[0], tail[1]]);
          }
          if (self.segments.length > desiredSegs) {
            self.segments.length = desiredSegs;
          }

          // Half-RTT forward-compensated authoritative head target
          const oneWaySec = Math.min(0.14, Math.max(0.015, rttMs / 2000));
          const spd = calcSpeed(sn.radius, sn.boost);
          const estX = authPts[0][0] + Math.cos(sn.angle) * spd * oneWaySec;
          const estY = authPts[0][1] + Math.sin(sn.angle) * spd * oneWaySec;
          const errDist = Math.hypot(estX - self.segments[0][0], estY - self.segments[0][1]);

          if (errDist > Math.max(280, sn.radius * 10)) {
            self.segments = resamplePts(authPts, desiredSegs);
            self.angle = sn.angle;
            self.hasAuthTarget = false;
          } else {
            self.targetHeadX = estX;
            self.targetHeadY = estY;
            self.hasAuthTarget = true;
          }
        }
      } else if (!sn.isSelf) {
        seenRemoteIds.add(sn.id);
        const targetPts = unpackFlatPts(sn.pts);
        if (targetPts.length === 0) continue;
        const speed = calcSpeed(sn.radius, sn.boost);
        const existing = this.remoteSnakes.get(sn.id);
        if (!existing) {
          this.remoteSnakes.set(sn.id, {
            meta: sn,
            smoothPts: targetPts.map((p) => [p[0], p[1]]),
            targetPts,
            angle: sn.angle,
            speed,
            extrapSec: 0
          });
        } else {
          existing.meta = sn;
          existing.targetPts = targetPts;
          existing.angle = sn.angle;
          existing.speed = speed;
          existing.extrapSec = 0;
        }
      }
    }

    for (const id of this.remoteSnakes.keys()) {
      if (!seenRemoteIds.has(id)) {
        this.remoteSnakes.delete(id);
      }
    }

    if (!snap.self.alive) {
      this.predictedSelf = null;
    }

    return { isFreshSelf, initialAngle };
  }

  public step(dt: number, inputAngle: number, inputBoost: boolean) {
    const nowMs = performance.now();

    if (this.predictedSelf && this.predictedSelf.segments.length > 0) {
      const self = this.predictedSelf;

      // Immediate 60fps local steering matching server turn curve
      const diff = normalizeAngle(inputAngle - self.angle);
      const maxTurn = calcTurnRate(self.mass) * dt;
      if (Math.abs(diff) <= maxTurn) {
        self.angle = normalizeAngle(inputAngle);
      } else {
        self.angle = normalizeAngle(self.angle + Math.sign(diff) * maxTurn);
      }

      self.boost = inputBoost && self.mass > 22;
      const speed = calcSpeed(self.radius, self.boost);
      const dx = Math.cos(self.angle) * speed * dt;
      const dy = Math.sin(self.angle) * speed * dt;

      const head = self.segments[0];
      head[0] += dx;
      head[1] += dy;

      // Gentle drift reconciliation toward half-RTT-compensated authoritative head
      if (self.hasAuthTarget) {
        self.targetHeadX += dx;
        self.targetHeadY += dy;
        const ex = self.targetHeadX - head[0];
        const ey = self.targetHeadY - head[1];
        const corrAlpha = 1 - Math.exp(-5.5 * dt);
        let cx = ex * corrAlpha;
        let cy = ey * corrAlpha;
        const cLen = Math.hypot(cx, cy);
        const maxCorr = speed * dt * 0.6;
        if (cLen > maxCorr && cLen > 0.001) {
          const s = maxCorr / cLen;
          cx *= s;
          cy *= s;
        }
        head[0] += cx;
        head[1] += cy;
      }

      // Clamp head softly inside arena wall
      const maxR = this.worldRadius - self.radius * 0.5;
      const hDist = Math.hypot(head[0], head[1]);
      if (hDist > maxR && hDist > 0.001) {
        const s = maxR / hDist;
        head[0] *= s;
        head[1] *= s;
      }

      // Maintain visual body length matching authoritative spine length
      const serverCount = calcSegmentCount(self.mass);
      const serverLen = (serverCount - 1) * calcSegmentSpacing(self.radius);
      const spacing = serverLen / Math.max(1, self.segments.length - 1);
      followChain(self.segments, spacing);

      // Instant local orb consumption feedback (re-appears after 500ms if server disagreed)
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

    // Smooth remote snake extrapolation & interpolation
    const ptsAlpha = 1 - Math.exp(-16 * dt);
    for (const r of this.remoteSnakes.values()) {
      if (r.targetPts.length === 0) continue;
      if (r.extrapSec < 0.16) {
        const step = r.speed * dt;
        r.targetPts[0][0] += Math.cos(r.angle) * step;
        r.targetPts[0][1] += Math.sin(r.angle) * step;
        r.extrapSec += dt;
      }
      if (r.smoothPts.length !== r.targetPts.length) {
        const tMax = Math.max(1, r.targetPts.length - 1);
        const sMax = Math.max(1, r.smoothPts.length - 1);
        r.smoothPts = r.targetPts.map((pt, i) => {
          const prevIdx = Math.min(sMax, Math.round((i / tMax) * sMax));
          const p = r.smoothPts[prevIdx] || pt;
          return [p[0] + (pt[0] - p[0]) * ptsAlpha, p[1] + (pt[1] - p[1]) * ptsAlpha];
        });
      } else {
        for (let i = 0; i < r.targetPts.length; i++) {
          r.smoothPts[i][0] += (r.targetPts[i][0] - r.smoothPts[i][0]) * ptsAlpha;
          r.smoothPts[i][1] += (r.targetPts[i][1] - r.smoothPts[i][1]) * ptsAlpha;
        }
      }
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
        id: r.meta.id,
        name: r.meta.name,
        skinId: r.meta.skinId,
        isBot: r.meta.isBot,
        isSelf: false,
        mass: r.meta.mass,
        radius: r.meta.radius,
        angle: r.angle,
        boost: r.meta.boost,
        pts: r.smoothPts
      });
    }
    if (this.predictedSelf && this.predictedSelf.segments.length > 0) {
      const s = this.predictedSelf;
      out.push({
        id: s.id,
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
