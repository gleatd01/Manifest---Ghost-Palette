import {
  AcademyCourseDef,
  CareerTrackDef,
  CourseDiscipline,
  DerivedCultivationStats,
  EstateDef,
  EstateUpgradeDef,
  GameState,
  GymHallDef,
  HonorDef,
  JobSpecialDef,
  MarketStockDef,
  MeritDef,
  QuestDef,
  ShadowOpDef,
  TornBonuses
} from '../types/game';

export function getUtcDateKey(ms = Date.now()): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function getUtcWeekKey(ms = Date.now()): string {
  const d = new Date(ms);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

// 10 Training Halls (Gym — Torn-style Energy progression across a full year)
export const GYM_HALLS: GymHallDef[] = [
  { id: 'bamboo_courtyard', name: 'Bamboo Courtyard', tierLabel: 'Tier I', unlockEnergy: 0, unlockCostStones: 0, energyCost: 5, gainMult: 1.0, description: 'Simple wooden posts and breathing mats.' },
  { id: 'iron_palm_dojo', name: 'Iron Palm Dojo', tierLabel: 'Tier II', unlockEnergy: 120, unlockCostStones: 120, energyCost: 5, gainMult: 1.25, description: 'Tempered sand basins and weighted wraps.' },
  { id: 'storm_terrace', name: 'Storm Terrace', tierLabel: 'Tier III', unlockEnergy: 450, unlockCostStones: 450, energyCost: 5, gainMult: 1.55, description: 'High mountain ledges battered by crisp winds.' },
  { id: 'ember_foundry', name: 'Ember Foundry', tierLabel: 'Tier IV', unlockEnergy: 1200, unlockCostStones: 1400, energyCost: 10, gainMult: 1.9, description: 'Heat-forged chambers doubling stamina strain.' },
  { id: 'abyssal_gravity_well', name: 'Gravity Well', tierLabel: 'Tier V', unlockEnergy: 3200, unlockCostStones: 4200, energyCost: 10, gainMult: 2.3, description: 'Heavy rune plates multiply every repetition.' },
  { id: 'starfall_arena', name: 'Starfall Arena', tierLabel: 'Tier VI', unlockEnergy: 8000, unlockCostStones: 12000, energyCost: 10, gainMult: 2.75, description: 'Celestial training rings beneath open skies.' },
  { id: 'obsidian_crucible', name: 'Obsidian Crucible', tierLabel: 'Tier VII', unlockEnergy: 18000, unlockCostStones: 35000, energyCost: 15, gainMult: 3.25, description: 'Volcanic monoliths pushing mortal limits.' },
  { id: 'astral_spire', name: 'Astral Spire', tierLabel: 'Tier VIII', unlockEnergy: 42000, unlockCostStones: 95000, energyCost: 15, gainMult: 3.8, description: 'Floating pillar fueled by leyline storms.' },
  { id: 'void_sanctum', name: 'Void Sanctum', tierLabel: 'Tier IX', unlockEnergy: 95000, unlockCostStones: 260000, energyCost: 20, gainMult: 4.35, description: 'Pocket dimension where one breath equals ten.' },
  { id: 'primordial_singularity', name: 'Primordial Singularity', tierLabel: 'Tier X', unlockEnergy: 220000, unlockCostStones: 750000, energyCost: 20, gainMult: 5.0, description: 'Ultimate apex chamber forged for legends.' }
];

export const GYM_HALL_MAP: Record<string, GymHallDef> = Object.fromEntries(
  GYM_HALLS.map((g) => [g.id, g])
);

// 30 Real-Time Academy Courses (6 Disciplines x 5 Tiers — weeks/months of real-time studying!)
const DISCIPLINE_NAMES: Record<CourseDiscipline, string> = {
  combat: 'Combat Arts',
  arcane: 'Arcane Theory',
  alchemy: 'Alchemy Science',
  commerce: 'Trade & Finance',
  shadow: 'Shadow Craft',
  leadership: 'Command Tactics'
};
export { DISCIPLINE_NAMES };

const TIER_DURATIONS_SEC = [600, 1800, 7200, 28800, 86400]; // 10m, 30m, 2h, 8h, 24h
const TIER_COSTS = [40, 160, 620, 2400, 9500];

const COURSE_SPECS: Record<CourseDiscipline, { name: string; bonus: Partial<AcademyCourseDef>; summary: string }[]> = {
  combat: [
    { name: 'Stance Fundamentals', bonus: { powerPct: 4 }, summary: '+4% Power' },
    { name: 'Blade Anatomy', bonus: { powerPct: 6, critPct: 2 }, summary: '+6% Power, +2% Crit' },
    { name: 'Kinetic Timing', bonus: { powerPct: 8, critPct: 3 }, summary: '+8% Power, +3% Crit' },
    { name: 'Elemental Strikes', bonus: { powerPct: 12, maxEnergy: 5 }, summary: '+12% Power, +5 Max E' },
    { name: 'Warlord Mastery', bonus: { powerPct: 18, critPct: 5 }, summary: '+18% Power, +5% Crit' }
  ],
  arcane: [
    { name: 'Essence Circulation', bonus: { qiPct: 5 }, summary: '+5% Essence/s' },
    { name: 'Channel Harmonics', bonus: { qiPct: 8, btBonus: 0.01 }, summary: '+8% Essence/s, +1% BT' },
    { name: 'Storm Ward Geometry', bonus: { qiPct: 10, tribResist: 4 }, summary: '+10% Essence/s, +4% Trial Def' },
    { name: 'Astral Resonance', bonus: { qiPct: 14, btBonus: 0.02 }, summary: '+14% Essence/s, +2% BT' },
    { name: 'Void Conduit Theory', bonus: { qiPct: 20, tribResist: 8 }, summary: '+20% Essence/s, +8% Trial Def' }
  ],
  alchemy: [
    { name: 'Herb Identification', bonus: { alchemyPct: 5 }, summary: '+5% Alchemy' },
    { name: 'Heat Control I', bonus: { alchemyPct: 8, lifespan: 8 }, summary: '+8% Alchemy, +8y Span' },
    { name: 'Essence Distillation', bonus: { alchemyPct: 10, riftLootPct: 5 }, summary: '+10% Alchemy, +5% Rift Loot' },
    { name: 'Catalyst Synthesis', bonus: { alchemyPct: 14, lifespan: 14 }, summary: '+14% Alchemy, +14y Span' },
    { name: 'Mythic Cauldron Lore', bonus: { alchemyPct: 20, btBonus: 0.02 }, summary: '+20% Alchemy, +2% BT' }
  ],
  commerce: [
    { name: 'Ledger Accounting', bonus: { stonePct: 6 }, summary: '+6% Stones/m' },
    { name: 'Supply Caravans', bonus: { stonePct: 9, courseSpeedPct: 2 }, summary: '+9% Stones/m, +2% Study Spd' },
    { name: 'Market Forecasting', bonus: { stonePct: 12, riftLootPct: 6 }, summary: '+12% Stones/m, +6% Rift Loot' },
    { name: 'Guild Banking', bonus: { stonePct: 16, courseSpeedPct: 3 }, summary: '+16% Stones/m, +3% Study Spd' },
    { name: 'Grand Exchange Law', bonus: { stonePct: 24, maxEnergy: 5 }, summary: '+24% Stones/m, +5 Max E' }
  ],
  shadow: [
    { name: 'Lock & Ward Basics', bonus: { opSuccessPct: 3 }, summary: '+3% Op Success' },
    { name: 'Crowd Blending', bonus: { opSuccessPct: 5, maxNerve: 2 }, summary: '+5% Op Success, +2 Max N' },
    { name: 'Infiltration Routes', bonus: { opSuccessPct: 6, critPct: 2 }, summary: '+6% Op Success, +2% Crit' },
    { name: 'Cipher Forgery', bonus: { opSuccessPct: 8, maxNerve: 4 }, summary: '+8% Op Success, +4 Max N' },
    { name: 'Phantom Network', bonus: { opSuccessPct: 12, maxNerve: 6 }, summary: '+12% Op Success, +6 Max N' }
  ],
  leadership: [
    { name: 'Apprentice Mentorship', bonus: { discipleTributePct: 6 }, summary: '+6% Tribute' },
    { name: 'Squad Formations', bonus: { discipleTributePct: 9, powerPct: 3 }, summary: '+9% Tribute, +3% Power' },
    { name: 'Peak Logistics', bonus: { discipleTributePct: 12, stonePct: 5 }, summary: '+12% Tribute, +5% Stones/m' },
    { name: 'Grand Council Rhetoric', bonus: { discipleTributePct: 16, courseSpeedPct: 3 }, summary: '+16% Tribute, +3% Study Spd' },
    { name: 'Sovereign Doctrine', bonus: { discipleTributePct: 24, maxEnergy: 10 }, summary: '+24% Tribute, +10 Max E' }
  ]
};

export const ACADEMY_COURSES: AcademyCourseDef[] = (
  Object.keys(COURSE_SPECS) as CourseDiscipline[]
).flatMap((disc) =>
  COURSE_SPECS[disc].map((spec, idx) => ({
    id: `course_${disc}_${idx + 1}`,
    discipline: disc,
    tier: idx + 1,
    name: spec.name,
    durationSec: TIER_DURATIONS_SEC[idx],
    costStones: TIER_COSTS[idx],
    summary: spec.summary,
    ...spec.bonus
  }))
);

export const ACADEMY_COURSE_MAP: Record<string, AcademyCourseDef> = Object.fromEntries(
  ACADEMY_COURSES.map((c) => [c.id, c])
);

export function evaluateAcademyBonuses(completedIds: string[]) {
  const done = new Set(completedIds || []);
  let powerPct = 0, qiPct = 0, critPct = 0, stonePct = 0, alchemyPct = 0;
  let opSuccessPct = 0, discipleTributePct = 0, courseSpeedPct = 0;
  let btBonus = 0, tribResist = 0, maxEnergy = 0, maxNerve = 0, lifespan = 0, riftLootPct = 0;

  for (const c of ACADEMY_COURSES) {
    if (!done.has(c.id)) continue;
    powerPct += c.powerPct || 0;
    qiPct += c.qiPct || 0;
    critPct += c.critPct || 0;
    stonePct += c.stonePct || 0;
    alchemyPct += c.alchemyPct || 0;
    opSuccessPct += c.opSuccessPct || 0;
    discipleTributePct += c.discipleTributePct || 0;
    courseSpeedPct += c.courseSpeedPct || 0;
    btBonus += c.btBonus || 0;
    tribResist += c.tribResist || 0;
    maxEnergy += c.maxEnergy || 0;
    maxNerve += c.maxNerve || 0;
    lifespan += c.lifespan || 0;
    riftLootPct += c.riftLootPct || 0;
  }

  // Capstone bonuses for finishing all 5 tiers in a discipline
  const capstonesCompleted: CourseDiscipline[] = [];
  for (const disc of Object.keys(COURSE_SPECS) as CourseDiscipline[]) {
    const allDone = [1, 2, 3, 4, 5].every((t) => done.has(`course_${disc}_${t}`));
    if (!allDone) continue;
    capstonesCompleted.push(disc);
    if (disc === 'combat') powerPct += 15;
    if (disc === 'arcane') qiPct += 15;
    if (disc === 'alchemy') alchemyPct += 18;
    if (disc === 'commerce') stonePct += 20;
    if (disc === 'shadow') maxNerve += 8;
    if (disc === 'leadership') discipleTributePct += 18;
  }

  return {
    powerPct, qiPct, critPct, stonePct, alchemyPct, opSuccessPct,
    discipleTributePct, courseSpeedPct, btBonus: Number(btBonus.toFixed(3)),
    tribResist, maxEnergy, maxNerve, lifespan, riftLootPct, capstonesCompleted
  };
}

// 5 Career Ladders × 5 Ranks = 25 Jobs + 6 Job Point Specials
export const CAREER_TRACKS: CareerTrackDef[] = [
  {
    id: 'alchemist_guild',
    name: 'Alchemist Guild',
    description: 'Steadies Alchemy quality, herb mastery, and daily Elixir stipends.',
    ranks: [
      { rank: 0, title: 'Furnace Washer', salaryStones: 35, jobPointsPerDay: 2, reqLevel: 1, reqAttrKey: 'wil', reqAttrValue: 5, powerPct: 0, qiPct: 2, stonePct: 2, alchemyPct: 5, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 1, title: 'Herb Sorter', salaryStones: 80, jobPointsPerDay: 4, reqLevel: 3, reqAttrKey: 'wil', reqAttrValue: 8, powerPct: 0, qiPct: 5, stonePct: 4, alchemyPct: 10, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 2, title: 'Apothecary', salaryStones: 185, jobPointsPerDay: 6, reqLevel: 6, reqAttrKey: 'wil', reqAttrValue: 14, powerPct: 2, qiPct: 8, stonePct: 7, alchemyPct: 16, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 3, title: 'Pill Master', salaryStones: 420, jobPointsPerDay: 9, reqLevel: 10, reqAttrKey: 'wil', reqAttrValue: 22, powerPct: 5, qiPct: 12, stonePct: 10, alchemyPct: 24, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 4, title: 'Grand Alchemist', salaryStones: 950, jobPointsPerDay: 14, reqLevel: 15, reqAttrKey: 'wil', reqAttrValue: 35, powerPct: 8, qiPct: 18, stonePct: 15, alchemyPct: 35, opSuccessPct: 0, discipleTributePct: 0 }
    ]
  },
  {
    id: 'azure_guard',
    name: 'Azure Vanguard',
    description: 'Front-line garrison paying combat bonuses and Energy discipline.',
    ranks: [
      { rank: 0, title: 'Gate Watch', salaryStones: 40, jobPointsPerDay: 2, reqLevel: 1, reqAttrKey: 'str', reqAttrValue: 5, powerPct: 4, qiPct: 0, stonePct: 2, alchemyPct: 0, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 1, title: 'Patrol Blade', salaryStones: 90, jobPointsPerDay: 4, reqLevel: 3, reqAttrKey: 'str', reqAttrValue: 8, powerPct: 8, qiPct: 2, stonePct: 4, alchemyPct: 0, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 2, title: 'Squad Captain', salaryStones: 210, jobPointsPerDay: 6, reqLevel: 6, reqAttrKey: 'str', reqAttrValue: 14, powerPct: 13, qiPct: 4, stonePct: 6, alchemyPct: 0, opSuccessPct: 0, discipleTributePct: 5 },
      { rank: 3, title: 'Warden Marshal', salaryStones: 480, jobPointsPerDay: 9, reqLevel: 10, reqAttrKey: 'str', reqAttrValue: 22, powerPct: 20, qiPct: 6, stonePct: 9, alchemyPct: 0, opSuccessPct: 0, discipleTributePct: 8 },
      { rank: 4, title: 'Citadel General', salaryStones: 1100, jobPointsPerDay: 14, reqLevel: 15, reqAttrKey: 'str', reqAttrValue: 35, powerPct: 30, qiPct: 10, stonePct: 14, alchemyPct: 0, opSuccessPct: 0, discipleTributePct: 14 }
    ]
  },
  {
    id: 'merchant_syndicate',
    name: 'Merchant Syndicate',
    description: 'Maximizes daily Stone paychecks and market wealth generation.',
    ranks: [
      { rank: 0, title: 'Parcel Runner', salaryStones: 55, jobPointsPerDay: 2, reqLevel: 1, reqAttrKey: 'agi', reqAttrValue: 5, powerPct: 0, qiPct: 0, stonePct: 6, alchemyPct: 0, opSuccessPct: 2, discipleTributePct: 0 },
      { rank: 1, title: 'Appraiser', salaryStones: 125, jobPointsPerDay: 4, reqLevel: 3, reqAttrKey: 'agi', reqAttrValue: 8, powerPct: 0, qiPct: 2, stonePct: 12, alchemyPct: 0, opSuccessPct: 3, discipleTributePct: 0 },
      { rank: 2, title: 'Broker', salaryStones: 290, jobPointsPerDay: 6, reqLevel: 6, reqAttrKey: 'agi', reqAttrValue: 14, powerPct: 2, qiPct: 4, stonePct: 18, alchemyPct: 0, opSuccessPct: 5, discipleTributePct: 0 },
      { rank: 3, title: 'Vault Director', salaryStones: 660, jobPointsPerDay: 9, reqLevel: 10, reqAttrKey: 'agi', reqAttrValue: 22, powerPct: 4, qiPct: 6, stonePct: 26, alchemyPct: 0, opSuccessPct: 7, discipleTributePct: 0 },
      { rank: 4, title: 'High Financier', salaryStones: 1500, jobPointsPerDay: 14, reqLevel: 15, reqAttrKey: 'agi', reqAttrValue: 35, powerPct: 6, qiPct: 10, stonePct: 38, alchemyPct: 0, opSuccessPct: 10, discipleTributePct: 0 }
    ]
  },
  {
    id: 'archive_scribe',
    name: 'Grand Archive',
    description: 'Boosts Essence regeneration and accelerates lifelong study.',
    ranks: [
      { rank: 0, title: 'Ink Grinder', salaryStones: 35, jobPointsPerDay: 2, reqLevel: 1, reqAttrKey: 'spi', reqAttrValue: 5, powerPct: 0, qiPct: 5, stonePct: 2, alchemyPct: 2, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 1, title: 'Copyist', salaryStones: 80, jobPointsPerDay: 4, reqLevel: 3, reqAttrKey: 'spi', reqAttrValue: 8, powerPct: 0, qiPct: 10, stonePct: 4, alchemyPct: 4, opSuccessPct: 0, discipleTributePct: 0 },
      { rank: 2, title: 'Lorekeeper', salaryStones: 185, jobPointsPerDay: 6, reqLevel: 6, reqAttrKey: 'spi', reqAttrValue: 14, powerPct: 2, qiPct: 16, stonePct: 6, alchemyPct: 6, opSuccessPct: 0, discipleTributePct: 4 },
      { rank: 3, title: 'Arch-Scholar', salaryStones: 420, jobPointsPerDay: 9, reqLevel: 10, reqAttrKey: 'spi', reqAttrValue: 22, powerPct: 4, qiPct: 24, stonePct: 9, alchemyPct: 8, opSuccessPct: 0, discipleTributePct: 8 },
      { rank: 4, title: 'Keeper of Seals', salaryStones: 950, jobPointsPerDay: 14, reqLevel: 15, reqAttrKey: 'spi', reqAttrValue: 35, powerPct: 8, qiPct: 34, stonePct: 14, alchemyPct: 12, opSuccessPct: 0, discipleTributePct: 12 }
    ]
  },
  {
    id: 'shadow_broker',
    name: 'Shadow Syndicate',
    description: 'Underground network boosting Shadow Ops success and Nerve mastery.',
    ranks: [
      { rank: 0, title: 'Lookout', salaryStones: 48, jobPointsPerDay: 2, reqLevel: 1, reqAttrKey: 'agi', reqAttrValue: 5, powerPct: 2, qiPct: 0, stonePct: 4, alchemyPct: 0, opSuccessPct: 5, discipleTributePct: 0 },
      { rank: 1, title: 'Courier', salaryStones: 110, jobPointsPerDay: 4, reqLevel: 3, reqAttrKey: 'agi', reqAttrValue: 8, powerPct: 4, qiPct: 0, stonePct: 6, alchemyPct: 0, opSuccessPct: 9, discipleTributePct: 0 },
      { rank: 2, title: 'Fixer', salaryStones: 240, jobPointsPerDay: 6, reqLevel: 6, reqAttrKey: 'agi', reqAttrValue: 14, powerPct: 7, qiPct: 2, stonePct: 10, alchemyPct: 0, opSuccessPct: 13, discipleTributePct: 0 },
      { rank: 3, title: 'Handler', salaryStones: 540, jobPointsPerDay: 9, reqLevel: 10, reqAttrKey: 'agi', reqAttrValue: 22, powerPct: 11, qiPct: 4, stonePct: 15, alchemyPct: 0, opSuccessPct: 18, discipleTributePct: 0 },
      { rank: 4, title: 'Nightmaster', salaryStones: 1220, jobPointsPerDay: 14, reqLevel: 15, reqAttrKey: 'agi', reqAttrValue: 35, powerPct: 16, qiPct: 6, stonePct: 22, alchemyPct: 0, opSuccessPct: 25, discipleTributePct: 0 }
    ]
  }
];

export const CAREER_TRACK_MAP: Record<string, CareerTrackDef> = Object.fromEntries(
  CAREER_TRACKS.map((t) => [t.id, t])
);

export const JOB_SPECIALS: JobSpecialDef[] = [
  { id: 'jp_energy_tonic', name: 'Energy Tonic', jpCost: 4, shortEffect: '+35 Energy', description: 'Refills 35 Training Energy immediately for extra Gym reps or Boss strikes.' },
  { id: 'jp_nerve_vial', name: 'Nerve Vial', jpCost: 4, shortEffect: '+15 Nerve', description: 'Restores 15 Nerve for Shadow Operations right away.' },
  { id: 'jp_focus_incense', name: 'Focus Incense', jpCost: 5, shortEffect: '+20 Focus', description: 'Polishes Mental Focus (+20, max 100).' },
  { id: 'jp_course_skip', name: 'Scholar Token', jpCost: 8, shortEffect: '-2h Course Time', description: 'Cuts 2 hours off your active Academy Course.' },
  { id: 'jp_herb_crate', name: 'Herb Crate', jpCost: 6, shortEffect: '+6 Spirit Herbs', description: 'Requisition a fresh crate of alchemical herbs.' },
  { id: 'jp_essence_cache', name: 'Essence Cache', jpCost: 9, shortEffect: '+4 Refining Essence', description: 'Requisition refined stellar ore for Channels and Relics.' }
];

// 12 Shadow Ops (Crimes — Nerve spenders with persistent 0..100 Contract Skill)
export const SHADOW_OPS: ShadowOpDef[] = [
  { id: 'op_pickpocket', name: 'Pickpocket Acolyte', tier: 'Street', nerveCost: 2, baseSuccessPct: 86, minSkill: 0, stoneRange: [8, 16], xpReward: 8, herbChancePct: 12, essenceChancePct: 0, karmaDelta: -1, description: 'Lift loose Spirit Stones near the crowded tea stalls.' },
  { id: 'op_herb_poach', name: 'Snatch Wild Herbs', tier: 'Street', nerveCost: 3, baseSuccessPct: 80, minSkill: 0, stoneRange: [12, 22], xpReward: 11, herbChancePct: 45, essenceChancePct: 5, karmaDelta: -1, description: 'Slip past outer-garden lanterns for fresh spirit stalks.' },
  { id: 'op_shakedown', name: 'Gate Toll Shakedown', tier: 'Street', nerveCost: 4, baseSuccessPct: 74, minSkill: 8, stoneRange: [20, 38], xpReward: 15, herbChancePct: 15, essenceChancePct: 8, karmaDelta: -2, description: 'Collect an unofficial tariff from passing traders.' },
  { id: 'op_forge_pass', name: 'Forge Entry Passes', tier: 'Syndicate', nerveCost: 5, baseSuccessPct: 70, minSkill: 16, stoneRange: [32, 58], xpReward: 20, herbChancePct: 20, essenceChancePct: 12, karmaDelta: -2, description: 'Duplicate jade seal badges for wealthy merchants.' },
  { id: 'op_smuggle_elixir', name: 'Smuggle Restricted Elixirs', tier: 'Syndicate', nerveCost: 6, baseSuccessPct: 66, minSkill: 24, stoneRange: [48, 86], xpReward: 26, herbChancePct: 40, essenceChancePct: 16, karmaDelta: -2, description: 'Move unrecorded pill vials across the river ferry.' },
  { id: 'op_bounty_scout', name: 'Intercept Bounty Ledger', tier: 'Syndicate', nerveCost: 7, baseSuccessPct: 62, minSkill: 34, stoneRange: [70, 125], xpReward: 34, herbChancePct: 25, essenceChancePct: 22, karmaDelta: -2, description: 'Copy rival bounty contracts before dawn.' },
  { id: 'op_raid_caravan', name: 'Ambush Spirit Caravan', tier: 'High-Risk', nerveCost: 9, baseSuccessPct: 58, minSkill: 45, stoneRange: [110, 195], xpReward: 46, herbChancePct: 45, essenceChancePct: 30, karmaDelta: -3, description: 'Disable a merchant wagon under cover of fog.' },
  { id: 'op_crack_safehouse', name: 'Crack Guild Safehouse', tier: 'High-Risk', nerveCost: 10, baseSuccessPct: 54, minSkill: 56, stoneRange: [165, 290], xpReward: 58, herbChancePct: 40, essenceChancePct: 38, karmaDelta: -3, description: 'Pick through layered rune locks protecting a vault.' },
  { id: 'op_heist_auction', name: 'Swap Auction Relic', tier: 'High-Risk', nerveCost: 12, baseSuccessPct: 50, minSkill: 66, stoneRange: [240, 420], xpReward: 74, herbChancePct: 50, essenceChancePct: 45, karmaDelta: -4, description: 'Replace a prized relic box during the blackout chime.' },
  { id: 'op_breach_treasury', name: 'Breach Citadel Treasury', tier: 'Apex', nerveCost: 13, baseSuccessPct: 46, minSkill: 76, stoneRange: [360, 620], xpReward: 95, herbChancePct: 55, essenceChancePct: 55, karmaDelta: -4, description: 'Slip inside the heavily warded Stone reserve.' },
  { id: 'op_steal_star_core', name: 'Lift Astral Meteor Core', tier: 'Apex', nerveCost: 14, baseSuccessPct: 42, minSkill: 86, stoneRange: [540, 920], xpReward: 120, herbChancePct: 60, essenceChancePct: 68, karmaDelta: -4, description: 'Extract raw forging essence beneath rotating wards.' },
  { id: 'op_sovereign_vault', name: 'Heist Sovereign Archive', tier: 'Apex', nerveCost: 15, baseSuccessPct: 38, minSkill: 94, stoneRange: [820, 1450], xpReward: 160, herbChancePct: 75, essenceChancePct: 80, karmaDelta: -5, description: 'The legendary underworld score spoken of for centuries.' }
];

export const SHADOW_OP_MAP: Record<string, ShadowOpDef> = Object.fromEntries(
  SHADOW_OPS.map((o) => [o.id, o])
);

export function evaluateShadowOpChance(
  op: ShadowOpDef,
  contractSkill: number,
  bonusPct: number
): number {
  const skillDelta = (Math.max(0, contractSkill) - op.minSkill) * 0.45;
  return Math.round(Math.max(15, Math.min(97, op.baseSuccessPct + skillDelta + bonusPct)));
}

// 10 Estates (Properties — boost Comfort -> Gym gains, Max Energy/Nerve & Passive Income!)
export const ESTATES: EstateDef[] = [
  { id: 'bamboo_shack', name: 'Bamboo Shack', costStones: 0, comfort: 250, maxEnergyBonus: 0, maxNerveBonus: 0, qiPct: 0, stonePct: 0, description: 'Drafty starter hut overlooking the courtyard.' },
  { id: 'timber_cottage', name: 'Timber Cottage', costStones: 280, comfort: 420, maxEnergyBonus: 5, maxNerveBonus: 2, qiPct: 4, stonePct: 2, description: 'Warm pine lodge with a steady hearth.' },
  { id: 'garden_villa', name: 'Garden Villa', costStones: 950, comfort: 680, maxEnergyBonus: 10, maxNerveBonus: 4, qiPct: 8, stonePct: 5, description: 'Walled courtyard fed by spring water.' },
  { id: 'river_manor', name: 'River Manor', costStones: 2800, comfort: 1020, maxEnergyBonus: 15, maxNerveBonus: 6, qiPct: 14, stonePct: 8, description: 'Two-story stone estate beside misty docks.' },
  { id: 'jade_pavilion', name: 'Jade Pavilion', costStones: 8200, comfort: 1480, maxEnergyBonus: 20, maxNerveBonus: 8, qiPct: 20, stonePct: 12, description: 'Carved terrace hums with calm spirit veins.' },
  { id: 'cloud_estate', name: 'Cloudspire Estate', costStones: 24000, comfort: 2100, maxEnergyBonus: 25, maxNerveBonus: 12, qiPct: 28, stonePct: 18, description: 'High-altitude villa suspended above fog.' },
  { id: 'obsidian_keep', name: 'Obsidian Keep', costStones: 72000, comfort: 2900, maxEnergyBonus: 35, maxNerveBonus: 16, qiPct: 38, stonePct: 25, description: 'Fortified manor ringed with protective arrays.' },
  { id: 'astral_palace', name: 'Astral Palace', costStones: 210000, comfort: 3850, maxEnergyBonus: 45, maxNerveBonus: 20, qiPct: 52, stonePct: 34, description: 'Starlit dome gathering celestial ambient energy.' },
  { id: 'sovereign_citadel', name: 'Sovereign Citadel', costStones: 680000, comfort: 4950, maxEnergyBonus: 60, maxNerveBonus: 26, qiPct: 70, stonePct: 45, description: 'Sprawling peak stronghold worthy of an Empire.' },
  { id: 'celestial_domain', name: 'Celestial Domain', costStones: 2200000, comfort: 6500, maxEnergyBonus: 80, maxNerveBonus: 35, qiPct: 95, stonePct: 65, description: 'Private pocket realm rivaling immortal palaces.' }
];

export const ESTATE_MAP: Record<string, EstateDef> = Object.fromEntries(
  ESTATES.map((e) => [e.id, e])
);

export const ESTATE_UPGRADES: EstateUpgradeDef[] = [
  { id: 'upg_herb_garden', name: 'Spirit Herb Garden', costStones: 450, comfortBonus: 150, qiPct: 6, powerPct: 0, alchemyPct: 12, courseSpeedPct: 0, discipleCapBonus: 0, description: 'Cultivates medicinal air right outside your door.' },
  { id: 'upg_ward_wall', name: 'Protective Rune Wall', costStones: 1200, comfortBonus: 220, qiPct: 5, powerPct: 8, alchemyPct: 0, courseSpeedPct: 0, discipleCapBonus: 0, description: 'Hardens defenses and calms midnight meditation.' },
  { id: 'upg_library', name: 'Private Scripture Wing', costStones: 2800, comfortBonus: 260, qiPct: 8, powerPct: 0, alchemyPct: 0, courseSpeedPct: 12, discipleCapBonus: 0, description: 'Cuts Academy Course completion timers by 12%.' },
  { id: 'upg_guest_wing', name: 'Apprentice Quarters', costStones: 5500, comfortBonus: 300, qiPct: 6, powerPct: 6, alchemyPct: 0, courseSpeedPct: 0, discipleCapBonus: 2, description: 'Grants +2 Direct Disciple capacity permanently.' },
  { id: 'upg_hot_spring', name: 'Mineral Hot Spring', costStones: 14000, comfortBonus: 480, qiPct: 14, powerPct: 10, alchemyPct: 10, courseSpeedPct: 0, discipleCapBonus: 0, description: 'Massively raises Comfort for superior Gym training.' },
  { id: 'upg_leyline_core', name: 'Anchored Leyline Core', costStones: 42000, comfortBonus: 720, qiPct: 24, powerPct: 18, alchemyPct: 14, courseSpeedPct: 10, discipleCapBonus: 1, description: 'Binds a prime spirit vein directly beneath your estate.' }
];

export const ESTATE_UPGRADE_MAP: Record<string, EstateUpgradeDef> = Object.fromEntries(
  ESTATE_UPGRADES.map((u) => [u.id, u])
);

// 8-Stock Spirit Market (Deterministic UTC wave prices + 12h Dividend Blocks!)
export const MARKET_STOCKS: MarketStockDef[] = [
  { id: 'stk_jade', ticker: 'JADE', name: 'Jade Vein Mining', basePrice: 18, amplitudePct: 0.24, periodHours: 7, phase: 0.4, dividendShares: 25, dividendCooldownHours: 12, dividendStones: 180, dividendHerbs: 0, dividendEssence: 1, dividendEnergy: 0, passiveBonusText: '+6% Stones/m', passiveStonePct: 6 },
  { id: 'stk_pill', ticker: 'PILL', name: 'Grand Apothecary', basePrice: 34, amplitudePct: 0.28, periodHours: 11, phase: 1.7, dividendShares: 20, dividendCooldownHours: 12, dividendStones: 160, dividendHerbs: 6, dividendEssence: 0, dividendEnergy: 0, passiveBonusText: '+10% Alchemy', passiveAlchemyPct: 10 },
  { id: 'stk_iron', ticker: 'IRON', name: 'Starforge Foundries', basePrice: 52, amplitudePct: 0.30, periodHours: 9, phase: 2.5, dividendShares: 15, dividendCooldownHours: 12, dividendStones: 260, dividendHerbs: 0, dividendEssence: 2, dividendEnergy: 0, passiveBonusText: '+8% Power', passivePowerPct: 8 },
  { id: 'stk_flux', ticker: 'FLUX', name: 'Leyline Energy Co.', basePrice: 76, amplitudePct: 0.22, periodHours: 13, phase: 3.9, dividendShares: 12, dividendCooldownHours: 12, dividendStones: 280, dividendHerbs: 0, dividendEssence: 0, dividendEnergy: 25, passiveBonusText: '+8% Essence/s', passiveQiPct: 8 },
  { id: 'stk_shdw', ticker: 'SHDW', name: 'Nightmarket Guild', basePrice: 95, amplitudePct: 0.35, periodHours: 6, phase: 0.9, dividendShares: 10, dividendCooldownHours: 12, dividendStones: 380, dividendHerbs: 3, dividendEssence: 1, dividendEnergy: 0, passiveBonusText: '+6% Op Success', passiveOpPct: 6 },
  { id: 'stk_arcn', ticker: 'ARCN', name: 'Arcane Academy Trust', basePrice: 145, amplitudePct: 0.25, periodHours: 15, phase: 4.8, dividendShares: 8, dividendCooldownHours: 12, dividendStones: 480, dividendHerbs: 4, dividendEssence: 2, dividendEnergy: 0, passiveBonusText: '+3% BT Odds', passiveBtBonus: 0.03 },
  { id: 'stk_apex', ticker: 'APEX', name: 'Apex Vanguard Corp', basePrice: 240, amplitudePct: 0.32, periodHours: 10, phase: 2.1, dividendShares: 6, dividendCooldownHours: 12, dividendStones: 720, dividendHerbs: 0, dividendEssence: 3, dividendEnergy: 20, passiveBonusText: '+6% Crit Chance', passiveCritPct: 6 },
  { id: 'stk_sov', ticker: 'SOV', name: 'Sovereign Holdings', basePrice: 420, amplitudePct: 0.20, periodHours: 18, phase: 5.5, dividendShares: 5, dividendCooldownHours: 12, dividendStones: 1400, dividendHerbs: 8, dividendEssence: 4, dividendEnergy: 30, passiveBonusText: '+12% Power & Essence', passivePowerPct: 12, passiveQiPct: 12 }
];

export const MARKET_STOCK_MAP: Record<string, MarketStockDef> = Object.fromEntries(
  MARKET_STOCKS.map((s) => [s.id, s])
);

export function getStockPrice(stock: MarketStockDef, nowMs = Date.now()): number {
  const hours = nowMs / 3600000;
  const wave1 = Math.sin((hours * Math.PI * 2) / stock.periodHours + stock.phase);
  const wave2 = 0.35 * Math.cos((hours * Math.PI * 2) / (stock.periodHours * 2.7) + stock.phase * 1.4);
  const raw = stock.basePrice * (1 + stock.amplitudePct * 0.78 * (wave1 + wave2));
  return Math.max(5, Math.round(raw));
}

export function getStockTrendPct(stock: MarketStockDef, nowMs = Date.now()): number {
  const cur = getStockPrice(stock, nowMs);
  const prev = getStockPrice(stock, nowMs - 3600000);
  return Number((((cur - prev) / Math.max(1, prev)) * 100).toFixed(1));
}

// 12 Merit Upgrades (Lv.0..10 each = 120 total levels!)
export const MERIT_UPGRADES: MeritDef[] = [
  { id: 'merit_might', name: 'Titan Might', maxLevel: 10, perLevelText: '+4% Power / Lv', description: 'Raw combat multiplier scaling every realm.' },
  { id: 'merit_essence', name: 'Deep Conduit', maxLevel: 10, perLevelText: '+4% Essence/s / Lv', description: 'Draws extra ambient Essence every second.' },
  { id: 'merit_max_energy', name: 'Endless Stamina', maxLevel: 10, perLevelText: '+10 Max Energy / Lv', description: 'Hold more Energy for Gym sessions & Boss raids.' },
  { id: 'merit_max_nerve', name: 'Cold Blood', maxLevel: 10, perLevelText: '+4 Max Nerve / Lv', description: 'Expands Nerve cap for high-tier Shadow Ops.' },
  { id: 'merit_education', name: 'Rapid Study', maxLevel: 10, perLevelText: '+4% Study Speed / Lv', description: 'Accelerates all Academy Courses.' },
  { id: 'merit_commerce', name: 'Golden Ledger', maxLevel: 10, perLevelText: '+6% Stones/m / Lv', description: 'Boosts income from sect, strongholds & jobs.' },
  { id: 'merit_crime', name: 'Silent Hand', maxLevel: 10, perLevelText: '+3% Op Success / Lv', description: 'Improves success chance on all Shadow Ops.' },
  { id: 'merit_crit', name: 'Lethal Precision', maxLevel: 10, perLevelText: '+2% Crit Chance / Lv', description: 'Sharper critical hits in Trials, Arena & Bosses.' },
  { id: 'merit_breakthrough', name: 'Steady Core', maxLevel: 10, perLevelText: '+1% BT Odds / Lv', description: 'Improves realm breakthrough success permanently.' },
  { id: 'merit_tribute', name: 'Grand Authority', maxLevel: 10, perLevelText: '+5% Tribute / Lv', description: 'Amplifies upward power from all disciples.' },
  { id: 'merit_alchemy', name: 'Pure Flame', maxLevel: 10, perLevelText: '+5% Alchemy / Lv', description: 'Better odds for Rare & Legendary elixirs.' },
  { id: 'merit_longevity', name: 'Timeless Blood', maxLevel: 10, perLevelText: '+15y Lifespan / Lv', description: 'Extends maximum lifespan each generation.' }
];

export const MERIT_MAP: Record<string, MeritDef> = Object.fromEntries(
  MERIT_UPGRADES.map((m) => [m.id, m])
);

export function getMeritCost(currentLevel: number): number {
  return Math.max(1, currentLevel + 1);
}

// 40 Long-Term Honors (each grants +1 Merit Point — Torn-style long-haul milestones!)
export const HONORS: HonorDef[] = [
  // Meditations (4)
  { id: 'h_med_50', category: 'Focus', name: 'Quiet Breath', conditionText: 'Meditate 50 times', meritReward: 1 },
  { id: 'h_med_250', category: 'Focus', name: 'Steady Pulse', conditionText: 'Meditate 250 times', meritReward: 1 },
  { id: 'h_med_1000', category: 'Focus', name: 'Endless Rhythm', conditionText: 'Meditate 1,000 times', meritReward: 1 },
  { id: 'h_med_5000', category: 'Focus', name: 'Still Horizon', conditionText: 'Meditate 5,000 times', meritReward: 1 },
  // System Levels (4)
  { id: 'h_lv_5', category: 'Level', name: 'Initiate Tier', conditionText: 'Reach Level 5', meritReward: 1 },
  { id: 'h_lv_10', category: 'Level', name: 'Veteran Ascendant', conditionText: 'Reach Level 10', meritReward: 1 },
  { id: 'h_lv_20', category: 'Level', name: 'Apex Class', conditionText: 'Reach Level 20', meritReward: 1 },
  { id: 'h_lv_40', category: 'Level', name: 'Living Myth', conditionText: 'Reach Level 40', meritReward: 1 },
  // Combat Power (4)
  { id: 'h_pwr_1k', category: 'Power', name: 'Thousandfold', conditionText: 'Reach 1,000 Power', meritReward: 1 },
  { id: 'h_pwr_10k', category: 'Power', name: 'Ten Thousand Strong', conditionText: 'Reach 10,000 Power', meritReward: 1 },
  { id: 'h_pwr_100k', category: 'Power', name: 'One-Man Army', conditionText: 'Reach 100,000 Power', meritReward: 1 },
  { id: 'h_pwr_1m', category: 'Power', name: 'World Shaker', conditionText: 'Reach 1,000,000 Power', meritReward: 1 },
  // Gym Energy (4)
  { id: 'h_gym_100', category: 'Gym', name: 'First Sweat', conditionText: 'Spend 100 Gym Energy', meritReward: 1 },
  { id: 'h_gym_1000', category: 'Gym', name: 'Iron Routine', conditionText: 'Spend 1,000 Gym Energy', meritReward: 1 },
  { id: 'h_gym_10000', category: 'Gym', name: 'Dedicated Athlete', conditionText: 'Spend 10,000 Gym Energy', meritReward: 1 },
  { id: 'h_gym_50000', category: 'Gym', name: 'Apex Physique', conditionText: 'Spend 50,000 Gym Energy', meritReward: 1 },
  // Academy Courses (4)
  { id: 'h_crs_1', category: 'Academy', name: 'Freshman', conditionText: 'Complete 1 Course', meritReward: 1 },
  { id: 'h_crs_5', category: 'Academy', name: 'Honor Roll', conditionText: 'Complete 5 Courses', meritReward: 1 },
  { id: 'h_crs_15', category: 'Academy', name: 'Polymath', conditionText: 'Complete 15 Courses', meritReward: 1 },
  { id: 'h_crs_30', category: 'Academy', name: 'Grand Provost', conditionText: 'Complete all 30 Courses', meritReward: 2 },
  // Shadow Ops (4)
  { id: 'h_op_5', category: 'Shadow', name: 'Light Fingers', conditionText: 'Complete 5 Shadow Ops', meritReward: 1 },
  { id: 'h_op_50', category: 'Shadow', name: 'Syndicate Hand', conditionText: 'Complete 50 Shadow Ops', meritReward: 1 },
  { id: 'h_op_250', category: 'Shadow', name: 'Ghost Operative', conditionText: 'Complete 250 Shadow Ops', meritReward: 1 },
  { id: 'h_skill_100', category: 'Shadow', name: 'Master Thief', conditionText: 'Reach 100 Contract Skill', meritReward: 2 },
  // Trials & Arena (4)
  { id: 'h_win_5', category: 'Combat', name: 'Duelist', conditionText: 'Win 5 Trials / Arena fights', meritReward: 1 },
  { id: 'h_win_25', category: 'Combat', name: 'Gladiator', conditionText: 'Win 25 Trials / Arena fights', meritReward: 1 },
  { id: 'h_win_100', category: 'Combat', name: 'Champion', conditionText: 'Win 100 Trials / Arena fights', meritReward: 1 },
  { id: 'h_boss_10k', category: 'Boss', name: 'Titan Slayer', conditionText: 'Deal 10,000 World Boss dmg', meritReward: 1 },
  // Rifts & Alchemy (4)
  { id: 'h_rift_5', category: 'Rifts', name: 'Explorer', conditionText: 'Clear 5 Mystic Rifts', meritReward: 1 },
  { id: 'h_rift_25', category: 'Rifts', name: 'Rift Veteran', conditionText: 'Clear 25 Mystic Rifts', meritReward: 1 },
  { id: 'h_brew_10', category: 'Alchemy', name: 'Apothecary Hand', conditionText: 'Brew 10 Elixirs', meritReward: 1 },
  { id: 'h_brew_50', category: 'Alchemy', name: 'Cauldron Master', conditionText: 'Brew 50 Elixirs', meritReward: 1 },
  // Estates & Market (4)
  { id: 'h_est_3', category: 'Estate', name: 'Landowner', conditionText: 'Own 3 Estates', meritReward: 1 },
  { id: 'h_est_6', category: 'Estate', name: 'Lord of Peaks', conditionText: 'Own 6 Estates', meritReward: 1 },
  { id: 'h_stk_3', category: 'Market', name: 'Investor', conditionText: 'Hold shares in 3 Stocks', meritReward: 1 },
  { id: 'h_stn_50k', category: 'Wealth', name: 'Treasury Baron', conditionText: 'Hold 50,000 Spirit Stones', meritReward: 1 },
  // Year-Long Dedication (4)
  { id: 'h_streak_7', category: 'Streak', name: 'Weekly Devotee', conditionText: '7-day Login Streak', meritReward: 1 },
  { id: 'h_streak_30', category: 'Streak', name: 'Monthly Pilgrim', conditionText: '30-day Login Streak', meritReward: 2 },
  { id: 'h_streak_100', category: 'Streak', name: 'Hundred Days', conditionText: '100-day Login Streak', meritReward: 2 },
  { id: 'h_streak_365', category: 'Streak', name: 'Year of Ascent', conditionText: '365-day Login Streak', meritReward: 3 }
];

export function checkNewHonors(state: GameState, stats: DerivedCultivationStats) {
  const owned = new Set(state.unlockedHonorIds || []);
  const heldStocks = Object.values(state.stockHoldings || {}).filter((n) => n > 0).length;
  const checks: Record<string, boolean> = {
    h_med_50: state.totalMeditations >= 50,
    h_med_250: state.totalMeditations >= 250,
    h_med_1000: state.totalMeditations >= 1000,
    h_med_5000: state.totalMeditations >= 5000,
    h_lv_5: state.level >= 5,
    h_lv_10: state.level >= 10,
    h_lv_20: state.level >= 20,
    h_lv_40: state.level >= 40,
    h_pwr_1k: stats.combatPower >= 1000,
    h_pwr_10k: stats.combatPower >= 10000,
    h_pwr_100k: stats.combatPower >= 100000,
    h_pwr_1m: stats.combatPower >= 1000000,
    h_gym_100: state.totalGymEnergySpent >= 100,
    h_gym_1000: state.totalGymEnergySpent >= 1000,
    h_gym_10000: state.totalGymEnergySpent >= 10000,
    h_gym_50000: state.totalGymEnergySpent >= 50000,
    h_crs_1: state.completedCourseIds.length >= 1,
    h_crs_5: state.completedCourseIds.length >= 5,
    h_crs_15: state.completedCourseIds.length >= 15,
    h_crs_30: state.completedCourseIds.length >= 30,
    h_op_5: state.totalOpsCompleted >= 5,
    h_op_50: state.totalOpsCompleted >= 50,
    h_op_250: state.totalOpsCompleted >= 250,
    h_skill_100: state.contractSkill >= 100,
    h_win_5: state.totalTrialsWon >= 5,
    h_win_25: state.totalTrialsWon >= 25,
    h_win_100: state.totalTrialsWon >= 100,
    h_boss_10k: state.totalWorldBossDamage >= 10000,
    h_rift_5: state.completedExpeditions >= 5,
    h_rift_25: state.completedExpeditions >= 25,
    h_brew_10: state.totalPillsBrewed >= 10,
    h_brew_50: state.totalPillsBrewed >= 50,
    h_est_3: state.ownedEstateIds.length >= 3,
    h_est_6: state.ownedEstateIds.length >= 6,
    h_stk_3: heldStocks >= 3,
    h_stn_50k: state.spiritStones >= 50000,
    h_streak_7: state.loginStreak >= 7,
    h_streak_30: state.loginStreak >= 30,
    h_streak_100: state.loginStreak >= 100,
    h_streak_365: state.loginStreak >= 365
  };
  return HONORS.filter((h) => !owned.has(h.id) && checks[h.id]);
}

// Rotating Daily & Weekly Quests
export const DAILY_QUESTS: QuestDef[] = [
  { id: 'd_med_15', scope: 'daily', counterKey: 'meditate', title: 'Meditate 15 Times', target: 15, stonesReward: 85, xpReward: 40, herbsReward: 2, essenceReward: 1, energyReward: 15, meritReward: 0 },
  { id: 'd_gym_4', scope: 'daily', counterKey: 'gym', title: 'Complete 4 Gym Sessions', target: 4, stonesReward: 110, xpReward: 55, herbsReward: 0, essenceReward: 1, energyReward: 20, meritReward: 0 },
  { id: 'd_op_3', scope: 'daily', counterKey: 'shadow_op', title: 'Run 3 Shadow Ops', target: 3, stonesReward: 120, xpReward: 55, herbsReward: 2, essenceReward: 1, energyReward: 15, meritReward: 0 },
  { id: 'd_fight_2', scope: 'daily', counterKey: 'battle', title: 'Win 2 Trials / Arena Fights', target: 2, stonesReward: 150, xpReward: 70, herbsReward: 3, essenceReward: 2, energyReward: 25, meritReward: 0 }
];

export const WEEKLY_QUESTS: QuestDef[] = [
  { id: 'w_gym_25', scope: 'weekly', counterKey: 'gym', title: 'Train 25 Times in the Gym', target: 25, stonesReward: 650, xpReward: 240, herbsReward: 8, essenceReward: 5, energyReward: 50, meritReward: 1 },
  { id: 'w_op_18', scope: 'weekly', counterKey: 'shadow_op', title: 'Complete 18 Shadow Ops', target: 18, stonesReward: 720, xpReward: 260, herbsReward: 10, essenceReward: 6, energyReward: 50, meritReward: 1 },
  { id: 'w_fight_12', scope: 'weekly', counterKey: 'battle', title: 'Win 12 Trials / Arena / Boss Hits', target: 12, stonesReward: 880, xpReward: 320, herbsReward: 12, essenceReward: 8, energyReward: 60, meritReward: 1 }
];

export function aggregateTornBonuses(state: GameState): TornBonuses {
  const acad = evaluateAcademyBonuses(state.completedCourseIds || []);
  const track = state.careerTrackId ? CAREER_TRACK_MAP[state.careerTrackId] : null;
  const rank = track ? track.ranks[Math.max(0, Math.min(track.ranks.length - 1, state.careerRankIndex || 0))] : null;
  const estate = ESTATE_MAP[state.activeEstateId] || ESTATES[0];

  let upgComfort = 0, upgQi = 0, upgPwr = 0, upgAlch = 0, upgCourseSpd = 0, upgDiscCap = 0;
  for (const uid of state.estateUpgrades || []) {
    const u = ESTATE_UPGRADE_MAP[uid];
    if (!u) continue;
    upgComfort += u.comfortBonus;
    upgQi += u.qiPct;
    upgPwr += u.powerPct;
    upgAlch += u.alchemyPct;
    upgCourseSpd += u.courseSpeedPct;
    upgDiscCap += u.discipleCapBonus;
  }

  let stkPwr = 0, stkQi = 0, stkStn = 0, stkCrit = 0, stkAlch = 0, stkOp = 0, stkBt = 0;
  for (const st of MARKET_STOCKS) {
    const held = Number(state.stockHoldings?.[st.id]) || 0;
    if (held >= st.dividendShares) {
      stkPwr += st.passivePowerPct || 0;
      stkQi += st.passiveQiPct || 0;
      stkStn += st.passiveStonePct || 0;
      stkCrit += st.passiveCritPct || 0;
      stkAlch += st.passiveAlchemyPct || 0;
      stkOp += st.passiveOpPct || 0;
      stkBt += st.passiveBtBonus || 0;
    }
  }

  const ml = state.meritLevels || {};
  const mLv = (id: string) => Math.max(0, Math.min(10, Number(ml[id]) || 0));

  return {
    powerBonusPct: acad.powerPct + (rank?.powerPct || 0) + upgPwr + stkPwr + mLv('merit_might') * 4,
    qiBonusPct: acad.qiPct + (rank?.qiPct || 0) + estate.qiPct + upgQi + stkQi + mLv('merit_essence') * 4,
    critChancePct: acad.critPct + stkCrit + mLv('merit_crit') * 2,
    stoneBonusPct: acad.stonePct + (rank?.stonePct || 0) + estate.stonePct + stkStn + mLv('merit_commerce') * 6,
    alchemyBonusPct: acad.alchemyPct + (rank?.alchemyPct || 0) + upgAlch + stkAlch + mLv('merit_alchemy') * 5,
    opSuccessBonusPct: acad.opSuccessPct + (rank?.opSuccessPct || 0) + stkOp + mLv('merit_crime') * 3,
    discipleTributePct: acad.discipleTributePct + (rank?.discipleTributePct || 0) + mLv('merit_tribute') * 5,
    discipleCapBonus: upgDiscCap,
    courseSpeedPct: Math.min(75, acad.courseSpeedPct + upgCourseSpd + mLv('merit_education') * 4),
    breakthroughBonus: Number((acad.btBonus + stkBt + mLv('merit_breakthrough') * 0.01).toFixed(3)),
    tribulationResist: acad.tribResist,
    maxEnergyBonus: acad.maxEnergy + estate.maxEnergyBonus + mLv('merit_max_energy') * 10,
    maxNerveBonus: acad.maxNerve + estate.maxNerveBonus + mLv('merit_max_nerve') * 4,
    estateComfort: estate.comfort + upgComfort,
    lifespanBonus: acad.lifespan + mLv('merit_longevity') * 15,
    riftLootBonusPct: acad.riftLootPct,
    energyRegenBonusPct: 0,
    nerveRegenBonusPct: 0
  };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
