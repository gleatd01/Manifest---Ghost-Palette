import { PythonStateSnapshot, SnakeSnapshot } from '../types/game';
import { getSkin } from '../data/skins';

interface BannerText {
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class PythonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cssW = 1280;
  private cssH = 720;
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private smoothSnakes = new Map<string, [number, number][]>();
  private banners: BannerText[] = [];
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }

  public resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    this.cssW = Math.max(320, rect.width || window.innerWidth);
    this.cssH = Math.max(240, rect.height || window.innerHeight);
    this.canvas.width = Math.floor(this.cssW * dpr);
    this.canvas.height = Math.floor(this.cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public pushBanner(text: string, color = '#fde047') {
    this.banners.push({ text, color, life: 2.2, maxLife: 2.2 });
    if (this.banners.length > 4) this.banners.shift();
  }

  public draw(snapshot: PythonStateSnapshot | null, dt: number) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.cssW;
    const h = this.cssH;

    // Deep cosmic background
    const bg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#0d1d2c');
    bg.addColorStop(1, '#050b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (!snapshot) {
      this.drawHexGrid(ctx, w, h, 0, 0, 0.9);
      return;
    }

    const { self, worldRadius, hideRatio, fadeStartRatio } = snapshot;

    // Smooth camera interpolation (adjust zoom slightly on compact phones so view stays fair)
    const screenScale = Math.min(1, Math.min(w, h) / 720);
    const targetZoom = Math.max(0.05, self.zoom * (screenScale < 0.8 ? 0.78 + screenScale * 0.22 : 1));
    const camAlpha = 1 - Math.exp(-10 * dt);
    const zoomAlpha = 1 - Math.exp(-6 * dt);
    this.camX += (self.x - this.camX) * camAlpha;
    this.camY += (self.y - this.camY) * camAlpha;
    this.camZoom += (targetZoom - this.camZoom) * zoomAlpha;

    this.drawHexGrid(ctx, w, h, this.camX, this.camY, this.camZoom);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // Arena circular boundary + subtle danger rim
    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(12, 10 / this.camZoom);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.78)';
    ctx.stroke();
    ctx.lineWidth = Math.max(4, 3 / this.camZoom);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.stroke();

    // Draw orbs
    for (const o of snapshot.orbs) {
      const pulse = 1 + Math.sin(this.time * 4 + o.id) * (o.m ? 0.16 : 0.08);
      const rad = o.r * pulse;
      if (o.m || o.l) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = o.c;
        ctx.beginPath();
        ctx.arc(o.x, o.y, rad * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = o.c;
      ctx.beginPath();
      ctx.arc(o.x, o.y, rad, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright core
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.arc(o.x - rad * 0.24, o.y - rad * 0.24, rad * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Track active snake IDs for smoothing cleanup
    const activeIds = new Set<string>();
    const leaderId = snapshot.leaderboard[0]?.id;

    // Sort snakes smallest->largest so titans visibly slither across the scale plane
    const ordered = [...snapshot.snakes].sort((a, b) => a.radius - b.radius);

    const ptsAlpha = 1 - Math.exp(-18 * dt);
    for (const sn of ordered) {
      activeIds.add(sn.id);
      const pts = this.interpolatePoints(sn.id, sn.pts, ptsAlpha);
      if (pts.length === 0) continue;

      // Smooth fade-out as smaller snakes approach your visibility threshold!
      let alpha = 1;
      if (!sn.isSelf && self.radius > 0) {
        const ratio = sn.radius / self.radius;
        if (ratio < hideRatio) continue;
        if (ratio < fadeStartRatio) {
          alpha = Math.max(0.08, (ratio - hideRatio) / (fadeStartRatio - hideRatio));
        }
      }

      this.drawSnake(ctx, sn, pts, alpha, sn.id === leaderId);
    }

    for (const key of this.smoothSnakes.keys()) {
      if (!activeIds.has(key)) this.smoothSnakes.delete(key);
    }

    ctx.restore();

    // Floating event banners
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.banners.splice(i, 1);
        continue;
      }
      const prog = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life / 0.5);
      ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#050b12';
      ctx.fillText(b.text, w / 2 + 2, h * 0.24 - prog * 28 + 2);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, w / 2, h * 0.24 - prog * 28);
      ctx.restore();
    }
  }

  private interpolatePoints(id: string, target: [number, number][], alpha: number): [number, number][] {
    const prev = this.smoothSnakes.get(id);
    if (!prev || prev.length === 0 || target.length === 0) {
      const copy = target.map((p) => [p[0], p[1]] as [number, number]);
      this.smoothSnakes.set(id, copy);
      return copy;
    }
    if (prev.length !== target.length) {
      const tMax = Math.max(1, target.length - 1);
      const pMax = prev.length - 1;
      const resampled: [number, number][] = target.map((pt, i) => {
        const prevIdx = Math.min(pMax, Math.round((i / tMax) * pMax));
        const px = prev[prevIdx][0];
        const py = prev[prevIdx][1];
        return [px + (pt[0] - px) * alpha, py + (pt[1] - py) * alpha];
      });
      this.smoothSnakes.set(id, resampled);
      return resampled;
    }
    for (let i = 0; i < target.length; i++) {
      prev[i][0] += (target[i][0] - prev[i][0]) * alpha;
      prev[i][1] += (target[i][1] - prev[i][1]) * alpha;
    }
    return prev;
  }

  private drawSnake(
    ctx: CanvasRenderingContext2D,
    sn: SnakeSnapshot,
    pts: [number, number][],
    alpha: number,
    isLeader: boolean
  ) {
    const skin = getSkin(sn.skinId);
    const r = sn.radius;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Boost neon aura around body
    if (sn.boost) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.24;
      ctx.fillStyle = skin.glow;
      for (let i = pts.length - 1; i >= 0; i -= 2) {
        const [sx, sy] = pts[i];
        ctx.beginPath();
        ctx.arc(sx, sy, r * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Body circles drawn tail -> head
    for (let i = pts.length - 1; i >= 0; i--) {
      const [sx, sy] = pts[i];
      const t = i / Math.max(1, pts.length - 1);
      const segR = r * (1 - t * 0.22);
      const color = skin.colors[Math.floor(i / 2) % skin.colors.length];

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, segR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dark outline ring for crisp readability
      if (i === 0 || i % 3 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = Math.max(1, segR * 0.08);
        ctx.stroke();
      }
      // Glossy dorsal sheen
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.arc(sx - segR * 0.16, sy - segR * 0.2, segR * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Expressive eyes on head
    const [hx, hy] = pts[0];
    const cos = Math.cos(sn.angle);
    const sin = Math.sin(sn.angle);
    const perpX = -sin;
    const perpY = cos;
    const eyeFwd = r * 0.42;
    const eyeSide = r * 0.42;
    const eyeR = Math.max(3, r * 0.3);

    [-1, 1].forEach((side) => {
      const ex = hx + cos * eyeFwd + perpX * eyeSide * side;
      const ey = hy + sin * eyeFwd + perpY * eyeSide * side;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, eyeR * 0.18);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + cos * eyeR * 0.3, ey + sin * eyeR * 0.3, eyeR * 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Leader crown above #1 snake
    if (isLeader) {
      const cy = hy - r * 1.48;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.5, cy + r * 0.3);
      ctx.lineTo(hx - r * 0.55, cy - r * 0.35);
      ctx.lineTo(hx - r * 0.2, cy);
      ctx.lineTo(hx, cy - r * 0.48);
      ctx.lineTo(hx + r * 0.2, cy);
      ctx.lineTo(hx + r * 0.55, cy - r * 0.35);
      ctx.lineTo(hx + r * 0.5, cy + r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Nameplate & mass (scaled proportionally with camera zoom so labels stay readable!)
    const screenFont = Math.max(10, Math.min(16, r * this.camZoom * 0.58 + 8));
    const worldFont = screenFont / Math.max(0.05, this.camZoom);
    ctx.font = `800 ${worldFont}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    const labelY = hy - r * (isLeader ? 2.15 : 1.38);
    ctx.fillStyle = 'rgba(5, 11, 18, 0.72)';
    ctx.fillText(`${sn.name} (${sn.mass})`, hx + worldFont * 0.07, labelY + worldFont * 0.07);
    ctx.fillStyle = sn.isSelf ? '#fde047' : sn.isBot ? '#cbd5e1' : '#e0f2fe';
    ctx.fillText(`${sn.name} (${sn.mass})`, hx, labelY);

    ctx.restore();
  }

  private drawHexGrid(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    camY: number,
    zoom: number
  ) {
    // Choose a world grid size that stays visually crisp across extreme zoom-outs!
    let baseStep = 140;
    while (baseStep * zoom < 48) baseStep *= 2;
    while (baseStep * zoom > 160) baseStep /= 2;

    const screenStep = baseStep * zoom;
    const offsetX = ((-camX * zoom + w / 2) % screenStep + screenStep) % screenStep;
    const offsetY = ((-camY * zoom + h / 2) % screenStep + screenStep) % screenStep;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = offsetX; x <= w; x += screenStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offsetY; y <= h; y += screenStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
