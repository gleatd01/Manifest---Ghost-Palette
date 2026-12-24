export type ClassId = 'woodsman' | 'hunter' | 'hiker' | 'offgrid';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type EquipSlot =
  | 'mainHand'
  | 'offHand'
  | 'head'
  | 'shoulders'
  | 'chest'
  | 'hands'
  | 'waist'
  | 'legs'
  | 'feet'
  | 'amulet'
  | 'ring1'
  | 'ring2';

export type ElementType = 'physical' | 'nature' | 'fire' | 'frost' | 'lightning' | 'qi';

export type ItemCategory = 'gear' | 'chest' | 'gem' | 'consumable';

export interface StatBlock {
  might: number;     // Melee / raw weapon power & HP scaling
  agility: number;   // Attack speed, crit chance, evasion & ranged power
  grit: number;      // Max HP, armor & resistance
  spirit: number;    // Max Qi, Qi regen & Dao skill power
  luck: number;      // Magic find, loot rarity & crit bonus
  fireRes?: number;
  natureRes?: number;
  frostRes?: number;
  lightningRes?: number;
}

export interface SocketGem {
  id: string;
  name: string;
  color: string;
  tier: number;
  stats: Partial<StatBlock>;
  elemBonus?: { type: ElementType; min: number; max: number };
  lifestealPct?: number;
  critPct?: number;
}

export interface ItemProc {
  kind: 'chain_lightning' | 'wildfire_burst' | 'frost_nova' | 'qi_shield' | 'lifesteal_aura' | 'gale_haste';
  chance: number; // 0..1
  damage?: number;
  targets?: number;
  description: string;
}

export interface GearItem {
  id: string;
  name: string;
  category: 'gear';
  slot: EquipSlot;
  subType: string;
  classRestrict?: ClassId[];
  rarity: Rarity;
  itemLevel: number;
  requiredLevel: number;
  handed?: 'One-Hand' | 'Two-Hand';
  speed?: number; // seconds per swing
  minDmg?: number;
  maxDmg?: number;
  elemType?: ElementType;
  elemMin?: number;
  elemMax?: number;
  armor?: number;
  stats: Partial<StatBlock>;
  durability: number;
  maxDurability: number;
  socketsMax: number;
  sockets: SocketGem[];
  enhanceLevel: number; // 0..15
  setId?: string;
  bindType?: 'Bind on Pickup' | 'Bind on Equip' | 'Frontier Heirloom';
  proc?: ItemProc;
  flavor?: string;
  sellValue: number;
  iconKey: string;
  isNew?: boolean;
}

export interface BagChest {
  id: string;
  name: string;
  category: 'chest';
  rarity: Rarity;
  itemLevel: number;
  description: string;
  sellValue: number;
  iconKey: string;
  isNew?: boolean;
}

export interface BagGem {
  id: string;
  category: 'gem';
  rarity: Rarity;
  gem: SocketGem;
  count: number;
  sellValue: number;
  iconKey: string;
  isNew?: boolean;
}

export type BagItem = GearItem | BagChest | BagGem;

export interface ConsumableCounts {
  jerky: number;     // HP restore
  spiritDew: number; // Qi restore
  salve: number;     // Both + regen buff
  steakBuff: number; // +20% Might/Grit for 60s
  ginsengTea: number;// +25% Qi regen & +15% Crit for 60s
}

export interface MaterialCounts {
  timber: number;
  ironOre: number;
  ginseng: number;
  spiritHerb: number;
  pelt: number;
  starShard: number;
}

export interface SkillDef {
  id: string;
  slotIndex: number; // 0..5 -> keys 1..6
  name: string;
  description: string;
  qiCost: number;
  cooldown: number; // seconds
  damageMult: number;
  kind: 'melee_cleave' | 'projectile' | 'multi_shot' | 'dash_strike' | 'aoe_slam' | 'turret' | 'buff' | 'heal_qi' | 'chain_bolt';
  element: ElementType;
  range: number;
  color: string;
  iconKey: string;
  duration?: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  title: string;
  daoPath: string;
  lore: string;
  traitLabel: string;
  primaryStat: 'might' | 'agility' | 'spirit';
  baseStats: StatBlock;
  maxJumps: number;
  moveSpeed: number;
  drBonus: number;
  critBonus: number;
  harvestBonus: number;
  hatColor: string;
  coatColor: string;
  trimColor: string;
  accentColor: string;
  skills: SkillDef[];
}

export interface CultivationStage {
  index: number; // 0..20
  realmName: string;
  subStage: 'Early' | 'Mid' | 'Late';
  label: string;
  qiRequired: number;
  minLevel: number;
  statMult: number;
  bonusLabel: string;
  auraColor: string;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  kind: 'open_chest' | 'kill_mob' | 'kill_boss' | 'harvest' | 'craft' | 'breakthrough' | 'duel_win' | 'reach_level';
  targetCount: number;
  targetZoneId?: string;
  rewardGold: number;
  rewardJade: number;
  rewardXp: number;
  rewardEp: number;
  rewardChest?: Rarity;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  style?: 'ground' | 'timber' | 'stone' | 'moss' | 'ice' | 'redwood' | 'mesa';
  oneWay?: boolean;
}

export interface LadderDef {
  x: number;
  topY: number;
  bottomY: number;
  style?: 'rope' | 'vine' | 'chain';
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  toZoneId: string;
  label: string;
}

export interface HarvestNodeDef {
  id: string;
  x: number;
  y: number;
  kind: 'timber' | 'ironOre' | 'ginseng' | 'spiritHerb' | 'starShard';
  label: string;
}

export interface MonsterArchetype {
  id: string;
  name: string;
  hp: number;
  damage: number;
  xp: number;
  qi: number;
  gold: number;
  speed: number;
  size: number;
  bodyColor: string;
  accentColor: string;
  style: 'boar' | 'wolf' | 'bear' | 'wisp' | 'bandit' | 'golem' | 'bird' | 'yeti' | 'wyrm' | 'wendigo' | 'treant';
}

export interface ZoneDef {
  id: string;
  name: string;
  regionLabel: string;
  levelMin: number;
  levelMax: number;
  isSafeTown?: boolean;
  width: number;
  height: number;
  groundY: number;
  skyTop: string;
  skyBottom: string;
  horizonColor: string;
  mtnBack: string;
  mtnMid: string;
  forestFront: string;
  groundTop: string;
  groundBody: string;
  weather: 'clear' | 'mist' | 'rain' | 'snow' | 'embers' | 'aurora' | 'dust';
  platforms: PlatformDef[];
  ladders: LadderDef[];
  portals: PortalDef[];
  nodes: HarvestNodeDef[];
  mobs: MonsterArchetype[];
  boss?: MonsterArchetype & { spawnX: number; spawnY: number };
  lore: string;
}

export interface DerivedStats {
  totalStats: StatBlock;
  maxHp: number;
  maxQi: number;
  hpRegen: number;
  qiRegen: number;
  minDmg: number;
  maxDmg: number;
  elemDmgMin: number;
  elemDmgMax: number;
  elemType: ElementType;
  weaponSpeed: number;
  dps: number;
  armor: number;
  damageReduction: number; // 0..0.75
  critChance: number;      // 0..0.85
  critMult: number;
  magicFind: number;
  combatPower: number;
  activeSetBonuses: { setId: string; name: string; count: number; bonusText: string }[];
  procs: ItemProc[];
}

export interface CharacterSave {
  version: number;
  charName: string;
  classId: ClassId;
  level: number;
  xp: number;
  xpToNext: number;
  qi: number;
  realmIndex: number;
  statPoints: number;
  skillPoints: number;
  skillRanks: Record<string, number>;
  baseStats: StatBlock;
  gold: number;
  jade: number;
  enhancementPoints: number;
  combatPower: number;
  zoneId: string;
  equipped: Partial<Record<EquipSlot, GearItem>>;
  bag: BagItem[];
  consumables: ConsumableCounts;
  materials: MaterialCounts;
  quests: Record<string, { progress: number; claimed: boolean }>;
  discoveredBosses: string[];
  pvpWins: number;
  pvpLosses: number;
  pvpRating: number;
  settings: {
    sfx: boolean;
    autoLoot: boolean;
    touchControls: 'auto' | 'on' | 'off';
  };
  appearance?: {
    hatColor: string;
    coatColor: string;
    weaponRarity?: Rarity;
  };
}

export interface RemotePlayer {
  socketId: string;
  userId: number | string;
  charName: string;
  classId: ClassId;
  level: number;
  realmIndex: number;
  combatPower: number;
  zoneId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  anim: string;
  hp: number;
  maxHp: number;
  appearance?: { hatColor?: string; coatColor?: string; weaponRarity?: Rarity };
}

export interface SharedBossState {
  zoneId: string;
  name: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAt: number;
}

export interface PlayerSummary {
  userId: number;
  charName: string;
  classId: ClassId;
  level: number;
  realmIndex: number;
  combatPower: number;
  zoneId: string;
  pvpWins: number;
  pvpLosses: number;
  pvpRating: number;
  online: boolean;
  equippedCount: number;
  weaponName: string | null;
  weaponRarity: Rarity | null;
}

export interface PlayerInspect {
  userId: number;
  charName: string;
  classId: ClassId;
  level: number;
  realmIndex: number;
  combatPower: number;
  zoneId: string;
  pvpWins: number;
  pvpLosses: number;
  pvpRating: number;
  online: boolean;
  equipped: Partial<Record<EquipSlot, GearItem>>;
  baseStats: Partial<StatBlock>;
  appearance?: { hatColor?: string; coatColor?: string; weaponRarity?: Rarity };
}

export interface ChatMessage {
  id: number | string;
  zone_id: string;
  user_id?: number | string | null;
  char_name: string;
  message: string;
  msg_type: 'chat' | 'loot' | 'system';
  rarity?: Rarity;
  created_at: string;
}

export interface MinimapSnapshot {
  zoneId: string;
  zoneName: string;
  width: number;
  height: number;
  playerX: number;
  playerY: number;
  remotes: { x: number; y: number; name: string }[];
  boss: { x: number; y: number; alive: boolean } | null;
  duelRival: { x: number; y: number } | null;
  portals: { x: number; y: number }[];
  platforms: { x: number; y: number; w: number }[];
}

export interface HudLiveState {
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  comboCount: number;
  comboDamage: number;
  cooldowns: Record<string, number>;
  activeBuffs: { id: string; label: string; remaining: number; color: string }[];
  prompt: { label: string; key: string; kind: 'portal' | 'harvest' | 'loot' | 'shop' } | null;
  bossBar: { name: string; hp: number; maxHp: number; isDuel?: boolean } | null;
  onlineCount: number;
  minimap: MinimapSnapshot;
}

export interface DuelInvite {
  challengerUserId: number | string;
  challengerName: string;
  challengerClass: ClassId;
  challengerLevel: number;
  challengerPower: number;
  zoneId: string;
}
