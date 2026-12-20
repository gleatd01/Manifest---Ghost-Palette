import {
  AvatarSeed,
  Cultivator,
  DaoCompanionCandidate,
  ElementType,
  GameState
} from '../types/game';
import { ELEMENT_LIST, ELEMENTS, getRealmByIndex, getWuXingRelation } from './realms';
import { PHYSIQUE_MAP, pickRandomPhysiqueByRarity } from './physiques';
import { createInitialTerritories } from './disciples';
import { getUtcDateKey, getUtcWeekKey } from './tornWorld';
import { DEFAULT_WORLD_SEED } from './worldJourney';

const SURNAMES = [
  'Vance',
  'Ashford',
  'Thorne',
  'Vale',
  'Blackwood',
  'Mercer',
  'Sterling',
  'Voss',
  'Lin',
  'Shen',
  'Gu',
  'Alden',
  'Calder',
  'Draven',
  'Hawke',
  'Winters'
];

const GIVEN_PARTS = [
  'Kael',
  'Lyra',
  'Rowan',
  'Sera',
  'Garrick',
  'Elena',
  'Talia',
  'Cinder',
  'Yan',
  'Lan',
  'Chen',
  'Corin',
  'Aria',
  'Jude',
  'Nora',
  'Rylan',
  'Vesper',
  'Mira',
  'Silas',
  'Freya'
];

const COMPANION_TITLES = [
  'Mist-Peak Alchemist',
  'Sword Pavilion Disciple',
  'Lotus Pond Heir',
  'Talisman Adept',
  'Azure Crane Watcher',
  'Spirit Herb Gatherer',
  'Frost Valley Scion',
  'Pill Furnace Keeper',
  'Cloud Script Scribe',
  'Jade Cliff Warden'
];

const COMPANION_FLAVORS = [
  'Carries a faint pine-and-ink fragrance and reads ancient root charts by candlelight.',
  'Tempered ten thousand swings beneath the waterfall; quiet, steadfast, and sharp-eyed.',
  'Refines dew from century-old lotus petals to steady restless meridians.',
  'Traces Wu Xing currents across mountain veins to awaken hidden family bloodlines.',
  'Known across the outer peaks for fierce loyalty and uncanny breakthrough luck.'
];

const HAIR_COLORS = ['#1d2124', '#2a2420', '#313842', '#e2e8f0', '#3c2a2e'];
const ROBE_COLORS = ['#2e5c52', '#35485d', '#6d3934', '#4d465f', '#4e5b3f', '#6b5b45'];
const ROBE_TRIMS = ['#d6a442', '#cbd5e1', '#b53a2d', '#7dd3fc', '#a7f3d0', '#f5d08a'];
const SKIN_TONES = ['#f5e0cc', '#eed4bc', '#f8e6d5', '#e7c6aa'];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateCultivatorName(preferredSurname?: string): string {
  const surname = preferredSurname && Math.random() < 0.55 ? preferredSurname : pick(SURNAMES);
  return `${surname} ${pick(GIVEN_PARTS)}`;
}

export function generateAvatar(
  primaryElement?: ElementType,
  genderPresentation?: 'm' | 'f' | 'n'
): AvatarSeed {
  const elemRobeMap: Record<ElementType, string> = {
    wood: '#255a45',
    fire: '#7c2d23',
    earth: '#6c5330',
    water: '#1e4f63',
    metal: '#475569'
  };
  const elemTrimMap: Record<ElementType, string> = {
    wood: '#86efac',
    fire: '#fdba74',
    earth: '#fcd34d',
    water: '#67e8f9',
    metal: '#e2e8f0'
  };
  return {
    hairStyle: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3,
    hairColor: pick(HAIR_COLORS),
    robeColor: primaryElement ? elemRobeMap[primaryElement] : pick(ROBE_COLORS),
    robeTrim: primaryElement ? elemTrimMap[primaryElement] : pick(ROBE_TRIMS),
    skinTone: pick(SKIN_TONES),
    ornament: pick(['none', 'crown', 'ribbon', 'pin', 'halo']),
    genderPresentation: genderPresentation || pick(['m', 'f', 'n']),
    expression: pick(['calm', 'fierce', 'serene'])
  };
}

export function generateCompanionCandidates(
  self: Cultivator,
  generation: number
): DaoCompanionCandidate[] {
  const candidates: DaoCompanionCandidate[] = [];
  const usedNames = new Set<string>([self.name]);

  for (let i = 0; i < 3; i++) {
    let name = generateCultivatorName();
    while (usedNames.has(name)) {
      name = generateCultivatorName();
    }
    usedNames.add(name);

    const primaryRoot = pick(ELEMENT_LIST);
    const roots: ElementType[] = [primaryRoot];
    if (Math.random() < 0.65 || i === 1) {
      const otherRoots = ELEMENT_LIST.filter((e) => e !== primaryRoot);
      roots.push(pick(otherRoots));
    }

    const maxRarity = i === 2 || generation >= 3 ? 'immortal' : 'epic';
    const physiqueIds: string[] = [pickRandomPhysiqueByRarity(maxRarity)];
    if (Math.random() < 0.28 + generation * 0.04) {
      const second = pickRandomPhysiqueByRarity('rare');
      if (!physiqueIds.includes(second)) physiqueIds.push(second);
    }

    const realmOffset = Math.floor(Math.random() * 3) - 1;
    const realmIndex = Math.max(
      0,
      Math.min(10, self.realmIndex + realmOffset + (i === 2 ? 1 : 0))
    );

    const sectRank =
      realmIndex >= 7
        ? 'elder'
        : realmIndex >= 5
          ? 'top'
          : realmIndex >= 3
            ? 'core'
            : realmIndex >= 2
              ? 'inner'
              : 'outer';

    let rootSynergyHint: string | undefined;
    for (const selfRoot of self.roots) {
      for (const candRoot of roots) {
        const rel = getWuXingRelation(selfRoot, candRoot) || getWuXingRelation(candRoot, selfRoot);
        if (rel) {
          rootSynergyHint = `${ELEMENTS[selfRoot].label} + ${ELEMENTS[candRoot].label}: ${rel.label} (+${rel.bonusPct}%)`;
          break;
        }
      }
      if (rootSynergyHint) break;
    }

    candidates.push({
      id: `cand_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      title: pick(COMPANION_TITLES),
      realmIndex,
      roots,
      physiqueIds,
      sectRank,
      avatar: generateAvatar(primaryRoot),
      flavorText: pick(COMPANION_FLAVORS),
      rootSynergyHint
    });
  }

  return candidates;
}

export function breedNextGenerationPhysiques(
  parentA: Cultivator,
  parentB: DaoCompanionCandidate
): { physiqueIds: string[]; mutatedFrom?: string; mutatedTo?: string } {
  const combined = Array.from(new Set([...parentA.physiqueIds, ...parentB.physiqueIds]));
  const inherited: string[] = [];

  // Always pass down at least 1 strong trait if available
  const sorted = [...combined].sort((a, b) => {
    const rank = { common: 0, rare: 1, epic: 2, immortal: 3 };
    return (rank[PHYSIQUE_MAP[b]?.rarity || 'common'] - rank[PHYSIQUE_MAP[a]?.rarity || 'common']);
  });

  if (sorted.length > 0) inherited.push(sorted[0]);
  if (sorted.length > 1 && Math.random() < 0.6) inherited.push(sorted[1]);

  // Chance to mutate a trait upward!
  let mutatedFrom: string | undefined;
  let mutatedTo: string | undefined;
  if (inherited.length > 0 && Math.random() < 0.42) {
    const targetIdx = Math.floor(Math.random() * inherited.length);
    const sourceTrait = PHYSIQUE_MAP[inherited[targetIdx]];
    if (sourceTrait?.mutatesTo && sourceTrait.mutatesTo.length > 0) {
      const upgraded = pick(sourceTrait.mutatesTo);
      if (!inherited.includes(upgraded)) {
        mutatedFrom = sourceTrait.name;
        mutatedTo = PHYSIQUE_MAP[upgraded]?.name;
        inherited[targetIdx] = upgraded;
      }
    }
  } else if (inherited.length < 2 && Math.random() < 0.35) {
    const awakened = pickRandomPhysiqueByRarity('epic');
    if (!inherited.includes(awakened)) inherited.push(awakened);
  }

  return {
    physiqueIds: inherited.slice(0, 3),
    mutatedFrom,
    mutatedTo
  };
}

export function inheritRoots(
  parentA: ElementType[],
  parentB: ElementType[]
): ElementType[] {
  const pool = Array.from(new Set([...parentA, ...parentB]));
  const result: ElementType[] = [];
  if (pool.length > 0) {
    result.push(pick(pool));
  }
  const remaining = pool.filter((e) => !result.includes(e));
  if (remaining.length > 0 && Math.random() < 0.78) {
    result.push(pick(remaining));
  }
  if (result.length < 3 && Math.random() < 0.25) {
    const extra = pick(ELEMENT_LIST.filter((e) => !result.includes(e)));
    if (extra) result.push(extra);
  }
  return result.length > 0 ? result : ['wood'];
}

export function createInitialGameState(): GameState {
  const now = Date.now();
  const shangyan: Cultivator = {
    id: 'anc_shangyan',
    name: 'Shangyan',
    title: 'Founding Ancestor',
    generation: 1,
    isSelf: false,
    isDeceased: true,
    parentIds: [],
    spouseId: 'anc_suwan',
    realmIndex: 7,
    cultivationPower: 620,
    roots: ['water', 'metal'],
    physiqueIds: ['dual_pupils'],
    sectRank: 'elder',
    age: 342,
    maxLifespan: 480,
    inheritedContribution: 120,
    avatar: {
      hairStyle: 1,
      hairColor: '#e2e8f0',
      robeColor: '#1e4f63',
      robeTrim: '#d6a442',
      skinTone: '#f5e0cc',
      ornament: 'crown',
      genderPresentation: 'm',
      expression: 'serene'
    },
    bio: 'A stern mountain elder who founded the ink-scroll lineage and glimpsed the laws of heaven with twin irises.'
  };

  const suwan: Cultivator = {
    id: 'anc_suwan',
    name: 'Su Wan',
    title: 'Matriarch of Mist',
    generation: 1,
    isSelf: false,
    isDeceased: true,
    parentIds: [],
    spouseId: 'anc_shangyan',
    realmIndex: 5,
    cultivationPower: 380,
    roots: ['wood'],
    physiqueIds: ['spirit_herb_affinity'],
    sectRank: 'core',
    age: 214,
    maxLifespan: 260,
    inheritedContribution: 75,
    avatar: {
      hairStyle: 2,
      hairColor: '#23282e',
      robeColor: '#255a45',
      robeTrim: '#a7f3d0',
      skinTone: '#f8e6d5',
      ornament: 'pin',
      genderPresentation: 'f',
      expression: 'calm'
    },
    bio: 'Mastered spirit botany in the jade valleys; her Water-Wood resonance nourished the entire clan.'
  };

  const yelan: Cultivator = {
    id: 'anc_yelan',
    name: 'Ye Lan',
    title: 'Sword-Heart Parent',
    generation: 2,
    isSelf: false,
    isDeceased: false,
    parentIds: ['anc_shangyan', 'anc_suwan'],
    spouseId: 'anc_shenmo',
    realmIndex: 4,
    cultivationPower: 250,
    roots: ['wood', 'fire'],
    physiqueIds: ['heavenly_sword_heart'],
    sectRank: 'inner',
    age: 92,
    maxLifespan: 220,
    inheritedContribution: 68,
    avatar: {
      hairStyle: 0,
      hairColor: '#1f2428',
      robeColor: '#2d5a47',
      robeTrim: '#f5d08a',
      skinTone: '#f5e0cc',
      ornament: 'ribbon',
      genderPresentation: 'f',
      expression: 'fierce'
    },
    bio: 'Inherited the verdant affinity of Su Wan and forged it into blade-sharp intent across the outer mountain trials.'
  };

  const shenmo: Cultivator = {
    id: 'anc_shenmo',
    name: 'Shen Mo',
    title: 'Furnace Wanderer',
    generation: 2,
    isSelf: false,
    isDeceased: false,
    parentIds: [],
    spouseId: 'anc_yelan',
    realmIndex: 3,
    cultivationPower: 190,
    roots: ['earth', 'fire'],
    physiqueIds: ['iron_bone_body'],
    sectRank: 'inner',
    age: 88,
    maxLifespan: 150,
    inheritedContribution: 45,
    avatar: {
      hairStyle: 3,
      hairColor: '#2f2925',
      robeColor: '#6c5330',
      robeTrim: '#fcd34d',
      skinTone: '#e7c6aa',
      ornament: 'none',
      genderPresentation: 'm',
      expression: 'calm'
    },
    bio: 'A traveling smith-cultivator who bonded with Ye Lan beneath the crimson maple ridge.'
  };

  const earlyRealm = getRealmByIndex(0);
  const self: Cultivator = {
    id: 'self_gen3',
    name: 'Self',
    title: 'Generation 3 Scion',
    generation: 3,
    isSelf: true,
    isDeceased: false,
    parentIds: ['anc_yelan', 'anc_shenmo'],
    realmIndex: 0,
    cultivationPower: 112,
    roots: ['wood', 'water'],
    physiqueIds: ['azure_lotus_meridian'],
    sectRank: 'outer',
    age: 16,
    maxLifespan: earlyRealm.lifespanGrant + 45,
    inheritedContribution: 0,
    avatar: {
      hairStyle: 0,
      hairColor: '#1f2421',
      robeColor: '#1f5e48',
      robeTrim: '#d6a442',
      skinTone: '#f5e0cc',
      ornament: 'ribbon',
      genderPresentation: 'n',
      expression: 'calm'
    },
    bio: 'Newest descendant carrying the Jade Lotus meridian. Gather Qi, rise through the sect, and awaken the lineage.'
  };

  return {
    version: 6,
    generation: 3,
    qi: 18,
    totalQiEarned: 18,
    spiritStones: 35,
    breakthroughPillBuff: 0,
    lineageRebirthBonusPct: 0,
    cultivators: [shangyan, suwan, yelan, shenmo, self],
    discoveredPhysiqueIds: [
      'dual_pupils',
      'spirit_herb_affinity',
      'heavenly_sword_heart',
      'iron_bone_body',
      'azure_lotus_meridian'
    ],
    highestRealmIndex: 0,
    clearedTrialIds: [],
    activeMethodId: 'azure_breath',
    unlockedMethodIds: ['azure_breath'],
    methodLevels: { azure_breath: 1 },
    disciples: [],
    territories: createInitialTerritories(),
    autoAdvanceDisciples: true,
    showFloatingText: true,
    daoHeart: 80,
    karma: 0,
    spiritHerbs: 5,
    refiningEssence: 3,
    meridianLevels: {},
    unlockedArtifactIds: [],
    artifactLevels: {},
    equippedArtifactId: null,
    unlockedBeastIds: [],
    beastStages: {},
    activeBeastId: null,
    activeExpedition: null,
    completedExpeditions: 0,
    lastExpeditionReport: null,
    clearedSecretRealmIds: [],
    level: 1,
    xp: 0,
    unspentStatPoints: 3,
    attributes: { str: 5, spi: 5, con: 5, agi: 5, wil: 5 },
    classId: null,
    unlockedTitleIds: [],
    totalMeditations: 0,
    totalTrialsWon: 0,
    totalPillsBrewed: 0,
    totalBreakthroughs: 0,
    energy: 100,
    nerve: 25,
    gymStats: { str: 0, spi: 0, con: 0, agi: 0, wil: 0 },
    totalGymEnergySpent: 0,
    activeGymId: 'bamboo_courtyard',
    completedCourseIds: [],
    activeCourse: null,
    careerTrackId: null,
    careerRankIndex: 0,
    jobPoints: 0,
    lastSalaryClaimAt: now,
    contractSkill: 0,
    totalOpsCompleted: 0,
    totalOpsSucceeded: 0,
    ownedEstateIds: ['bamboo_shack'],
    activeEstateId: 'bamboo_shack',
    estateUpgrades: [],
    stockHoldings: {},
    stockAvgCost: {},
    stockLastDividendAt: {},
    unlockedHonorIds: [],
    meritPoints: 1,
    meritLevels: {},
    dailyKey: getUtcDateKey(now),
    dailyCounters: {},
    dailyClaimedIds: [],
    weeklyKey: getUtcWeekKey(now),
    weeklyCounters: {},
    weeklyClaimedIds: [],
    loginStreak: 1,
    lastLoginDateKey: getUtcDateKey(now),
    totalWorldBossDamage: 0,
    worldSeed: DEFAULT_WORLD_SEED,
    unlockedRegionIndex: 0,
    activeRegionId: 'verdant_valley',
    regionProgress: {},
    earnedBadgeIds: [],
    leagueClearedStage: 0,
    capturedMonsters: [],
    activeMonsterUid: null,
    bestiarySpeciesIds: [],
    discoveredTreasureIds: [],
    treasureCounts: {},
    spiritSeals: { basic: 5, jade: 1, imperial: 0 },
    activeWorldEncounter: null,
    worldBattlesWon: 0,
    worldTreasuresFound: 0,
    lastSavedAt: now,
    lastEventAt: now,
    eventCount: 0,
    sectYear: 1016,
    chronicle: [
      {
        id: 'chr_init_1',
        year: 1016,
        text: 'Entered the Outer Sect courtyard bearing the bloodline of Shangyan and Ye Lan.',
        tone: 'lineage'
      },
      {
        id: 'chr_init_2',
        year: 1016,
        text: 'Ancestral Water–Wood Elemental Cycle hums quietly inside your meridians.',
        tone: 'normal'
      }
    ]
  };
}
