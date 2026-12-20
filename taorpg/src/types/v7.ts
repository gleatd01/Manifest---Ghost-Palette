import { AvatarSeed, CapturedMonster, ElementType, SpiritSealTier } from './game';

export type PlaneId =
  | 'earth'
  | 'mirror_earth'
  | 'empyrean'
  | 'starweave'
  | 'law_loom'
  | 'prime_ember';

export type ZoneNodeKey = '1' | '2' | '3' | 'G';

export type JrpgTechId = 'elem_slash' | 'armor_shatter' | 'dual_tech' | 'lotus_mend';

export type JrpgBattleKind =
  | 'level_1'
  | 'level_2'
  | 'level_3'
  | 'zone_boss'
  | 'wild_monster'
  | 'ascension_boss';

export type JrpgBattleCommand =
  | 'strike'
  | 'guard'
  | 'elixir'
  | JrpgTechId;

export type JrpgBattleResolution =
  | 'won'
  | 'lost'
  | 'caught'
  | 'pending_swap';

export interface PlaneBiomePalette {
  name: string;
  groundHex: string;
  groundAltHex: string;
  pathHex: string;
  grassHex: string;
  grassHighlightHex: string;
  treeTopHex: string;
  treeSideHex: string;
  waterHex: string;
  waterRimHex: string;
  borderHex: string;
}

export interface PlaneDef {
  index: number;
  id: PlaneId;
  name: string;
  subtitle: string;
  exponent: 1 | 2 | 3 | 4 | 5 | 6;
  curveLabel: string;
  targetPaceLabel: string;
  campaignZones: number;
  qiScaleMult: number;
  basePower: number;
  powerCoeff: number;
  guardianName: string;
  guardianTitle: string;
  guardianElement: ElementType;
  guardianMove: string;
  stageNames: string[];
  accentHex: string;
  skyTopHex: string;
  skyBottomHex: string;
  palettes: PlaneBiomePalette[];
}

export interface ZoneFoeDef {
  name: string;
  title: string;
  element: ElementType;
  moveName: string;
  power: number;
  avatar: AvatarSeed;
}

export interface ZoneDef {
  planeIndex: number;
  planeId: PlaneId;
  zoneNumber: number;
  zoneKey: string;
  name: string;
  biomeIndex: number;
  element: ElementType;
  recPower: number;
  isEndless: boolean;
  bossName: string;
  bossTitle: string;
  nodes: Record<ZoneNodeKey, ZoneFoeDef>;
}

export interface V7Disciple {
  id: string;
  name: string;
  element: ElementType;
  level: number;
  xp: number;
  assignedZoneKey: string | null;
  avatar: AvatarSeed;
  recruitedAt: number;
}

export interface JrpgLogEntry {
  id: string;
  round: number;
  text: string;
  tone: 'system' | 'self' | 'foe' | 'victory' | 'defeat' | 'catch' | 'warn';
}

export interface JrpgSpoilsSummary {
  spoilsQi: number;
  directQi: number;
  spoilsPower: number;
  stones: number;
  herbs: number;
  beastXp: number;
  sealDropTier: SpiritSealTier | null;
  streakMult: number;
  firstClearBonus: boolean;
  starUpgradeBonus: boolean;
  ascendedToPlaneIndex?: number;
}

export interface JrpgHitFx {
  seq: number;
  target: 'player' | 'enemy';
  text: string;
  color: 'amber' | 'jade' | 'crimson' | 'cyan' | 'purple';
}

export interface JrpgBattleState {
  id: string;
  kind: JrpgBattleKind;
  zoneKey: string;
  nodeKey?: ZoneNodeKey;
  planeIndex: number;
  zoneNumber: number;
  enemyName: string;
  enemyTitle: string;
  enemyElement: ElementType;
  enemyPower: number;
  enemyMaxHp: number;
  enemyHp: number;
  enemySigMove: string;
  enemyAvatar?: AvatarSeed;
  monsterSpeciesId?: string;
  monsterLevel?: number;
  monsterIsRadiant?: boolean;
  playerMaxHp: number;
  playerHp: number;
  playerMaxMp: number;
  playerMp: number;
  enemyWeakenedTurns: number;
  enemyCharging: boolean;
  ascensionPhase: 1 | 2 | 3;
  guardCounterReady: boolean;
  elixirsUsed: number;
  turn: number;
  logs: JrpgLogEntry[];
  lastHitFx: JrpgHitFx | null;
  resolved?: JrpgBattleResolution;
  starsEarned?: 1 | 2 | 3;
  spoilsSummary?: JrpgSpoilsSummary;
  pendingCaughtMonster?: CapturedMonster;
}

export interface V7PlayerCultivatorMirror {
  id: string;
  isSelf: true;
  name: string;
  realmIndex: number;
  cultivationPower: number;
  roots: ElementType[];
  avatar: AvatarSeed;
}

export interface V7Preferences {
  autoCompositeSpoils: boolean;
  showFloatingText: boolean;
}

export interface V7GameState {
  version: 7;
  /** Backend compatibility: planeIndex + 1 */
  generation: number;
  /** Backend compatibility: stageIndex + 1 */
  level: number;
  /** Backend compatibility: current active Qi */
  qi: number;
  totalQiEarned: number;
  /** Backend compatibility: currency */
  spiritStones: number;
  /** Backend compatibility: active player mirror with isSelf: true */
  cultivators: V7PlayerCultivatorMirror[];
  combatPower: number;

  worldSeed: number;
  planeIndex: number;
  highestPlaneIndex: number;
  ascensionCount: number;
  stageIndex: number;
  playerElement: ElementType;
  playerAvatar: AvatarSeed;

  /** Current map location */
  currentZoneNumber: number;
  playerTileX: number;
  playerTileY: number;
  playerFacing: 'up' | 'down' | 'left' | 'right';
  highestUnlockedZoneByPlane: Record<number, number>;

  /** 0-3 stars keyed by `${planeIndex}:${zoneNumber}:${nodeKey}` */
  zoneStars: Record<string, 0 | 1 | 2 | 3>;
  /** Opened treasure tiles keyed by `${planeIndex}:${zoneNumber}:${tileX},${tileY}` */
  openedTreasureKeys: string[];

  /** Uncomposited battle spoils ready to refine */
  spoilsQiBank: number;
  spoilsPowerBank: number;
  compositedPower: number;
  totalSpoilsComposited: number;

  /** Addictive streak & progression */
  winStreak: number;
  bestWinStreak: number;
  battlesWon: number;
  bossesCleared: number;
  totalTaps: number;

  /** Inventory & companions */
  spiritHerbs: number;
  spiritSeals: Record<SpiritSealTier, number>;
  /** Strict 1 bonded Spirit Beast at a time */
  bondedBeast: CapturedMonster | null;
  bestiarySpeciesIds: string[];
  disciples: V7Disciple[];

  /** Active turn-based battle modal */
  activeBattle: JrpgBattleState | null;

  preferences: V7Preferences;
  lastSavedAt: number;
  createdAt: number;
}

export interface V7DerivedStats {
  plane: PlaneDef;
  nextPlane: PlaneDef | null;
  stageName: string;
  nextStageName: string | null;
  stageQiRequired: number;
  passiveQiPerSec: number;
  tapQiGain: number;
  discipleQiPerSec: number;
  discipleStonePerMin: number;
  disciplePowerBonus: number;
  discipleCap: number;
  beastPowerPct: number;
  beastQiPct: number;
  beastStageName: string | null;
  bestiaryBonusPct: number;
  totalStars: number;
  planeStars: number;
  starBonusPct: number;
  ascensionMult: number;
  stageBasePower: number;
  effectiveCompositedPower: number;
  vesselPowerCap: number;
  combatPower: number;
  canBreakthrough: boolean;
  canAscend: boolean;
  currentGoal: string;
  highestUnlockedZone: number;
  zoneClearCount: number;
  bossesClearedInPlane: number;
}
