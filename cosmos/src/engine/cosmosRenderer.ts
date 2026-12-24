import type { MatterKind, Planet } from '../types/cosmos';
import { CosmosEngine, FACTION_COLORS } from './cosmosEngine';

/**
 * High-FPS HTML5 Canvas 2D renderer for Genesis Worlds.
 * Uses pre-rendered offscreen matter sprites and zero backdrop blur so 60fps holds smoothly on mobile.
 */
export class CosmosRenderer {
  private matterSprites: Record<MatterKind, HTMLCanvasElement> = {} as Record<MatterKind, HTMLCanvasElement>;
  private spritesReady = false;

  private ensureSprites(): void {
    if (this.spritesReady || typeof document === 'undefined') return;
    const specs: { kind: MatterKind; core: string; mid: string; glow: string }[] = [
      { kind: 'dust', core: '#fef9c3', mid: '#facc15', glow: 'rgba(250, 204, 21, 0.35)' },
      { kind: 'rock', core: '#fed7aa', mid: '#ea580c', glow: 'rgba(234, 88, 12, 0.35)' },
      { kind: 'ice', core: '#e0f2fe', mid: '#38bdf8', glow: 'rgba(56, 189, 248, 0.42)' },
      { kind: 'core', core: '#fef08a', mid: '#f97316', glow: 'rgba(249, 115, 22, 0.5)' },
      { kind: 'plasma', core: '#ffffff', mid: '#c084fc', glow: 'rgba(192, 132, 252, 0.48)' },
    ];

    for (const s of specs) {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      const ctx = c.getContext('2d');
      if (ctx) {
        const g = ctx.createRadialGradient(16, 16, 1.5, 16, 16, 15);
        g.addColorStop(0, s.core);
        g.addColorStop(0.38, s.mid);
        g.addColorStop(0.7, s.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(16, 16, 15, 0, Math.PI * 2);
        ctx.fill();
      }
      this.matterSprites[s.kind] = c;
    }
    this.spritesReady = true;
  }

  public render(ctx: CanvasRenderingContext2D, engine: CosmosEngine, width: number, height: number): void {
    this.ensureSprites();

    const cx = width * 0.5;
    const cy = height * 0.5;

    // 1. Deep space backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(width, height) * 0.8);
    bgGrad.addColorStop(0, '#0a1228');
    bgGrad.addColorStop(0.55, '#050918');
    bgGrad.addColorStop(1, '#02040b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    if (engine.phase === 'void') {
      this.renderVoidSingularity(ctx, engine, width, height);
      return;
    }

    // Parallax starfield (fades in smoothly during Genesis)
    const starAlpha = engine.phase === 'genesis'
      ? Math.min(1, Math.max(0, (engine.genesisTime - 0.35) * 1.4))
      : 1;
    if (starAlpha > 0.01) {
      this.renderStars(ctx, engine, width, height, starAlpha);
    }

    // Apply camera transform with screen shake
    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake : 0;

    ctx.save();
    ctx.translate(cx + shakeX, cy + shakeY);
    ctx.scale(engine.cameraZoom, engine.cameraZoom);
    ctx.translate(-engine.cameraX, -engine.cameraY);

    // 2. Nebulae & Sector Cosmic Boundary
    if (starAlpha > 0.05) {
      this.renderNebulae(ctx, engine, starAlpha);
      this.renderSectorBoundary(ctx, engine, starAlpha);
    }

    // 3. Pre-pop converging divine spark in Genesis
    if (engine.phase === 'genesis' && !engine.genesisPopped) {
      this.renderGenesisConvergence(ctx, engine);
    }

    // 4. Drifting & shattered collectible Matter
    this.renderMatter(ctx, engine);

    // 5. Claim Beams
    this.renderClaimBeams(ctx, engine);

    // 6. Comets & glowing tails
    this.renderComets(ctx, engine);

    // 7. Planets
    const sel = engine.getSelectedPlanet();
    for (const p of engine.planets) {
      if (!p.genesisEmerged) continue;
      this.renderPlanet(ctx, p, p.id === sel?.id, engine.elapsed);
    }

    // 8. Slingshot Aim & Gravity-Curved Trajectory Preview
    if (engine.aimPreview.active) {
      this.renderAimPreview(ctx, engine);
    }

    // 9. Particles & shockwave rings
    this.renderParticles(ctx, engine);

    // 10. Floating combat / claim popups
    this.renderFloatingTexts(ctx, engine);

    ctx.restore();

    // 11. Screen-space offscreen planet indicators (keeps navigation effortless)
    if (engine.phase === 'playing') {
      this.renderOffscreenIndicators(ctx, engine, width, height);
    }

    // 12. Big Bang Creation Flash
    if (engine.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(254, 249, 195, ${engine.flashAlpha * 0.92})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  private renderVoidSingularity(
    ctx: CanvasRenderingContext2D,
    engine: CosmosEngine,
    width: number,
    height: number
  ): void {
    const cx = width * 0.5;
    const cy = height * 0.44;
    const t = engine.elapsed;
    const pulse = 1 + Math.sin(t * 2.6) * 0.14;

    // Faint converging void motes
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + t * 0.25;
      const cycle = ((i * 0.17 + t * 0.22) % 1);
      const dist = (1 - cycle) * Math.min(width, height) * 0.42;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      ctx.fillStyle = `rgba(253, 224, 71, ${cycle * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + cycle * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Divine golden halo
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 130 * pulse);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    halo.addColorStop(0.16, 'rgba(254, 240, 138, 0.85)');
    halo.addColorStop(0.42, 'rgba(250, 204, 21, 0.28)');
    halo.addColorStop(0.75, 'rgba(56, 189, 248, 0.09)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 130 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Cross flare rays
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.18);
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      const len = (i % 2 === 0 ? 78 : 42) * pulse;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderGenesisConvergence(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    const k = Math.min(1, engine.genesisTime / 0.42);
    const radius = 260 * (1 - k * 0.88);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius + 40);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, `rgba(254, 240, 138, ${0.5 + k * 0.5})`);
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 40, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderStars(
    ctx: CanvasRenderingContext2D,
    engine: CosmosEngine,
    width: number,
    height: number,
    alphaMult: number
  ): void {
    const cx = width * 0.5;
    const cy = height * 0.5;
    for (const s of engine.stars) {
      const sx = ((s.x - engine.cameraX * s.parallax) % (width + 200) + width + 200) % (width + 200) - 100;
      const sy = ((s.y - engine.cameraY * s.parallax) % (height + 200) + height + 200) % (height + 200) - 100;
      if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;
      const twinkle = 0.65 + 0.35 * Math.sin(engine.elapsed * 2.2 + s.twinklePhase);
      const a = s.brightness * twinkle * alphaMult;
      ctx.fillStyle = `hsla(${s.hue}, 70%, 90%, ${a.toFixed(2)})`;
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    // Subtle center vignette glow
    const vig = ctx.createRadialGradient(cx, cy, 50, cx, cy, Math.max(width, height) * 0.6);
    vig.addColorStop(0, 'rgba(56, 189, 248, 0.03)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  private renderNebulae(ctx: CanvasRenderingContext2D, engine: CosmosEngine, alphaMult: number): void {
    for (const n of engine.nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, n.radius * 0.08, n.x, n.y, n.radius);
      g.addColorStop(0, `hsla(${n.hue}, 78%, 55%, ${(n.alpha * alphaMult).toFixed(3)})`);
      g.addColorStop(0.6, `hsla(${(n.hue + 28) % 360}, 65%, 35%, ${(n.alpha * 0.45 * alphaMult).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderSectorBoundary(ctx: CanvasRenderingContext2D, engine: CosmosEngine, alphaMult: number): void {
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.18 * alphaMult).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, engine.worldRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private renderMatter(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    for (const m of engine.matter) {
      if (!m.genesisEmerged) continue;
      const sprite = this.matterSprites[m.kind];
      const drawR = m.radius * (m.fromCollision ? 2.5 : 2.1);
      if (sprite) {
        ctx.drawImage(sprite, m.x - drawR, m.y - drawR, drawR * 2, drawR * 2);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderClaimBeams(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    for (const b of engine.claimBeams) {
      const col = FACTION_COLORS[b.faction].primary;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.28 + b.progress * 0.45;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(b.fromX, b.fromY);
      ctx.lineTo(b.toX, b.toY);
      ctx.stroke();

      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -engine.elapsed * 95;
      ctx.beginPath();
      ctx.moveTo(b.fromX, b.fromY);
      ctx.lineTo(b.toX, b.toY);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderComets(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    for (const c of engine.comets) {
      const col = c.faction === 'player' ? (c.isIce ? '#7dd3fc' : '#fde047') : '#fb7185';
      // Tapered glowing tail
      if (c.trail.length > 1) {
        for (let i = 1; i < c.trail.length; i++) {
          const prev = c.trail[i - 1];
          const curr = c.trail[i];
          const ratio = i / c.trail.length;
          ctx.strokeStyle = col;
          ctx.globalAlpha = ratio * 0.65;
          ctx.lineWidth = Math.max(1.2, c.radius * 1.45 * ratio);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Comet glow & bright core
      const glow = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, c.radius * 2.5);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, col);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderPlanet(ctx: CanvasRenderingContext2D, p: Planet, isSelected: boolean, elapsed: number): void {
    const fCol = FACTION_COLORS[p.faction];
    const r = p.radius;

    // 1. Gravity Well / Selection ring
    if (isSelected) {
      const wellR = r * (p.pulseTimer > 0 ? 6.2 : 4.2) + 60;
      ctx.save();
      ctx.strokeStyle = p.pulseTimer > 0 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = p.pulseTimer > 0 ? 3 : 1.5;
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -elapsed * 22;
      ctx.beginPath();
      ctx.arc(p.x, p.y, wellR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Outer atmospheric halo or solar corona
    const haloScale = p.tier === 'star' ? 2.45 : p.tier === 'dwarf' ? 1.95 : 1.58;
    const halo = ctx.createRadialGradient(p.x, p.y, r * 0.72, p.x, p.y, r * haloScale);
    if (p.tier === 'star') {
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      halo.addColorStop(0.45, 'rgba(251, 146, 60, 0.42)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      halo.addColorStop(0, fCol.glow);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * haloScale, 0, Math.PI * 2);
    ctx.fill();

    // 3. Back half of planetary ring (if ringed)
    if (p.hasRing) {
      this.renderPlanetRingHalf(ctx, p, true);
    }

    // 4. Shaded spherical planet body
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const bodyGrad = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.12, 0, 0, r * 1.12);
    if (p.tier === 'star') {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.4, '#fef08a');
      bodyGrad.addColorStop(0.8, '#f59e0b');
      bodyGrad.addColorStop(1, '#c2410c');
    } else if (p.tier === 'dwarf') {
      bodyGrad.addColorStop(0, '#fed7aa');
      bodyGrad.addColorStop(0.55, '#ea580c');
      bodyGrad.addColorStop(1, '#431407');
    } else if (p.faction === 'player') {
      bodyGrad.addColorStop(0, p.tier === 'oceanic' ? '#bae6fd' : '#e0f2fe');
      bodyGrad.addColorStop(0.45, p.tier === 'ringed' ? '#38bdf8' : '#0284c7');
      bodyGrad.addColorStop(1, '#082f49');
    } else {
      bodyGrad.addColorStop(0, `hsl(${p.hue}, 62%, 72%)`);
      bodyGrad.addColorStop(0.52, `hsl(${p.hue}, 56%, 44%)`);
      bodyGrad.addColorStop(1, `hsl(${p.hue}, 60%, 18%)`);
    }
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Banded clouds / continents rotating with spin
    if (p.tier === 'oceanic' || p.tier === 'ringed' || p.tier === 'dwarf') {
      ctx.save();
      ctx.rotate(p.ringTilt * 0.5);
      ctx.fillStyle = p.faction === 'player' ? 'rgba(186, 230, 253, 0.22)' : 'rgba(255, 255, 255, 0.14)';
      const bandOffset = ((p.spin * 18) % (r * 0.6));
      for (let b = -2; b <= 2; b++) {
        ctx.fillRect(-r * 1.2, b * r * 0.34 + bandOffset * 0.12 - r * 0.08, r * 2.4, r * 0.14);
      }
      ctx.restore();
    }

    // Impact craters
    for (const cr of p.craters) {
      const a = cr.angle + p.spin;
      const cx = Math.cos(a) * cr.dist * r;
      const cy = Math.sin(a) * cr.dist * r;
      const crR = cr.size * r;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      ctx.beginPath();
      ctx.arc(cx, cy, crR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Molten fracture glow if stability is damaged
    if (p.stability < 70) {
      const dmg = (70 - p.stability) / 70;
      ctx.strokeStyle = `rgba(251, 146, 60, ${(0.25 + dmg * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.6 + dmg * 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.2);
      ctx.lineTo(0, r * 0.05);
      ctx.lineTo(r * 0.45, -r * 0.25);
      ctx.moveTo(0, r * 0.05);
      ctx.lineTo(r * 0.2, r * 0.55);
      ctx.stroke();
    }

    // Hit flash overlay
    if (p.hitFlash > 0.02) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(p.hitFlash * 0.68).toFixed(2)})`;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }

    ctx.restore();

    // 5. Front half of planetary ring
    if (p.hasRing) {
      this.renderPlanetRingHalf(ctx, p, false);
    }

    // 6. Faction rim & Selected gold ring
    ctx.strokeStyle = isSelected ? '#fde047' : fCol.primary;
    ctx.lineWidth = isSelected ? 3.2 : 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + (isSelected ? 5 : 2.5), 0, Math.PI * 2);
    ctx.stroke();

    // 7. Claim Progress Arc
    if (p.claimProgress > 0.01 && p.claimBy) {
      ctx.strokeStyle = FACTION_COLORS[p.claimBy].primary;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(
        p.x,
        p.y,
        r + 11,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * p.claimProgress
      );
      ctx.stroke();
    }

    // 8. Planet Name & Mass Label
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    const labelY = p.y + r + 20;
    const text = `${p.name} · ${Math.round(p.mass)}`;
    const tw = ctx.measureText(text).width;
    ctx.fillRect(p.x - tw * 0.5 - 7, labelY - 12, tw + 14, 17);
    ctx.fillStyle = isSelected ? '#fef08a' : p.faction === 'player' ? '#7dd3fc' : p.faction === 'neutral' ? '#cbd5e1' : '#fda4af';
    ctx.fillText(text, p.x, labelY);

    if (p.stability < 95 && p.faction !== 'player') {
      const barW = Math.max(36, r * 1.1);
      const barY = labelY + 6;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(p.x - barW * 0.5, barY, barW, 4);
      ctx.fillStyle = p.stability <= 45 ? '#fde047' : '#fb923c';
      ctx.fillRect(p.x - barW * 0.5, barY, barW * (p.stability / 100), 4);
    }
    ctx.restore();
  }

  private renderPlanetRingHalf(ctx: CanvasRenderingContext2D, p: Planet, back: boolean): void {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = p.faction === 'player' ? 'rgba(125, 211, 252, 0.55)' : `hsla(${p.accentHue}, 65%, 72%, 0.5)`;
    ctx.lineWidth = Math.max(4, p.radius * 0.22);
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      p.radius * 1.78,
      p.radius * 0.44,
      0,
      back ? Math.PI : 0,
      back ? Math.PI * 2 : Math.PI
    );
    ctx.stroke();
    ctx.restore();
  }

  private renderAimPreview(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    const aim = engine.aimPreview;
    ctx.save();

    // Slingshot rubber-band pull vector
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(aim.worldStartX, aim.worldStartY);
    ctx.lineTo(aim.worldPullX, aim.worldPullY);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(aim.worldPullX, aim.worldPullY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Predicted gravity-curved dotted trajectory
    const pts = aim.points;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const alpha = Math.max(0.16, 1 - i / pts.length);
      if (pt.hitPlanetId) {
        // Impact reticle!
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pt.x - 9, pt.y - 9);
        ctx.lineTo(pt.x + 9, pt.y + 9);
        ctx.moveTo(pt.x + 9, pt.y - 9);
        ctx.lineTo(pt.x - 9, pt.y + 9);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2 - (i / pts.length) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    for (const p of engine.particles) {
      if (p.life < 0) continue;
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      const size = p.size + (p.endSize - p.size) * t;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 4.5 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, size), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D, engine: CosmosEngine): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (const ft of engine.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(14 * ft.scale)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private renderOffscreenIndicators(
    ctx: CanvasRenderingContext2D,
    engine: CosmosEngine,
    width: number,
    height: number
  ): void {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const padX = Math.max(36, width * 0.5 - 32);
    const padY = Math.max(36, height * 0.5 - 88);

    for (const p of engine.planets) {
      const sx = (p.x - engine.cameraX) * engine.cameraZoom + cx;
      const sy = (p.y - engine.cameraY) * engine.cameraZoom + cy;
      if (sx > 24 && sx < width - 24 && sy > 70 && sy < height - 70) continue;

      const ang = Math.atan2(sy - cy, sx - cx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const scaleX = Math.abs(cos) > 0.001 ? padX / Math.abs(cos) : 9999;
      const scaleY = Math.abs(sin) > 0.001 ? padY / Math.abs(sin) : 9999;
      const dist = Math.min(scaleX, scaleY);
      const ix = cx + cos * dist;
      const iy = cy + sin * dist;

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle = FACTION_COLORS[p.faction].primary;
      ctx.globalAlpha = p.faction === 'player' ? 0.5 : 0.78;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -5.5);
      ctx.lineTo(-6, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}
