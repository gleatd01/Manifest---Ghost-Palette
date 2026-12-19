import {
  ArtifactEvalStats,
  BeastEvalStats,
  BrewRecipeDef,
  DaoAlignmentInfo,
  DaoHeartState,
  ExpeditionReport,
  MeridianBonuses,
  MeridianDef,
  SecretRealmDef,
  SpiritArtifactDef,
  SpiritBeastDef,
  TribulationInfo
} from '../types/game';

export const MERIDIANS: MeridianDef[] = [
  {
    id: 'ren_mai',
    name: 'Conception Vessel',
    cnName: '任脉',
    shortLabel: '任',
    svgX: 90,
    svgY: 132,
    maxLevel: 5,
    stoneCostBase: 32,
    essenceCostBase: 1,
    statSummary: '+8% Qi/s & +4% Alchemy / Lv',
    lore: 'Sea of Yin vessels along the anterior centerline; nourishes the dantian sea and pill absorption.',
    qiPerLvPct: 8,
    powerPerLvPct: 0,
    clickPerLvPct: 4,
    tributePerLvPct: 0,
    btPerLv: 0,
    tribResistPerLv: 0,
    lifespanPerLv: 8,
    alchemyPerLvPct: 4
  },
  {
    id: 'du_mai',
    name: 'Governing Vessel',
    cnName: '督脉',
    shortLabel: '督',
    svgX: 90,
    svgY: 66,
    maxLevel: 5,
    stoneCostBase: 36,
    essenceCostBase: 1,
    statSummary: '+7% Power & +2% Trib Def / Lv',
    lore: 'Sea of Yang running up the spine to the crown gate; steels willpower under heavenly lightning.',
    qiPerLvPct: 2,
    powerPerLvPct: 7,
    clickPerLvPct: 3,
    tributePerLvPct: 0,
    btPerLv: 0.008,
    tribResistPerLv: 2,
    lifespanPerLv: 4,
    alchemyPerLvPct: 0
  },
  {
    id: 'chong_mai',
    name: 'Penetrating Vessel',
    cnName: '冲脉',
    shortLabel: '冲',
    svgX: 90,
    svgY: 100,
    maxLevel: 5,
    stoneCostBase: 40,
    essenceCostBase: 1,
    statSummary: '+12% Click Qi & +5% Power / Lv',
    lore: 'Sea of Blood surging through the core chest; amplifies every active breath cycle.',
    qiPerLvPct: 4,
    powerPerLvPct: 5,
    clickPerLvPct: 12,
    tributePerLvPct: 0,
    btPerLv: 0,
    tribResistPerLv: 0,
    lifespanPerLv: 0,
    alchemyPerLvPct: 0
  },
  {
    id: 'dai_mai',
    name: 'Belt Vessel',
    cnName: '带脉',
    shortLabel: '带',
    svgX: 90,
    svgY: 158,
    maxLevel: 5,
    stoneCostBase: 42,
    essenceCostBase: 1,
    statSummary: '+8% Disciple↑ & +1.5% BT / Lv',
    lore: 'Horizontal girdle binding all vertical rivers; harmonizes peak-wide disciple arrays.',
    qiPerLvPct: 0,
    powerPerLvPct: 3,
    clickPerLvPct: 0,
    tributePerLvPct: 8,
    btPerLv: 0.015,
    tribResistPerLv: 0,
    lifespanPerLv: 6,
    alchemyPerLvPct: 0
  },
  {
    id: 'yin_qiao',
    name: 'Yin Heel Vessel',
    cnName: '阴跷',
    shortLabel: '阴跷',
    svgX: 60,
    svgY: 184,
    maxLevel: 5,
    stoneCostBase: 48,
    essenceCostBase: 2,
    statSummary: '+14y Lifespan & +5% Qi/s / Lv',
    lore: 'Rooted at the quiet inner ankle; calms aging marrow and stabilizes prolonged seclusion.',
    qiPerLvPct: 5,
    powerPerLvPct: 0,
    clickPerLvPct: 0,
    tributePerLvPct: 0,
    btPerLv: 0.008,
    tribResistPerLv: 0,
    lifespanPerLv: 14,
    alchemyPerLvPct: 2
  },
  {
    id: 'yang_qiao',
    name: 'Yang Heel Vessel',
    cnName: '阳跷',
    shortLabel: '阳跷',
    svgX: 120,
    svgY: 184,
    maxLevel: 5,
    stoneCostBase: 48,
    essenceCostBase: 2,
    statSummary: '+6% Power & +6% Click Qi / Lv',
    lore: 'Swift outer-heel lightning current; sharpens sword steps and explosive burst strikes.',
    qiPerLvPct: 0,
    powerPerLvPct: 6,
    clickPerLvPct: 6,
    tributePerLvPct: 4,
    btPerLv: 0,
    tribResistPerLv: 1,
    lifespanPerLv: 0,
    alchemyPerLvPct: 0
  },
  {
    id: 'yin_wei',
    name: 'Yin Linking Vessel',
    cnName: '阴维',
    shortLabel: '阴维',
    svgX: 52,
    svgY: 112,
    maxLevel: 5,
    stoneCostBase: 56,
    essenceCostBase: 2,
    statSummary: '+2% BT & +6% Alchemy / Lv',
    lore: 'Threads together the inner Yin organs, purifying furnace flames and clearing pill toxins.',
    qiPerLvPct: 3,
    powerPerLvPct: 0,
    clickPerLvPct: 0,
    tributePerLvPct: 0,
    btPerLv: 0.02,
    tribResistPerLv: 1,
    lifespanPerLv: 6,
    alchemyPerLvPct: 6
  },
  {
    id: 'yang_wei',
    name: 'Yang Linking Vessel',
    cnName: '阳维',
    shortLabel: '阳维',
    svgX: 128,
    svgY: 112,
    maxLevel: 5,
    stoneCostBase: 56,
    essenceCostBase: 2,
    statSummary: '+3% Trib Def & +5% Power / Lv',
    lore: 'Girds the outer Yang shield, deflecting heavenly arcs and reinforcing sect formations.',
    qiPerLvPct: 0,
    powerPerLvPct: 5,
    clickPerLvPct: 0,
    tributePerLvPct: 5,
    btPerLv: 0.01,
    tribResistPerLv: 3,
    lifespanPerLv: 0,
    alchemyPerLvPct: 0
  }
];

export const MERIDIAN_MAP: Record<string, MeridianDef> = Object.fromEntries(
  MERIDIANS.map((m) => [m.id, m])
);

export function getMeridianUpgradeCost(meridian: MeridianDef, currentLevel: number): {
  stones: number;
  essence: number;
} {
  const lv = Math.max(0, currentLevel);
  return {
    stones: Math.round(meridian.stoneCostBase * Math.pow(1.68, lv)),
    essence: Math.max(1, meridian.essenceCostBase + Math.floor(lv * 1.35))
  };
}

export function evaluateMeridianBonuses(meridianLevels: Record<string, number>): MeridianBonuses {
  let totalLevels = 0;
  let maxTotalLevels = 0;
  let qiBonusPct = 0;
  let powerBonusPct = 0;
  let clickBonusPct = 0;
  let discipleTributePct = 0;
  let breakthroughBonus = 0;
  let tribulationResist = 0;
  let lifespanBonus = 0;
  let alchemyBonusPct = 0;

  for (const m of MERIDIANS) {
    maxTotalLevels += m.maxLevel;
    const lv = Math.max(0, Math.min(m.maxLevel, Number(meridianLevels[m.id]) || 0));
    totalLevels += lv;
    qiBonusPct += m.qiPerLvPct * lv;
    powerBonusPct += m.powerPerLvPct * lv;
    clickBonusPct += m.clickPerLvPct * lv;
    discipleTributePct += m.tributePerLvPct * lv;
    breakthroughBonus += m.btPerLv * lv;
    tribulationResist += m.tribResistPerLv * lv;
    lifespanBonus += m.lifespanPerLv * lv;
    alchemyBonusPct += m.alchemyPerLvPct * lv;
  }

  return {
    totalLevels,
    maxTotalLevels,
    qiBonusPct,
    powerBonusPct,
    clickBonusPct,
    discipleTributePct,
    breakthroughBonus: Number(breakthroughBonus.toFixed(3)),
    tribulationResist,
    lifespanBonus,
    alchemyBonusPct
  };
}

export const SPIRIT_ARTIFACTS: SpiritArtifactDef[] = [
  {
    id: 'bamboo_sword',
    name: 'Green Bamboo Flying Sword',
    cnName: '青竹飞剑',
    rarity: 'spirit',
    minRealmIndex: 0,
    forgeStoneCost: 55,
    forgeEssenceCost: 2,
    maxLevel: 8,
    basePowerPct: 16,
    powerPerLvPct: 6,
    baseQiPct: 6,
    qiPerLvPct: 2,
    baseBtBonus: 0.01,
    btPerLv: 0.004,
    baseTribResist: 2,
    tribResistPerLv: 1,
    baseDiscipleTributePct: 0,
    tributePerLvPct: 2,
    description: 'Carved from hundred-year spirit bamboo; cleaves through fog and outer-gate challengers.'
  },
  {
    id: 'crimson_gourd',
    name: 'Crimson Spirit Gourd',
    cnName: '赤炎葫芦',
    rarity: 'spirit',
    minRealmIndex: 1,
    forgeStoneCost: 95,
    forgeEssenceCost: 3,
    maxLevel: 8,
    basePowerPct: 12,
    powerPerLvPct: 5,
    baseQiPct: 18,
    qiPerLvPct: 5,
    baseBtBonus: 0.02,
    btPerLv: 0.005,
    baseTribResist: 2,
    tribResistPerLv: 1,
    baseDiscipleTributePct: 6,
    tributePerLvPct: 3,
    description: 'Gathers morning dew and ember essence, feeding both dantian growth and alchemy fires.'
  },
  {
    id: 'soul_bell',
    name: 'Soul-Calming Bronze Bell',
    cnName: '定魂铜钟',
    rarity: 'earth',
    minRealmIndex: 3,
    forgeStoneCost: 220,
    forgeEssenceCost: 5,
    maxLevel: 8,
    basePowerPct: 18,
    powerPerLvPct: 6,
    baseQiPct: 14,
    qiPerLvPct: 4,
    baseBtBonus: 0.05,
    btPerLv: 0.008,
    baseTribResist: 8,
    tribResistPerLv: 2,
    baseDiscipleTributePct: 5,
    tributePerLvPct: 2,
    description: 'Its resonant toll shatters heart-demon illusions and shields against falling thunder.'
  },
  {
    id: 'mountain_cauldron',
    name: 'Mountain-River Cauldron',
    cnName: '山河鼎',
    rarity: 'earth',
    minRealmIndex: 4,
    forgeStoneCost: 380,
    forgeEssenceCost: 7,
    maxLevel: 8,
    basePowerPct: 26,
    powerPerLvPct: 8,
    baseQiPct: 22,
    qiPerLvPct: 6,
    baseBtBonus: 0.04,
    btPerLv: 0.007,
    baseTribResist: 6,
    tribResistPerLv: 2,
    baseDiscipleTributePct: 14,
    tributePerLvPct: 4,
    description: 'Engraved with nine misty peaks; stabilizes furnace flames and anchors sect tribute arrays.'
  },
  {
    id: 'spirit_pagoda',
    name: 'Nine-Heavens Pagoda',
    cnName: '九天镇魂塔',
    rarity: 'heaven',
    minRealmIndex: 5,
    forgeStoneCost: 820,
    forgeEssenceCost: 11,
    maxLevel: 8,
    basePowerPct: 38,
    powerPerLvPct: 10,
    baseQiPct: 28,
    qiPerLvPct: 7,
    baseBtBonus: 0.06,
    btPerLv: 0.009,
    baseTribResist: 12,
    tribResistPerLv: 3,
    baseDiscipleTributePct: 18,
    tributePerLvPct: 5,
    description: 'Nine-tiered natal pagoda capable of absorbing entire waves of Golden Core lightning.'
  },
  {
    id: 'myriad_jade_slip',
    name: 'Myriad Laws Jade Slip',
    cnName: '万法玉简',
    rarity: 'heaven',
    minRealmIndex: 6,
    forgeStoneCost: 1350,
    forgeEssenceCost: 15,
    maxLevel: 8,
    basePowerPct: 32,
    powerPerLvPct: 9,
    baseQiPct: 48,
    qiPerLvPct: 10,
    baseBtBonus: 0.08,
    btPerLv: 0.01,
    baseTribResist: 8,
    tribResistPerLv: 2,
    baseDiscipleTributePct: 26,
    tributePerLvPct: 6,
    description: 'Inscribed with forgotten heavenly runes that accelerate every disciple under your banner.'
  },
  {
    id: 'void_halberd',
    name: 'Void-Severing Halberd',
    cnName: '破虚戟',
    rarity: 'immortal',
    minRealmIndex: 8,
    forgeStoneCost: 3200,
    forgeEssenceCost: 24,
    maxLevel: 8,
    basePowerPct: 72,
    powerPerLvPct: 16,
    baseQiPct: 36,
    qiPerLvPct: 8,
    baseBtBonus: 0.07,
    btPerLv: 0.01,
    baseTribResist: 14,
    tribResistPerLv: 3,
    baseDiscipleTributePct: 20,
    tributePerLvPct: 5,
    description: 'Forged from fallen star iron; tears cracks through heavenly tribulation clouds.'
  },
  {
    id: 'chaos_lotus',
    name: 'Chaos Green Lotus',
    cnName: '混沌青莲',
    rarity: 'immortal',
    minRealmIndex: 10,
    forgeStoneCost: 7500,
    forgeEssenceCost: 38,
    maxLevel: 8,
    basePowerPct: 88,
    powerPerLvPct: 18,
    baseQiPct: 78,
    qiPerLvPct: 15,
    baseBtBonus: 0.12,
    btPerLv: 0.013,
    baseTribResist: 22,
    tribResistPerLv: 4,
    baseDiscipleTributePct: 38,
    tributePerLvPct: 8,
    description: 'Primordial lotus treasure that cradles the Nascent Soul and defies immortal decay.'
  }
];

export const ARTIFACT_MAP: Record<string, SpiritArtifactDef> = Object.fromEntries(
  SPIRIT_ARTIFACTS.map((a) => [a.id, a])
);

export function getArtifactRefineCost(artifact: SpiritArtifactDef, currentLevel: number): {
  stones: number;
  essence: number;
} {
  const lv = Math.max(1, currentLevel);
  return {
    stones: Math.round(artifact.forgeStoneCost * 0.55 * Math.pow(1.55, lv - 1)),
    essence: Math.max(1, Math.round(artifact.forgeEssenceCost * 0.45 + (lv - 1) * 1.4))
  };
}

export function evaluateArtifactStats(
  artifact: SpiritArtifactDef | null,
  level: number
): ArtifactEvalStats {
  if (!artifact) {
    return {
      level: 0,
      powerBonusPct: 0,
      qiBonusPct: 0,
      breakthroughBonus: 0,
      tribulationResist: 0,
      discipleTributePct: 0
    };
  }
  const lv = Math.max(1, Math.min(artifact.maxLevel, level || 1));
  const extra = lv - 1;
  return {
    level: lv,
    powerBonusPct: artifact.basePowerPct + artifact.powerPerLvPct * extra,
    qiBonusPct: artifact.baseQiPct + artifact.qiPerLvPct * extra,
    breakthroughBonus: Number((artifact.baseBtBonus + artifact.btPerLv * extra).toFixed(3)),
    tribulationResist: artifact.baseTribResist + artifact.tribResistPerLv * extra,
    discipleTributePct: artifact.baseDiscipleTributePct + artifact.tributePerLvPct * extra
  };
}

const BEAST_STAGE_NAMES = ['Cub', 'Awakened', 'Spirit', 'Sovereign', 'Ancient'] as const;

export const SPIRIT_BEASTS: SpiritBeastDef[] = [
  {
    id: 'azure_crane',
    name: 'Azure Spirit Crane',
    cnName: '青灵鹤',
    rarity: 'spirit',
    element: 'wood',
    minRealmIndex: 0,
    tameStoneCost: 48,
    tameHerbCost: 4,
    maxStage: 5,
    basePowerPct: 8,
    powerPerStagePct: 4,
    baseQiPct: 14,
    qiPerStagePct: 6,
    baseHerbYieldPct: 18,
    herbYieldPerStagePct: 10,
    baseTribResist: 2,
    tribResistPerStage: 1,
    lifespanPerStage: 8,
    description: 'Gentle cloud-dwelling crane skilled at sniffing hidden herbs in misty ravines.'
  },
  {
    id: 'vermilion_fox',
    name: 'Vermilion Flame Fox',
    cnName: '赤焰灵狐',
    rarity: 'earth',
    element: 'fire',
    minRealmIndex: 2,
    tameStoneCost: 135,
    tameHerbCost: 9,
    maxStage: 5,
    basePowerPct: 18,
    powerPerStagePct: 7,
    baseQiPct: 16,
    qiPerStagePct: 7,
    baseHerbYieldPct: 12,
    herbYieldPerStagePct: 6,
    baseTribResist: 3,
    tribResistPerStage: 2,
    lifespanPerStage: 10,
    description: 'Clever ember-tailed companion whose foxfire illuminates traps in secret realms.'
  },
  {
    id: 'black_tortoise',
    name: 'Black Tortoise Hatchling',
    cnName: '玄武幼龟',
    rarity: 'earth',
    element: 'water',
    minRealmIndex: 4,
    tameStoneCost: 340,
    tameHerbCost: 15,
    maxStage: 5,
    basePowerPct: 16,
    powerPerStagePct: 6,
    baseQiPct: 18,
    qiPerStagePct: 6,
    baseHerbYieldPct: 10,
    herbYieldPerStagePct: 5,
    baseTribResist: 10,
    tribResistPerStage: 4,
    lifespanPerStage: 24,
    description: 'Ancient shell-bearing guardian that endures heavenly thunder beside its master.'
  },
  {
    id: 'jade_qilin',
    name: 'Auspicious Jade Qilin',
    cnName: '玉麟兽',
    rarity: 'heaven',
    element: 'earth',
    minRealmIndex: 6,
    tameStoneCost: 950,
    tameHerbCost: 26,
    maxStage: 5,
    basePowerPct: 32,
    powerPerStagePct: 11,
    baseQiPct: 34,
    qiPerStagePct: 10,
    baseHerbYieldPct: 26,
    herbYieldPerStagePct: 12,
    baseTribResist: 9,
    tribResistPerStage: 3,
    lifespanPerStage: 28,
    description: 'Blessed omen beast whose emerald hoofsteps multiply herbs and steady Dao hearts.'
  },
  {
    id: 'golden_dragon',
    name: 'Golden Flood-Dragon',
    cnName: '金蛟龙',
    rarity: 'immortal',
    element: 'metal',
    minRealmIndex: 8,
    tameStoneCost: 2800,
    tameHerbCost: 48,
    maxStage: 5,
    basePowerPct: 58,
    powerPerStagePct: 18,
    baseQiPct: 48,
    qiPerStagePct: 14,
    baseHerbYieldPct: 32,
    herbYieldPerStagePct: 14,
    baseTribResist: 16,
    tribResistPerStage: 5,
    lifespanPerStage: 45,
    description: 'Sovereign sky-serpent radiating imperial thunder across nine thousand li.'
  }
];

export const BEAST_MAP: Record<string, SpiritBeastDef> = Object.fromEntries(
  SPIRIT_BEASTS.map((b) => [b.id, b])
);

export function getBeastFeedCost(beast: SpiritBeastDef, currentStage: number): {
  stones: number;
  herbs: number;
} {
  const st = Math.max(1, currentStage);
  return {
    stones: Math.round(beast.tameStoneCost * 0.6 * Math.pow(1.65, st - 1)),
    herbs: Math.max(2, Math.round(beast.tameHerbCost * 0.65 * Math.pow(1.45, st - 1)))
  };
}

export function evaluateBeastStats(
  beast: SpiritBeastDef | null,
  stage: number
): BeastEvalStats {
  if (!beast) {
    return {
      stage: 0,
      stageName: 'None',
      powerBonusPct: 0,
      qiBonusPct: 0,
      herbYieldPct: 0,
      tribulationResist: 0,
      lifespanBonus: 0
    };
  }
  const st = Math.max(1, Math.min(beast.maxStage, stage || 1));
  const extra = st - 1;
  return {
    stage: st,
    stageName: BEAST_STAGE_NAMES[st - 1] || 'Spirit',
    powerBonusPct: beast.basePowerPct + beast.powerPerStagePct * extra,
    qiBonusPct: beast.baseQiPct + beast.qiPerStagePct * extra,
    herbYieldPct: beast.baseHerbYieldPct + beast.herbYieldPerStagePct * extra,
    tribulationResist: beast.baseTribResist + beast.tribResistPerStage * extra,
    lifespanBonus: beast.lifespanPerStage * st
  };
}

export const SECRET_REALMS: SecretRealmDef[] = [
  {
    id: 'misty_herb_valley',
    name: 'Misty Herb Valley',
    cnName: '雾灵药谷',
    minRealmIndex: 0,
    recommendedPower: 180,
    entryStoneCost: 10,
    durationSeconds: 30,
    herbRange: [3, 6],
    essenceRange: [1, 2],
    stoneRange: [18, 34],
    qiPctOfReq: 0.25,
    description: 'Dew-filled gorge guarded by harmless jade apes; ideal for gathering Alchemy Herbs.'
  },
  {
    id: 'sunken_sword_abyss',
    name: 'Sunken Sword Abyss',
    cnName: '沉剑深渊',
    minRealmIndex: 2,
    recommendedPower: 520,
    entryStoneCost: 28,
    durationSeconds: 45,
    herbRange: [4, 7],
    essenceRange: [2, 4],
    stoneRange: [42, 78],
    qiPctOfReq: 0.34,
    description: 'Chasm bristling with rusted immortal blades and ore veins of Refining Essence.'
  },
  {
    id: 'ancient_pill_ruins',
    name: 'Ancient Pill Ruins',
    cnName: '古丹废墟',
    minRealmIndex: 4,
    recommendedPower: 1500,
    entryStoneCost: 65,
    durationSeconds: 60,
    herbRange: [7, 13],
    essenceRange: [3, 6],
    stoneRange: [95, 165],
    qiPctOfReq: 0.42,
    description: 'Collapsed alchemy sect filled with spirit gardens and dormant furnace spirits.'
  },
  {
    id: 'thunderclap_peak',
    name: 'Thunderclap Peak',
    cnName: '落雷绝壁',
    minRealmIndex: 6,
    recommendedPower: 4200,
    entryStoneCost: 160,
    durationSeconds: 80,
    herbRange: [10, 18],
    essenceRange: [6, 10],
    stoneRange: [240, 420],
    qiPctOfReq: 0.5,
    description: 'Lightning-scarred cliff where tribulation steel and storm lotus naturally crystallize.'
  },
  {
    id: 'immortal_sovereign_tomb',
    name: 'Immortal Sovereign Tomb',
    cnName: '仙帝遗冢',
    minRealmIndex: 8,
    recommendedPower: 12000,
    entryStoneCost: 420,
    durationSeconds: 105,
    herbRange: [16, 28],
    essenceRange: [10, 18],
    stoneRange: [620, 1080],
    qiPctOfReq: 0.6,
    description: 'Subterranean jade palace sealed by ancient monarchs; yields supreme clan heirlooms.'
  }
];

export const SECRET_REALM_MAP: Record<string, SecretRealmDef> = Object.fromEntries(
  SECRET_REALMS.map((r) => [r.id, r])
);

const EXPEDITION_FLAVORS = [
  'Slipped past a sleeping mist-serpent and harvested moonlit stalks untouched.',
  'Followed a flickering sword-wisp into a hidden alcove stacked with spirit crates.',
  'Broke a weathered formation seal and gathered shimmering crystals from its core.',
  'Traded quiet bows with a wandering hermit and split the valley’s ripe lotus harvest.'
];

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (Math.max(min, max) - min + 1));
}

export function resolveSecretRealmExpedition(
  realm: SecretRealmDef,
  combatPower: number,
  realmQiRequired: number,
  herbBonusPct: number
): ExpeditionReport {
  const powerRatio = combatPower / Math.max(1, realm.recommendedPower);
  const rewardMult = powerRatio >= 1.25 ? 1.2 : powerRatio >= 0.85 ? 1.0 : 0.72;
  const herbMult = 1 + Math.max(0, herbBonusPct) / 100;

  const herbsGained = Math.max(
    1,
    Math.round(randInt(realm.herbRange[0], realm.herbRange[1]) * rewardMult * herbMult)
  );
  const essenceGained = Math.max(
    1,
    Math.round(randInt(realm.essenceRange[0], realm.essenceRange[1]) * rewardMult)
  );
  const stonesGained = Math.max(
    5,
    Math.round(randInt(realm.stoneRange[0], realm.stoneRange[1]) * rewardMult)
  );
  const qiGained = Math.max(15, Math.round(realmQiRequired * realm.qiPctOfReq * rewardMult));
  const daoHeartDelta = powerRatio >= 0.85 ? 3 : -2;
  const flavorLog =
    powerRatio >= 0.85
      ? EXPEDITION_FLAVORS[Math.floor(Math.random() * EXPEDITION_FLAVORS.length)]
      : 'Narrowly escaped a guardian puppet in the mist, returning wounded but clutching loot.';

  return {
    secretRealmId: realm.id,
    secretRealmName: realm.name,
    secretRealmCnName: realm.cnName,
    herbsGained,
    essenceGained,
    stonesGained,
    qiGained,
    daoHeartDelta,
    flavorLog,
    completedAt: Date.now()
  };
}

export const BREW_RECIPES: BrewRecipeDef[] = [
  {
    id: 'nine_turn_qi',
    name: 'Nine-Turn Qi Pill',
    cnName: '九转聚气丹',
    herbCost: 3,
    stoneCost: 8,
    kind: 'qi_pct',
    baseValue: 0.7,
    shortEffect: '+70% Realm Qi (scales w/ grade)',
    description: 'Slow-simmered medicinal essence that pours refined cloud Qi into your dantian.'
  },
  {
    id: 'ward_tribulation',
    name: 'Tribulation-Warding Elixir',
    cnName: '护劫灵丹',
    herbCost: 5,
    stoneCost: 16,
    kind: 'breakthrough_buff',
    baseValue: 0.16,
    shortEffect: '+16% BT Buff (scales w/ grade)',
    description: 'Coats the meridians in golden frost before defying a major Heavenly Tribulation.'
  },
  {
    id: 'clear_heart_dew',
    name: 'Clear-Heart Lotus Dew',
    cnName: '清心灵露',
    herbCost: 4,
    stoneCost: 12,
    kind: 'dao_heart',
    baseValue: 20,
    shortEffect: '+20 Dao Heart & +10y Span',
    description: 'Calms heart-demon whispers, sharpens perception, and polishes the mirror of Dao Heart.'
  },
  {
    id: 'marrow_wash_pill',
    name: 'Marrow-Washing Pill',
    cnName: '洗髓伐骨丹',
    herbCost: 7,
    stoneCost: 26,
    kind: 'marrow_wash',
    baseValue: 55,
    shortEffect: '+55 Perm Power & +22y Span',
    description: 'Purges mortal impurities from bone and marrow for lasting Cultivation Power & longevity.'
  }
];

export const BREW_RECIPE_MAP: Record<string, BrewRecipeDef> = Object.fromEntries(
  BREW_RECIPES.map((r) => [r.id, r])
);

export function rollPillGrade(
  alchemyBonusPct: number,
  daoHeart: number
): { grade: 'Mortal' | 'Spirit' | 'Earth' | 'Heaven-Patterned'; cnGrade: string; multiplier: number } {
  const bonus = Math.max(0, alchemyBonusPct) * 0.6 + (daoHeart >= 85 ? 16 : daoHeart >= 60 ? 8 : 0);
  const roll = Math.random() * 100 + bonus;
  if (roll >= 112) {
    return { grade: 'Heaven-Patterned', cnGrade: '丹纹', multiplier: 2.0 };
  }
  if (roll >= 86) {
    return { grade: 'Earth', cnGrade: '地品', multiplier: 1.5 };
  }
  if (roll >= 52) {
    return { grade: 'Spirit', cnGrade: '灵品', multiplier: 1.2 };
  }
  return { grade: 'Mortal', cnGrade: '凡品', multiplier: 1.0 };
}

export function getDaoAlignment(karma: number): DaoAlignmentInfo {
  if (karma >= 25) {
    return {
      id: 'righteous',
      name: 'Righteous Path',
      cnName: '正道',
      pillClass: 'bg-jade-100 text-jade-800 border-jade-500/45',
      qiBonusPct: 6,
      powerBonusPct: 0,
      stoneBonusPct: 0,
      discipleTributePct: 10,
      breakthroughBonus: 0.04,
      description: 'Favored by heaven & disciples: +4% BT, +10% Disciple Tribute, +6% Qi.'
    };
  }
  if (karma <= -25) {
    return {
      id: 'demonic',
      name: 'Demonic Path',
      cnName: '魔道',
      pillClass: 'bg-cinnabar-100 text-cinnabar-700 border-cinnabar-500/50',
      qiBonusPct: 6,
      powerBonusPct: 15,
      stoneBonusPct: 10,
      discipleTributePct: 0,
      breakthroughBonus: -0.03,
      description: 'Fierce & unrestrained: +15% Power, +10% Stones, +6% Qi, -3% BT (fiercer lightning).'
    };
  }
  return {
    id: 'unfettered',
    name: 'Unfettered Dao',
    cnName: '逍遥',
    pillClass: 'bg-imperial-100 text-imperial-700 border-imperial-500/45',
    qiBonusPct: 8,
    powerBonusPct: 5,
    stoneBonusPct: 8,
    discipleTributePct: 0,
    breakthroughBonus: 0.01,
    description: 'Walks freely between light and shadow: +8% Qi, +5% Power, +8% Stones, +1% BT.'
  };
}

export function getDaoHeartState(daoHeart: number): DaoHeartState {
  const value = Math.max(0, Math.min(100, Math.round(daoHeart)));
  if (value >= 85) {
    return {
      value,
      label: 'Clear Mirror',
      cnLabel: '道心通明',
      colorClass: 'text-jade-700',
      qiBonusPct: 12,
      breakthroughBonus: 0.06,
      alchemyBonusPct: 15
    };
  }
  if (value >= 60) {
    return {
      value,
      label: 'Steadfast',
      cnLabel: '道心稳固',
      colorClass: 'text-imperial-600',
      qiBonusPct: 6,
      breakthroughBonus: 0.03,
      alchemyBonusPct: 6
    };
  }
  if (value >= 35) {
    return {
      value,
      label: 'Restless',
      cnLabel: '心绪微澜',
      colorClass: 'text-amber-700',
      qiBonusPct: 0,
      breakthroughBonus: 0,
      alchemyBonusPct: 0
    };
  }
  return {
    value,
    label: 'Heart-Demon Whispers',
    cnLabel: '心魔暗生',
    colorClass: 'text-cinnabar-600',
    qiBonusPct: 0,
    breakthroughBonus: -0.04,
    alchemyBonusPct: 0
  };
}

export function getTribulationInfo(nextRealmIndex: number): TribulationInfo | null {
  if (nextRealmIndex === 3) {
    return {
      name: 'Minor Wind-Fire Tribulation',
      cnName: '风火小劫',
      strikes: 3,
      severity: 'minor',
      summary: 'Three gusts of cyan wind and earth-fire test whether your Qi can truly refine.'
    };
  }
  if (nextRealmIndex === 5) {
    return {
      name: 'Foundation Thunder Tribulation',
      cnName: '筑基雷劫',
      strikes: 3,
      severity: 'minor',
      summary: 'Dark clouds gather over your peak as three violet bolts strike your newly cast foundation.'
    };
  }
  if (nextRealmIndex === 7) {
    return {
      name: 'Three-Nine Golden Core Lightning',
      cnName: '三九金丹劫',
      strikes: 6,
      severity: 'major',
      summary: 'Six roaring arcs descend from heaven to temper your Golden Core into perfection.'
    };
  }
  if (nextRealmIndex === 9) {
    return {
      name: 'Six-Nine Nascent Soul Tribulation',
      cnName: '六九元婴劫',
      strikes: 6,
      severity: 'major',
      summary: 'Crimson-gold lightning shakes ten thousand li as your infant spirit emerges.'
    };
  }
  if (nextRealmIndex === 11) {
    return {
      name: 'Nine-Nine Immortal Ascension Tribulation',
      cnName: '九九飞升天劫',
      strikes: 9,
      severity: 'celestial',
      summary: 'The supreme celestial gate opens behind nine apocalyptic pillars of immortal thunder.'
    };
  }
  if (nextRealmIndex >= 12) {
    return {
      name: 'Celestial Dao Tribulation',
      cnName: '天道灭世劫',
      strikes: 9,
      severity: 'celestial',
      summary: 'Heavenly law itself challenges an ascendant Sovereign across nine void-shattering waves.'
    };
  }
  return null;
}

export function generateTribulationLogs(
  trib: TribulationInfo,
  won: boolean,
  artifactName?: string,
  resistPct = 0
): string[] {
  const logs: string[] = [
    `Dark clouds coil above the sect peak — ${trib.name} (${trib.cnName}) begins!`
  ];
  const waveCount = Math.min(trib.strikes, 4);
  for (let i = 1; i <= waveCount; i++) {
    const isFinal = i === waveCount;
    if (isFinal && !won) {
      logs.push(
        `Strike ${trib.strikes}/${trib.strikes}: Sky-rending bolt cracked your ward; you retreated intact to condense your foundation.`
      );
    } else if (i === 2 && artifactName) {
      logs.push(
        `Strike ${Math.round((trib.strikes * i) / waveCount)}/${trib.strikes}: ${artifactName} flared brightly, dispersing ${Math.min(
          85,
          20 + resistPct
        )}% of the lightning arc!`
      );
    } else if (isFinal && won) {
      logs.push(
        `Strike ${trib.strikes}/${trib.strikes}: You shattered the final celestial pillar — golden light floods your meridians!`
      );
    } else {
      logs.push(
        `Strike ${Math.round((trib.strikes * i) / waveCount)}/${trib.strikes}: Thunder roared through your veins, tempering bone and Qi.`
      );
    }
  }
  return logs;
}
