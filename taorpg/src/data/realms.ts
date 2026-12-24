import { ElementMeta, ElementType, RealmStage, SectRank, SectRankId } from '../types/game';

export const ELEMENT_LIST: ElementType[] = ['wood', 'fire', 'earth', 'water', 'metal'];

export const ELEMENTS: Record<ElementType, ElementMeta> = {
  wood: {
    id: 'wood',
    label: 'Wood',
    cn: 'WD',
    bgClass: 'bg-emerald-100',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-400',
    strokeHex: '#15803d',
    glowHex: 'rgba(21, 128, 61, 0.45)',
    generates: 'fire',
    overcomes: 'earth',
    cycleName: 'Blazing Growth'
  },
  fire: {
    id: 'fire',
    label: 'Fire',
    cn: 'FR',
    bgClass: 'bg-orange-100',
    textClass: 'text-orange-800',
    borderClass: 'border-orange-400',
    strokeHex: '#c2410c',
    glowHex: 'rgba(194, 65, 12, 0.45)',
    generates: 'earth',
    overcomes: 'metal',
    cycleName: 'Forged Furnace'
  },
  earth: {
    id: 'earth',
    label: 'Earth',
    cn: 'ER',
    bgClass: 'bg-amber-100',
    textClass: 'text-amber-900',
    borderClass: 'border-amber-500',
    strokeHex: '#b45309',
    glowHex: 'rgba(180, 83, 9, 0.45)',
    generates: 'metal',
    overcomes: 'water',
    cycleName: 'Mountain Vein'
  },
  water: {
    id: 'water',
    label: 'Water',
    cn: 'WT',
    bgClass: 'bg-cyan-100',
    textClass: 'text-cyan-800',
    borderClass: 'border-cyan-500',
    strokeHex: '#0e7490',
    glowHex: 'rgba(14, 116, 144, 0.45)',
    generates: 'wood',
    overcomes: 'fire',
    cycleName: 'Nourishing Cycle'
  },
  metal: {
    id: 'metal',
    label: 'Metal',
    cn: 'MT',
    bgClass: 'bg-slate-200',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-400',
    strokeHex: '#475569',
    glowHex: 'rgba(100, 116, 139, 0.45)',
    generates: 'water',
    overcomes: 'wood',
    cycleName: 'Celestial Dew'
  }
};

export const REALMS: RealmStage[] = [
  {
    index: 0,
    id: 'qi_cond_early',
    name: 'Qi Condensing - Early',
    cnName: 'F-Rank • Stage I',
    shortTag: 'Qi Cond. I',
    major: 'Qi Condensing',
    subStage: 'Early',
    qiRequired: 80,
    baseSuccessChance: 0.92,
    powerBase: 100,
    lifespanGrant: 85,
    spiritStoneGain: 15,
    auraHex: '#64748b',
    robeAccentHex: '#4b6358'
  },
  {
    index: 1,
    id: 'qi_cond_mid',
    name: 'Qi Condensing - Mid',
    cnName: 'E-Rank • Stage I',
    shortTag: 'Qi Cond. II',
    major: 'Qi Condensing',
    subStage: 'Mid',
    qiRequired: 180,
    baseSuccessChance: 0.86,
    powerBase: 180,
    lifespanGrant: 95,
    spiritStoneGain: 25,
    auraHex: '#4f7a68',
    robeAccentHex: '#2f6b56'
  },
  {
    index: 2,
    id: 'qi_cond_late',
    name: 'Qi Condensing - Late',
    cnName: 'E-Rank • Stage II',
    shortTag: 'Qi Cond. III',
    major: 'Qi Condensing',
    subStage: 'Late',
    qiRequired: 360,
    baseSuccessChance: 0.78,
    powerBase: 290,
    lifespanGrant: 110,
    spiritStoneGain: 40,
    auraHex: '#1f7a5c',
    robeAccentHex: '#1e6e52'
  },
  {
    index: 3,
    id: 'qi_ref_early',
    name: 'Qi Refining - Early',
    cnName: 'D-Rank • Stage I',
    shortTag: 'Qi Ref. I',
    major: 'Qi Refining',
    subStage: 'Early',
    qiRequired: 720,
    baseSuccessChance: 0.70,
    powerBase: 460,
    lifespanGrant: 135,
    spiritStoneGain: 65,
    auraHex: '#0e7490',
    robeAccentHex: '#155e75'
  },
  {
    index: 4,
    id: 'qi_ref_late',
    name: 'Late Qi Refining',
    cnName: 'C-Rank • Peak',
    shortTag: 'Qi Ref. Late',
    major: 'Qi Refining',
    subStage: 'Late',
    qiRequired: 1350,
    baseSuccessChance: 0.62,
    powerBase: 720,
    lifespanGrant: 165,
    spiritStoneGain: 100,
    auraHex: '#0284c7',
    robeAccentHex: '#1d4ed8'
  },
  {
    index: 5,
    id: 'foundation_early',
    name: 'Foundation Establishment - Early',
    cnName: 'B-Rank • Stage I',
    shortTag: 'Foundation I',
    major: 'Foundation Establishment',
    subStage: 'Early',
    qiRequired: 2500,
    baseSuccessChance: 0.56,
    powerBase: 1180,
    lifespanGrant: 240,
    spiritStoneGain: 160,
    auraHex: '#059669',
    robeAccentHex: '#0f766e'
  },
  {
    index: 6,
    id: 'foundation_peak',
    name: 'Foundation Establishment - Peak',
    cnName: 'B-Rank • Peak',
    shortTag: 'Foundation Peak',
    major: 'Foundation Establishment',
    subStage: 'Peak',
    qiRequired: 9600,
    baseSuccessChance: 0.48,
    powerBase: 1900,
    lifespanGrant: 310,
    spiritStoneGain: 250,
    auraHex: '#7c3aed',
    robeAccentHex: '#5b21b6'
  },
  {
    index: 7,
    id: 'golden_core_early',
    name: 'Golden Core',
    cnName: 'A-Rank • Stage I',
    shortTag: 'Golden Core',
    major: 'Golden Core',
    subStage: 'Early',
    qiRequired: 22000,
    baseSuccessChance: 0.44,
    powerBase: 3200,
    lifespanGrant: 480,
    spiritStoneGain: 420,
    auraHex: '#b8862d',
    robeAccentHex: '#92400e'
  },
  {
    index: 8,
    id: 'golden_core_peak',
    name: 'Golden Core - Peak',
    cnName: 'A-Rank • Peak',
    shortTag: 'Core Peak',
    major: 'Golden Core',
    subStage: 'Peak',
    qiRequired: 48000,
    baseSuccessChance: 0.38,
    powerBase: 5100,
    lifespanGrant: 620,
    spiritStoneGain: 680,
    auraHex: '#d97706',
    robeAccentHex: '#a16207'
  },
  {
    index: 9,
    id: 'nascent_soul_early',
    name: 'Nascent Soul',
    cnName: 'S-Rank • Stage I',
    shortTag: 'Nascent Soul',
    major: 'Nascent Soul',
    subStage: 'Early',
    qiRequired: 105000,
    baseSuccessChance: 0.34,
    powerBase: 8800,
    lifespanGrant: 950,
    spiritStoneGain: 1200,
    auraHex: '#7e3af2',
    robeAccentHex: '#4c1d95'
  },
  {
    index: 10,
    id: 'nascent_soul_peak',
    name: 'Nascent Soul - Peak',
    cnName: 'S-Rank • Peak',
    shortTag: 'Soul Peak',
    major: 'Nascent Soul',
    subStage: 'Peak',
    qiRequired: 225000,
    baseSuccessChance: 0.28,
    powerBase: 14800,
    lifespanGrant: 1400,
    spiritStoneGain: 2100,
    auraHex: '#b53a2d',
    robeAccentHex: '#7f1d1d'
  },
  {
    index: 11,
    id: 'immortal_ascension',
    name: 'Immortal Ascension',
    cnName: 'SS-Rank • Ascendant',
    shortTag: 'Immortal',
    major: 'Immortal Ascension',
    subStage: 'Ascended',
    qiRequired: 480000,
    baseSuccessChance: 0.25,
    powerBase: 28000,
    lifespanGrant: 9999,
    spiritStoneGain: 5000,
    auraHex: '#d6a442',
    robeAccentHex: '#b8862d'
  },
  {
    index: 12,
    id: 'void_shattering',
    name: 'Void Shattering',
    cnName: 'SS-Rank • Transcendent',
    shortTag: 'Void Shatter',
    major: 'Void Shattering',
    subStage: 'Transcendent',
    qiRequired: 1100000,
    baseSuccessChance: 0.22,
    powerBase: 52000,
    lifespanGrant: 14000,
    spiritStoneGain: 9000,
    auraHex: '#6366f1',
    robeAccentHex: '#3730a3'
  },
  {
    index: 13,
    id: 'mahayana_dao',
    name: 'Mahayana Dao Lord',
    cnName: 'SSS-Rank • Sovereign',
    shortTag: 'Mahayana',
    major: 'Mahayana',
    subStage: 'Dao Lord',
    qiRequired: 2500000,
    baseSuccessChance: 0.19,
    powerBase: 96000,
    lifespanGrant: 20000,
    spiritStoneGain: 16000,
    auraHex: '#be123c',
    robeAccentHex: '#881337'
  },
  {
    index: 14,
    id: 'true_immortal',
    name: 'True Immortal',
    cnName: 'SSS-Rank • Exalted',
    shortTag: 'True Imm.',
    major: 'True Immortal',
    subStage: 'Exalted',
    qiRequired: 5600000,
    baseSuccessChance: 0.16,
    powerBase: 180000,
    lifespanGrant: 50000,
    spiritStoneGain: 30000,
    auraHex: '#eab308',
    robeAccentHex: '#854d0e'
  },
  {
    index: 15,
    id: 'celestial_sovereign',
    name: 'Celestial Sovereign',
    cnName: 'Mythic • Apex',
    shortTag: 'Sovereign',
    major: 'Celestial Sovereign',
    subStage: 'Apex',
    qiRequired: 12000000,
    baseSuccessChance: 0.14,
    powerBase: 350000,
    lifespanGrant: 99999,
    spiritStoneGain: 60000,
    auraHex: '#f59e0b',
    robeAccentHex: '#78350f'
  }
];

export const SECT_RANKS: Record<SectRankId, SectRank> = {
  outer: {
    id: 'outer',
    name: 'Outer Sect',
    order: 0,
    qiBonusPct: 0,
    stonePerMin: 12,
    badgeNote: 'Basic bamboo courtyard & monthly low-grade pills'
  },
  inner: {
    id: 'inner',
    name: 'Inner Sect',
    order: 1,
    qiBonusPct: 20,
    stonePerMin: 26,
    badgeNote: 'Mist-peak spirit cave & scripture hall access'
  },
  core: {
    id: 'core',
    name: 'Core Disciple',
    order: 2,
    qiBonusPct: 48,
    stonePerMin: 55,
    badgeNote: 'Direct elder mentorship & spirit spring veins'
  },
  top: {
    id: 'top',
    name: 'Top Disciple',
    order: 3,
    qiBonusPct: 85,
    stonePerMin: 110,
    badgeNote: 'Sect heir candidate & vault artifact stipend'
  },
  elder: {
    id: 'elder',
    name: 'Elder',
    order: 4,
    qiBonusPct: 140,
    stonePerMin: 210,
    badgeNote: 'Peak master authority & ancestral shrine blessings'
  },
  patriarch: {
    id: 'patriarch',
    name: 'Sect Patriarch',
    order: 5,
    qiBonusPct: 210,
    stonePerMin: 380,
    badgeNote: 'Supreme sect sovereign commanding ancestral arrays and nine peaks'
  }
};

export const FOUNDATION_REALM_INDEX = 5;

export function getRealmByIndex(index: number): RealmStage {
  const clamped = Math.max(0, Math.min(REALMS.length - 1, Math.floor(index)));
  return REALMS[clamped];
}

export function getWuXingRelation(
  from: ElementType,
  to: ElementType
): { label: string; bonusPct: number; isPureEcho: boolean } | null {
  if (from === to) {
    return { label: `Pure ${ELEMENTS[from].label} Echo`, bonusPct: 14, isPureEcho: true };
  }
  if (ELEMENTS[from].generates === to) {
    return { label: ELEMENTS[from].cycleName, bonusPct: 18, isPureEcho: false };
  }
  return null;
}

export function doesElementOvercome(attacker: ElementType, defender: ElementType): boolean {
  return ELEMENTS[attacker].overcomes === defender;
}

export function getPowerTierTitle(power: number): string {
  if (power >= 1_000_000_000_000) return 'Infinite Horizon Immortal';
  if (power >= 100_000_000_000) return 'Primordial Dao Ancestor';
  if (power >= 1_000_000_000) return 'World-Ender Sage';
  if (power >= 50_000_000) return 'Cosmic Sovereign';
  if (power >= 1_000_000) return 'Astral Emperor';
  if (power >= 400_000) return 'Celestial Ancestor';
  if (power >= 150_000) return 'Immortal Patriarch';
  if (power >= 65_000) return 'Void Emperor';
  if (power >= 25_000) return 'Nascent Monarch';
  if (power >= 10_000) return 'Golden Overlord';
  if (power >= 4_000) return 'Peak Sovereign';
  if (power >= 1_500) return 'Outer Champion';
  if (power >= 500) return 'Meridian Adept';
  return 'Mortal Spark';
}
