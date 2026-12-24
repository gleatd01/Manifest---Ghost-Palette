export type ElementType = 'wood' | 'fire' | 'earth' | 'water' | 'metal';

export type SectRankId = 'outer' | 'inner' | 'core' | 'top' | 'elder' | 'patriarch';

export type DaoAlignmentId = 'righteous' | 'unfettered' | 'demonic';

export type AttributeKey = 'str' | 'spi' | 'con' | 'agi' | 'wil';

export type CharacterAttributes = Record<AttributeKey, number>;

export type LitRpgClassId = 'spellblade' | 'runemaster' | 'archon' | 'warden';

export interface AttributeBonuses {
  powerBonusPct: number;
  qiBonusPct: number;
  clickBonusPct: number;
  lifespanBonus: number;
  tribulationResist: number;
  critChancePct: number;
  riftSpeedBonusPct: number;
  breakthroughBonus: number;
  alchemyBonusPct: number;
}

export interface LitRpgClassDef {
  id: LitRpgClassId;
  tierNames: [string, string, string];
  shortTag: string;
  accentClass: string;
  description: string;
  basePowerPct: number;
  baseQiPct: number;
  baseCritPct: number;
  baseRiftSpeedPct: number;
  baseRiftLootPct: number;
  baseAlchemyPct: number;
  baseStonePct: number;
  baseDiscipleTributePct: number;
  baseDiscipleQiPct: number;
  baseExtraDiscipleCap: number;
  baseBtBonus: number;
  baseTribResist: number;
  baseLifespan: number;
}

export interface ClassEvalStats {
  tier: 0 | 1 | 2 | 3;
  tierName: string;
  nextTierLevel: number | null;
  powerBonusPct: number;
  qiBonusPct: number;
  critChancePct: number;
  riftSpeedBonusPct: number;
  riftLootBonusPct: number;
  alchemyBonusPct: number;
  stoneBonusPct: number;
  discipleTributePct: number;
  discipleQiPct: number;
  extraDiscipleCap: number;
  breakthroughBonus: number;
  tribulationResist: number;
  lifespanBonus: number;
}

export interface LitRpgTitleDef {
  id: string;
  name: string;
  conditionText: string;
  bonusText: string;
  powerBonusPct: number;
  qiBonusPct: number;
  btBonus: number;
  stoneBonusPct: number;
  xpBonusPct: number;
}

export interface TitleBonuses {
  powerBonusPct: number;
  qiBonusPct: number;
  breakthroughBonus: number;
  stoneBonusPct: number;
  xpBonusPct: number;
}

export type MeridianId =
  | 'ren_mai'
  | 'du_mai'
  | 'chong_mai'
  | 'dai_mai'
  | 'yin_qiao'
  | 'yang_qiao'
  | 'yin_wei'
  | 'yang_wei';

export type PhysiqueRarity = 'common' | 'rare' | 'epic' | 'immortal';

export type NavTab = 'lineage' | 'cultivate' | 'city' | 'disciples' | 'sect' | 'codex';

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
  cnName: string;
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
  karmaDelta?: number;
  daoHeartDelta?: number;
  herbsDelta?: number;
  essenceDelta?: number;
  cultivationPowerDelta?: number;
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

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'local';

export interface CloudSyncState {
  status: CloudSyncStatus;
  lastSyncedAt: number | null;
  errorText: string | null;
}

export interface ArenaOpponent {
  id: string;
  userId?: number | string;
  isNpc: boolean;
  isMe: boolean;
  displayName: string;
  title: string;
  tier: 'Player' | 'Challenger' | 'Rival' | 'Elite' | 'Bounty Boss';
  level: number;
  realmIndex: number;
  rankBadge: string;
  generation: number;
  combatPower: number;
  element: ElementType;
  classId: LitRpgClassId | null;
  avatar: AvatarSeed;
  rating: number;
  wins: number;
  losses: number;
}

export interface ArenaLeaderboardEntry extends ArenaOpponent {
  rank: number;
}

export interface ArenaBattleHistoryEntry {
  id: number | string;
  isDefense: boolean;
  attackerName: string;
  defenderName: string;
  defenderIsNpc: boolean;
  attackerPower: number;
  defenderPower: number;
  attackerWon: boolean;
  ratingDelta: number;
  summary: string;
  createdAt: string;
}

export interface ArenaRewards {
  stones: number;
  qi: number;
  xp: number;
  power: number;
  herbs: number;
  essence: number;
}

export interface ArenaBattleResult {
  battleId: number | string;
  won: boolean;
  logs: CombatLogEntry[];
  attackerRating: number;
  ratingDelta: number;
  attackerWins: number;
  attackerLosses: number;
  defenderName: string;
  defenderIsNpc: boolean;
  defenderPower: number;
  rewards: ArenaRewards;
}

export interface ArenaOverviewData {
  me: {
    userId: number | string;
    displayName: string;
    rating: number;
    wins: number;
    losses: number;
    combatPower: number;
    realmIndex: number;
  };
  players: ArenaOpponent[];
  npcs: ArenaOpponent[];
  leaderboard: ArenaLeaderboardEntry[];
  recentBattles: ArenaBattleHistoryEntry[];
}

export type CourseDiscipline =
  | 'combat'
  | 'arcane'
  | 'alchemy'
  | 'commerce'
  | 'shadow'
  | 'leadership';

export type CareerTrackId =
  | 'alchemist_guild'
  | 'azure_guard'
  | 'merchant_syndicate'
  | 'archive_scribe'
  | 'shadow_broker';

export type MeritId =
  | 'merit_might'
  | 'merit_essence'
  | 'merit_max_energy'
  | 'merit_max_nerve'
  | 'merit_education'
  | 'merit_commerce'
  | 'merit_crime'
  | 'merit_crit'
  | 'merit_breakthrough'
  | 'merit_tribute'
  | 'merit_alchemy'
  | 'merit_longevity';

export interface GymHallDef {
  id: string;
  name: string;
  tierLabel: string;
  unlockEnergy: number;
  unlockCostStones: number;
  energyCost: number;
  gainMult: number;
  description: string;
}

export interface AcademyCourseDef {
  id: string;
  discipline: CourseDiscipline;
  tier: number;
  name: string;
  durationSec: number;
  costStones: number;
  summary: string;
  powerPct?: number;
  qiPct?: number;
  critPct?: number;
  stonePct?: number;
  alchemyPct?: number;
  opSuccessPct?: number;
  discipleTributePct?: number;
  courseSpeedPct?: number;
  btBonus?: number;
  tribResist?: number;
  maxEnergy?: number;
  maxNerve?: number;
  lifespan?: number;
  riftLootPct?: number;
}

export interface ActiveCourse {
  courseId: string;
  startedAt: number;
  endsAt: number;
  durationSec: number;
}

export interface CareerRankDef {
  rank: number;
  title: string;
  salaryStones: number;
  jobPointsPerDay: number;
  reqLevel: number;
  reqAttrKey: AttributeKey;
  reqAttrValue: number;
  powerPct: number;
  qiPct: number;
  stonePct: number;
  alchemyPct: number;
  opSuccessPct: number;
  discipleTributePct: number;
}

export interface CareerTrackDef {
  id: CareerTrackId;
  name: string;
  description: string;
  ranks: CareerRankDef[];
}

export interface JobSpecialDef {
  id: string;
  name: string;
  jpCost: number;
  shortEffect: string;
  description: string;
}

export interface ShadowOpDef {
  id: string;
  name: string;
  tier: 'Street' | 'Syndicate' | 'High-Risk' | 'Apex';
  nerveCost: number;
  baseSuccessPct: number;
  minSkill: number;
  stoneRange: [number, number];
  xpReward: number;
  herbChancePct: number;
  essenceChancePct: number;
  karmaDelta: number;
  description: string;
}

export interface EstateDef {
  id: string;
  name: string;
  costStones: number;
  comfort: number;
  maxEnergyBonus: number;
  maxNerveBonus: number;
  qiPct: number;
  stonePct: number;
  description: string;
}

export interface EstateUpgradeDef {
  id: string;
  name: string;
  costStones: number;
  comfortBonus: number;
  qiPct: number;
  powerPct: number;
  alchemyPct: number;
  courseSpeedPct: number;
  discipleCapBonus: number;
  description: string;
}

export interface MarketStockDef {
  id: string;
  ticker: string;
  name: string;
  basePrice: number;
  amplitudePct: number;
  periodHours: number;
  phase: number;
  dividendShares: number;
  dividendCooldownHours: number;
  dividendStones: number;
  dividendHerbs: number;
  dividendEssence: number;
  dividendEnergy: number;
  passiveBonusText: string;
  passivePowerPct?: number;
  passiveQiPct?: number;
  passiveStonePct?: number;
  passiveCritPct?: number;
  passiveAlchemyPct?: number;
  passiveOpPct?: number;
  passiveBtBonus?: number;
}

export interface MeritDef {
  id: MeritId;
  name: string;
  maxLevel: number;
  perLevelText: string;
  description: string;
}

export interface HonorDef {
  id: string;
  category: string;
  name: string;
  conditionText: string;
  meritReward: number;
}

export interface QuestDef {
  id: string;
  scope: 'daily' | 'weekly';
  counterKey: string;
  title: string;
  target: number;
  stonesReward: number;
  xpReward: number;
  herbsReward: number;
  essenceReward: number;
  energyReward: number;
  meritReward: number;
}

export interface TornBonuses {
  powerBonusPct: number;
  qiBonusPct: number;
  critChancePct: number;
  stoneBonusPct: number;
  alchemyBonusPct: number;
  opSuccessBonusPct: number;
  discipleTributePct: number;
  discipleCapBonus: number;
  courseSpeedPct: number;
  breakthroughBonus: number;
  tribulationResist: number;
  maxEnergyBonus: number;
  maxNerveBonus: number;
  estateComfort: number;
  lifespanBonus: number;
  riftLootBonusPct: number;
  energyRegenBonusPct: number;
  nerveRegenBonusPct: number;
}

export interface WorldBossInfo {
  id: number;
  tier: number;
  name: string;
  element: ElementType;
  maxHp: number;
  currentHp: number;
  defeated: boolean;
  spawnedAt: string;
}

export interface WorldBossContributor {
  userId: number | string;
  username: string;
  totalDamage: number;
  hits: number;
  isMe?: boolean;
}

export interface WorldBossOverview {
  boss: WorldBossInfo;
  topContributors: WorldBossContributor[];
  myContribution: { totalDamage: number; hits: number };
  totalDefeated: number;
}

export interface WorldBossHitResult {
  damage: number;
  isCrit: boolean;
  hadElementAdv: boolean;
  killedBoss: boolean;
  boss: WorldBossInfo;
  rewards: ArenaRewards;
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
  tribulationName?: string;
  tribulationCnName?: string;
  tribulationLogs?: string[];
}

export interface PowerBreakdown {
  realmBase: number;
  cultivationBonus: number;
  methodBonusPct: number;
  physiqueBonusPct: number;
  sectBonusPct: number;
  resonanceBonusPct: number;
  territoryBonusPct: number;
  meridianBonusPct: number;
  artifactBonusPct: number;
  beastBonusPct: number;
  alignmentBonusPct: number;
  attributeBonusPct: number;
  classBonusPct: number;
  titleBonusPct: number;
  tornBonusPct: number;
  worldBonusPct: number;
  discipleTributePower: number;
  disciplePowerMultPct: number;
  totalPower: number;
  tierTitle: string;
}

export interface MeridianDef {
  id: MeridianId;
  name: string;
  cnName: string;
  shortLabel: string;
  svgX: number;
  svgY: number;
  maxLevel: number;
  stoneCostBase: number;
  essenceCostBase: number;
  statSummary: string;
  lore: string;
  qiPerLvPct: number;
  powerPerLvPct: number;
  clickPerLvPct: number;
  tributePerLvPct: number;
  btPerLv: number;
  tribResistPerLv: number;
  lifespanPerLv: number;
  alchemyPerLvPct: number;
}

export interface MeridianBonuses {
  totalLevels: number;
  maxTotalLevels: number;
  qiBonusPct: number;
  powerBonusPct: number;
  clickBonusPct: number;
  discipleTributePct: number;
  breakthroughBonus: number;
  tribulationResist: number;
  lifespanBonus: number;
  alchemyBonusPct: number;
}

export interface SpiritArtifactDef {
  id: string;
  name: string;
  cnName: string;
  rarity: MethodRarity;
  minRealmIndex: number;
  forgeStoneCost: number;
  forgeEssenceCost: number;
  maxLevel: number;
  basePowerPct: number;
  powerPerLvPct: number;
  baseQiPct: number;
  qiPerLvPct: number;
  baseBtBonus: number;
  btPerLv: number;
  baseTribResist: number;
  tribResistPerLv: number;
  baseDiscipleTributePct: number;
  tributePerLvPct: number;
  description: string;
}

export interface ArtifactEvalStats {
  level: number;
  powerBonusPct: number;
  qiBonusPct: number;
  breakthroughBonus: number;
  tribulationResist: number;
  discipleTributePct: number;
}

export interface SpiritBeastDef {
  id: string;
  name: string;
  cnName: string;
  rarity: MethodRarity;
  element: ElementType;
  minRealmIndex: number;
  tameStoneCost: number;
  tameHerbCost: number;
  maxStage: number;
  basePowerPct: number;
  powerPerStagePct: number;
  baseQiPct: number;
  qiPerStagePct: number;
  baseHerbYieldPct: number;
  herbYieldPerStagePct: number;
  baseTribResist: number;
  tribResistPerStage: number;
  lifespanPerStage: number;
  description: string;
}

export interface BeastEvalStats {
  stage: number;
  stageName: string;
  powerBonusPct: number;
  qiBonusPct: number;
  herbYieldPct: number;
  tribulationResist: number;
  lifespanBonus: number;
}

export interface SecretRealmDef {
  id: string;
  name: string;
  cnName: string;
  minRealmIndex: number;
  recommendedPower: number;
  entryStoneCost: number;
  durationSeconds: number;
  herbRange: [number, number];
  essenceRange: [number, number];
  stoneRange: [number, number];
  qiPctOfReq: number;
  description: string;
}

export interface ActiveExpedition {
  secretRealmId: string;
  startedAt: number;
  durationSeconds: number;
  progress: number; // 0..100
}

export interface ExpeditionReport {
  secretRealmId: string;
  secretRealmName: string;
  secretRealmCnName: string;
  herbsGained: number;
  essenceGained: number;
  stonesGained: number;
  qiGained: number;
  daoHeartDelta: number;
  flavorLog: string;
  completedAt: number;
}

export interface BrewRecipeDef {
  id: string;
  name: string;
  cnName: string;
  herbCost: number;
  stoneCost: number;
  kind: 'qi_pct' | 'breakthrough_buff' | 'dao_heart' | 'marrow_wash';
  baseValue: number;
  shortEffect: string;
  description: string;
}

export interface DaoAlignmentInfo {
  id: DaoAlignmentId;
  name: string;
  cnName: string;
  pillClass: string;
  qiBonusPct: number;
  powerBonusPct: number;
  stoneBonusPct: number;
  discipleTributePct: number;
  breakthroughBonus: number;
  description: string;
}

export interface DaoHeartState {
  value: number;
  label: string;
  cnLabel: string;
  colorClass: string;
  qiBonusPct: number;
  breakthroughBonus: number;
  alchemyBonusPct: number;
}

export interface TribulationInfo {
  name: string;
  cnName: string;
  strikes: number;
  severity: 'minor' | 'major' | 'celestial';
  summary: string;
}

export type WorldEncounterKind = 'bandit' | 'rogue' | 'monster' | 'treasure' | 'gym' | 'league';

export type SpiritSealTier = 'basic' | 'jade' | 'imperial';

export type MonsterArchetype = 'fox' | 'serpent' | 'crane' | 'golem' | 'wolf' | 'drake' | 'stag' | 'moth';

export type MonsterOrigin = 'china' | 'europe' | 'america' | 'dnd';

export interface SpiritSealDef {
  tier: SpiritSealTier;
  name: string;
  costStones: number;
  catchMult: number;
  colorClass: string;
  description: string;
}

export interface WildMonsterDef {
  id: string;
  regionId: string;
  origin: MonsterOrigin;
  name: string;
  element: ElementType;
  rarity: 'common' | 'rare' | 'mythic';
  archetype: MonsterArchetype;
  accentHex: string;
  basePowerPct: number;
  baseQiPct: number;
  catchRate: number;
  sigMoveName: string;
  stageNames: [string, string, string];
  description: string;
}

export interface CapturedMonster {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  xp: number;
  isRadiant: boolean;
  caughtAt: number;
  caughtRegionId: string;
}

export interface NaturalTreasureDef {
  id: string;
  regionId: string;
  name: string;
  rarity: 'common' | 'rare' | 'legendary';
  element: ElementType;
  absorbPower: number;
  absorbQiPct: number;
  absorbEssence: number;
  absorbLifespan: number;
  harvestStones: number;
  harvestHerbs: number;
  description: string;
}

export interface GymOpponentDef {
  name: string;
  title: string;
  element: ElementType;
  power: number;
  sigMoveName: string;
  quote: string;
  avatar: AvatarSeed;
}

export interface WorldRegionDef {
  index: number;
  id: string;
  name: string;
  biome: string;
  element: ElementType;
  mapX: number;
  mapY: number;
  recommendedPower: number;
  minRealmIndex: number;
  gymName: string;
  badgeId: string;
  badgeName: string;
  badgeSummary: string;
  badgePowerPct: number;
  badgeQiPct: number;
  badgeCritPct: number;
  badgeMaxEnergy: number;
  badgeCapturePct: number;
  badgeBtBonus: number;
  badgeDiscipleCap: number;
  epochName?: string;
  gymStages: [GymOpponentDef, GymOpponentDef, GymOpponentDef];
  description: string;
}

export interface DaoLeagueStageDef {
  stageIndex: number;
  name: string;
  title: string;
  element: ElementType;
  power: number;
  sigMoveName: string;
  quote: string;
  rewardStones: number;
  rewardXp: number;
  avatar: AvatarSeed;
}

export interface ActiveWorldEncounter {
  id: string;
  kind: WorldEncounterKind;
  regionId: string;
  usedEnergy: boolean;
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
  treasureId?: string;
  gymStageIndex?: number;
  gymTotalStages?: number;
  leagueStageIndex?: number;
  playerMaxHp: number;
  playerHp: number;
  guardedNextBoost: boolean;
  enemyCharging?: boolean;
  elixirsUsed?: number;
  turn: number;
  logs: CombatLogEntry[];
  resolved?: 'won' | 'lost' | 'caught' | 'pending_swap' | 'claimed';
  pendingCaughtMonster?: CapturedMonster;
}

export interface WorldJourneyBonuses {
  badgeCount: number;
  badgePowerMult: number;
  highestBadgeIndex: number;
  leagueChampion: boolean;
  powerBonusPct: number;
  qiBonusPct: number;
  critChancePct: number;
  breakthroughBonus: number;
  maxEnergyBonus: number;
  discipleCapBonus: number;
  captureRateBonusPct: number;
  uniqueSpeciesCount: number;
  uniqueTreasureCount: number;
  completedTreasureRegions: number;
  activeMonsterName: string | null;
  activeMonsterStageName: string | null;
  activeMonsterLevel: number;
  activeMonsterElement: ElementType | null;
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
  daoHeart: number;
  karma: number;
  spiritHerbs: number;
  refiningEssence: number;
  meridianLevels: Record<string, number>;
  unlockedArtifactIds: string[];
  artifactLevels: Record<string, number>;
  equippedArtifactId: string | null;
  unlockedBeastIds: string[];
  beastStages: Record<string, number>;
  activeBeastId: string | null;
  activeExpedition: ActiveExpedition | null;
  completedExpeditions: number;
  lastExpeditionReport: ExpeditionReport | null;
  clearedSecretRealmIds: string[];
  level: number;
  xp: number;
  unspentStatPoints: number;
  attributes: CharacterAttributes;
  classId: LitRpgClassId | null;
  unlockedTitleIds: string[];
  totalMeditations: number;
  totalTrialsWon: number;
  totalPillsBrewed: number;
  totalBreakthroughs: number;
  energy: number;
  nerve: number;
  gymStats: CharacterAttributes;
  totalGymEnergySpent: number;
  activeGymId: string;
  completedCourseIds: string[];
  activeCourse: ActiveCourse | null;
  careerTrackId: CareerTrackId | null;
  careerRankIndex: number;
  jobPoints: number;
  lastSalaryClaimAt: number;
  contractSkill: number;
  totalOpsCompleted: number;
  totalOpsSucceeded: number;
  ownedEstateIds: string[];
  activeEstateId: string;
  estateUpgrades: string[];
  stockHoldings: Record<string, number>;
  stockAvgCost: Record<string, number>;
  stockLastDividendAt: Record<string, number>;
  unlockedHonorIds: string[];
  meritPoints: number;
  meritLevels: Record<string, number>;
  dailyKey: string;
  dailyCounters: Record<string, number>;
  dailyClaimedIds: string[];
  weeklyKey: string;
  weeklyCounters: Record<string, number>;
  weeklyClaimedIds: string[];
  loginStreak: number;
  lastLoginDateKey: string;
  totalWorldBossDamage: number;
  worldSeed: number;
  unlockedRegionIndex: number;
  activeRegionId: string;
  regionProgress: Record<string, number>;
  earnedBadgeIds: string[];
  leagueClearedStage: number;
  capturedMonsters: CapturedMonster[];
  activeMonsterUid: string | null;
  bestiarySpeciesIds: string[];
  discoveredTreasureIds: string[];
  treasureCounts: Record<string, number>;
  spiritSeals: Record<SpiritSealTier, number>;
  activeWorldEncounter: ActiveWorldEncounter | null;
  worldBattlesWon: number;
  worldTreasuresFound: number;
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
  daoHeartState: DaoHeartState;
  daoAlignment: DaoAlignmentInfo;
  meridianBonuses: MeridianBonuses;
  equippedArtifact: SpiritArtifactDef | null;
  equippedArtifactEval: ArtifactEvalStats;
  activeBeast: SpiritBeastDef | null;
  activeBeastEval: BeastEvalStats;
  tribulationResist: number;
  alchemyBonusPct: number;
  effectiveMaxLifespan: number;
  nextTribulation: TribulationInfo | null;
  rankBadge: string;
  xpRequired: number;
  xpGainMult: number;
  critChancePct: number;
  riftSpeedBonusPct: number;
  riftLootBonusPct: number;
  attributeBonuses: AttributeBonuses;
  activeClass: LitRpgClassDef | null;
  classEval: ClassEvalStats;
  titleBonuses: TitleBonuses;
  maxEnergy: number;
  maxNerve: number;
  energyRegenSec: number;
  nerveRegenSec: number;
  estateComfort: number;
  courseSpeedPct: number;
  opSuccessBonusPct: number;
  tornBonuses: TornBonuses;
  worldBonuses: WorldJourneyBonuses;
  powerBreakdown: PowerBreakdown;
}
