export type GamePhase = 'void' | 'genesis' | 'playing' | 'victory' | 'defeat';

export type Faction = 'player' | 'neutral' | 'rival1' | 'rival2' | 'rival3';

export type PlanetTier = 'asteroid' | 'molten' | 'oceanic' | 'ringed' | 'dwarf' | 'star';

export type MatterKind = 'dust' | 'rock' | 'ice' | 'core' | 'plasma';

export interface Crater {
  angle: number;
  dist: number; // 0..0.75 of radius
  size: number; // 0.08..0.22 of radius
}

export interface Planet {
  id: string;
  name: string;
  faction: Faction;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  tier: PlanetTier;
  seed: number;
  hue: number;
  accentHue: number;
  spin: number;
  spinSpeed: number;
  hasRing: boolean;
  ringTilt: number;
  /** 0..1 progress toward flipping faction */
  claimProgress: number;
  claimBy: Faction | null;
  /** 0..100 structural integrity; comet impacts shatter chunks & reduce stability */
  stability: number;
  hitFlash: number;
  pulseTimer: number;
  pulseCooldown: number;
  aiTimer: number;
  aiShotCooldown: number;
  craters: Crater[];
  /** Genesis expansion animation anchors */
  genesisDelay: number;
  genesisTargetX: number;
  genesisTargetY: number;
  genesisInitVx: number;
  genesisInitVy: number;
  genesisEmerged: boolean;
}

export interface Comet {
  id: string;
  ownerId: string;
  faction: Faction;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  age: number;
  maxAge: number;
  hue: number;
  isIce: boolean;
  trail: { x: number; y: number }[];
}

export interface Matter {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  kind: MatterKind;
  hue: number;
  age: number;
  pickupDelay: number;
  fromCollision: boolean;
  sourcePlanetId?: string;
  sourceIgnoreTime?: number;
  /** Genesis radial burst anchor */
  genesisTargetX: number;
  genesisTargetY: number;
  genesisEmerged: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  endSize: number;
  color: string;
  kind: 'spark' | 'ring' | 'dust' | 'flare';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface NebulaCloud {
  x: number;
  y: number;
  radius: number;
  hue: number;
  alpha: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  parallax: number;
  twinklePhase: number;
  hue: number;
}

export interface ClaimBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  faction: Faction;
  progress: number;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  hitPlanetId?: string;
}

export interface AimPreview {
  active: boolean;
  planetId: string;
  angle: number;
  power: number; // 0..1
  cometMass: number;
  speed: number;
  worldStartX: number;
  worldStartY: number;
  worldPullX: number;
  worldPullY: number;
  points: TrajectoryPoint[];
}

export interface SectorStats {
  sector: number;
  cometsFired: number;
  matterAbsorbed: number;
  debrisShattered: number;
  planetsClaimed: number;
  peakPlanetMass: number;
  elapsedSeconds: number;
}

export interface MiniMapPlanet {
  id: string;
  x: number;
  y: number;
  radius: number;
  faction: Faction;
  isSelected: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  sector: number;
  genesisProgress: number; // 0..1
  genesisCaption: string;
  playerPlanets: number;
  totalPlanets: number;
  neutralPlanets: number;
  rivalPlanets: number;
  totalEmpireMass: number;
  selectedPlanet: {
    id: string;
    name: string;
    mass: number;
    tier: PlanetTier;
    tierLabel: string;
    stability: number;
    pulseCooldown: number;
    pulseActive: boolean;
    canShoot: boolean;
  } | null;
  matterCount: number;
  cometCount: number;
  stats: SectorStats;
  bestSector: number;
  bestEmpireMass: number;
  worldRadius: number;
  cameraX: number;
  cameraY: number;
  miniMapPlanets: MiniMapPlanet[];
  hintText: string;
}
