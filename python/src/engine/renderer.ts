import { ORB_PALETTE } from '../types/game';
import { getSkin } from '../data/skins';
import { ClientWorldState, RenderSnake } from './worldState';

interface BannerText {
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface NameplateItem {
  sx: number;
  sy: number;
  label: string;
  color: string;
  alpha: number;
}

function buildOrbSprite(color: string, glow: boolean): HTMLCanvasElement {
  const size = glow ? 64 : 48;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;

  if (glow) {
    const grad = g.createRadialGradient(half, half, half * 0.16, half, half, half * 0.96);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(0.48, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(half, half, half * 0.96, 0, Math.PI * 2);
    g.fill();

    // Solid inner orb + highlight
    const coreR = half * 0.44;
    g.fillStyle = color;
    g.beginPath();
    g.arc(half, half, coreR, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.78)';
    g.beginPath();
    g.arc(half - coreR * 0.25, half - coreR * 0.25, coreR * 0.34, 0, Math.PI * 2);
    g.fill();
  } else {
    const coreR = half * 0.72;
    const halo = g.createRadialGradient(half, half, coreR * 0.6, half, half, half * 0.98);
    halo.addColorStop(0, `${color}44`);
    halo.addColorStop(1, `${color}00`);
    g.fillStyle = halo;
    g.beginPath();
    g.arc(half, half, half * 0.98, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = color;
    g.beginPath();
    g.arc(half, half, coreR, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(255,255,255,0.72)';
    g.beginPath();
    g.arc(half - coreR * 0.24, half - coreR * 0.24, coreR * 0.34, 0, Math.PI * 2);
    g.fill();
  }

  return c;
}

export class PythonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cssW = 1280;
  private cssH = 720;
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private bgGradient: CanvasGradient | null = null;
  private orbSpritesNormal: HTMLCanvasElement[] = [];
  private orbSpritesGlow: HTMLCanvasElement[] = [];
  private banners: BannerText[] = [];
  private nameplates: NameplateItem[] = [];
  private time = 0;
  private hasCamInit = false;
  private resScale = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx =
      canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
      canvas.getContext('2d')!;
    this.orbSpritesNormal = ORB_PALETTE.map((c) => buildOrbSprite(c, false));
    this.orbSpritesGlow = ORB_PALETTE.map((c) => buildOrbSprite(c, true));
    this.resize();
  }

  public setResolutionScale(scale: number) {
    this.resScale = scale;
    this.resize();
  }

  public resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr =
      this.resScale < 1
        ? this.resScale
        : Math.min(this.resScale, window.devicePixelRatio || 1);
    this.cssW = Math.max(320, rect.width || window.innerWidth);
    this.cssH = Math.max(240, rect.height || window.innerHeight);
    this.canvas.width = Math.floor(this.cssW * dpr);
    this.canvas.height = Math.floor(this.cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = this.ctx.createRadialGradient(
      this.cssW / 2,
      this.cssH / 2,
      40,
      this.cssW / 2,
      this.cssH / 2,
      Math.max(this.cssW, this.cssH) * 0.72
    );
    bg.addColorStop(0, '#0d1d2c');
    bg.addColorStop(1, '#050b12');
    this.bgGradient = bg;
  }

  public pushBanner(text: string, color = '#fde047') {
    this.banners.push({ text, color, life: 2.2, maxLife: 2.2 });
    if (this.banners.length > 4) this.banners.shift();
  }

  public draw(world: ClientWorldState, dt: number) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.cssW;
    const h = this.cssH;

    // Cached deep cosmic background gradient
    ctx.fillStyle = this.bgGradient || '#071019';
    ctx.fillRect(0, 0, w, h);

    const camTarget = world.getCameraTarget();
    const selfMeta = world.selfMeta;
    if (!camTarget || !selfMeta) {
      this.drawHexGrid(ctx, w, h, 0, 0, 0.9);
      return;
    }

    // Tight camera follow because camTarget is already locally predicted at 60fps
    const screenScale = Math.min(1, Math.min(w, h) / 720);
    const targetZoom = Math.max(0.05, camTarget.zoom * (screenScale < 0.8 ? 0.78 + screenScale * 0.22 : 1));
    if (!this.hasCamInit || Math.hypot(camTarget.x - this.camX, camTarget.y - this.camY) > 1600) {
      this.camX = camTarget.x;
      this.camY = camTarget.y;
      this.camZoom = targetZoom;
      this.hasCamInit = true;
    } else {
      const camAlpha = 1 - Math.exp(-22 * dt);
      const zoomAlpha = 1 - Math.exp(-6 * dt);
      this.camX += (camTarget.x - this.camX) * camAlpha;
      this.camY += (camTarget.y - this.camY) * camAlpha;
      this.camZoom += (targetZoom - this.camZoom) * zoomAlpha;
    }

    this.drawHexGrid(ctx, w, h, this.camX, this.camY, this.camZoom);

    const viewHalfW = w / (2 * this.camZoom) + 120;
    const viewHalfH = h / (2 * this.camZoom) + 120;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // Arena circular boundary + subtle danger rim
    ctx.beginPath();
    ctx.arc(0, 0, world.worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(12, 10 / this.camZoom);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.78)';
    ctx.stroke();
    ctx.lineWidth = Math.max(4, 3 / this.camZoom);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.stroke();

    // Draw orbs using pre-rendered offscreen glow sprites (1 drawImage per orb!)
    for (const o of world.orbs.values()) {
      if (o.eatenAt > 0) continue;
      if (
        Math.abs(o.x - this.camX) > viewHalfW + o.r ||
        Math.abs(o.y - this.camY) > viewHalfH + o.r
      ) {
        continue;
      }
      const isGlow = o.mega || o.loot;
      const pulse = this.resScale <= 0.7
        ? 1
        : isGlow
          ? 1 + Math.sin(this.time * 4 + o.id) * 0.14
          : 1 + Math.sin(this.time * 3 + o.id) * 0.06;
      const spriteIdx = o.colorIdx >= 0 && o.colorIdx < this.orbSpritesNormal.length ? o.colorIdx : 0;
      const sprite = isGlow ? this.orbSpritesGlow[spriteIdx] : this.orbSpritesNormal[spriteIdx];
      // Match visual core radius: normal core = 0.72*half, glow core = 0.44*half
      const half = isGlow ? (o.r * pulse) / 0.44 : (o.r * pulse) / 0.72;
      ctx.drawImage(sprite, o.x - half, o.y - half, half * 2, half * 2);
    }

    // Sort snakes smallest->largest so titans visibly slither across the scale plane
    const leaderId = world.leaderboard[0]?.id;
    const ordered = world.getRenderSnakes().sort((a, b) => a.radius - b.radius);
    this.nameplates.length = 0;

    for (let i = 0; i < ordered.length; i++) {
      const sn = ordered[i];
      if (sn.pts.length === 0) continue;

      let alpha = 1;
      if (!sn.isSelf && selfMeta.radius > 0) {
        const ratio = sn.radius / selfMeta.radius;
        if (ratio < world.hideRatio) continue;
        if (ratio < world.fadeStartRatio) {
          alpha = Math.max(0.08, (ratio - world.hideRatio) / (world.fadeStartRatio - world.hideRatio));
        }
      }

      const isLeader = sn.id === leaderId;
      this.drawSnake(ctx, sn, alpha, isLeader);

      // Collect screen-space nameplate to draw in one fast fixed-font pass after restore()
      const head = sn.pts[0];
      const worldLabelY = head[1] - sn.radius * (isLeader ? 2.15 : 1.38);
      this.nameplates.push({
        sx: (head[0] - this.camX) * this.camZoom + w / 2,
        sy: (worldLabelY - this.camY) * this.camZoom + h / 2,
        label: `${sn.name} (${sn.mass})`,
        color: sn.isSelf ? '#fde047' : sn.isBot ? '#cbd5e1' : '#e0f2fe',
        alpha
      });
    }

    ctx.restore();

    // Screen-space fixed-font nameplate pass (avoids glyph-cache thrashing across dynamic zoom!)
    if (this.nameplates.length > 0) {
      ctx.save();
      ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < this.nameplates.length; i++) {
        const np = this.nameplates[i];
        if (np.sx < -120 || np.sx > w + 120 || np.sy < -40 || np.sy > h + 40) continue;
        ctx.globalAlpha = np.alpha;
        ctx.fillStyle = 'rgba(5, 11, 18, 0.78)';
        ctx.fillText(np.label, np.sx + 1, np.sy + 1);
        ctx.fillStyle = np.color;
        ctx.fillText(np.label, np.sx, np.sy);
      }
      ctx.restore();
    }

    // Floating event banners
    if (this.banners.length > 0) {
      ctx.save();
      ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (let i = this.banners.length - 1; i >= 0; i--) {
        const b = this.banners[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.banners.splice(i, 1);
          continue;
        }
        const prog = 1 - b.life / b.maxLife;
        ctx.globalAlpha = Math.min(1, b.life / 0.5);
        ctx.fillStyle = '#050b12';
        ctx.fillText(b.text, w / 2 + 2, h * 0.24 - prog * 28 + 2);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, w / 2, h * 0.24 - prog * 28);
      }
      ctx.restore();
    }
  }

  private drawSnake(
    ctx: CanvasRenderingContext2D,
    sn: RenderSnake,
    alpha: number,
    isLeader: boolean
  ) {
    const skin = getSkin(sn.skinId);
    const pts = sn.pts;
    const len = pts.length;
    const r = sn.radius;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Trace spine once for boost aura and outer dark outline
    const traceSpine = () => {
      ctx.beginPath();
      ctx.moveTo(pts[len - 1][0], pts[len - 1][1]);
      for (let i = len - 2; i >= 0; i--) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
    };

    if (len >= 2) {
      traceSpine();
      if (sn.boost) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.22;
        ctx.strokeStyle = skin.glow;
        ctx.lineWidth = r * 2.7;
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.38)';
      ctx.lineWidth = r * 2.16;
      ctx.stroke();
    }

    // Crisp body discs drawn tail -> head (stride 2 in low-res mode for max FPS)
    const colorCount = skin.colors.length;
    const denom = Math.max(1, len - 1);
    const discStride = this.resScale <= 0.7 ? 2 : 1;
    for (let i = len - 1; i >= 0; i -= discStride) {
      const [sx, sy] = pts[i];
      const segR = r * (1 - (i / denom) * 0.22);
      ctx.fillStyle = skin.colors[Math.floor(i / 2) % colorCount];
      ctx.beginPath();
      ctx.arc(sx, sy, segR, 0, Math.PI * 2);
      ctx.fill();
    }
    if (discStride > 1 && len > 0) {
      ctx.fillStyle = skin.colors[0];
      ctx.beginPath();
      ctx.arc(pts[0][0], pts[0][1], r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Single glossy highlight dot on head
    const [hx, hy] = pts[0];
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    ctx.arc(hx - r * 0.16, hy - r * 0.2, r * 0.44, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes on head
    const cos = Math.cos(sn.angle);
    const sin = Math.sin(sn.angle);
    const perpX = -sin;
    const perpY = cos;
    const eyeFwd = r * 0.42;
    const eyeSide = r * 0.42;
    const eyeR = Math.max(3, r * 0.3);

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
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
    }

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
