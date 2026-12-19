import { CultivationMethod, MethodRarity } from '../types/game';

export const METHOD_RARITY_STYLES: Record<
  MethodRarity,
  { label: string; pillClass: string; borderClass: string }
> = {
  mortal: {
    label: 'Mortal',
    pillClass: 'bg-slate-200 text-slate-700 border-slate-400',
    borderClass: 'border-ink-700/20'
  },
  spirit: {
    label: 'Spirit',
    pillClass: 'bg-emerald-100 text-emerald-800 border-emerald-400',
    borderClass: 'border-jade-500/45'
  },
  earth: {
    label: 'Earth',
    pillClass: 'bg-amber-100 text-amber-900 border-amber-500',
    borderClass: 'border-imperial-500/55'
  },
  heaven: {
    label: 'Heaven',
    pillClass: 'bg-purple-100 text-purple-900 border-purple-400',
    borderClass: 'border-mythic-500/60'
  },
  immortal: {
    label: 'Immortal',
    pillClass: 'bg-gradient-to-r from-amber-200 to-yellow-100 text-amber-950 border-amber-500',
    borderClass: 'border-imperial-400'
  }
};

export const CULTIVATION_METHODS: CultivationMethod[] = [
  {
    id: 'azure_breath',
    name: 'Azure Breath Manual',
    cnTitle: 'Initiate Breathing Tome',
    rarity: 'mortal',
    unlockCost: 0,
    minRealmIndex: 0,
    baseQiPct: 12,
    qiPerLevelPct: 6,
    basePowerPct: 8,
    powerPerLevelPct: 4,
    baseBreakthrough: 0.02,
    breakthroughPerLevel: 0.005,
    discipleQiPct: 10,
    discipleTributeBonusPct: 5,
    maxLevel: 10,
    description: 'Foundational sect breathing scripture that steadies Qi intake and guides new initiates.'
  },
  {
    id: 'verdant_wood_sutra',
    name: 'Verdant Wood Sutra',
    cnTitle: 'Verdant Conduit Codex',
    rarity: 'spirit',
    element: 'wood',
    unlockCost: 90,
    minRealmIndex: 1,
    baseQiPct: 28,
    qiPerLevelPct: 9,
    basePowerPct: 18,
    powerPerLevelPct: 6,
    baseBreakthrough: 0.04,
    breakthroughPerLevel: 0.007,
    discipleQiPct: 22,
    discipleTributeBonusPct: 12,
    maxLevel: 10,
    description: 'Channels living pine Qi across your meridians, hastening disciple growth and recovery.'
  },
  {
    id: 'crimson_furnace',
    name: 'Crimson Furnace Art',
    cnTitle: 'Ember Core Grimoire',
    rarity: 'spirit',
    element: 'fire',
    unlockCost: 140,
    minRealmIndex: 2,
    baseQiPct: 24,
    qiPerLevelPct: 8,
    basePowerPct: 32,
    powerPerLevelPct: 9,
    baseBreakthrough: 0.03,
    breakthroughPerLevel: 0.007,
    discipleQiPct: 15,
    discipleTributeBonusPct: 16,
    maxLevel: 10,
    description: 'Forges Qi inside a blazing inner cauldron for fierce Combat Power and explosive strikes.'
  },
  {
    id: 'tidal_moon',
    name: 'Tidal Moon Scripture',
    cnTitle: 'Lunar Tide Manual',
    rarity: 'earth',
    element: 'water',
    unlockCost: 340,
    minRealmIndex: 3,
    baseQiPct: 45,
    qiPerLevelPct: 12,
    basePowerPct: 30,
    powerPerLevelPct: 8,
    baseBreakthrough: 0.06,
    breakthroughPerLevel: 0.01,
    discipleQiPct: 28,
    discipleTributeBonusPct: 22,
    maxLevel: 10,
    description: 'Pulls spiritual tides cleanly into the dantian while boosting breakthrough stability.'
  },
  {
    id: 'seven_star_sword',
    name: 'Seven-Star Sword Intent',
    cnTitle: 'Astral Blade Doctrine',
    rarity: 'earth',
    element: 'metal',
    unlockCost: 620,
    minRealmIndex: 4,
    baseQiPct: 36,
    qiPerLevelPct: 10,
    basePowerPct: 56,
    powerPerLevelPct: 13,
    baseBreakthrough: 0.05,
    breakthroughPerLevel: 0.009,
    discipleQiPct: 20,
    discipleTributeBonusPct: 25,
    maxLevel: 10,
    description: 'Refines Qi into astral blades, dramatically multiplying master and raid-squad power.'
  },
  {
    id: 'nine_peaks_array',
    name: 'Nine-Peaks Sect Array',
    cnTitle: 'Nine-Spire Command Array',
    rarity: 'heaven',
    element: 'earth',
    unlockCost: 1450,
    minRealmIndex: 5,
    baseQiPct: 58,
    qiPerLevelPct: 14,
    basePowerPct: 68,
    powerPerLevelPct: 14,
    baseBreakthrough: 0.07,
    breakthroughPerLevel: 0.011,
    discipleQiPct: 48,
    discipleTributeBonusPct: 42,
    maxLevel: 10,
    description: 'Grand RTS formation script: links every disciple and grand-disciple directly into your peak.'
  },
  {
    id: 'yinyang_primordial',
    name: 'Primordial Yin-Yang Seal',
    cnTitle: 'Eclipse Sovereign Codex',
    rarity: 'heaven',
    unlockCost: 3400,
    minRealmIndex: 7,
    baseQiPct: 90,
    qiPerLevelPct: 18,
    basePowerPct: 98,
    powerPerLevelPct: 18,
    baseBreakthrough: 0.09,
    breakthroughPerLevel: 0.013,
    discipleQiPct: 60,
    discipleTributeBonusPct: 55,
    maxLevel: 10,
    description: 'Harmonizes opposing spirits into effortless cycles, amplifying both breakthroughs and lineage.'
  },
  {
    id: 'eternal_celestial_canon',
    name: 'Eternal Celestial Canon',
    cnTitle: 'Celestial Apex Canon',
    rarity: 'immortal',
    unlockCost: 9000,
    minRealmIndex: 10,
    baseQiPct: 150,
    qiPerLevelPct: 26,
    basePowerPct: 160,
    powerPerLevelPct: 28,
    baseBreakthrough: 0.12,
    breakthroughPerLevel: 0.015,
    discipleQiPct: 95,
    discipleTributeBonusPct: 80,
    maxLevel: 10,
    description: 'Forbidden sovereign canon that fuses every disciple across the mountain into a single Dao throne.'
  }
];

export const METHOD_MAP: Record<string, CultivationMethod> = Object.fromEntries(
  CULTIVATION_METHODS.map((m) => [m.id, m])
);

export function getMethodUpgradeCost(method: CultivationMethod, currentLevel: number): number {
  const base = Math.max(30, Math.round(method.unlockCost * 0.45));
  return Math.round(base * Math.pow(1.48, Math.max(0, currentLevel - 1)));
}

export function evaluateMethodStats(
  method: CultivationMethod,
  level: number,
  selfRoots: string[]
) {
  const clampedLv = Math.max(1, Math.min(method.maxLevel, level || 1));
  const extra = clampedLv - 1;
  const affinityActive = Boolean(method.element && selfRoots.includes(method.element));
  const affinityMult = affinityActive ? 1.2 : 1.0;

  return {
    level: clampedLv,
    affinityActive,
    qiBonusPct: Math.round((method.baseQiPct + method.qiPerLevelPct * extra) * affinityMult),
    powerBonusPct: Math.round((method.basePowerPct + method.powerPerLevelPct * extra) * affinityMult),
    breakthroughBonus: Number(
      ((method.baseBreakthrough + method.breakthroughPerLevel * extra) * (affinityActive ? 1.15 : 1)).toFixed(3)
    ),
    discipleQiPct: Math.round(method.discipleQiPct + extra * 5),
    discipleTributeBonusPct: Math.round(method.discipleTributeBonusPct + extra * 4)
  };
}
