import { Disciple, DiscipleAssignment, ElementType, SpiritTerritory } from '../types/game';
import { ELEMENT_LIST, getRealmByIndex } from './realms';
import { generateAvatar, generateCultivatorName } from './names';
import { pickRandomPhysiqueByRarity } from './physiques';

export const DISCIPLE_ASSIGNMENTS: Record<
  DiscipleAssignment,
  {
    id: DiscipleAssignment;
    label: string;
    shortLabel: string;
    hint: string;
    summary: string;
    bestFor: string;
    selfQiMult: number;
    tributePowerRatio: number;
    tributeQiRatio: number;
    stoneYieldMult: number;
  }
> = {
  cultivate: {
    id: 'cultivate',
    label: 'Cultivate',
    shortLabel: 'Cultivate',
    hint: 'Fastest personal growth (1.8× Qi) • feeds 25% Power & 15% Qi upward',
    summary: '1.8× personal Qi speed • feeds 25% Power ↑ & 15% Qi ↑',
    bestFor: 'Leveling disciples to Qi Refining I to unlock Grand-Disciples',
    selfQiMult: 1.8,
    tributePowerRatio: 0.25,
    tributeQiRatio: 0.15,
    stoneYieldMult: 0
  },
  tribute: {
    id: 'tribute',
    label: 'Tribute',
    shortLabel: 'Tribute',
    hint: 'Max upward feed to Master (55% Power & 50% Qi channel + Breakthrough aid)',
    summary: 'Feeds 55% Power ↑, 50% Qi ↑ & +2.5% Breakthrough aid to Master',
    bestFor: 'Max Combat Power before Sect Trials or Breakthroughs',
    selfQiMult: 0.85,
    tributePowerRatio: 0.55,
    tributeQiRatio: 0.50,
    stoneYieldMult: 0
  },
  mine: {
    id: 'mine',
    label: 'Mine Stones',
    shortLabel: 'Mine',
    hint: 'Harvests Spirit Stones every second • feeds 25% Power & 10% Qi upward',
    summary: 'Mines passive Spirit Stones every second • feeds 25% Power ↑',
    bestFor: 'Funding Cultivation Methods, Alchemy Pills & Recruiting',
    selfQiMult: 0.75,
    tributePowerRatio: 0.25,
    tributeQiRatio: 0.10,
    stoneYieldMult: 1.0
  },
  raid: {
    id: 'raid',
    label: 'Raid Peak',
    shortLabel: 'Raid',
    hint: 'Sieges selected RTS Spirit Territory + minor Stones • feeds 25% Power upward',
    summary: 'Sieges selected RTS Peak + minor Stones • feeds 25% Power ↑',
    bestFor: 'Conquering permanent sect-wide Power, Qi & Stone peaks',
    selfQiMult: 1.05,
    tributePowerRatio: 0.25,
    tributeQiRatio: 0.12,
    stoneYieldMult: 0.2
  }
};

const DISCIPLE_TITLES_T1 = [
  'Sword Initiate',
  'Bamboo Warden',
  'Herb Steward',
  'Peak Attendant',
  'Lantern Bearer',
  'Pill Apprentice',
  'Cloud Runner'
];

const DISCIPLE_TITLES_T2 = [
  'Inner Acolyte',
  'Scripture Page',
  'Dew Collector',
  'Furnace Tender',
  'Array Novice',
  'Vanguard Scout'
];

export function createInitialTerritories(): SpiritTerritory[] {
  return [
    {
      id: 'terr_bamboo_valley',
      name: 'Jade Bamboo Valley',
      cnName: 'Tier I Stronghold',
      description: 'Peaceful spirit-vein valley rich in low-grade stones and calm Qi mists.',
      requiredPower: 260,
      siegeSeconds: 22,
      rewardStonesPerMin: 24,
      rewardQiBonusPct: 12,
      rewardPowerBonusPct: 8,
      rewardDiscipleQiPct: 15,
      progress: 0,
      conquered: false
    },
    {
      id: 'terr_ember_mine',
      name: 'Crimson Ember Mine',
      cnName: 'Tier II Stronghold',
      description: 'Volcanic spirit-stone cavern prized for fueling alchemy furnaces and arrays.',
      requiredPower: 900,
      siegeSeconds: 30,
      rewardStonesPerMin: 60,
      rewardQiBonusPct: 18,
      rewardPowerBonusPct: 14,
      rewardDiscipleQiPct: 20,
      progress: 0,
      conquered: false
    },
    {
      id: 'terr_lotus_spring',
      name: 'Misty Lotus Spring',
      cnName: 'Tier III Stronghold',
      description: 'Warm celestial spring that nourishes disciples and accelerates breakthroughs.',
      requiredPower: 2400,
      siegeSeconds: 38,
      rewardStonesPerMin: 115,
      rewardQiBonusPct: 28,
      rewardPowerBonusPct: 22,
      rewardDiscipleQiPct: 35,
      progress: 0,
      conquered: false
    },
    {
      id: 'terr_sword_gorge',
      name: 'Sword-Scarred Gorge',
      cnName: 'Tier IV Stronghold',
      description: 'Ancient battleground radiating sharp intent that tempers sect squads.',
      requiredPower: 6800,
      siegeSeconds: 45,
      rewardStonesPerMin: 240,
      rewardQiBonusPct: 40,
      rewardPowerBonusPct: 38,
      rewardDiscipleQiPct: 45,
      progress: 0,
      conquered: false
    },
    {
      id: 'terr_dragon_vein',
      name: 'Celestial Dragon Vein',
      cnName: 'Tier V Apex Citadel',
      description: 'Supreme ancestral leyline granting immense sect wealth and sovereign aura.',
      requiredPower: 18000,
      siegeSeconds: 56,
      rewardStonesPerMin: 560,
      rewardQiBonusPct: 70,
      rewardPowerBonusPct: 60,
      rewardDiscipleQiPct: 75,
      progress: 0,
      conquered: false
    }
  ];
}

export function getDiscipleRecruitCost(existingCount: number, tier: 1 | 2): number {
  if (tier === 1) {
    return Math.round(28 * Math.pow(1.62, Math.max(0, existingCount)));
  }
  return Math.round(22 * Math.pow(1.42, Math.max(0, existingCount)));
}

export function getDiscipleQiRequired(realmIndex: number): number {
  const realm = getRealmByIndex(realmIndex);
  return Math.max(45, Math.round(realm.qiRequired * 0.52));
}

export function getDisciplePersonalPower(realmIndex: number, potential: number, qi: number): number {
  const realm = getRealmByIndex(realmIndex);
  const req = getDiscipleQiRequired(realmIndex);
  const progressFactor = 1 + Math.min(1, qi / Math.max(1, req)) * 0.28;
  return Math.round(realm.powerBase * 0.62 * potential * progressFactor);
}

export function getDiscipleStoneRatePerMin(disciple: Disciple): number {
  const assign = DISCIPLE_ASSIGNMENTS[disciple.assignment] || DISCIPLE_ASSIGNMENTS.cultivate;
  if (assign.stoneYieldMult <= 0) return 0;
  const base = disciple.tier === 1 ? 10 + disciple.realmIndex * 11 : 6 + disciple.realmIndex * 7;
  return base * disciple.potential * assign.stoneYieldMult;
}

export function getDiscipleQiGainPerSec(
  disciple: Disciple,
  methodDiscipleQiPct: number,
  territoryDiscipleQiPct: number
): number {
  const assign = DISCIPLE_ASSIGNMENTS[disciple.assignment] || DISCIPLE_ASSIGNMENTS.cultivate;
  const baseRate = 1.6 + disciple.realmIndex * 1.45 + Math.pow(disciple.realmIndex, 1.45) * 0.85;
  const mult =
    disciple.potential *
    assign.selfQiMult *
    (1 + (methodDiscipleQiPct + territoryDiscipleQiPct) / 100);
  return Number((baseRate * mult).toFixed(2));
}

export function generateDiscipleCandidate(
  masterId: string,
  tier: 1 | 2,
  masterRealmIndex: number,
  sectYear: number
): Disciple {
  const rootA = ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
  const roots: ElementType[] = [rootA];
  if (Math.random() < 0.55) {
    const others = ELEMENT_LIST.filter((e) => e !== rootA);
    roots.push(others[Math.floor(Math.random() * others.length)]);
  }

  const maxStartRealm = Math.max(0, Math.min(tier === 1 ? 3 : 2, masterRealmIndex));
  const realmIndex = tier === 1 ? Math.floor(Math.random() * (maxStartRealm + 1)) : 0;
  const potential = Number((0.9 + Math.random() * (tier === 1 ? 0.55 : 0.42)).toFixed(2));
  const loyalty = Math.round(80 + Math.random() * 20);
  const power = getDisciplePersonalPower(realmIndex, potential, 0);
  const titlePool = tier === 1 ? DISCIPLE_TITLES_T1 : DISCIPLE_TITLES_T2;
  const physiqueIds =
    Math.random() < (tier === 1 ? 0.48 : 0.25)
      ? [pickRandomPhysiqueByRarity(tier === 1 && masterRealmIndex >= 5 ? 'epic' : 'rare')]
      : [];

  return {
    id: `disc_${tier}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: generateCultivatorName(),
    title: titlePool[Math.floor(Math.random() * titlePool.length)],
    masterId,
    tier,
    realmIndex,
    qi: 0,
    power,
    roots,
    physiqueIds,
    potential,
    loyalty,
    assignment: tier === 1 ? 'tribute' : 'cultivate',
    avatar: generateAvatar(rootA),
    recruitedYear: Math.floor(sectYear)
  };
}

export interface DisciplePyramidResult {
  discipleEffectivePowers: Record<string, number>;
  discipleTributePowerById: Record<string, number>;
  discipleTributeQiById: Record<string, number>;
  discipleTributePower: number;
  discipleTributeQiPerSec: number;
  discipleStonePerMin: number;
  discipleBreakthroughBonus: number;
  territorySquadPowers: Record<string, number>;
}

/**
 * Pure hierarchical tribute solver:
 * Tier 2 (Grand-Disciples) feed Power & Qi UPWARDS into their Tier 1 Senior Disciple (`masterId`).
 * Tier 1 (Direct Disciples) feed their boosted effective power & Qi UPWARDS into Self.
 */
export function computeDisciplePyramid(
  disciples: Disciple[],
  methodTributeBonusPct: number,
  methodDiscipleQiPct: number,
  territoryDiscipleQiPct: number
): DisciplePyramidResult {
  const effectivePowers: Record<string, number> = {};
  const tributePowerById: Record<string, number> = {};
  const tributeQiById: Record<string, number> = {};
  const grandTributePowerByMaster: Record<string, number> = {};
  const grandTributeQiByMaster: Record<string, number> = {};
  const territorySquadPowers: Record<string, number> = {};

  let discipleStonePerMin = 0;
  let tributeChannelers = 0;
  const tributeAmp = 1 + Math.min(180, methodTributeBonusPct) / 100;

  // Pass 1: Tier 2 Grand-Disciples feed upward into Tier 1 Senior Disciples (no double-amp!)
  for (const d of disciples) {
    if (d.tier !== 2) continue;
    const assign = DISCIPLE_ASSIGNMENTS[d.assignment] || DISCIPLE_ASSIGNMENTS.cultivate;
    const loyaltyMult = 0.7 + (d.loyalty / 100) * 0.3;
    const ownPower = Math.max(d.power, getDisciplePersonalPower(d.realmIndex, d.potential, d.qi));
    const qiRate = getDiscipleQiGainPerSec(d, methodDiscipleQiPct, territoryDiscipleQiPct);

    effectivePowers[d.id] = ownPower;
    const upPower = Math.round(ownPower * assign.tributePowerRatio * 0.65 * loyaltyMult);
    const upQi = qiRate * assign.tributeQiRatio * 0.65 * loyaltyMult;
    tributePowerById[d.id] = upPower;
    tributeQiById[d.id] = Number(upQi.toFixed(2));

    grandTributePowerByMaster[d.masterId] = (grandTributePowerByMaster[d.masterId] || 0) + upPower;
    grandTributeQiByMaster[d.masterId] = (grandTributeQiByMaster[d.masterId] || 0) + upQi;

    discipleStonePerMin += getDiscipleStoneRatePerMin(d);
    if (d.assignment === 'raid' && d.assignedTerritoryId) {
      territorySquadPowers[d.assignedTerritoryId] =
        (territorySquadPowers[d.assignedTerritoryId] || 0) + ownPower;
    }
    if (d.assignment === 'tribute') tributeChannelers += 0.5;
  }

  // Pass 2: Tier 1 Direct Disciples (own power + grand-disciple tribute) feed upward into Self
  let totalUpPower = 0;
  let totalUpQi = 0;

  for (const d of disciples) {
    if (d.tier !== 1) continue;
    const assign = DISCIPLE_ASSIGNMENTS[d.assignment] || DISCIPLE_ASSIGNMENTS.tribute;
    const loyaltyMult = 0.7 + (d.loyalty / 100) * 0.3;
    const ownPower = Math.max(d.power, getDisciplePersonalPower(d.realmIndex, d.potential, d.qi));
    const grandBoost = grandTributePowerByMaster[d.id] || 0;
    const effPower = ownPower + grandBoost;
    const ownQiRate = getDiscipleQiGainPerSec(d, methodDiscipleQiPct, territoryDiscipleQiPct);
    const effQiRate = ownQiRate + (grandTributeQiByMaster[d.id] || 0);

    effectivePowers[d.id] = effPower;
    const upPower = Math.round(effPower * assign.tributePowerRatio * loyaltyMult * tributeAmp);
    const upQi = effQiRate * assign.tributeQiRatio * loyaltyMult * tributeAmp;
    tributePowerById[d.id] = upPower;
    tributeQiById[d.id] = Number(upQi.toFixed(2));

    totalUpPower += upPower;
    totalUpQi += upQi;

    discipleStonePerMin += getDiscipleStoneRatePerMin(d);
    if (d.assignment === 'raid' && d.assignedTerritoryId) {
      territorySquadPowers[d.assignedTerritoryId] =
        (territorySquadPowers[d.assignedTerritoryId] || 0) + effPower;
    }
    if (d.assignment === 'tribute') tributeChannelers += 1;
  }

  const discipleBreakthroughBonus = Math.min(0.12, Number((tributeChannelers * 0.025).toFixed(3)));

  return {
    discipleEffectivePowers: effectivePowers,
    discipleTributePowerById: tributePowerById,
    discipleTributeQiById: tributeQiById,
    discipleTributePower: Math.round(totalUpPower),
    discipleTributeQiPerSec: Number(totalUpQi.toFixed(1)),
    discipleStonePerMin: Math.round(discipleStonePerMin),
    discipleBreakthroughBonus,
    territorySquadPowers
  };
}
