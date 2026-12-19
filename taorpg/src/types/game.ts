export type ElementType = 'wood' | 'fire' | 'earth' | 'water' | 'metal';

export type SectRankId = 'outer' | 'inner' | 'core' | 'top' | 'elder';

export type PhysiqueRarity = 'common' | 'rare' | 'epic' | 'immortal';

export type NavTab = 'lineage' | 'cultivate' | 'disciples' | 'sect' | 'codex';

export type MethodRarity = 'mortal' | 'spirit' | 'earth' | 'heaven' | 'immortal';

export type DiscipleAssignment = 'cultivate' | 'tribute' | 'mine' | 'raid';

export type BreakthroughStance = 'guarded' | 'balanced' | 'gamble';

export interface ManifestUser {
  id: number | string;
  username?: string;
  email?: string;
  isLocalPreview?: boolean;
  isOfflineSession?: boolean;
}

export interface ElementMeta {
  id: ElementType;
  label: string;
  cn: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  strokeHex: string;
  glowHex: string;
  generates: ElementType;
  overcomes: ElementType;
  cycleName: string;
}

export interface PhysiqueTrait {
  id: string;
  name: string;
  rarity: PhysiqueRarity;
  qiBonusPct: number;
  clickBonusPct: number;
  breakthroughBonus: number;
  combatBonusPct: number;
  lifespanBonus: number;
  description: string;
  mutatesTo?: string[];
}

export interface RealmStage {
  index: number;
  id: string;
  name: string;
  shortTag: string;
  major: string;
  subStage: string;
  qiRequired: number;
  baseSuccessChance: number;
  powerBase: number;
  lifespanGrant: number;
  spiritStoneGain: number;
  auraHex: string;
  robeAccentHex: string;
}

export interface SectRank {
  id: SectRankId;
  name: string;
  order: number;
  qiBonusPct: number;
  stonePerMin: number;
  badgeNote: string;
}

export interface AvatarSeed {
  hairStyle: 0 | 1 | 2 | 3;
  hairColor: string;
  robeColor: string;
  robeTrim: string;
  skinTone: string;
  ornament: 'none' | 'crown' | 'ribbon' | 'pin' | 'halo';
  genderPresentation: 'm' | 'f' | 'n';
  expression: 'calm' | 'fierce' | 'serene';
}

export interface Cultivator {
  id: string;
  name: string;
  title?: string;
  generation: number;
  isSelf: boolean;
  isDeceased?: boolean;
  parentIds: string[];
  spouseId?: string;
  realmIndex: number;
  cultivationPower: number;
  roots: ElementType[];
  physiqueIds: string[];
  sectRank: SectRankId;
  age: number;
  maxLifespan: number;
  inheritedContribution: number;
  avatar: AvatarSeed;
  bio: string;
}

export interface DaoCompanionCandidate {
  id: string;
  name: string;
  title: string;
  realmIndex: number;
  roots: ElementType[];
  physiqueIds: string[];
  sectRank: SectRankId;
  avatar: AvatarSeed;
  flavorText: string;
  rootSynergyHint?: string;
}

export interface ResonanceBonus {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  fromElement: ElementType;
  toElement: ElementType;
  label: string;
  bonusPct: number;
  isPureEcho: boolean;
}

export interface AlchemyPill {
  id: string;
  name: string;
  cost: number;
  shortEffect: string;
  description: string;
  kind: 'qi' | 'breakthrough' | 'lifespan' | 'root_purify';
  value: number;
}

export interface EventOutcome {
  qiDelta?: number;
  qiPctOfReq?: number;
  spiritStonesDelta?: number;
  lifespanDelta?: number;
  breakthroughBuffDelta?: number;
  grantPhysiqueId?: string;
  addRoot?: ElementType;
  logText: string;
}

export interface CultivationEventChoice {
  id: string;
  label: string;
  hint: string;
  outcome: EventOutcome;
  riskOutcome?: {
    chance: number;
    outcome: EventOutcome;
  };
}

export interface CultivationEvent {
  id: string;
  title: string;
  category: 'opportunity' | 'tribulation' | 'sect' | 'ancestral';
  description: string;
  choices: CultivationEventChoice[];
}

export interface SectTrialOpponent {
  id: string;
  name: string;
  title: string;
  targetRank: SectRankId;
  realmIndex: number;
  element: ElementType;
  power: number;
  rewardStones: number;
  rewardQi: number;
  avatar: AvatarSeed;
}

export interface CombatLogEntry {
  round: number;
  text: string;
  tone: 'self' | 'foe' | 'system' | 'victory' | 'defeat';
}

export interface LastTrialResult {
  opponentName: string;
  targetRankName: string;
  won: boolean;
  promotedTo?: SectRankId;
  logs: CombatLogEntry[];
  rewardText: string;
  timestamp: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'jade' | 'gold' | 'crimson' | 'mythic';
}

export interface ChronicleEntry {
  id: string;
  year: number;
  text: string;
  tone: 'normal' | 'breakthrough' | 'lineage' | 'sect' | 'event';
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
}

export interface CultivationMethod {
  id: string;
  name: string;
  cnTitle: string;
  rarity: MethodRarity;
  element?: ElementType;
  unlockCost: number;
  minRealmIndex: number;
  baseQiPct: number;
  qiPerLevelPct: number;
  basePowerPct: number;
  powerPerLevelPct: number;
  baseBreakthrough: number;
  breakthroughPerLevel: number;
  discipleQiPct: number;
  discipleTributeBonusPct: number;
  maxLevel: number;
  description: string;
}

export interface Disciple {
  id: string;
  name: string;
  title: string;
  masterId: string; // 'self' for Tier 1 direct disciples, or Tier 1 disciple id for Tier 2 grand-disciples
  tier: 1 | 2;
  realmIndex: number;
  qi: number;
  power: number;
  roots: ElementType[];
  physiqueIds: string[];
  potential: number; // 0.8 .. 1.6 multiplier on disciple growth
  loyalty: number; // 70 .. 100
  assignment: DiscipleAssignment;
  assignedTerritoryId?: string;
  avatar: AvatarSeed;
  recruitedYear: number;
}

export interface SpiritTerritory {
  id: string;
  name: string;
  cnName: string;
  description: string;
  requiredPower: number;
  siegeSeconds: number;
  rewardStonesPerMin: number;
  rewardQiBonusPct: number;
  rewardPowerBonusPct: number;
  rewardDiscipleQiPct: number;
  progress: number; // 0 .. 100
  conquered: boolean;
}

export interface BreakthroughResult {
  won: boolean;
  stance: BreakthroughStance;
  fromRealmName: string;
  toRealmName: string;
  oddsPct: number;
  bonusPower?: number;
  bonusStones?: number;
  insightGained?: number;
  retainedPct?: number;
}

export interface PowerBreakdown {
  realmBase: number;
  cultivationBonus: number;
  methodBonusPct: number;
  physiqueBonusPct: number;
  sectBonusPct: number;
  resonanceBonusPct: number;
  territoryBonusPct: number;
  discipleTributePower: number;
  disciplePowerMultPct: number;
  totalPower: number;
  tierTitle: string;
}

export interface GameState {
  version: number;
  generation: number;
  qi: number;
  totalQiEarned: number;
  spiritStones: number;
  breakthroughPillBuff: number;
  lineageRebirthBonusPct: number;
  cultivators: Cultivator[];
  discoveredPhysiqueIds: string[];
  highestRealmIndex: number;
  clearedTrialIds: string[];
  activeMethodId: string;
  unlockedMethodIds: string[];
  methodLevels: Record<string, number>;
  disciples: Disciple[];
  territories: SpiritTerritory[];
  autoAdvanceDisciples: boolean;
  showFloatingText: boolean;
  lastSavedAt: number;
  lastEventAt: number;
  eventCount: number;
  sectYear: number;
  chronicle: ChronicleEntry[];
}

export interface DerivedCultivationStats {
  self: Cultivator;
  realm: RealmStage;
  nextRealm: RealmStage | null;
  sectRank: SectRank;
  qiPerSec: number;
  qiPerClick: number;
  rootBonusPct: number;
  physiqueBonusPct: number;
  sectBonusPct: number;
  ancestralPowerBonusPct: number;
  resonanceBonusPct: number;
  rebirthBonusPct: number;
  ancestralMultiplier: number;
  activeResonances: ResonanceBonus[];
  breakthroughChance: number;
  combatPower: number;
  canBreakthrough: boolean;
  canFoundNextGeneration: boolean;
  lifespanExhausted: boolean;
  ancestorBreakthroughBonus: number;
  activeMethod: CultivationMethod;
  activeMethodLevel: number;
  methodAffinityActive: boolean;
  methodQiBonusPct: number;
  methodPowerBonusPct: number;
  methodBreakthroughBonus: number;
  methodDiscipleQiPct: number;
  discipleCap: number;
  grandDiscipleCapPerElder: number;
  discipleEffectivePowers: Record<string, number>;
  discipleTributePowerById: Record<string, number>;
  discipleTributeQiById: Record<string, number>;
  discipleTributePower: number;
  discipleTributeQiPerSec: number;
  discipleStonePerMin: number;
  discipleBreakthroughBonus: number;
  territoryStonePerMin: number;
  territoryQiBonusPct: number;
  territoryPowerBonusPct: number;
  territoryDiscipleQiPct: number;
  totalStonePerMin: number;
  powerBreakdown: PowerBreakdown;
}
