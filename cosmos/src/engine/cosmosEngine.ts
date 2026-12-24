import type {
  AimPreview,
  ClaimBeam,
  Comet,
  Faction,
  FloatingText,
  GamePhase,
  HudSnapshot,
  Matter,
  MatterKind,
  NebulaCloud,
  Particle,
  Planet,
  PlanetTier,
  SectorStats,
  Star,
  TrajectoryPoint,
} from '../types/cosmos';
import { sfx } from '../utils/sfx';

const STORAGE_KEY = 'genesis_worlds_progress_v1';

const G_MATTER = 9600;
const G_COMET = 6800;
const G_PLANET = 1250;
const SUBSTEPS = 3;

const PLANET_NAMES = [
  'Aether', 'Caelum', 'Solara', 'Vespera', 'Kalypso', 'Hyperion', 'Nereid',
  'Thalassa', 'Orpheus', 'Lyra', 'Zephyrus', 'Helios', 'Aurelia', 'Sirona',
  'Valkor', 'Cinder', 'Ophion', 'Nyx', 'Elysium', 'Tarsis', 'Draconis',
  'Celestia', 'Borealis', 'Ignis', 'Veridian', 'Sable', 'Chronos', 'Altair',
];

const RIVAL_FACTIONS: Faction[] = ['rival1', 'rival2', 'rival3'];

export const FACTION_COLORS: Record<Faction, { primary: string; glow: string; label: string }> = {
  player: { primary: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)', label: 'Genesis' },
  neutral: { primary: '#94a3b8', glow: 'rgba(148, 163, 184, 0.32)', label: 'Unclaimed' },
  rival1: { primary: '#f43f5e', glow: 'rgba(244, 63, 94, 0.55)', label: 'Crimson Dominion' },
  rival2: { primary: '#d946ef', glow: 'rgba(217, 70, 239, 0.55)', label: 'Void Syndicate' },
  rival3: { primary: '#f59e0b', glow: 'rgba(245, 158, 11, 0.55)', label: 'Solar Hegemony' },
};

export function massToRadius(mass: number): number {
  return 11.5 + Math.cbrt(Math.max(12, mass)) * 3.15;
}

export function massToTier(mass: number): PlanetTier {
  if (mass >= 2400) return 'star';
  if (mass >= 1350) return 'dwarf';
  if (mass >= 720) return 'ringed';
  if (mass >= 340) return 'oceanic';
  if (mass >= 145) return 'molten';
  return 'asteroid';
}

export function tierLabel(tier: PlanetTier): string {
  switch (tier) {
    case 'asteroid': return 'Asteroid Core';
    case 'molten': return 'Molten Proto-Planet';
    case 'oceanic': return 'Oceanic World';
    case 'ringed': return 'Ringed Gas Giant';
    case 'dwarf': return 'Brown Dwarf';
    case 'star': return 'Blazing Star';
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp(t, 0, 1);
  return 1 - k * k * k;
}

interface SavedProgress {
  bestSector: number;
  bestEmpireMass: number;
}

function loadProgress(): SavedProgress {
  try {
    if (typeof localStorage === 'undefined') return { bestSector: 1, bestEmpireMass: 0 };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestSector: 1, bestEmpireMass: 0 };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      bestSector: Math.max(1, Number(parsed.bestSector) || 1),
      bestEmpireMass: Math.max(0, Number(parsed.bestEmpireMass) || 0),
    };
  } catch {
    return { bestSector: 1, bestEmpireMass: 0 };
  }
}

function saveProgress(p: SavedProgress): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    }
  } catch {
    // ignore storage quota errors
  }
}

export class CosmosEngine {
  public phase: GamePhase = 'void';
  public sector = 1;
  public worldRadius = 2100;

  public planets: Planet[] = [];
  public comets: Comet[] = [];
  public matter: Matter[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public nebulae: NebulaCloud[] = [];
  public stars: Star[] = [];
  public claimBeams: ClaimBeam[] = [];

  public selectedPlanetId: string | null = null;
  public cameraX = 0;
  public cameraY = 0;
  public cameraZoom = 0.85;
  public targetZoom = 0.85;
  public screenShake = 0;
  public flashAlpha = 0;

  public genesisTime = 0;
  public readonly genesisDuration = 3.4;
  public genesisPopped = false;
  public elapsed = 0;

  public aimPreview: AimPreview = {
    active: false,
    planetId: '',
    angle: 0,
    power: 0,
    cometMass: 0,
    speed: 0,
    worldStartX: 0,
    worldStartY: 0,
    worldPullX: 0,
    worldPullY: 0,
    points: [],
  };

  public stats: SectorStats = {
    sector: 1,
    cometsFired: 0,
    matterAbsorbed: 0,
    debrisShattered: 0,
    planetsClaimed: 0,
    peakPlanetMass: 120,
    elapsedSeconds: 0,
  };

  public bestSector = 1;
  public bestEmpireMass = 0;
  public endlessMode = false;

  private thrustX = 0;
  private thrustY = 0;
  private nextMatterId = 1;
  private nextCometId = 1;
  private ambientSpawnTimer = 0;
  private cameraFreeTimer = 0;

  constructor() {
    const saved = loadProgress();
    this.bestSector = saved.bestSector;
    this.bestEmpireMass = saved.bestEmpireMass;
    this.generateStarfield();
  }

  private generateStarfield(): void {
    this.stars = [];
    for (let i = 0; i < 260; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * 3600;
      this.stars.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        size: 0.7 + Math.random() * 1.9,
        brightness: 0.35 + Math.random() * 0.65,
        parallax: 0.12 + Math.random() * 0.34,
        twinklePhase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.25 ? 42 : Math.random() < 0.5 ? 205 : 240,
      });
    }
  }

  /**
   * God speaks Light into existence: seeds a fresh Sector and starts the Big Bang genesis sequence.
   */
  public triggerGenesis(sector = this.sector, skipIntro = false): void {
    this.sector = Math.max(1, sector);
    this.worldRadius = 2050 + (this.sector - 1) * 320;
    this.planets = [];
    this.comets = [];
    this.matter = [];
    this.particles = [];
    this.floatingTexts = [];
    this.claimBeams = [];
    this.endlessMode = false;
    this.genesisTime = skipIntro ? this.genesisDuration : 0;
    this.genesisPopped = skipIntro;
    this.phase = skipIntro ? 'playing' : 'genesis';
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraZoom = skipIntro ? 0.82 : 0.48;
    this.targetZoom = skipIntro ? 0.82 : 0.56;
    this.screenShake = 0;
    this.flashAlpha = 0;
    this.cameraFreeTimer = 0;

    this.stats = {
      sector: this.sector,
      cometsFired: 0,
      matterAbsorbed: 0,
      debrisShattered: 0,
      planetsClaimed: 0,
      peakPlanetMass: 150,
      elapsedSeconds: 0,
    };

    // Nebulae clouds
    this.nebulae = [];
    const nebulaHues = [225, 268, 195, 315, 38];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      const d = 320 + Math.random() * (this.worldRadius * 0.72);
      this.nebulae.push({
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        radius: 360 + Math.random() * 420,
        hue: nebulaHues[i % nebulaHues.length],
        alpha: 0.08 + Math.random() * 0.08,
      });
    }

    // Shuffle planet names
    const names = [...PLANET_NAMES].sort(() => Math.random() - 0.5);
    let nameIdx = 0;
    const nextName = () => names[nameIdx++ % names.length];

    // 1. Player Homeworld near center-west
    const homeAngle = Math.PI * 0.82;
    const homeDist = 360;
    const homeX = Math.cos(homeAngle) * homeDist;
    const homeY = Math.sin(homeAngle) * homeDist;
    const home = this.createPlanet({
      id: 'p_home',
      name: 'Genesis Prime',
      faction: 'player',
      targetX: homeX,
      targetY: homeY,
      mass: 165,
      hue: 198,
      accentHue: 45,
      genesisDelay: 0.44,
      skipIntro,
    });
    this.planets.push(home);
    this.selectedPlanetId = home.id;

    // 2. Neutral & Rival worlds placed with clean spacing
    const neutralCount = 6 + Math.min(6, (this.sector - 1) * 2);
    const rivalCount = Math.min(3, 1 + Math.floor((this.sector + 0.5) / 1.5));
    const totalOthers = neutralCount + rivalCount;

    const placed: { x: number; y: number }[] = [{ x: homeX, y: homeY }];

    for (let i = 0; i < totalOthers; i++) {
      const isRival = i >= neutralCount;
      const rivalIdx = i - neutralCount;
      const faction: Faction = isRival ? RIVAL_FACTIONS[rivalIdx % RIVAL_FACTIONS.length] : 'neutral';

      // Find non-overlapping spot
      let tx = 0;
      let ty = 0;
      for (let tries = 0; tries < 50; tries++) {
        const ringBand = isRival
          ? 0.56 + Math.random() * 0.28
          : i < 2
            ? 0.22 + Math.random() * 0.22
            : 0.34 + Math.random() * 0.5;
        const dist = this.worldRadius * ringBand;
        const ang = (i / totalOthers) * Math.PI * 2 + (Math.random() - 0.5) * 0.9;
        const cx = Math.cos(ang) * dist;
        const cy = Math.sin(ang) * dist;
        const minSep = isRival ? 640 : 410;
        const tooClose = placed.some((p) => Math.hypot(p.x - cx, p.y - cy) < minSep);
        if (!tooClose) {
          tx = cx;
          ty = cy;
          break;
        }
        tx = cx;
        ty = cy;
      }
      placed.push({ x: tx, y: ty });

      // Scale masses nicely so early neutral worlds are inviting targets & later ones need comet cracking!
      let mass: number;
      if (isRival) {
        mass = 175 + this.sector * 35 + Math.random() * 65;
      } else if (i === 0) {
        mass = 82 + Math.random() * 25; // Easy first claim / comet target
      } else if (i === 1) {
        mass = 125 + Math.random() * 35;
      } else {
        mass = 135 + Math.random() * (240 + this.sector * 45);
      }

      const hue = isRival
        ? faction === 'rival1'
          ? 350
          : faction === 'rival2'
            ? 292
            : 34
        : 20 + Math.floor(Math.random() * 290);

      const planet = this.createPlanet({
        id: `p_${i + 1}`,
        name: nextName(),
        faction,
        targetX: tx,
        targetY: ty,
        mass,
        hue,
        accentHue: (hue + 40) % 360,
        genesisDelay: 0.46 + (Math.hypot(tx, ty) / this.worldRadius) * 0.35,
        skipIntro,
      });
      this.planets.push(planet);
    }

    // 3. Primordial matter belts & dust clouds popped outward from (0,0)
    const initialMatterCount = 240 + Math.min(110, (this.sector - 1) * 28);
    for (let i = 0; i < initialMatterCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 120 + Math.sqrt(Math.random()) * (this.worldRadius * 0.92);
      const tx = Math.cos(ang) * dist;
      const ty = Math.sin(ang) * dist;
      this.spawnGenesisMatter(tx, ty, skipIntro);
    }

    if (skipIntro) {
      this.cameraX = home.x;
      this.cameraY = home.y;
    }
  }

  private createPlanet(cfg: {
    id: string;
    name: string;
    faction: Faction;
    targetX: number;
    targetY: number;
    mass: number;
    hue: number;
    accentHue: number;
    genesisDelay: number;
    skipIntro: boolean;
  }): Planet {
    const tier = massToTier(cfg.mass);
    const tangAngle = Math.atan2(cfg.targetY, cfg.targetX) + Math.PI / 2;
    const driftSpeed = 10 + Math.random() * 14;
    const craters = [];
    const craterCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < craterCount; i++) {
      craters.push({
        angle: Math.random() * Math.PI * 2,
        dist: 0.18 + Math.random() * 0.48,
        size: 0.09 + Math.random() * 0.11,
      });
    }

    return {
      id: cfg.id,
      name: cfg.name,
      faction: cfg.faction,
      x: cfg.skipIntro ? cfg.targetX : 0,
      y: cfg.skipIntro ? cfg.targetY : 0,
      vx: cfg.skipIntro ? Math.cos(tangAngle) * driftSpeed : 0,
      vy: cfg.skipIntro ? Math.sin(tangAngle) * driftSpeed : 0,
      mass: cfg.mass,
      radius: massToRadius(cfg.mass),
      tier,
      seed: Math.random() * 1000,
      hue: cfg.hue,
      accentHue: cfg.accentHue,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.25),
      hasRing: tier === 'ringed' || (tier === 'oceanic' && Math.random() < 0.22),
      ringTilt: -0.35 + Math.random() * 0.7,
      claimProgress: 0,
      claimBy: null,
      stability: 100,
      hitFlash: 0,
      pulseTimer: 0,
      pulseCooldown: 0,
      aiTimer: 0.8 + Math.random() * 1.4,
      aiShotCooldown: 2.5 + Math.random() * 3.0,
      craters,
      genesisDelay: cfg.genesisDelay,
      genesisTargetX: cfg.targetX,
      genesisTargetY: cfg.targetY,
      genesisInitVx: Math.cos(tangAngle) * driftSpeed,
      genesisInitVy: Math.sin(tangAngle) * driftSpeed,
      genesisEmerged: cfg.skipIntro,
    };
  }

  private spawnGenesisMatter(tx: number, ty: number, skipIntro: boolean): void {
    const r = Math.random();
    let kind: MatterKind = 'dust';
    let mass = 5 + Math.random() * 5;
    let hue = 45 + Math.random() * 30;
    if (r > 0.86) {
      kind = 'ice';
      mass = 11 + Math.random() * 7;
      hue = 192 + Math.random() * 18;
    } else if (r > 0.58) {
      kind = 'rock';
      mass = 8 + Math.random() * 6;
      hue = 28 + Math.random() * 24;
    }

    const ang = Math.atan2(ty, tx) + Math.PI / 2;
    const speed = 12 + Math.random() * 24;

    this.matter.push({
      id: this.nextMatterId++,
      x: skipIntro ? tx : 0,
      y: skipIntro ? ty : 0,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      mass,
      radius: 3.1 + Math.cbrt(mass) * 1.45,
      kind,
      hue,
      age: 0,
      pickupDelay: 0,
      fromCollision: false,
      genesisTargetX: tx,
      genesisTargetY: ty,
      genesisEmerged: skipIntro,
    });
  }

  public setThrust(x: number, y: number): void {
    const len = Math.hypot(x, y);
    if (len > 1) {
      this.thrustX = x / len;
      this.thrustY = y / len;
    } else {
      this.thrustX = x;
      this.thrustY = y;
    }
  }

  public adjustZoom(delta: number): void {
    this.targetZoom = clamp(this.targetZoom + delta, 0.34, 1.55);
  }

  public setTargetZoom(zoom: number): void {
    this.targetZoom = clamp(zoom, 0.34, 1.55);
  }

  public focusWorldPoint(wx: number, wy: number): void {
    this.cameraX = wx;
    this.cameraY = wy;
    this.cameraFreeTimer = 1.8;
  }

  public getSelectedPlanet(): Planet | null {
    if (!this.selectedPlanetId) return null;
    const p = this.planets.find((pl) => pl.id === this.selectedPlanetId);
    if (p && p.faction === 'player') return p;
    const fallback = this.planets.find((pl) => pl.faction === 'player') || null;
    this.selectedPlanetId = fallback ? fallback.id : null;
    return fallback;
  }

  public selectPlanet(planetId: string): boolean {
    const p = this.planets.find((pl) => pl.id === planetId && pl.faction === 'player');
    if (!p) return false;
    this.selectedPlanetId = p.id;
    this.cameraFreeTimer = 0;
    return true;
  }

  public cycleSelectedPlanet(): Planet | null {
    const owned = this.planets.filter((p) => p.faction === 'player');
    if (owned.length === 0) return null;
    const idx = owned.findIndex((p) => p.id === this.selectedPlanetId);
    const next = owned[(idx + 1) % owned.length];
    this.selectedPlanetId = next.id;
    this.cameraFreeTimer = 0;
    return next;
  }

  public findPlanetAt(wx: number, wy: number, extraPad = 14): Planet | null {
    let best: Planet | null = null;
    let bestDist = Infinity;
    for (const p of this.planets) {
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d <= p.radius + extraPad && d < bestDist) {
        best = p;
        bestDist = d;
      }
    }
    return best;
  }

  /** Activate Gravity Well Pulse on the selected planet (pulls loose matter & boosts Claim Beam) */
  public triggerGravityPulse(): boolean {
    if (this.phase !== 'playing') return false;
    const p = this.getSelectedPlanet();
    if (!p || p.pulseCooldown > 0) return false;
    p.pulseTimer = 2.6;
    p.pulseCooldown = 5.5;
    sfx.gravityPulse();

    this.particles.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.75,
      size: p.radius * 1.1,
      endSize: p.radius * 7.5,
      color: '#38bdf8',
      kind: 'ring',
    });
    this.addFloatingText(p.x, p.y - p.radius - 16, 'GRAVITY PULSE!', '#7dd3fc', 1.05);
    return true;
  }

  /** Compute comet launch parameters from a pull power (0..1) */
  public computeCometSpec(planet: Planet, power: number): { cometMass: number; speed: number; radius: number } {
    const p = clamp(power, 0.16, 1);
    const maxSpend = Math.max(0, planet.mass - 38);
    const desired = planet.mass * (0.045 + p * 0.095);
    const cometMass = clamp(desired, Math.min(12, maxSpend), Math.min(180, maxSpend));
    const speed = 250 + p * 540;
    const radius = 5.2 + Math.cbrt(Math.max(8, cometMass)) * 1.75;
    return { cometMass, speed, radius };
  }

  /**
   * Predicts the curved Newtonian gravity trajectory of an ejected comet
   * so the player can aim slingshot shots around gravity wells.
   */
  public predictTrajectory(planet: Planet, angle: number, power: number, steps = 54): TrajectoryPoint[] {
    const { speed, radius } = this.computeCometSpec(planet, power);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    let x = planet.x + dirX * (planet.radius + radius + 5);
    let y = planet.y + dirY * (planet.radius + radius + 5);
    let vx = planet.vx + dirX * speed;
    let vy = planet.vy + dirY * speed;

    const dt = 0.038;
    const pts: TrajectoryPoint[] = [];

    for (let i = 0; i < steps; i++) {
      let ax = 0;
      let ay = 0;
      let hitPlanetId: string | undefined;

      for (const other of this.planets) {
        const dx = other.x - x;
        const dy = other.y - y;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq);

        if (other.id !== planet.id || i > 5) {
          if (dist <= other.radius + radius) {
            hitPlanetId = other.id;
            break;
          }
        }
        if (other.id === planet.id && i < 4) continue;
        const soft = Math.max(distSq, (other.radius + 18) * (other.radius + 18));
        const accel = (G_COMET * other.mass) / soft;
        ax += (dx / (dist || 1)) * accel;
        ay += (dy / (dist || 1)) * accel;
      }

      if (hitPlanetId) {
        pts.push({ x, y, hitPlanetId });
        break;
      }

      vx += ax * dt;
      vy += ay * dt;
      x += vx * dt;
      y += vy * dt;

      if (i % 2 === 0) {
        pts.push({ x, y });
      }
    }

    return pts;
  }

  public updateAimPreview(
    planetId: string,
    worldStartX: number,
    worldStartY: number,
    worldPullX: number,
    worldPullY: number
  ): void {
    const planet = this.planets.find((p) => p.id === planetId && p.faction === 'player');
    if (!planet || planet.mass < 52) {
      this.clearAimPreview();
      return;
    }
    const dx = worldStartX - worldPullX;
    const dy = worldStartY - worldPullY;
    const pullDist = Math.hypot(dx, dy);
    if (pullDist < 16) {
      this.aimPreview.active = false;
      return;
    }

    const power = clamp((pullDist - 14) / 210, 0.16, 1);
    const angle = Math.atan2(dy, dx);
    const spec = this.computeCometSpec(planet, power);
    const points = this.predictTrajectory(planet, angle, power);

    this.aimPreview = {
      active: true,
      planetId: planet.id,
      angle,
      power,
      cometMass: Math.round(spec.cometMass),
      speed: Math.round(spec.speed),
      worldStartX: planet.x,
      worldStartY: planet.y,
      worldPullX,
      worldPullY,
      points,
    };
  }

  public clearAimPreview(): void {
    this.aimPreview.active = false;
    this.aimPreview.points = [];
  }

  /**
   * Ejects a physical comet with real Newton's 3rd Law recoil on the launching planet.
   */
  public launchComet(planetId: string, angle: number, power: number): Comet | null {
    const planet = this.planets.find((p) => p.id === planetId);
    if (!planet || planet.mass < 52) return null;

    const spec = this.computeCometSpec(planet, power);
    if (spec.cometMass < 8) return null;

    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);

    planet.mass = Math.max(38, planet.mass - spec.cometMass);
    planet.radius = massToRadius(planet.mass);
    planet.tier = massToTier(planet.mass);

    // Newton's 3rd law recoil
    const recoilScale = (spec.cometMass / Math.max(40, planet.mass)) * 0.78;
    planet.vx -= dirX * spec.speed * recoilScale;
    planet.vy -= dirY * spec.speed * recoilScale;

    const spawnX = planet.x + dirX * (planet.radius + spec.radius + 5);
    const spawnY = planet.y + dirY * (planet.radius + spec.radius + 5);

    const comet: Comet = {
      id: `c_${this.nextCometId++}`,
      ownerId: planet.id,
      faction: planet.faction,
      x: spawnX,
      y: spawnY,
      vx: planet.vx + dirX * spec.speed,
      vy: planet.vy + dirY * spec.speed,
      mass: spec.cometMass,
      radius: spec.radius,
      age: 0,
      maxAge: 11.5,
      hue: planet.faction === 'player' ? 196 : planet.hue,
      isIce: planet.faction === 'player' && Math.random() < 0.55,
      trail: [{ x: spawnX, y: spawnY }],
    };

    this.comets.push(comet);

    if (planet.faction === 'player') {
      this.stats.cometsFired += 1;
      sfx.ejectComet(power);
    }

    // Ejection flash sparks
    for (let i = 0; i < 8; i++) {
      const spAng = angle + (Math.random() - 0.5) * 0.9;
      const spSpd = 60 + Math.random() * 140;
      this.particles.push({
        x: spawnX,
        y: spawnY,
        vx: Math.cos(spAng) * spSpd,
        vy: Math.sin(spAng) * spSpd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        size: 3.5,
        endSize: 0.5,
        color: planet.faction === 'player' ? '#7dd3fc' : '#fda4af',
        kind: 'spark',
      });
    }

    return comet;
  }

  public releaseAimAndFire(): boolean {
    if (!this.aimPreview.active) return false;
    const { planetId, angle, power } = this.aimPreview;
    this.clearAimPreview();
    return this.launchComet(planetId, angle, power) !== null;
  }

  public continueEndless(): void {
    this.endlessMode = true;
    this.phase = 'playing';
    // Spawn a fresh wave of cosmic dust & rogue proto-worlds to keep playing
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 240 + Math.random() * (this.worldRadius * 0.85);
      this.spawnGenesisMatter(Math.cos(a) * d, Math.sin(a) * d, true);
    }
  }

  public step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.04);
    this.elapsed += dt;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 28);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.15);
    }

    if (this.phase === 'void') {
      return;
    }

    if (this.phase === 'genesis') {
      this.stepGenesis(dt);
      this.stepParticlesAndTexts(dt);
      return;
    }

    if (this.phase === 'playing') {
      this.stats.elapsedSeconds += dt;
    }

    // Sub-stepped Newtonian gravity & collision physics
    const subDt = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this.stepPlanetsPhysics(subDt, s === 0 ? dt : 0);
      this.stepCometsPhysics(subDt);
      this.stepMatterPhysics(subDt);
    }

    this.stepClaimBeams(dt);
    this.stepAI(dt);
    this.stepAmbientMatter(dt);
    this.stepParticlesAndTexts(dt);
    this.updateCamera(dt);
    this.checkSectorOutcome();
  }

  private stepGenesis(dt: number): void {
    this.genesisTime += dt;

    // At t = 0.42s, God pops the universe into existence!
    if (!this.genesisPopped && this.genesisTime >= 0.42) {
      this.genesisPopped = true;
      this.flashAlpha = 1;
      this.screenShake = 20;
      sfx.genesisPop();

      // Concentric divine shockwaves
      const waveColors = ['#fef08a', '#facc15', '#38bdf8', '#c084fc'];
      waveColors.forEach((col, i) => {
        this.particles.push({
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          life: -i * 0.06,
          maxLife: 2.2 + i * 0.25,
          size: 8,
          endSize: this.worldRadius * (1.1 + i * 0.14),
          color: col,
          kind: 'ring',
        });
      });

      // Radiant Big Bang sparks
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 160 + Math.random() * 880;
        this.particles.push({
          x: 0,
          y: 0,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.4 + Math.random() * 1.4,
          size: 2.5 + Math.random() * 4.5,
          endSize: 0.4,
          color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#7dd3fc' : '#f472b6',
          kind: 'spark',
        });
      }
    }

    if (this.genesisPopped) {
      const popElapsed = this.genesisTime - 0.42;
      const expandDur = this.genesisDuration - 0.52;

      for (const p of this.planets) {
        const localT = (this.genesisTime - p.genesisDelay) / (expandDur * 0.85);
        if (localT >= 0) {
          p.genesisEmerged = true;
          const e = easeOutCubic(localT);
          const swirl = (1 - e) * 0.55;
          const baseAng = Math.atan2(p.genesisTargetY, p.genesisTargetX) - swirl;
          const dist = Math.hypot(p.genesisTargetX, p.genesisTargetY) * e;
          p.x = Math.cos(baseAng) * dist;
          p.y = Math.sin(baseAng) * dist;
          p.spin += p.spinSpeed * dt * 2.5;
        }
      }

      for (const m of this.matter) {
        const e = easeOutCubic(popElapsed / (expandDur * 0.9));
        m.genesisEmerged = e > 0.02;
        const swirl = (1 - e) * 0.9;
        const baseAng = Math.atan2(m.genesisTargetY, m.genesisTargetX) - swirl;
        const dist = Math.hypot(m.genesisTargetX, m.genesisTargetY) * e;
        m.x = Math.cos(baseAng) * dist;
        m.y = Math.sin(baseAng) * dist;
      }

      // Gently pull camera toward Genesis Prime near the end of creation
      const home = this.planets[0];
      if (home && popElapsed > 1.35) {
        const camBlend = clamp((popElapsed - 1.35) / 1.5, 0, 1);
        this.cameraX += (home.x - this.cameraX) * camBlend * dt * 2.8;
        this.cameraY += (home.y - this.cameraY) * camBlend * dt * 2.8;
        this.targetZoom = 0.5 + camBlend * 0.34;
      }
      this.cameraZoom += (this.targetZoom - this.cameraZoom) * dt * 2.5;
    }

    if (this.genesisTime >= this.genesisDuration) {
      this.phase = 'playing';
      for (const p of this.planets) {
        p.genesisEmerged = true;
        p.x = p.genesisTargetX;
        p.y = p.genesisTargetY;
        p.vx = p.genesisInitVx;
        p.vy = p.genesisInitVy;
      }
      for (const m of this.matter) {
        m.genesisEmerged = true;
      }
      const home = this.planets[0];
      if (home) {
        this.addFloatingText(home.x, home.y - home.radius - 24, 'GENESIS COMPLETE', '#fde047', 1.2);
      }
    }
  }

  private stepPlanetsPhysics(dt: number, fullFrameDt: number): void {
    const selected = this.getSelectedPlanet();

    // Player thruster input on selected planet
    if (selected && this.phase === 'playing' && (this.thrustX !== 0 || this.thrustY !== 0)) {
      const agility = clamp(320 / Math.pow(selected.mass / 120, 0.28), 145, 360);
      selected.vx += this.thrustX * agility * dt;
      selected.vy += this.thrustY * agility * dt;

      if (fullFrameDt > 0 && Math.random() < 0.75) {
        const exhaustAng = Math.atan2(-this.thrustY, -this.thrustX) + (Math.random() - 0.5) * 0.45;
        this.particles.push({
          x: selected.x + Math.cos(exhaustAng) * (selected.radius * 0.92),
          y: selected.y + Math.sin(exhaustAng) * (selected.radius * 0.92),
          vx: selected.vx + Math.cos(exhaustAng) * (90 + Math.random() * 60),
          vy: selected.vy + Math.sin(exhaustAng) * (90 + Math.random() * 60),
          life: 0,
          maxLife: 0.38,
          size: 4.5,
          endSize: 0.6,
          color: '#38bdf8',
          kind: 'dust',
        });
      }
    }

    // Mutual planet gravity & planet-planet collisions
    for (let i = 0; i < this.planets.length; i++) {
      const a = this.planets[i];
      if (fullFrameDt > 0) {
        a.spin += a.spinSpeed * fullFrameDt;
        if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - fullFrameDt * 3.5);
        if (a.pulseTimer > 0) a.pulseTimer = Math.max(0, a.pulseTimer - fullFrameDt);
        if (a.pulseCooldown > 0) a.pulseCooldown = Math.max(0, a.pulseCooldown - fullFrameDt);
        // Slow natural crustal regeneration when not under fire
        if (a.stability < 100 && a.claimProgress === 0) {
          a.stability = Math.min(100, a.stability + fullFrameDt * 1.4);
        }
      }

      for (let j = i + 1; j < this.planets.length; j++) {
        const b = this.planets[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq) || 0.001;
        const minDist = a.radius + b.radius;

        if (dist < minDist) {
          // Real momentum-conserving elastic/inelastic collision
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          const totalMass = a.mass + b.mass;

          // Positional resolution weighted by inverse mass
          a.x -= nx * overlap * (b.mass / totalMass);
          a.y -= ny * overlap * (b.mass / totalMass);
          b.x += nx * overlap * (a.mass / totalMass);
          b.y += ny * overlap * (a.mass / totalMass);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = 0.46;
            const impulse = (-(1 + restitution) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
            const ix = impulse * nx;
            const iy = impulse * ny;
            a.vx -= ix / a.mass;
            a.vy -= iy / a.mass;
            b.vx += ix / b.mass;
            b.vy += iy / b.mass;

            const impactSpeed = Math.abs(velAlongNormal);
            if (impactSpeed > 65) {
              const contactX = a.x + nx * a.radius;
              const contactY = a.y + ny * a.radius;
              this.spawnCollisionDebris(contactX, contactY, -ny, nx, Math.min(48, impactSpeed * 0.25), 5, (a.hue + b.hue) * 0.5);
              a.hitFlash = 0.6;
              b.hitFlash = 0.6;
              if (a.faction === 'player' || b.faction === 'player') {
                this.screenShake = Math.max(this.screenShake, clamp(impactSpeed / 30, 3, 10));
                sfx.impact(clamp(impactSpeed / 260, 0.25, 0.9));
              }
            }
          }
        } else if (dist < 1100) {
          // Gentle Newtonian planetary gravity
          const soft = Math.max(distSq, (minDist + 40) * (minDist + 40));
          const force = (G_PLANET * a.mass * b.mass) / soft;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx += (fx / a.mass) * dt;
          a.vy += (fy / a.mass) * dt;
          b.vx -= (fx / b.mass) * dt;
          b.vy -= (fy / b.mass) * dt;
        }
      }
    }

    // Integrate positions, cosmic drag, & soft world boundary containment
    for (const p of this.planets) {
      const damping = Math.pow(0.86, dt);
      p.vx *= damping;
      p.vy *= damping;

      // Speed cap
      const maxSpeed = 340;
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > maxSpeed) {
        p.vx = (p.vx / spd) * maxSpeed;
        p.vy = (p.vy / spd) * maxSpeed;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Soft gravitational containment wall near worldRadius
      const r = Math.hypot(p.x, p.y);
      const limit = this.worldRadius - p.radius - 40;
      if (r > limit) {
        const nx = p.x / r;
        const ny = p.y / r;
        const push = (r - limit) * 2.8;
        p.vx -= nx * push * dt;
        p.vy -= ny * push * dt;
        if (r > this.worldRadius - p.radius) {
          p.x = nx * (this.worldRadius - p.radius);
          p.y = ny * (this.worldRadius - p.radius);
        }
      }
    }
  }

  private stepCometsPhysics(dt: number): void {
    const alive: Comet[] = [];

    for (let i = 0; i < this.comets.length; i++) {
      const c = this.comets[i];
      c.age += dt;
      if (c.age >= c.maxAge) {
        // Dissipate old comet into 2 collectible ice shards
        this.spawnCollisionDebris(c.x, c.y, 1, 0, c.mass * 0.65, 2, c.hue);
        continue;
      }

      // Newtonian gravity from all planets
      let ax = 0;
      let ay = 0;
      let hitPlanet: Planet | null = null;

      for (const p of this.planets) {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq) || 0.001;

        if (p.id === c.ownerId && c.age < 0.22) continue;

        if (dist <= p.radius + c.radius) {
          hitPlanet = p;
          break;
        }

        const soft = Math.max(distSq, (p.radius + 18) * (p.radius + 18));
        const accel = (G_COMET * p.mass) / soft;
        ax += (dx / dist) * accel;
        ay += (dy / dist) * accel;
      }

      if (hitPlanet) {
        this.resolveCometPlanetImpact(c, hitPlanet);
        continue;
      }

      c.vx += ax * dt;
      c.vy += ay * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      // Record trail
      const last = c.trail[c.trail.length - 1];
      if (!last || Math.hypot(c.x - last.x, c.y - last.y) > 7) {
        c.trail.push({ x: c.x, y: c.y });
        if (c.trail.length > 22) c.trail.shift();
      }

      // Out of bounds?
      if (Math.hypot(c.x, c.y) > this.worldRadius + 450) {
        continue;
      }

      alive.push(c);
    }

    // Comet vs Comet mid-air collisions
    const destroyed = new Set<string>();
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      if (destroyed.has(a.id)) continue;
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        if (destroyed.has(b.id)) continue;
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d <= a.radius + b.radius + 2) {
          destroyed.add(a.id);
          destroyed.add(b.id);
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          this.spawnCollisionDebris(mx, my, 1, 0, (a.mass + b.mass) * 0.85, 6, 195);
          this.particles.push({
            x: mx,
            y: my,
            vx: 0,
            vy: 0,
            life: 0,
            maxLife: 0.45,
            size: 6,
            endSize: 55,
            color: '#fde047',
            kind: 'ring',
          });
          sfx.impact(0.5);
          break;
        }
      }
    }

    this.comets = destroyed.size > 0 ? alive.filter((c) => !destroyed.has(c.id)) : alive;
  }

  private resolveCometPlanetImpact(comet: Comet, target: Planet): void {
    const dx = comet.x - target.x;
    const dy = comet.y - target.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const impactX = target.x + nx * target.radius;
    const impactY = target.y + ny * target.radius;

    // Friendly planet feed!
    if (comet.faction === target.faction) {
      const gained = comet.mass * 0.96;
      const oldTier = target.tier;
      target.vx = (target.vx * target.mass + comet.vx * comet.mass * 0.35) / (target.mass + gained);
      target.vy = (target.vy * target.mass + comet.vy * comet.mass * 0.35) / (target.mass + gained);
      this.addPlanetMass(target, gained);
      target.stability = Math.min(100, target.stability + 12);
      if (target.faction === 'player') {
        sfx.absorb(true);
        this.addFloatingText(impactX, impactY - 12, `+${Math.round(gained)} FED`, '#4ade80', 1.0);
        if (target.tier !== oldTier) {
          this.announceTierUp(target);
        }
      }
      this.particles.push({
        x: impactX,
        y: impactY,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.45,
        size: 6,
        endSize: 42,
        color: '#4ade80',
        kind: 'ring',
      });
      return;
    }

    // Hostile or Neutral planet collision: real momentum impulse + kinetic energy crater shattering!
    const rvx = comet.vx - target.vx;
    const rvy = comet.vy - target.vy;
    const relSpeed = Math.hypot(rvx, rvy);
    const keFactor = clamp((relSpeed / 400) * (relSpeed / 400), 0.38, 2.75);

    // Momentum transfer
    const transfer = (comet.mass * 0.78) / Math.max(40, target.mass);
    target.vx += rvx * transfer;
    target.vy += rvy * transfer;
    target.hitFlash = 1.0;

    // Crater damage & stripped mass made available for collection!
    const stripMass = Math.min(target.mass * 0.24, comet.mass * (0.9 + keFactor * 0.52) + 14);
    const planetLoss = Math.min(Math.max(0, target.mass - 34), stripMass * 0.78);
    target.mass = Math.max(34, target.mass - planetLoss);
    target.radius = massToRadius(target.mass);
    target.tier = massToTier(target.mass);

    const stabilityDamage = 18 + keFactor * 22 + (comet.mass / Math.max(80, target.mass)) * 35;
    target.stability = Math.max(0, target.stability - stabilityDamage);

    // Add permanent crater mark
    const craterAngle = Math.atan2(ny, nx) - target.spin;
    if (target.craters.length < 10) {
      target.craters.push({
        angle: craterAngle,
        dist: 0.55 + Math.random() * 0.16,
        size: clamp(0.09 + keFactor * 0.05, 0.09, 0.22),
      });
    }

    // Break rival control if shattered to 0 stability or tiny mass!
    let controlBroken = false;
    if (target.faction !== 'neutral' && target.faction !== 'player' && (target.stability <= 0 || target.mass <= 46)) {
      target.faction = 'neutral';
      target.claimProgress = 0;
      target.claimBy = null;
      target.stability = 35;
      controlBroken = true;
    }

    // Blast loose collectible debris chunks in a physical crater spray cone!
    const totalDebrisMass = stripMass + comet.mass * 0.58;
    const chunkCount = clamp(Math.round(6 + keFactor * 5 + comet.mass / 16), 6, 18);
    this.spawnCollisionDebris(
      impactX,
      impactY,
      nx,
      ny,
      totalDebrisMass,
      chunkCount,
      target.hue,
      target.vx,
      target.vy,
      target.id
    );

    if (comet.faction === 'player') {
      this.stats.debrisShattered += chunkCount;
    }

    // Visual shockwave & sparks
    this.particles.push({
      x: impactX,
      y: impactY,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.55,
      size: 6,
      endSize: 48 + keFactor * 34,
      color: '#fb923c',
      kind: 'ring',
    });

    for (let i = 0; i < 16; i++) {
      const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.1;
      const spd = 95 + Math.random() * (160 + keFactor * 110);
      this.particles.push({
        x: impactX,
        y: impactY,
        vx: target.vx + Math.cos(ang) * spd,
        vy: target.vy + Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 3.5 + Math.random() * 2.5,
        endSize: 0.4,
        color: i % 2 === 0 ? '#fde047' : '#fb923c',
        kind: 'spark',
      });
    }

    const nearCamera = Math.hypot(impactX - this.cameraX, impactY - this.cameraY) < 1500;
    if (nearCamera || comet.faction === 'player' || target.faction === 'player') {
      this.screenShake = Math.max(this.screenShake, clamp(4 + keFactor * 5, 4, 15));
      sfx.impact(clamp(keFactor / 2, 0.3, 1));
    }

    if (controlBroken) {
      this.addFloatingText(target.x, target.y - target.radius - 18, 'CONTROL BROKEN! CLAIM IT!', '#fde047', 1.15);
    } else if (comet.faction === 'player') {
      this.addFloatingText(impactX, impactY - 14, `SHATTERED! +${chunkCount} DEBRIS`, '#fbbf24', 1.0);
    }
  }

  private spawnCollisionDebris(
    x: number,
    y: number,
    nx: number,
    ny: number,
    totalMass: number,
    count: number,
    hue: number,
    baseVx = 0,
    baseVy = 0,
    sourcePlanetId?: string
  ): void {
    const baseAngle = Math.atan2(ny, nx);
    const perChunk = Math.max(6, totalMass / Math.max(1, count));

    for (let i = 0; i < count; i++) {
      if (this.matter.length >= 440) {
        // Evict oldest ambient dust so shattered collision debris always spawns
        const idx = this.matter.findIndex((m) => !m.fromCollision);
        if (idx >= 0) this.matter.splice(idx, 1);
      }

      const spread = (Math.random() - 0.5) * 2.15;
      const ang = baseAngle + spread;
      const speed = 135 + Math.random() * 185;
      const chunkMass = perChunk * (0.72 + Math.random() * 0.58);

      let kind: MatterKind = 'rock';
      let chunkHue = hue;
      if (chunkMass > 22) {
        kind = 'core';
        chunkHue = 28;
      } else if (Math.random() < 0.3) {
        kind = 'plasma';
        chunkHue = 46;
      } else if (Math.random() < 0.25) {
        kind = 'ice';
        chunkHue = 196;
      }

      this.matter.push({
        id: this.nextMatterId++,
        x: x + Math.cos(ang) * (6 + Math.random() * 10),
        y: y + Math.sin(ang) * (6 + Math.random() * 10),
        vx: baseVx + Math.cos(ang) * speed,
        vy: baseVy + Math.sin(ang) * speed,
        mass: chunkMass,
        radius: 3.6 + Math.cbrt(chunkMass) * 1.55,
        kind,
        hue: chunkHue,
        age: 0,
        pickupDelay: 0.28,
        fromCollision: true,
        sourcePlanetId,
        sourceIgnoreTime: sourcePlanetId ? 2.8 : 0,
        genesisTargetX: x,
        genesisTargetY: y,
        genesisEmerged: true,
      });
    }
  }

  private stepMatterPhysics(dt: number): void {
    const remaining: Matter[] = [];

    for (let i = 0; i < this.matter.length; i++) {
      const m = this.matter[i];
      m.age += dt;
      if (m.pickupDelay > 0) m.pickupDelay = Math.max(0, m.pickupDelay - dt);
      if (m.sourceIgnoreTime && m.sourceIgnoreTime > 0) {
        m.sourceIgnoreTime = Math.max(0, m.sourceIgnoreTime - dt);
      }

      let ax = 0;
      let ay = 0;
      let absorbedBy: Planet | null = null;

      for (let j = 0; j < this.planets.length; j++) {
        const p = this.planets[j];
        const ignoreSource = Boolean(m.sourceIgnoreTime && m.sourceIgnoreTime > 0 && m.sourcePlanetId === p.id);
        if (ignoreSource) continue;

        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const distSq = dx * dx + dy * dy;
        const wellMult = p.pulseTimer > 0 ? 11.2 : 6.8;
        const wellRadius = p.radius * wellMult + 95;
        if (distSq > wellRadius * wellRadius) continue;

        const dist = Math.sqrt(distSq) || 0.001;
        if (m.pickupDelay <= 0 && dist <= p.radius + m.radius + 2) {
          absorbedBy = p;
          break;
        }

        const pullBoost = p.pulseTimer > 0 ? 3.2 : 1.0;
        const soft = Math.max(distSq, (p.radius + 14) * (p.radius + 14));
        const accel = (G_MATTER * p.mass * pullBoost) / soft;
        ax += (dx / dist) * accel;
        ay += (dy / dist) * accel;
      }

      if (absorbedBy) {
        const oldTier = absorbedBy.tier;
        // Conservation of momentum on absorption
        const newMass = absorbedBy.mass + m.mass;
        absorbedBy.vx = (absorbedBy.vx * absorbedBy.mass + m.vx * m.mass * 0.25) / newMass;
        absorbedBy.vy = (absorbedBy.vy * absorbedBy.mass + m.vy * m.mass * 0.25) / newMass;
        this.addPlanetMass(absorbedBy, m.mass);

        if (absorbedBy.faction === 'player') {
          this.stats.matterAbsorbed += Math.round(m.mass);
          sfx.absorb(m.mass >= 16);
          if (m.fromCollision && m.mass >= 14) {
            this.addFloatingText(m.x, m.y - 8, `+${Math.round(m.mass)}`, '#fde047', 0.85);
          }
          if (absorbedBy.tier !== oldTier) {
            this.announceTierUp(absorbedBy);
          }
        }
        continue;
      }

      m.vx += ax * dt;
      m.vy += ay * dt;
      const drag = Math.pow(0.84, dt);
      m.vx *= drag;
      m.vy *= drag;

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Soft boundary bounce
      const r = Math.hypot(m.x, m.y);
      if (r > this.worldRadius - 20) {
        const nx = m.x / r;
        const ny = m.y / r;
        m.x = nx * (this.worldRadius - 20);
        m.y = ny * (this.worldRadius - 20);
        m.vx -= nx * 35;
        m.vy -= ny * 35;
      }

      remaining.push(m);
    }

    this.matter = remaining;
  }

  private addPlanetMass(planet: Planet, amount: number): void {
    planet.mass += amount;
    planet.radius = massToRadius(planet.mass);
    planet.tier = massToTier(planet.mass);
    if (planet.tier === 'ringed' || planet.tier === 'dwarf') {
      planet.hasRing = true;
    }
    if (planet.faction === 'player' && planet.mass > this.stats.peakPlanetMass) {
      this.stats.peakPlanetMass = Math.round(planet.mass);
    }
  }

  private announceTierUp(planet: Planet): void {
    sfx.tierUp();
    this.addFloatingText(
      planet.x,
      planet.y - planet.radius - 22,
      `EVOLVED: ${tierLabel(planet.tier).toUpperCase()}!`,
      '#fde047',
      1.18
    );
    this.particles.push({
      x: planet.x,
      y: planet.y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.9,
      size: planet.radius,
      endSize: planet.radius * 3.8,
      color: '#fde047',
      kind: 'ring',
    });
  }

  private stepClaimBeams(dt: number): void {
    this.claimBeams = [];

    for (const target of this.planets) {
      if (target.faction === 'player') {
        // Check if a rival is claiming a weakened player planet
        // (Only possible if player planet stability is critically low < 35)
        if (target.stability >= 35) {
          target.claimProgress = Math.max(0, target.claimProgress - dt * 0.4);
          if (target.claimProgress === 0) target.claimBy = null;
          continue;
        }
      }

      // Find strongest eligible claimer within range
      let bestClaimer: Planet | null = null;
      let bestScore = -1;

      for (const candidate of this.planets) {
        if (candidate.id === target.id) continue;
        if (candidate.faction === 'neutral' || candidate.faction === target.faction) continue;

        // To claim a rival-owned planet directly, its stability must be cracked <= 48
        if (target.faction !== 'neutral' && target.stability > 48) continue;

        const maxRange = candidate.radius + target.radius + (candidate.pulseTimer > 0 ? 315 : 215);
        const dist = Math.hypot(candidate.x - target.x, candidate.y - target.y);
        if (dist > maxRange) continue;

        // Eligible if claimer mass >= 0.58 * target mass OR target is fractured (stability <= 45)
        const massRatio = candidate.mass / Math.max(30, target.mass);
        if (massRatio < 0.58 && target.stability > 45) continue;

        const score = massRatio * (1 - dist / (maxRange + 40));
        if (score > bestScore) {
          bestScore = score;
          bestClaimer = candidate;
        }
      }

      if (bestClaimer) {
        const massRatio = clamp(bestClaimer.mass / Math.max(30, target.mass), 0.55, 2.5);
        const pulseMult = bestClaimer.pulseTimer > 0 ? 1.75 : 1.0;
        const speed = (0.28 + massRatio * 0.17) * pulseMult * (bestClaimer.faction === 'player' ? 1.0 : 0.72);

        if (target.claimBy && target.claimBy !== bestClaimer.faction) {
          target.claimProgress = Math.max(0, target.claimProgress - speed * dt);
          if (target.claimProgress === 0) target.claimBy = bestClaimer.faction;
        } else {
          target.claimBy = bestClaimer.faction;
          target.claimProgress = Math.min(1, target.claimProgress + speed * dt);
        }

        this.claimBeams.push({
          fromX: bestClaimer.x,
          fromY: bestClaimer.y,
          toX: target.x,
          toY: target.y,
          faction: bestClaimer.faction,
          progress: target.claimProgress,
        });

        if (target.claimProgress >= 1) {
          const newFaction = bestClaimer.faction;
          target.faction = newFaction;
          target.claimProgress = 0;
          target.claimBy = null;
          target.stability = 80;

          if (newFaction === 'player') {
            this.stats.planetsClaimed += 1;
            sfx.claimPlanet(true);
            this.addFloatingText(target.x, target.y - target.radius - 20, `CLAIMED ${target.name.toUpperCase()}!`, '#38bdf8', 1.2);
          } else {
            sfx.claimPlanet(false);
            this.addFloatingText(target.x, target.y - target.radius - 20, `${target.name} LOST!`, '#fb7185', 1.1);
          }

          this.particles.push({
            x: target.x,
            y: target.y,
            vx: 0,
            vy: 0,
            life: 0,
            maxLife: 0.8,
            size: target.radius,
            endSize: target.radius * 4.2,
            color: FACTION_COLORS[newFaction].primary,
            kind: 'ring',
          });
        }
      } else {
        target.claimProgress = Math.max(0, target.claimProgress - dt * 0.28);
        if (target.claimProgress === 0) target.claimBy = null;
      }
    }
  }

  private stepAI(dt: number): void {
    if (this.phase !== 'playing') return;

    for (const p of this.planets) {
      if (p.faction === 'neutral') continue;
      if (p.id === this.selectedPlanetId) continue;

      p.aiTimer -= dt;
      p.aiShotCooldown -= dt;

      const isPlayerAuto = p.faction === 'player';

      // Unselected owned planets gently harvest nearby loose matter & defend themselves
      if (isPlayerAuto) {
        let nearestMatter: Matter | null = null;
        let bestD = 520;
        for (const m of this.matter) {
          if (m.pickupDelay > 0) continue;
          const d = Math.hypot(m.x - p.x, m.y - p.y);
          if (d < bestD) {
            bestD = d;
            nearestMatter = m;
          }
        }
        if (nearestMatter) {
          const ang = Math.atan2(nearestMatter.y - p.y, nearestMatter.x - p.x);
          p.vx += Math.cos(ang) * 95 * dt;
          p.vy += Math.sin(ang) * 95 * dt;
        }

        // Occasional defensive comet at nearby rival
        if (p.aiShotCooldown <= 0 && p.mass > 110) {
          const rival = this.planets.find(
            (o) => o.faction !== 'player' && o.faction !== 'neutral' && Math.hypot(o.x - p.x, o.y - p.y) < 620
          );
          if (rival) {
            const ang = Math.atan2(rival.y - p.y, rival.x - p.x) + (Math.random() - 0.5) * 0.14;
            this.launchComet(p.id, ang, 0.52);
            p.aiShotCooldown = 5.5 + Math.random() * 3.5;
          }
        }
        continue;
      }

      // Rival Empire AI: collect nearby matter, claim weakened neutral worlds, and fire comets to crack targets!
      let goalX = 0;
      let goalY = 0;
      let hasGoal = false;

      // 1. Look for claimable neutral planet nearby
      let targetNeutral: Planet | null = null;
      let bestNeutralDist = 780;
      for (const o of this.planets) {
        if (o.faction === 'neutral' && (p.mass >= o.mass * 0.65 || o.stability <= 45)) {
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d < bestNeutralDist) {
            bestNeutralDist = d;
            targetNeutral = o;
          }
        }
      }

      if (targetNeutral) {
        // Orbit just outside collision range to claim
        const ang = Math.atan2(targetNeutral.y - p.y, targetNeutral.x - p.x);
        const holdDist = p.radius + targetNeutral.radius + 95;
        if (bestNeutralDist > holdDist) {
          goalX = targetNeutral.x;
          goalY = targetNeutral.y;
          hasGoal = true;
        } else {
          // Gentle orbital strafe
          p.vx += Math.cos(ang + Math.PI / 2) * 55 * dt;
          p.vy += Math.sin(ang + Math.PI / 2) * 55 * dt;
        }
      } else {
        // 2. Seek richest nearby matter
        let bestMatter: Matter | null = null;
        let bestScore = 0;
        for (const m of this.matter) {
          if (m.pickupDelay > 0) continue;
          const d = Math.hypot(m.x - p.x, m.y - p.y);
          if (d > 680) continue;
          const sc = m.mass / (d + 60);
          if (sc > bestScore) {
            bestScore = sc;
            bestMatter = m;
          }
        }
        if (bestMatter) {
          goalX = bestMatter.x;
          goalY = bestMatter.y;
          hasGoal = true;
        }
      }

      if (hasGoal) {
        const ang = Math.atan2(goalY - p.y, goalX - p.x);
        const accel = 105 + Math.min(55, this.sector * 10);
        p.vx += Math.cos(ang) * accel * dt;
        p.vy += Math.sin(ang) * accel * dt;
      }

      // 3. Fire comets at neutral or player planets to shatter collectible material!
      if (p.aiShotCooldown <= 0 && p.mass > 115) {
        let bestTarget: Planet | null = null;
        let bestDist = 920;
        for (const o of this.planets) {
          if (o.faction === p.faction) continue;
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d > p.radius + o.radius + 90 && d < bestDist) {
            bestDist = d;
            bestTarget = o;
          }
        }
        if (bestTarget) {
          const leadT = clamp(bestDist / 520, 0.15, 1.1);
          const aimX = bestTarget.x + bestTarget.vx * leadT;
          const aimY = bestTarget.y + bestTarget.vy * leadT;
          const ang = Math.atan2(aimY - p.y, aimX - p.x) + (Math.random() - 0.5) * 0.16;
          this.launchComet(p.id, ang, clamp(bestDist / 900, 0.35, 0.8));
          p.aiShotCooldown = Math.max(3.6, 6.8 - this.sector * 0.5) + Math.random() * 2.8;
        } else {
          p.aiShotCooldown = 2.0;
        }
      }
    }
  }

  private stepAmbientMatter(dt: number): void {
    this.ambientSpawnTimer += dt;
    if (this.ambientSpawnTimer < 1.2) return;
    this.ambientSpawnTimer = 0;

    if (this.matter.length < 150) {
      const a = Math.random() * Math.PI * 2;
      const d = 160 + Math.sqrt(Math.random()) * (this.worldRadius * 0.88);
      this.spawnGenesisMatter(Math.cos(a) * d, Math.sin(a) * d, true);
    }
  }

  private stepParticlesAndTexts(dt: number): void {
    const nextP: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      if (p.life >= 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.45, dt);
        p.vy *= Math.pow(0.45, dt);
      }
      nextP.push(p);
    }
    this.particles = nextP;

    const nextT: FloatingText[] = [];
    for (const t of this.floatingTexts) {
      t.life += dt;
      if (t.life >= t.maxLife) continue;
      t.y += t.vy * dt;
      nextT.push(t);
    }
    this.floatingTexts = nextT;
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -32,
      text,
      color,
      life: 0,
      maxLife: 1.55,
      scale,
    });
  }

  private updateCamera(dt: number): void {
    this.cameraZoom += (this.targetZoom - this.cameraZoom) * Math.min(1, dt * 6);
    if (this.cameraFreeTimer > 0) {
      this.cameraFreeTimer = Math.max(0, this.cameraFreeTimer - dt);
      return;
    }
    const sel = this.getSelectedPlanet();
    if (sel) {
      const follow = Math.min(1, dt * 5.2);
      this.cameraX += (sel.x - this.cameraX) * follow;
      this.cameraY += (sel.y - this.cameraY) * follow;
    }
  }

  private checkSectorOutcome(): void {
    if (this.phase !== 'playing') return;

    const playerPlanets = this.planets.filter((p) => p.faction === 'player');
    const totalEmpireMass = Math.round(playerPlanets.reduce((sum, p) => sum + p.mass, 0));

    if (totalEmpireMass > this.bestEmpireMass) {
      this.bestEmpireMass = totalEmpireMass;
      saveProgress({ bestSector: this.bestSector, bestEmpireMass: this.bestEmpireMass });
    }

    if (playerPlanets.length === 0) {
      this.phase = 'defeat';
      return;
    }

    if (!this.endlessMode && playerPlanets.length === this.planets.length && this.planets.length > 0) {
      this.phase = 'victory';
      sfx.victory();
      if (this.sector + 1 > this.bestSector) {
        this.bestSector = this.sector + 1;
        saveProgress({ bestSector: this.bestSector, bestEmpireMass: this.bestEmpireMass });
      }
    }
  }

  public getGenesisCaption(): string {
    if (this.phase === 'void') return 'In the beginning, there was only the Void.';
    if (!this.genesisPopped) return 'A Divine Spark Ignites...';
    const t = this.genesisTime - 0.42;
    if (t < 0.85) return 'LET THERE BE LIGHT';
    if (t < 1.95) return 'Stardust condenses into newborn worlds...';
    return 'Absorb matter. Shatter rivals. Claim the cosmos.';
  }

  public getHudSnapshot(): HudSnapshot {
    let playerPlanets = 0;
    let neutralPlanets = 0;
    let rivalPlanets = 0;
    let totalEmpireMass = 0;

    for (const p of this.planets) {
      if (p.faction === 'player') {
        playerPlanets += 1;
        totalEmpireMass += p.mass;
      } else if (p.faction === 'neutral') {
        neutralPlanets += 1;
      } else {
        rivalPlanets += 1;
      }
    }

    const sel = this.getSelectedPlanet();
    let hintText = 'Drag from your planet to slingshot comets & shatter debris!';
    if (this.aimPreview.active) {
      const hit = this.aimPreview.points[this.aimPreview.points.length - 1]?.hitPlanetId;
      hintText = hit
        ? `Locked trajectory! Release to shatter target (-${this.aimPreview.cometMass} mass)`
        : `Slingshot power ${Math.round(this.aimPreview.power * 100)}% (-${this.aimPreview.cometMass} mass) — release to launch`;
    } else if (this.claimBeams.some((b) => b.faction === 'player')) {
      hintText = 'Genesis Claim Beam active — hold orbit or Pulse Gravity to claim!';
    } else if (playerPlanets === 1 && this.stats.cometsFired === 0) {
      hintText = 'Move with WASD/Thruster to absorb matter, or drag from your planet to launch comets!';
    } else if (playerPlanets > 1) {
      hintText = 'Tap any blue world (or Tab) to switch active planet, or fire comets into allies to feed them!';
    }

    return {
      phase: this.phase,
      sector: this.sector,
      genesisProgress: clamp(this.genesisTime / this.genesisDuration, 0, 1),
      genesisCaption: this.getGenesisCaption(),
      playerPlanets,
      totalPlanets: this.planets.length,
      neutralPlanets,
      rivalPlanets,
      totalEmpireMass: Math.round(totalEmpireMass),
      selectedPlanet: sel
        ? {
            id: sel.id,
            name: sel.name,
            mass: Math.round(sel.mass),
            tier: sel.tier,
            tierLabel: tierLabel(sel.tier),
            stability: Math.round(sel.stability),
            pulseCooldown: Number(sel.pulseCooldown.toFixed(1)),
            pulseActive: sel.pulseTimer > 0,
            canShoot: sel.mass >= 52,
          }
        : null,
      matterCount: this.matter.length,
      cometCount: this.comets.length,
      stats: { ...this.stats },
      bestSector: this.bestSector,
      bestEmpireMass: this.bestEmpireMass,
      worldRadius: this.worldRadius,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      miniMapPlanets: this.planets.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        radius: p.radius,
        faction: p.faction,
        isSelected: p.id === this.selectedPlanetId,
      })),
      hintText,
    };
  }
}
