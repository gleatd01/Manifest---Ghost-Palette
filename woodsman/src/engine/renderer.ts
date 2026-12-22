import { ClassId, Rarity, RemotePlayer, ZoneDef } from '../types/game';
import { CLASSES } from '../data/classes';
import { RARITY_META } from '../data/items';
import { getCultivationStage } from '../data/cultivation';

export interface RenderCrate {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: 'crate' | 'barrel' | 'pot';
}

export interface RenderMob {
  id: string;
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  name: string;
  size: number;
  bodyColor: string;
  accentColor: string;
  style: string;
  isBoss: boolean;
  facing: 1 | -1;
  hurtTimer: number;
  telegraphTimer: number;
  hitFlash: number;
  seed: number;
}

export interface RenderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  shape: 'arrow' | 'hatchet' | 'orb' | 'crescent';
  angle: number;
  fromEnemy?: boolean;
}

export interface RenderTurret {
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'turret';
}

export interface RenderDrop {
  id: string;
  x: number;
  y: number;
  vy: number;
  label: string;
  rarity: Rarity;
  kind: 'gold' | 'gear' | 'chest' | 'gem' | 'mat';
  bobPhase: number;
}

export interface RenderLightning {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderSlash {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderFloatText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderPlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  anim: string;
  hp: number;
  maxHp: number;
  charName: string;
  classId: ClassId;
  level: number;
  realmIndex: number;
  weaponRarity?: Rarity;
  hurtTimer: number;
  swingTimer: number;
  climbing: boolean;
  buffGlowColor?: string;
}

export interface RenderDuelRival {
  name: string;
  classId: ClassId;
  level: number;
  realmIndex: number;
  x: number;
  y: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  swingTimer: number;
  weaponRarity?: Rarity;
}

export interface RenderScene {
  zone: ZoneDef;
  time: number;
  camX: number;
  camY: number;
  viewScale?: number;
  shake: number;
  player: RenderPlayerState;
  remotes: RemotePlayer[];
  duelRival: RenderDuelRival | null;
  mobs: RenderMob[];
  crates: RenderCrate[];
  drops: RenderDrop[];
  projectiles: RenderProjectile[];
  turrets: RenderTurret[];
  lightnings: RenderLightning[];
  slashes: RenderSlash[];
  floatTexts: RenderFloatText[];
  particles: RenderParticle[];
  harvestCooldowns: Record<string, number>;
}

const INK = '#14110e';

function drawRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function renderWoodsmanScene(ctx: CanvasRenderingContext2D, width: number, height: number, scene: RenderScene) {
  const { zone, time } = scene;
  const shakeX = scene.shake > 0 ? (Math.random() - 0.5) * scene.shake * 10 : 0;
  const shakeY = scene.shake > 0 ? (Math.random() - 0.5) * scene.shake * 8 : 0;

  // 1. Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, zone.skyTop);
  sky.addColorStop(0.68, zone.skyBottom);
  sky.addColorStop(1, zone.horizonColor);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Sun / Moon / Aurora glow
  if (zone.weather === 'aurora') {
    for (let i = 0; i < 3; i++) {
      const grad = ctx.createLinearGradient(0, height * 0.05, width, height * 0.4);
      grad.addColorStop(0, 'rgba(52,211,153,0)');
      grad.addColorStop(0.35, i % 2 === 0 ? 'rgba(52,211,153,0.18)' : 'rgba(56,189,248,0.16)');
      grad.addColorStop(0.7, 'rgba(192,132,252,0.14)');
      grad.addColorStop(1, 'rgba(52,211,153,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, height * (0.14 + i * 0.07));
      for (let x = 0; x <= width; x += 60) {
        const wave = Math.sin(x * 0.008 + time * (0.6 + i * 0.25) + i) * 28;
        ctx.lineTo(x, height * (0.16 + i * 0.06) + wave);
      }
      ctx.lineTo(width, height * 0.48);
      ctx.lineTo(0, height * 0.48);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const sunX = width * 0.72 - scene.camX * 0.04;
    const sunY = height * 0.22;
    const halo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 140);
    halo.addColorStop(0, 'rgba(255,244,200,0.85)');
    halo.addColorStop(0.35, 'rgba(251,191,36,0.28)');
    halo.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  }

  // Drifting clouds
  ctx.fillStyle = 'rgba(255, 245, 224, 0.12)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 340 + time * 12 - scene.camX * 0.08) % (width + 260) + (width + 260)) % (width + 260) - 130;
    const cy = 65 + (i % 3) * 48;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 85, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, cy - 10, 56, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 40, cy - 6, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Parallax mountain silhouettes
  drawParallaxRange(ctx, width, height, scene.camX * 0.14, height * 0.56, 115, 210, zone.mtnBack, 0.9);
  drawParallaxRange(ctx, width, height, scene.camX * 0.28, height * 0.64, 78, 150, zone.mtnMid, 1.0);
  drawPineLine(ctx, width, height, scene.camX * 0.44, height * 0.72, zone.forestFront);

  // World-space transform
  const scale = scene.viewScale || 1;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-scene.camX + shakeX, -scene.camY + shakeY);

  // Fill deep underground backdrop so zoomed-out or lifted mobile views never show sky below ground
  ctx.fillStyle = zone.groundBody;
  ctx.fillRect(-300, zone.groundY + 10, zone.width + 600, 900);

  // Rustic wooden split-rail fences along the ground
  drawFences(ctx, zone);

  // Homestead Outpost buildings & glowing campfire
  if (zone.isSafeTown) {
    drawHomesteadProps(ctx, zone, time);
  }

  // Portals (glowing carved stone rings inspired by screenshot 3)
  for (const p of zone.portals) {
    drawPortalRing(ctx, p.x, p.y, p.label, time);
  }

  // Climbable rope ladders / vines
  for (const l of zone.ladders) {
    drawLadder(ctx, l.x, l.topY, l.bottomY, l.style || 'rope');
  }

  // Platforms
  for (const plat of zone.platforms) {
    drawPlatform(ctx, plat.x, plat.y, plat.w, plat.h, plat.style || 'ground', zone);
  }

  // Harvestable survival nodes
  for (const node of zone.nodes) {
    const ready = (scene.harvestCooldowns[node.id] || 0) <= 0;
    drawHarvestNode(ctx, node.x, node.y, node.kind, ready, time);
  }

  // Destructible crates / barrels / pots
  for (const c of scene.crates) {
    drawCrate(ctx, c);
  }

  // Campfire turrets
  for (const t of scene.turrets) {
    drawTurret(ctx, t, time);
  }

  // Dropped loot with tall vertical glow pillars
  for (const d of scene.drops) {
    drawLootDrop(ctx, d, time);
  }

  // Monsters & Boss
  for (const m of scene.mobs) {
    drawMob(ctx, m, time);
  }

  // Remote online Manifest players
  for (const rp of scene.remotes) {
    drawHeroSprite(ctx, {
      x: rp.x,
      y: rp.y,
      facing: rp.facing,
      classId: rp.classId,
      charName: rp.charName,
      level: rp.level,
      realmIndex: rp.realmIndex,
      hp: rp.hp,
      maxHp: rp.maxHp,
      weaponRarity: rp.appearance?.weaponRarity,
      hurtTimer: 0,
      swingTimer: rp.anim === 'attack' ? 0.14 : 0,
      walkCycle: Math.abs(rp.vx) > 20 ? time * 12 : 0,
      nameColor: '#67e8f9',
      isRemote: true
    });
  }

  // Live PvP Duel Rival
  if (scene.duelRival) {
    const rv = scene.duelRival;
    drawHeroSprite(ctx, {
      x: rv.x,
      y: rv.y,
      facing: rv.facing,
      classId: rv.classId,
      charName: rv.name,
      level: rv.level,
      realmIndex: rv.realmIndex,
      hp: rv.hp,
      maxHp: rv.maxHp,
      weaponRarity: rv.weaponRarity,
      hurtTimer: rv.hurtTimer,
      swingTimer: rv.swingTimer,
      walkCycle: time * 10,
      nameColor: '#f87171',
      isDuelRival: true
    });
  }

  // Local player
  drawHeroSprite(ctx, {
    x: scene.player.x,
    y: scene.player.y,
    facing: scene.player.facing,
    classId: scene.player.classId,
    charName: scene.player.charName,
    level: scene.player.level,
    realmIndex: scene.player.realmIndex,
    hp: scene.player.hp,
    maxHp: scene.player.maxHp,
    weaponRarity: scene.player.weaponRarity,
    hurtTimer: scene.player.hurtTimer,
    swingTimer: scene.player.swingTimer,
    walkCycle: Math.abs(scene.player.vx) > 20 ? time * 12 : 0,
    buffGlowColor: scene.player.buffGlowColor,
    nameColor: '#fde68a'
  });

  // Slash arcs
  for (const s of scene.slashes) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.facing, 1);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 10 * alpha + 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 0.72, -1.05, 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 0.72, -0.9, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // Chain lightning arcs
  for (const l of scene.lightnings) {
    const alpha = Math.max(0, l.life / l.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = l.color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    l.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Projectiles
  for (const pr of scene.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle);
    if (pr.shape === 'arrow') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(9, -5);
      ctx.lineTo(9, 5);
      ctx.closePath();
      ctx.fill();
    } else if (pr.shape === 'hatchet') {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(-3, -12, 6, 24);
      ctx.strokeRect(-3, -12, 6, 24);
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.quadraticCurveTo(15, -4, 11, 5);
      ctx.lineTo(2, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Particles
  for (const pt of scene.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating damage / loot text
  for (const ft of scene.floatTexts) {
    const a = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.6));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(17 * ft.scale)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // Foreground atmospheric weather
  drawWeatherOverlay(ctx, width, height, zone.weather, time);
}

function drawParallaxRange(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scroll: number,
  baseY: number,
  amp: number,
  step: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, height);
  const startIdx = Math.floor(scroll / step) - 1;
  const endIdx = startIdx + Math.ceil(width / step) + 4;
  for (let i = startIdx; i <= endIdx; i++) {
    const sx = i * step - scroll;
    const hHash = Math.abs(Math.sin(i * 1.37) * 0.6 + Math.cos(i * 2.13) * 0.4);
    ctx.lineTo(sx, baseY - hHash * amp);
  }
  ctx.lineTo(width + 20, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPineLine(ctx: CanvasRenderingContext2D, width: number, height: number, scroll: number, baseY: number, color: string) {
  ctx.fillStyle = color;
  const spacing = 46;
  const start = Math.floor(scroll / spacing) - 2;
  const end = start + Math.ceil(width / spacing) + 5;
  ctx.fillRect(0, baseY + 12, width, height - baseY);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - scroll;
    const h = 48 + Math.abs(Math.sin(i * 3.17)) * 56;
    ctx.beginPath();
    ctx.moveTo(x, baseY + 16);
    ctx.lineTo(x + 22, baseY - h);
    ctx.lineTo(x + 44, baseY + 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFences(ctx: CanvasRenderingContext2D, zone: ZoneDef) {
  const y = zone.groundY;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let x = 220; x < zone.width - 200; x += 180) {
    ctx.fillStyle = '#6b4c2e';
    ctx.fillRect(x, y - 34, 8, 34);
    ctx.strokeRect(x, y - 34, 8, 34);
    ctx.fillRect(x + 80, y - 34, 8, 34);
    ctx.strokeRect(x + 80, y - 34, 8, 34);
    ctx.fillStyle = '#7d5a37';
    ctx.fillRect(x - 4, y - 28, 96, 6);
    ctx.strokeRect(x - 4, y - 28, 96, 6);
    ctx.fillRect(x - 4, y - 16, 96, 6);
    ctx.strokeRect(x - 4, y - 16, 96, 6);
  }
}

function drawHomesteadProps(ctx: CanvasRenderingContext2D, zone: ZoneDef, time: number) {
  const y = zone.groundY;
  // Rustic Log Cabin
  ctx.fillStyle = '#6b4226';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundRect(ctx, 290, y - 122, 220, 122, 4);
  ctx.fill();
  ctx.stroke();
  // Roof
  ctx.fillStyle = '#3f2e21';
  ctx.beginPath();
  ctx.moveTo(265, y - 115);
  ctx.lineTo(400, y - 182);
  ctx.lineTo(535, y - 115);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Warm glowing window
  ctx.fillStyle = '#fbbf24';
  drawRoundRect(ctx, 326, y - 78, 42, 34, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a2b16';
  drawRoundRect(ctx, 412, y - 78, 46, 78, 4);
  ctx.fill();
  ctx.stroke();

  // Cracking Campfire in center of town
  const fx = 800;
  ctx.fillStyle = '#57534e';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(fx + i * 9, y - 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const flick = Math.sin(time * 14) * 5;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(fx - 16, y - 8);
  ctx.quadraticCurveTo(fx, y - 52 + flick, fx + 16, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(fx - 9, y - 8);
  ctx.quadraticCurveTo(fx, y - 36 - flick * 0.6, fx + 9, y - 8);
  ctx.closePath();
  ctx.fill();
  // Warm radial glow
  const glow = ctx.createRadialGradient(fx, y - 24, 6, fx, y - 24, 125);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.32)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(fx - 130, y - 150, 260, 200);
}

function drawPortalRing(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, time: number) {
  ctx.save();
  // Swirl inside stone ring
  const pulse = 0.85 + Math.sin(time * 4) * 0.15;
  const g = ctx.createRadialGradient(x, y - 52, 6, x, y - 52, 46);
  g.addColorStop(0, `rgba(110, 231, 183, ${0.85 * pulse})`);
  g.addColorStop(0.55, `rgba(192, 132, 252, ${0.42 * pulse})`);
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y - 52, 36, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved stone segments
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = x + Math.cos(a) * 34;
    const sy = y - 52 + Math.sin(a) * 46;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? '#6b7280' : '#4b5563';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, -10, -8, 20, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(-3, -2, 6, 4);
    ctx.restore();
  }

  ctx.font = 'bold 12px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.strokeText(label, x, y - 114);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(label, x, y - 114);
  ctx.restore();
}

function drawLadder(ctx: CanvasRenderingContext2D, x: number, topY: number, bottomY: number, style: string) {
  ctx.save();
  const railColor = style === 'chain' ? '#94a3b8' : style === 'vine' ? '#4d7c0f' : '#b48a54';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 10, topY);
  ctx.lineTo(x - 10, bottomY);
  ctx.moveTo(x + 10, topY);
  ctx.lineTo(x + 10, bottomY);
  ctx.stroke();
  ctx.strokeStyle = railColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let y = topY + 14; y < bottomY - 8; y += 22) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
    ctx.stroke();
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: string,
  zone: ZoneDef
) {
  if (style === 'ground') {
    ctx.fillStyle = zone.groundBody;
    ctx.fillRect(x, y + 14, w, h - 14);
    ctx.fillStyle = zone.groundTop;
    ctx.fillRect(x, y, w, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    return;
  }

  const palette: Record<string, [string, string]> = {
    timber: ['#8b5a2b', '#523418'],
    moss: ['#4d7c0f', '#4b3b2a'],
    stone: ['#64748b', '#334155'],
    ice: ['#bae6fd', '#38bdf8'],
    redwood: ['#7c2d12', '#451a03'],
    mesa: ['#d97706', '#78350f']
  };
  const [topC, bodyC] = palette[style] || palette.timber;
  ctx.fillStyle = bodyC;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = topC;
  drawRoundRect(ctx, x + 2, y + 2, w - 4, 8, 4);
  ctx.fill();

  // Subtle plank/joint lines
  ctx.strokeStyle = 'rgba(20, 17, 14, 0.35)';
  ctx.lineWidth = 1.5;
  for (let px = x + 36; px < x + w - 12; px += 36) {
    ctx.beginPath();
    ctx.moveTo(px, y + 2);
    ctx.lineTo(px, y + h - 2);
    ctx.stroke();
  }
}

function drawHarvestNode(ctx: CanvasRenderingContext2D, x: number, y: number, kind: string, ready: boolean, time: number) {
  ctx.save();
  ctx.globalAlpha = ready ? 1 : 0.35;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (kind === 'timber') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 6, y - 38, 12, 38);
    ctx.strokeRect(x - 6, y - 38, 12, 38);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(x, y - 72);
    ctx.lineTo(x + 22, y - 32);
    ctx.lineTo(x - 22, y - 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'ironOre' || kind === 'starShard') {
    ctx.fillStyle = kind === 'starShard' ? '#c084fc' : '#64748b';
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 10, y - 28);
    ctx.lineTo(x + 2, y - 36);
    ctx.lineTo(x + 15, y - 22);
    ctx.lineTo(x + 18, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const glow = ready ? Math.sin(time * 4) * 3 : 0;
    ctx.fillStyle = kind === 'ginseng' ? '#fbbf24' : '#34d399';
    ctx.beginPath();
    ctx.arc(x, y - 16 + glow * 0.3, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x - 2, y - 8, 4, 8);
  }
  ctx.restore();
}

function drawCrate(ctx: CanvasRenderingContext2D, c: RenderCrate) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (c.kind === 'barrel') {
    ctx.fillStyle = '#7c3f24';
    drawRoundRect(ctx, c.x - 15, c.y - 34, 30, 34, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(c.x - 15, c.y - 26, 30, 4);
    ctx.fillRect(c.x - 15, c.y - 12, 30, 4);
  } else {
    ctx.fillStyle = c.kind === 'pot' ? '#92400e' : '#b47b44';
    drawRoundRect(ctx, c.x - 16, c.y - 32, 32, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.x - 14, c.y - 30);
    ctx.lineTo(c.x + 14, c.y - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTurret(ctx: CanvasRenderingContext2D, t: RenderTurret, time: number) {
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#475569';
  drawRoundRect(ctx, -14, -22, 28, 22, 5);
  ctx.fill();
  ctx.stroke();
  const pulse = 10 + Math.sin(time * 12) * 3;
  ctx.fillStyle = t.color;
  ctx.beginPath();
  ctx.arc(0, -32, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLootDrop(ctx: CanvasRenderingContext2D, d: RenderDrop, time: number) {
  const bob = Math.sin(time * 4 + d.bobPhase) * 4;
  const rm = RARITY_META[d.rarity] || RARITY_META.common;

  // Vertical glowing loot beam like screenshot 2
  if (d.kind !== 'gold' && d.kind !== 'mat' && d.rarity !== 'common') {
    const beamH = d.rarity === 'mythic' ? 230 : d.rarity === 'legendary' ? 200 : d.rarity === 'epic' ? 160 : 120;
    const bg = ctx.createLinearGradient(d.x, d.y, d.x, d.y - beamH);
    bg.addColorStop(0, rm.color);
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = bg;
    ctx.fillRect(d.x - 10, d.y - beamH, 20, beamH);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(d.x, d.y - 14 + bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;

  if (d.kind === 'gold') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'chest') {
    ctx.fillStyle = '#92400e';
    drawRoundRect(ctx, -14, -10, 28, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rm.color;
    ctx.fillRect(-14, -2, 28, 4);
  } else {
    ctx.fillStyle = rm.color;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (d.kind !== 'gold') {
    ctx.save();
    ctx.font = 'bold 11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(d.label, d.x, d.y - 34 + bob);
    ctx.fillStyle = rm.color;
    ctx.fillText(d.label, d.x, d.y - 34 + bob);
    ctx.restore();
  }
}

function drawMob(ctx: CanvasRenderingContext2D, m: RenderMob, time: number) {
  ctx.save();
  ctx.translate(m.x, m.y);
  const bob = Math.sin(time * 6 + m.seed) * 2.5;
  const s = m.size;

  // Boss heavy slam ground telegraph
  if (m.isBoss && m.telegraphTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 130, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(m.facing, 1);
  ctx.translate(0, bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  const bodyCol = m.hitFlash > 0 ? '#ffffff' : m.bodyColor;

  if (m.style === 'wisp' || m.style === 'bird') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, -34 * s, 18 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = m.accentColor;
    ctx.beginPath();
    ctx.moveTo(-8 * s, -34 * s);
    ctx.lineTo(-26 * s, (-48 + Math.sin(time * 12) * 8) * s);
    ctx.lineTo(-4 * s, -24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Thick chunky cartoon creature body
    ctx.fillStyle = bodyCol;
    drawRoundRect(ctx, -18 * s, -48 * s, 36 * s, 40 * s, 12 * s);
    ctx.fill();
    ctx.stroke();

    // Accent tuft/mane/armor
    ctx.fillStyle = m.accentColor;
    drawRoundRect(ctx, -14 * s, -54 * s, 28 * s, 14 * s, 6 * s);
    ctx.fill();
    ctx.stroke();

    // Legs
    const legSwing = Math.abs(m.vx) > 8 ? Math.sin(time * 12 + m.seed) * 4 * s : 0;
    ctx.fillStyle = bodyCol;
    drawRoundRect(ctx, -12 * s, -12 * s + legSwing * 0.4, 9 * s, 12 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    drawRoundRect(ctx, 3 * s, -12 * s - legSwing * 0.4, 9 * s, 12 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
  }

  // Glowing eyes
  ctx.fillStyle = m.isBoss ? '#ef4444' : '#fde047';
  ctx.beginPath();
  ctx.arc(6 * s, -36 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.arc(13 * s, -36 * s, 2.8 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // HP Bar + Nameplate
  const barW = m.isBoss ? 92 : 46;
  const barY = -66 * s;
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 8);
  const ratio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
  ctx.fillStyle = m.isBoss ? '#ef4444' : '#f97316';
  ctx.fillRect(-barW / 2, barY, barW * ratio, 6);

  ctx.font = `bold ${m.isBoss ? 12 : 10}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeText(m.name, 0, barY - 5);
  ctx.fillStyle = m.isBoss ? '#fca5a5' : '#fef3c7';
  ctx.fillText(m.name, 0, barY - 5);

  ctx.restore();
}

function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  h: {
    x: number;
    y: number;
    facing: 1 | -1;
    classId: ClassId;
    charName: string;
    level: number;
    realmIndex: number;
    hp: number;
    maxHp: number;
    weaponRarity?: Rarity;
    hurtTimer: number;
    swingTimer: number;
    walkCycle: number;
    buffGlowColor?: string;
    nameColor: string;
    isRemote?: boolean;
    isDuelRival?: boolean;
  }
) {
  const cls = CLASSES[h.classId] || CLASSES.woodsman;
  const stage = getCultivationStage(h.realmIndex);
  ctx.save();
  ctx.translate(h.x, h.y);

  // Cultivation Qi aura halo for higher realms or active buff
  if (h.realmIndex >= 1 || h.buffGlowColor) {
    const aura = ctx.createRadialGradient(0, -28, 6, 0, -28, 42);
    aura.addColorStop(0, h.buffGlowColor || stage.auraColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -28, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(h.facing, 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  const legA = Math.sin(h.walkCycle) * 5;
  // Legs
  ctx.fillStyle = '#3b2e21';
  drawRoundRect(ctx, -9 + legA * 0.5, -14, 7, 14, 3);
  ctx.fill();
  ctx.stroke();
  drawRoundRect(ctx, 2 - legA * 0.5, -14, 7, 14, 3);
  ctx.fill();
  ctx.stroke();

  // Coat / Torso
  ctx.fillStyle = h.hurtTimer > 0 ? '#fecaca' : cls.coatColor;
  drawRoundRect(ctx, -13, -35, 26, 23, 6);
  ctx.fill();
  ctx.stroke();
  // Trim belt
  ctx.fillStyle = cls.trimColor;
  ctx.fillRect(-13, -20, 26, 4);

  // Chibi Head
  ctx.fillStyle = '#f8dfc2';
  ctx.beginPath();
  ctx.arc(0, -45, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(4, -44, 2.1, 0, Math.PI * 2);
  ctx.arc(9, -44, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Class Hat / Headgear
  ctx.fillStyle = cls.hatColor;
  ctx.beginPath();
  ctx.ellipse(0, -55, 16, 7, -0.08, Math.PI, Math.PI * 2);
  ctx.lineTo(15, -52);
  ctx.lineTo(-16, -51);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (h.classId === 'woodsman') {
    // Coonskin tail flap
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.moveTo(-12, -52);
    ctx.lineTo(-22, -40);
    ctx.lineTo(-14, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.classId === 'offgrid') {
    // Brass goggles band
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(5, -54, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Weapon with swing animation & rarity glow
  const swingAngle = h.swingTimer > 0 ? Math.sin((1 - h.swingTimer / 0.18) * Math.PI) * 1.45 - 0.5 : -0.25;
  ctx.save();
  ctx.translate(10, -26);
  ctx.rotate(swingAngle);
  const wColor = h.weaponRarity ? RARITY_META[h.weaponRarity].color : '#d1d5db';
  if (h.classId === 'hunter') {
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(4, 0, 16, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = wColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, -15);
    ctx.lineTo(9, 15);
    ctx.stroke();
  } else if (h.classId === 'hiker') {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(6, -24);
    ctx.stroke();
    ctx.fillStyle = wColor;
    ctx.beginPath();
    ctx.arc(6, -25, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Axe / Hatchet
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2, -24, 5, 32);
    ctx.strokeRect(-2, -24, 5, 32);
    ctx.fillStyle = wColor;
    ctx.beginPath();
    ctx.moveTo(2, -23);
    ctx.quadraticCurveTo(17, -14, 12, -4);
    ctx.lineTo(2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Nameplate + HP mini bar
  const plateY = -74;
  if (h.isDuelRival) {
    ctx.font = 'bold 11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.fillText('⚔ DUEL RIVAL ⚔', 0, plateY - 14);
  }
  if (h.isRemote || h.isDuelRival) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(-22, plateY + 4, 44, 6);
    const ratio = Math.max(0, Math.min(1, h.hp / Math.max(1, h.maxHp)));
    ctx.fillStyle = h.isDuelRival ? '#ef4444' : '#22d3ee';
    ctx.fillRect(-21, plateY + 5, 42 * ratio, 4);
  }

  ctx.font = 'bold 11px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  const tag = `[${h.level}] ${h.charName}`;
  ctx.strokeText(tag, 0, plateY);
  ctx.fillStyle = h.nameColor;
  ctx.fillText(tag, 0, plateY);

  ctx.restore();
}

function drawWeatherOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, weather: string, time: number) {
  ctx.save();
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 45; i++) {
      const rx = ((i * 73 + time * 140) % (width + 100)) - 50;
      const ry = ((i * 97 + time * 520) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 20);
      ctx.stroke();
    }
  } else if (weather === 'snow') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 89 + Math.sin(time + i) * 35) % width + width) % width;
      const sy = ((i * 67 + time * 60) % height);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'embers') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
    for (let i = 0; i < 28; i++) {
      const ex = ((i * 91 + Math.sin(time * 2 + i) * 40) % width + width) % width;
      const ey = height - ((i * 79 + time * 85) % height);
      ctx.beginPath();
      ctx.arc(ex, ey, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'mist' || weather === 'aurora') {
    ctx.fillStyle = weather === 'aurora' ? 'rgba(110, 231, 183, 0.5)' : 'rgba(253, 224, 71, 0.45)';
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 127 + Math.sin(time * 0.7 + i) * 60) % width + width) % width;
      const fy = ((i * 83 + Math.cos(time * 0.9 + i) * 30) % (height * 0.85));
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
