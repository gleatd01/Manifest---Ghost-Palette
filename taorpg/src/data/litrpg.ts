import {
  AttributeBonuses,
  AttributeKey,
  CharacterAttributes,
  ClassEvalStats,
  GameState,
  LitRpgClassDef,
  LitRpgClassId,
  LitRpgTitleDef,
  TitleBonuses
} from '../types/game';

export const BASE_ATTRIBUTE_VALUE = 5;

export const ATTRIBUTE_ORDER: AttributeKey[] = ['str', 'spi', 'con', 'agi', 'wil'];

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { key: AttributeKey; label: string; short: string; perPointText: string; badgeClass: string }
> = {
  str: {
    key: 'str',
    label: 'Might',
    short: 'STR',
    perPointText: '+2% Combat Power / pt',
    badgeClass: 'bg-cinnabar-100 text-cinnabar-700 border-cinnabar-500/40'
  },
  spi: {
    key: 'spi',
    label: 'Spirit',
    short: 'SPI',
    perPointText: '+2% Essence/s & +2% Click / pt',
    badgeClass: 'bg-jade-100 text-jade-800 border-jade-500/40'
  },
  con: {
    key: 'con',
    label: 'Vitality',
    short: 'CON',
    perPointText: '+3y Lifespan & +1% Trial Def / pt',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-500/40'
  },
  agi: {
    key: 'agi',
    label: 'Alacrity',
    short: 'AGI',
    perPointText: '+1.5% Crit & +1.5% Rift Speed / pt',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-500/40'
  },
  wil: {
    key: 'wil',
    label: 'Willpower',
    short: 'WIL',
    perPointText: '+0.5% Breakthrough & +1.5% Alchemy / pt',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-500/40'
  }
};

export function createDefaultAttributes(): CharacterAttributes {
  return {
    str: BASE_ATTRIBUTE_VALUE,
    spi: BASE_ATTRIBUTE_VALUE,
    con: BASE_ATTRIBUTE_VALUE,
    agi: BASE_ATTRIBUTE_VALUE,
    wil: BASE_ATTRIBUTE_VALUE
  };
}

export function getXpForNextLevel(level: number): number {
  return Math.round(60 * Math.pow(1.32, Math.max(0, level - 1)));
}

export function applyXpGain(
  level: number,
  xp: number,
  gain: number
): { level: number; xp: number; levelsGained: number } {
  let nextLv = Math.max(1, Math.floor(level) || 1);
  let nextXp = Math.max(0, Number.isFinite(xp) ? xp : 0) + Math.max(0, gain);
  let levelsGained = 0;

  while (nextLv < 999) {
    const req = getXpForNextLevel(nextLv);
    if (nextXp < req) break;
    nextXp -= req;
    nextLv += 1;
    levelsGained += 1;
  }

  return {
    level: nextLv,
    xp: Number(nextXp.toFixed(1)),
    levelsGained
  };
}

export function getRankBadge(realmIndex: number): string {
  if (realmIndex >= 15) return 'Mythic';
  if (realmIndex >= 13) return 'SSS-Rank';
  if (realmIndex >= 11) return 'SS-Rank';
  if (realmIndex >= 9) return 'S-Rank';
  if (realmIndex >= 7) return 'A-Rank';
  if (realmIndex >= 5) return 'B-Rank';
  if (realmIndex >= 4) return 'C-Rank';
  if (realmIndex >= 3) return 'D-Rank';
  if (realmIndex >= 1) return 'E-Rank';
  return 'F-Rank';
}

export function evaluateAttributeBonuses(attrs: CharacterAttributes): AttributeBonuses {
  const safe = {
    str: Math.max(0, Number(attrs?.str) || BASE_ATTRIBUTE_VALUE),
    spi: Math.max(0, Number(attrs?.spi) || BASE_ATTRIBUTE_VALUE),
    con: Math.max(0, Number(attrs?.con) || BASE_ATTRIBUTE_VALUE),
    agi: Math.max(0, Number(attrs?.agi) || BASE_ATTRIBUTE_VALUE),
    wil: Math.max(0, Number(attrs?.wil) || BASE_ATTRIBUTE_VALUE)
  };
  return {
    powerBonusPct: Math.round(safe.str * 2),
    qiBonusPct: Math.round(safe.spi * 2),
    clickBonusPct: Math.round(safe.spi * 2),
    lifespanBonus: Math.round(safe.con * 3),
    tribulationResist: Math.round(safe.con * 1),
    critChancePct: Math.min(60, Math.round(safe.agi * 1.5)),
    riftSpeedBonusPct: Math.min(50, Math.round(safe.agi * 1.5)),
    breakthroughBonus: Number(Math.min(0.25, safe.wil * 0.005).toFixed(3)),
    alchemyBonusPct: Math.round(safe.wil * 1.5)
  };
}

export const LITRPG_CLASSES: LitRpgClassDef[] = [
  {
    id: 'spellblade',
    tierNames: ['Spellblade Initiate', 'Astral Spellblade', 'Sovereign Blade'],
    shortTag: 'DPS / Rift',
    accentClass: 'border-cinnabar-500/50 bg-cinnabar-100/50',
    description: 'High-tempo duelist focused on massive Combat Power, Critical Strikes, and swift Rift clears.',
    basePowerPct: 18,
    baseQiPct: 4,
    baseCritPct: 10,
    baseRiftSpeedPct: 15,
    baseRiftLootPct: 0,
    baseAlchemyPct: 0,
    baseStonePct: 0,
    baseDiscipleTributePct: 0,
    baseDiscipleQiPct: 0,
    baseExtraDiscipleCap: 0,
    baseBtBonus: 0,
    baseTribResist: 0,
    baseLifespan: 0
  },
  {
    id: 'runemaster',
    tierNames: ['Runemaster Apprentice', 'Grand Runesmith', 'Mythic Artificer'],
    shortTag: 'Craft / Loot',
    accentClass: 'border-imperial-500/55 bg-imperial-100/50',
    description: 'Master crafter amplifying Alchemy quality, Stone income, and Mystic Rift loot hauls.',
    basePowerPct: 6,
    baseQiPct: 6,
    baseCritPct: 0,
    baseRiftSpeedPct: 0,
    baseRiftLootPct: 22,
    baseAlchemyPct: 24,
    baseStonePct: 18,
    baseDiscipleTributePct: 0,
    baseDiscipleQiPct: 0,
    baseExtraDiscipleCap: 0,
    baseBtBonus: 0,
    baseTribResist: 0,
    baseLifespan: 0
  },
  {
    id: 'archon',
    tierNames: ['Guild Tactician', 'Order Commander', 'Sovereign Archon'],
    shortTag: 'RTS / Army',
    accentClass: 'border-jade-500/50 bg-jade-100/50',
    description: 'Strategic leader empowering Disciple Tribute, apprentice growth, and roster capacity.',
    basePowerPct: 8,
    baseQiPct: 6,
    baseCritPct: 0,
    baseRiftSpeedPct: 0,
    baseRiftLootPct: 0,
    baseAlchemyPct: 0,
    baseStonePct: 8,
    baseDiscipleTributePct: 22,
    baseDiscipleQiPct: 24,
    baseExtraDiscipleCap: 1,
    baseBtBonus: 0,
    baseTribResist: 0,
    baseLifespan: 0
  },
  {
    id: 'warden',
    tierNames: ['Aegis Initiate', 'Storm Warden', 'Immortal Bastion'],
    shortTag: 'Breakthrough',
    accentClass: 'border-indigo-500/50 bg-indigo-50/75',
    description: 'Resilient sentinel built to survive lightning judgments, gain Essence fast, and outlast age.',
    basePowerPct: 8,
    baseQiPct: 14,
    baseCritPct: 0,
    baseRiftSpeedPct: 0,
    baseRiftLootPct: 0,
    baseAlchemyPct: 0,
    baseStonePct: 0,
    baseDiscipleTributePct: 0,
    baseDiscipleQiPct: 0,
    baseExtraDiscipleCap: 0,
    baseBtBonus: 0.06,
    baseTribResist: 12,
    baseLifespan: 30
  }
];

export const LITRPG_CLASS_MAP: Record<string, LitRpgClassDef> = Object.fromEntries(
  LITRPG_CLASSES.map((c) => [c.id, c])
);

export function evaluateClassStats(
  classId: LitRpgClassId | null,
  level: number
): ClassEvalStats {
  const def = classId ? LITRPG_CLASS_MAP[classId] : null;
  if (!def) {
    return {
      tier: 0,
      tierName: 'Unclassed',
      nextTierLevel: 2,
      powerBonusPct: 0,
      qiBonusPct: 0,
      critChancePct: 0,
      riftSpeedBonusPct: 0,
      riftLootBonusPct: 0,
      alchemyBonusPct: 0,
      stoneBonusPct: 0,
      discipleTributePct: 0,
      discipleQiPct: 0,
      extraDiscipleCap: 0,
      breakthroughBonus: 0,
      tribulationResist: 0,
      lifespanBonus: 0
    };
  }
  const tier: 1 | 2 | 3 = level >= 20 ? 3 : level >= 10 ? 2 : 1;
  const mult = tier === 3 ? 2.0 : tier === 2 ? 1.45 : 1.0;
  const nextTierLevel = tier === 1 ? 10 : tier === 2 ? 20 : null;

  return {
    tier,
    tierName: def.tierNames[tier - 1],
    nextTierLevel,
    powerBonusPct: Math.round(def.basePowerPct * mult),
    qiBonusPct: Math.round(def.baseQiPct * mult),
    critChancePct: Math.round(def.baseCritPct * mult),
    riftSpeedBonusPct: Math.round(def.baseRiftSpeedPct * mult),
    riftLootBonusPct: Math.round(def.baseRiftLootPct * mult),
    alchemyBonusPct: Math.round(def.baseAlchemyPct * mult),
    stoneBonusPct: Math.round(def.baseStonePct * mult),
    discipleTributePct: Math.round(def.baseDiscipleTributePct * mult),
    discipleQiPct: Math.round(def.baseDiscipleQiPct * mult),
    extraDiscipleCap: def.baseExtraDiscipleCap > 0 ? (tier === 3 ? 2 : 1) : 0,
    breakthroughBonus: Number((def.baseBtBonus * mult).toFixed(3)),
    tribulationResist: Math.round(def.baseTribResist * mult),
    lifespanBonus: Math.round(def.baseLifespan * mult)
  };
}

export const LITRPG_TITLES: LitRpgTitleDef[] = [
  {
    id: 'title_awakened',
    name: '[Awakened]',
    conditionText: 'Reach System Level 2',
    bonusText: '+5% XP • +4% Essence/s',
    powerBonusPct: 0,
    qiBonusPct: 4,
    btBonus: 0,
    stoneBonusPct: 0,
    xpBonusPct: 5
  },
  {
    id: 'title_first_blood',
    name: '[Arena Challenger]',
    conditionText: 'Win 1 Order Trial',
    bonusText: '+6% Combat Power',
    powerBonusPct: 6,
    qiBonusPct: 0,
    btBonus: 0,
    stoneBonusPct: 0,
    xpBonusPct: 0
  },
  {
    id: 'title_rift_delver',
    name: '[Rift Delver]',
    conditionText: 'Clear 1 Mystic Rift expedition',
    bonusText: '+8% Stones • +6% XP',
    powerBonusPct: 0,
    qiBonusPct: 0,
    btBonus: 0,
    stoneBonusPct: 8,
    xpBonusPct: 6
  },
  {
    id: 'title_meridian_master',
    name: '[Channel Weaver]',
    conditionText: 'Unlock 8 total Astral Channel levels',
    bonusText: '+8% Essence/s • +5% Power',
    powerBonusPct: 5,
    qiBonusPct: 8,
    btBonus: 0,
    stoneBonusPct: 0,
    xpBonusPct: 0
  },
  {
    id: 'title_storm_defier',
    name: '[Storm Defier]',
    conditionText: 'Complete 3 realm breakthroughs',
    bonusText: '+3% Breakthrough • +5% Power',
    powerBonusPct: 5,
    qiBonusPct: 0,
    btBonus: 0.03,
    stoneBonusPct: 0,
    xpBonusPct: 0
  },
  {
    id: 'title_alchemist',
    name: '[Cauldron Adept]',
    conditionText: 'Brew 3 elixirs in Cauldron Alchemy',
    bonusText: '+6% Stones • +5% Essence/s',
    powerBonusPct: 0,
    qiBonusPct: 5,
    btBonus: 0,
    stoneBonusPct: 6,
    xpBonusPct: 0
  },
  {
    id: 'title_commander',
    name: '[Peak Commander]',
    conditionText: 'Lead 3 or more total disciples',
    bonusText: '+10% Combat Power • +6% XP',
    powerBonusPct: 10,
    qiBonusPct: 0,
    btBonus: 0,
    stoneBonusPct: 0,
    xpBonusPct: 6
  },
  {
    id: 'title_sovereign',
    name: '[Ascended Sovereign]',
    conditionText: 'Reach Foundation I (B-Rank) or Level 10',
    bonusText: '+12% Power • +10% Essence/s • +4% BT',
    powerBonusPct: 12,
    qiBonusPct: 10,
    btBonus: 0.04,
    stoneBonusPct: 0,
    xpBonusPct: 8
  }
];

export const LITRPG_TITLE_MAP: Record<string, LitRpgTitleDef> = Object.fromEntries(
  LITRPG_TITLES.map((t) => [t.id, t])
);

export function checkNewTitles(state: GameState): LitRpgTitleDef[] {
  const owned = new Set(state.unlockedTitleIds || []);
  const totalChannelLv = Object.values(state.meridianLevels || {}).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );
  const eligible: Record<string, boolean> = {
    title_awakened: state.level >= 2,
    title_first_blood: (state.totalTrialsWon || 0) >= 1 || state.clearedTrialIds.length >= 1,
    title_rift_delver: (state.completedExpeditions || 0) >= 1,
    title_meridian_master: totalChannelLv >= 8,
    title_storm_defier: (state.totalBreakthroughs || 0) >= 3 || state.highestRealmIndex >= 3,
    title_alchemist: (state.totalPillsBrewed || 0) >= 3,
    title_commander: state.disciples.length >= 3,
    title_sovereign: state.highestRealmIndex >= 5 || state.level >= 10
  };

  return LITRPG_TITLES.filter((t) => !owned.has(t.id) && eligible[t.id]);
}

export function evaluateTitleBonuses(unlockedTitleIds: string[]): TitleBonuses {
  let powerBonusPct = 0;
  let qiBonusPct = 0;
  let breakthroughBonus = 0;
  let stoneBonusPct = 0;
  let xpBonusPct = 0;

  for (const id of new Set(unlockedTitleIds || [])) {
    const t = LITRPG_TITLE_MAP[id];
    if (!t) continue;
    powerBonusPct += t.powerBonusPct;
    qiBonusPct += t.qiBonusPct;
    breakthroughBonus += t.btBonus;
    stoneBonusPct += t.stoneBonusPct;
    xpBonusPct += t.xpBonusPct;
  }

  return {
    powerBonusPct,
    qiBonusPct,
    breakthroughBonus: Number(breakthroughBonus.toFixed(3)),
    stoneBonusPct,
    xpBonusPct
  };
}
