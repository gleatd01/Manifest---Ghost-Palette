import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlchemyPill,
  ArenaRewards,
  AttributeKey,
  BreakthroughResult,
  BreakthroughStance,
  CapturedMonster,
  CareerTrackId,
  CharacterAttributes,
  CloudSyncState,
  CombatLogEntry,
  CultivationEvent,
  CultivationEventChoice,
  Cultivator,
  DaoCompanionCandidate,
  DerivedCultivationStats,
  DiscipleAssignment,
  GameState,
  LastTrialResult,
  LitRpgClassId,
  MeridianId,
  MeritId,
  ResonanceBonus,
  SectTrialOpponent,
  SpiritSealTier,
  ToastMessage
} from '../types/game';
import {
  ELEMENT_LIST,
  ELEMENTS,
  FOUNDATION_REALM_INDEX,
  REALMS,
  SECT_RANKS,
  doesElementOvercome,
  getPowerTierTitle,
  getRealmByIndex,
  getWuXingRelation
} from '../data/realms';
import { PHYSIQUE_MAP } from '../data/physiques';
import {
  breedNextGenerationPhysiques,
  createInitialGameState,
  generateAvatar,
  generateCompanionCandidates,
  inheritRoots
} from '../data/names';
import { CULTIVATION_EVENTS, SECT_TRIALS } from '../data/events';
import {
  CULTIVATION_METHODS,
  METHOD_MAP,
  evaluateMethodStats,
  getMethodUpgradeCost
} from '../data/methods';
import {
  computeDisciplePyramid,
  createInitialTerritories,
  generateDiscipleCandidate,
  getDisciplePersonalPower,
  getDiscipleQiGainPerSec,
  getDiscipleQiRequired,
  getDiscipleRecruitCost,
  getDiscipleStoneRatePerMin
} from '../data/disciples';
import {
  ARTIFACT_MAP,
  BEAST_MAP,
  BREW_RECIPE_MAP,
  MERIDIAN_MAP,
  SECRET_REALM_MAP,
  evaluateArtifactStats,
  evaluateBeastStats,
  evaluateMeridianBonuses,
  generateTribulationLogs,
  getArtifactRefineCost,
  getBeastFeedCost,
  getDaoAlignment,
  getDaoHeartState,
  getMeridianUpgradeCost,
  getTribulationInfo,
  resolveSecretRealmExpedition,
  rollPillGrade
} from '../data/xianxia';
import {
  ATTRIBUTE_META,
  BASE_ATTRIBUTE_VALUE,
  LITRPG_CLASS_MAP,
  LITRPG_TITLE_MAP,
  applyXpGain,
  checkNewTitles,
  createDefaultAttributes,
  evaluateAttributeBonuses,
  evaluateClassStats,
  evaluateTitleBonuses,
  getRankBadge,
  getXpForNextLevel
} from '../data/litrpg';
import {
  ACADEMY_COURSE_MAP,
  CAREER_TRACK_MAP,
  DAILY_QUESTS,
  ESTATE_MAP,
  ESTATE_UPGRADE_MAP,
  GYM_HALL_MAP,
  JOB_SPECIALS,
  MARKET_STOCK_MAP,
  MERIT_MAP,
  SHADOW_OP_MAP,
  WEEKLY_QUESTS,
  aggregateTornBonuses,
  checkNewHonors,
  evaluateShadowOpChance,
  getMeritCost,
  getStockPrice,
  getUtcDateKey,
  getUtcWeekKey
} from '../data/tornWorld';
import {
  DAO_LEAGUE_STAGES,
  DEFAULT_WORLD_SEED,
  LEGACY_SPECIES_REMAP,
  NATURAL_TREASURE_MAP,
  SPIRIT_SEAL_MAP,
  WILD_MONSTER_MAP,
  WORLD_REGIONS,
  computeCaptureChance,
  computeWorldBattleRewards,
  createGymEncounter,
  createLeagueEncounter,
  createWildEncounter,
  evaluateWorldJourneyBonuses,
  formatCompactNumber,
  getMonsterEvalBonuses,
  getMonsterEvolutionStage,
  getMonsterXpRequired,
  getRegionDef,
  getRegionDefById,
  getRegionIdForIndex,
  getRegionIndexFromId,
  getTreasureScaleForRegion,
  resolveCombatTurn
} from '../data/worldJourney';

function bumpQuestCounters(
  prev: GameState,
  counterKey: string,
  delta = 1
): Pick<GameState, 'dailyKey' | 'dailyCounters' | 'dailyClaimedIds' | 'weeklyKey' | 'weeklyCounters' | 'weeklyClaimedIds'> {
  const dk = getUtcDateKey();
  const wk = getUtcWeekKey();
  const dailySame = prev.dailyKey === dk;
  const weeklySame = prev.weeklyKey === wk;
  const dc = dailySame ? { ...(prev.dailyCounters || {}) } : {};
  const wc = weeklySame ? { ...(prev.weeklyCounters || {}) } : {};
  dc[counterKey] = (dc[counterKey] || 0) + delta;
  wc[counterKey] = (wc[counterKey] || 0) + delta;
  return {
    dailyKey: dk,
    dailyCounters: dc,
    dailyClaimedIds: dailySame ? prev.dailyClaimedIds : [],
    weeklyKey: wk,
    weeklyCounters: wc,
    weeklyClaimedIds: weeklySame ? prev.weeklyClaimedIds : []
  };
}

function advanceLoginStreak(prevDateKey: string, prevStreak: number, nowDateKey: string): number {
  if (!prevDateKey) return Math.max(1, prevStreak || 1);
  if (prevDateKey === nowDateKey) return Math.max(1, prevStreak || 1);
  const prevMs = Date.parse(`${prevDateKey}T00:00:00Z`);
  const nowMs = Date.parse(`${nowDateKey}T00:00:00Z`);
  const diffDays = Math.round((nowMs - prevMs) / 86400000);
  if (diffDays === 1) return Math.max(1, (prevStreak || 0) + 1);
  return 1;
}

const MAX_OFFLINE_SECONDS = 8 * 3600;
const AUTO_EVENT_INTERVAL_MS = 55 * 1000;

export function getSaveKey(userId: string | number): string {
  return `taorpg_lineage_save_v1_${String(userId)}`;
}

export function computeNextSelfCultivationPower(
  currentPower: number,
  realmPowerBase: number,
  totalQiEarned: number
): number {
  const baseline = Math.round(realmPowerBase + Math.log10(Math.max(10, totalQiEarned)) * 38);
  return Math.max(currentPower, baseline);
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function isValidGameState(candidate: unknown): candidate is GameState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<GameState>;
  return (
    Array.isArray(obj.cultivators) &&
    obj.cultivators.length > 0 &&
    obj.cultivators.some((c) => c && c.isSelf) &&
    typeof obj.qi === 'number' &&
    typeof obj.spiritStones === 'number' &&
    typeof obj.generation === 'number'
  );
}

export function migrateGameState(raw: GameState): GameState {
  const defaultTerrs = createInitialTerritories();
  const existingTerrMap = new Map(
    (Array.isArray(raw.territories) ? raw.territories : []).map((t) => [t.id, t])
  );
  const mergedTerritories = defaultTerrs.map((def) => {
    const saved = existingTerrMap.get(def.id);
    if (!saved) return def;
    return {
      ...def,
      progress: Number.isFinite(saved.progress) ? Math.max(0, Math.min(100, saved.progress)) : 0,
      conquered: Boolean(saved.conquered)
    };
  });

  const unlocked =
    Array.isArray(raw.unlockedMethodIds) && raw.unlockedMethodIds.length > 0
      ? Array.from(new Set(['azure_breath', ...raw.unlockedMethodIds.filter((id) => Boolean(METHOD_MAP[id]))]))
      : ['azure_breath'];

  const activeMethodId =
    raw.activeMethodId && unlocked.includes(raw.activeMethodId) ? raw.activeMethodId : unlocked[0];

  const methodLevels: Record<string, number> = { ...(raw.methodLevels || {}) };
  for (const id of unlocked) {
    methodLevels[id] = Math.max(1, Math.min(METHOD_MAP[id].maxLevel, Number(methodLevels[id]) || 1));
  }

  const meridianLevels: Record<string, number> = {};
  if (raw.meridianLevels && typeof raw.meridianLevels === 'object') {
    for (const [id, lv] of Object.entries(raw.meridianLevels)) {
      const def = MERIDIAN_MAP[id];
      if (!def) continue;
      meridianLevels[id] = Math.max(0, Math.min(def.maxLevel, Number(lv) || 0));
    }
  }

  const unlockedArtifactIds = Array.isArray(raw.unlockedArtifactIds)
    ? Array.from(new Set(raw.unlockedArtifactIds.filter((id) => Boolean(ARTIFACT_MAP[id]))))
    : [];
  const artifactLevels: Record<string, number> = {};
  for (const id of unlockedArtifactIds) {
    artifactLevels[id] = Math.max(
      1,
      Math.min(ARTIFACT_MAP[id].maxLevel, Number(raw.artifactLevels?.[id]) || 1)
    );
  }
  const equippedArtifactId =
    raw.equippedArtifactId && unlockedArtifactIds.includes(raw.equippedArtifactId)
      ? raw.equippedArtifactId
      : unlockedArtifactIds[0] || null;

  const unlockedBeastIds = Array.isArray(raw.unlockedBeastIds)
    ? Array.from(new Set(raw.unlockedBeastIds.filter((id) => Boolean(BEAST_MAP[id]))))
    : [];
  const beastStages: Record<string, number> = {};
  for (const id of unlockedBeastIds) {
    beastStages[id] = Math.max(
      1,
      Math.min(BEAST_MAP[id].maxStage, Number(raw.beastStages?.[id]) || 1)
    );
  }
  const activeBeastId =
    raw.activeBeastId && unlockedBeastIds.includes(raw.activeBeastId)
      ? raw.activeBeastId
      : unlockedBeastIds[0] || null;

  const validActiveExp =
    raw.activeExpedition &&
    SECRET_REALM_MAP[raw.activeExpedition.secretRealmId] &&
    Number.isFinite(raw.activeExpedition.durationSeconds) &&
    raw.activeExpedition.durationSeconds > 0
      ? {
          secretRealmId: raw.activeExpedition.secretRealmId,
          startedAt: Number(raw.activeExpedition.startedAt) || Date.now(),
          durationSeconds: raw.activeExpedition.durationSeconds,
          progress: Math.max(0, Math.min(100, Number(raw.activeExpedition.progress) || 0))
        }
      : null;

  const safeAttrs: CharacterAttributes = {
    str: Math.max(BASE_ATTRIBUTE_VALUE, Number(raw.attributes?.str) || BASE_ATTRIBUTE_VALUE),
    spi: Math.max(BASE_ATTRIBUTE_VALUE, Number(raw.attributes?.spi) || BASE_ATTRIBUTE_VALUE),
    con: Math.max(BASE_ATTRIBUTE_VALUE, Number(raw.attributes?.con) || BASE_ATTRIBUTE_VALUE),
    agi: Math.max(BASE_ATTRIBUTE_VALUE, Number(raw.attributes?.agi) || BASE_ATTRIBUTE_VALUE),
    wil: Math.max(BASE_ATTRIBUTE_VALUE, Number(raw.attributes?.wil) || BASE_ATTRIBUTE_VALUE)
  };
  const safeClassId =
    raw.classId && LITRPG_CLASS_MAP[raw.classId] ? raw.classId : null;
  const safeTitles = Array.isArray(raw.unlockedTitleIds)
    ? Array.from(new Set(raw.unlockedTitleIds.filter((id) => Boolean(LITRPG_TITLE_MAP[id]))))
    : [];

  const nowMs = Date.now();
  const curDayKey = getUtcDateKey(nowMs);
  const curWeekKey = getUtcWeekKey(nowMs);
  const safeGymStats: CharacterAttributes = {
    str: Math.max(0, Number(raw.gymStats?.str) || 0),
    spi: Math.max(0, Number(raw.gymStats?.spi) || 0),
    con: Math.max(0, Number(raw.gymStats?.con) || 0),
    agi: Math.max(0, Number(raw.gymStats?.agi) || 0),
    wil: Math.max(0, Number(raw.gymStats?.wil) || 0)
  };
  const ownedEstates = Array.isArray(raw.ownedEstateIds) && raw.ownedEstateIds.length > 0
    ? Array.from(new Set(['bamboo_shack', ...raw.ownedEstateIds.filter((id) => Boolean(ESTATE_MAP[id]))]))
    : ['bamboo_shack'];
  const activeEstateId = raw.activeEstateId && ownedEstates.includes(raw.activeEstateId)
    ? raw.activeEstateId
    : ownedEstates[ownedEstates.length - 1];
  const activeCourse =
    raw.activeCourse && ACADEMY_COURSE_MAP[raw.activeCourse.courseId]
      ? {
          courseId: raw.activeCourse.courseId,
          startedAt: Number(raw.activeCourse.startedAt) || nowMs,
          endsAt: Number(raw.activeCourse.endsAt) || nowMs + 60000,
          durationSec: Math.max(1, Number(raw.activeCourse.durationSec) || 600)
        }
      : null;

  const rawMonsters = Array.isArray(raw.capturedMonsters) ? raw.capturedMonsters : [];
  const migratedMonsters = rawMonsters
    .filter((m) => m && typeof m.uid === 'string' && typeof m.speciesId === 'string')
    .map((m) => {
      const remappedId = LEGACY_SPECIES_REMAP[m.speciesId] || m.speciesId;
      return WILD_MONSTER_MAP[remappedId] ? { ...m, speciesId: remappedId } : null;
    })
    .filter((m): m is CapturedMonster => m !== null);
  const keptMonster =
    migratedMonsters.length > 0
      ? migratedMonsters.find((m) => m.uid === raw.activeMonsterUid) || migratedMonsters[0]
      : null;
  const keptMonsters = keptMonster ? [keptMonster] : [];
  const safeBestiary = Array.from(
    new Set([
      ...(Array.isArray(raw.bestiarySpeciesIds)
        ? raw.bestiarySpeciesIds
            .map((id) => LEGACY_SPECIES_REMAP[id] || id)
            .filter((id) => Boolean(WILD_MONSTER_MAP[id]))
        : []),
      ...migratedMonsters.map((m) => m.speciesId)
    ])
  );

  const safeWorldSeed =
    Number.isFinite(raw.worldSeed) && Number(raw.worldSeed) > 0
      ? Math.floor(Number(raw.worldSeed))
      : DEFAULT_WORLD_SEED;
  const safeBadgeIds = Array.isArray(raw.earnedBadgeIds)
    ? Array.from(
        new Set(
          raw.earnedBadgeIds.filter(
            (id) =>
              typeof id === 'string' &&
              (WORLD_REGIONS.some((r) => r.badgeId === id) || /^badge_r_\d+$/.test(id))
          )
        )
      )
    : [];
  let highestEarnedIdx = -1;
  for (const bid of safeBadgeIds) {
    const starter = WORLD_REGIONS.find((r) => r.badgeId === bid);
    if (starter) {
      highestEarnedIdx = Math.max(highestEarnedIdx, starter.index);
    } else {
      const m = /^badge_r_(\d+)$/.exec(bid);
      if (m) highestEarnedIdx = Math.max(highestEarnedIdx, parseInt(m[1], 10) - 1);
    }
  }
  const safeUnlockedRegionIndex = Math.max(
    Number.isFinite(raw.unlockedRegionIndex) ? Math.max(0, Math.floor(raw.unlockedRegionIndex)) : 0,
    highestEarnedIdx + 1
  );
  const safeActiveRegionId = raw.activeRegionId
    ? getRegionIdForIndex(Math.min(safeUnlockedRegionIndex, getRegionIndexFromId(raw.activeRegionId)))
    : 'verdant_valley';

  return {
    ...raw,
    version: 6,
    activeMethodId,
    unlockedMethodIds: unlocked,
    methodLevels,
    disciples: Array.isArray(raw.disciples) ? raw.disciples : [],
    territories: mergedTerritories,
    autoAdvanceDisciples: typeof raw.autoAdvanceDisciples === 'boolean' ? raw.autoAdvanceDisciples : true,
    showFloatingText: typeof raw.showFloatingText === 'boolean' ? raw.showFloatingText : true,
    daoHeart: Number.isFinite(raw.daoHeart) ? Math.max(0, Math.min(100, raw.daoHeart)) : 80,
    karma: Number.isFinite(raw.karma) ? Math.max(-100, Math.min(100, raw.karma)) : 0,
    spiritHerbs: Number.isFinite(raw.spiritHerbs) ? Math.max(0, Math.floor(raw.spiritHerbs)) : 5,
    refiningEssence: Number.isFinite(raw.refiningEssence)
      ? Math.max(0, Math.floor(raw.refiningEssence))
      : 3,
    meridianLevels,
    unlockedArtifactIds,
    artifactLevels,
    equippedArtifactId,
    unlockedBeastIds,
    beastStages,
    activeBeastId,
    activeExpedition: validActiveExp,
    completedExpeditions: Number.isFinite(raw.completedExpeditions)
      ? Math.max(0, Math.floor(raw.completedExpeditions))
      : 0,
    lastExpeditionReport: raw.lastExpeditionReport || null,
    clearedSecretRealmIds: Array.isArray(raw.clearedSecretRealmIds)
      ? Array.from(new Set(raw.clearedSecretRealmIds.filter((id) => Boolean(SECRET_REALM_MAP[id]))))
      : [],
    level: Number.isFinite(raw.level) ? Math.max(1, Math.floor(raw.level)) : 1,
    xp: Number.isFinite(raw.xp) ? Math.max(0, Number(raw.xp)) : 0,
    unspentStatPoints: Number.isFinite(raw.unspentStatPoints)
      ? Math.max(0, Math.floor(raw.unspentStatPoints))
      : 3,
    attributes: safeAttrs,
    classId: safeClassId,
    unlockedTitleIds: safeTitles,
    totalMeditations: Number.isFinite(raw.totalMeditations) ? Math.max(0, Math.floor(raw.totalMeditations)) : 0,
    totalTrialsWon: Number.isFinite(raw.totalTrialsWon) ? Math.max(0, Math.floor(raw.totalTrialsWon)) : 0,
    totalPillsBrewed: Number.isFinite(raw.totalPillsBrewed) ? Math.max(0, Math.floor(raw.totalPillsBrewed)) : 0,
    totalBreakthroughs: Number.isFinite(raw.totalBreakthroughs) ? Math.max(0, Math.floor(raw.totalBreakthroughs)) : 0,
    energy: Number.isFinite(raw.energy) ? Math.max(0, raw.energy) : 100,
    nerve: Number.isFinite(raw.nerve) ? Math.max(0, raw.nerve) : 25,
    gymStats: safeGymStats,
    totalGymEnergySpent: Number.isFinite(raw.totalGymEnergySpent) ? Math.max(0, raw.totalGymEnergySpent) : 0,
    activeGymId: raw.activeGymId && GYM_HALL_MAP[raw.activeGymId] ? raw.activeGymId : 'bamboo_courtyard',
    completedCourseIds: Array.isArray(raw.completedCourseIds)
      ? Array.from(new Set(raw.completedCourseIds.filter((id) => Boolean(ACADEMY_COURSE_MAP[id]))))
      : [],
    activeCourse,
    careerTrackId: raw.careerTrackId && CAREER_TRACK_MAP[raw.careerTrackId] ? raw.careerTrackId : null,
    careerRankIndex: Number.isFinite(raw.careerRankIndex) ? Math.max(0, Math.min(4, Math.floor(raw.careerRankIndex))) : 0,
    jobPoints: Number.isFinite(raw.jobPoints) ? Math.max(0, raw.jobPoints) : 0,
    lastSalaryClaimAt: Number.isFinite(raw.lastSalaryClaimAt) && raw.lastSalaryClaimAt > 0 ? raw.lastSalaryClaimAt : nowMs,
    contractSkill: Number.isFinite(raw.contractSkill) ? Math.max(0, Math.min(100, raw.contractSkill)) : 0,
    totalOpsCompleted: Number.isFinite(raw.totalOpsCompleted) ? Math.max(0, Math.floor(raw.totalOpsCompleted)) : 0,
    totalOpsSucceeded: Number.isFinite(raw.totalOpsSucceeded) ? Math.max(0, Math.floor(raw.totalOpsSucceeded)) : 0,
    ownedEstateIds: ownedEstates,
    activeEstateId,
    estateUpgrades: Array.isArray(raw.estateUpgrades)
      ? Array.from(new Set(raw.estateUpgrades.filter((id) => Boolean(ESTATE_UPGRADE_MAP[id]))))
      : [],
    stockHoldings: raw.stockHoldings && typeof raw.stockHoldings === 'object' ? { ...raw.stockHoldings } : {},
    stockAvgCost: raw.stockAvgCost && typeof raw.stockAvgCost === 'object' ? { ...raw.stockAvgCost } : {},
    stockLastDividendAt:
      raw.stockLastDividendAt && typeof raw.stockLastDividendAt === 'object' ? { ...raw.stockLastDividendAt } : {},
    unlockedHonorIds: Array.isArray(raw.unlockedHonorIds) ? Array.from(new Set(raw.unlockedHonorIds)) : [],
    meritPoints: Number.isFinite(raw.meritPoints) ? Math.max(0, Math.floor(raw.meritPoints)) : 1,
    meritLevels: raw.meritLevels && typeof raw.meritLevels === 'object' ? { ...raw.meritLevels } : {},
    dailyKey: raw.dailyKey === curDayKey ? curDayKey : curDayKey,
    dailyCounters: raw.dailyKey === curDayKey && raw.dailyCounters ? { ...raw.dailyCounters } : {},
    dailyClaimedIds: raw.dailyKey === curDayKey && Array.isArray(raw.dailyClaimedIds) ? [...raw.dailyClaimedIds] : [],
    weeklyKey: raw.weeklyKey === curWeekKey ? curWeekKey : curWeekKey,
    weeklyCounters: raw.weeklyKey === curWeekKey && raw.weeklyCounters ? { ...raw.weeklyCounters } : {},
    weeklyClaimedIds: raw.weeklyKey === curWeekKey && Array.isArray(raw.weeklyClaimedIds) ? [...raw.weeklyClaimedIds] : [],
    loginStreak: advanceLoginStreak(raw.lastLoginDateKey || '', Number(raw.loginStreak) || 1, curDayKey),
    lastLoginDateKey: curDayKey,
    totalWorldBossDamage: Number.isFinite(raw.totalWorldBossDamage) ? Math.max(0, raw.totalWorldBossDamage) : 0,
    worldSeed: safeWorldSeed,
    unlockedRegionIndex: safeUnlockedRegionIndex,
    activeRegionId: safeActiveRegionId,
    regionProgress:
      raw.regionProgress && typeof raw.regionProgress === 'object' ? { ...raw.regionProgress } : {},
    earnedBadgeIds: safeBadgeIds,
    leagueClearedStage: Number.isFinite(raw.leagueClearedStage)
      ? Math.max(0, Math.min(DAO_LEAGUE_STAGES.length, Math.floor(raw.leagueClearedStage)))
      : 0,
    capturedMonsters: keptMonsters,
    activeMonsterUid: keptMonster ? keptMonster.uid : null,
    bestiarySpeciesIds: safeBestiary,
    discoveredTreasureIds: Array.isArray(raw.discoveredTreasureIds)
      ? Array.from(new Set(raw.discoveredTreasureIds.filter((id) => Boolean(NATURAL_TREASURE_MAP[id]))))
      : [],
    treasureCounts:
      raw.treasureCounts && typeof raw.treasureCounts === 'object' ? { ...raw.treasureCounts } : {},
    spiritSeals: {
      basic: Number.isFinite(raw.spiritSeals?.basic) ? Math.max(0, Math.floor(raw.spiritSeals.basic)) : 5,
      jade: Number.isFinite(raw.spiritSeals?.jade) ? Math.max(0, Math.floor(raw.spiritSeals.jade)) : 1,
      imperial: Number.isFinite(raw.spiritSeals?.imperial) ? Math.max(0, Math.floor(raw.spiritSeals.imperial)) : 0
    },
    activeWorldEncounter:
      raw.activeWorldEncounter && typeof raw.activeWorldEncounter === 'object' && raw.activeWorldEncounter.id
        ? raw.activeWorldEncounter
        : null,
    worldBattlesWon: Number.isFinite(raw.worldBattlesWon) ? Math.max(0, Math.floor(raw.worldBattlesWon)) : 0,
    worldTreasuresFound: Number.isFinite(raw.worldTreasuresFound)
      ? Math.max(0, Math.floor(raw.worldTreasuresFound))
      : 0
  };
}

export function computeCultivationStats(stateInput: GameState): DerivedCultivationStats {
  const state = stateInput.version >= 6 ? stateInput : migrateGameState(stateInput);
  const self =
    state.cultivators.find((c) => c.isSelf) || state.cultivators[state.cultivators.length - 1];
  const realm = getRealmByIndex(self.realmIndex);
  const nextRealm = self.realmIndex < REALMS.length - 1 ? REALMS[self.realmIndex + 1] : null;
  const sectRank = SECT_RANKS[self.sectRank] || SECT_RANKS.outer;

  const byId = new Map<string, Cultivator>(state.cultivators.map((c) => [c.id, c]));

  // Active Ancestral Resonances across all connected parent -> child links
  const activeResonances: ResonanceBonus[] = [];
  for (const child of state.cultivators) {
    for (const parentId of child.parentIds) {
      const parent = byId.get(parentId);
      if (!parent) continue;
      let matched = false;
      for (const pRoot of parent.roots) {
        for (const cRoot of child.roots) {
          const rel = getWuXingRelation(pRoot, cRoot);
          if (rel) {
            activeResonances.push({
              id: `res_${parent.id}_${child.id}_${pRoot}_${cRoot}`,
              fromId: parent.id,
              fromName: parent.name,
              toId: child.id,
              toName: child.name,
              fromElement: pRoot,
              toElement: cRoot,
              label: rel.label,
              bonusPct: child.isSelf ? rel.bonusPct : Math.round(rel.bonusPct * 0.55),
              isPureEcho: rel.isPureEcho
            });
            matched = true;
            break;
          }
        }
        if (matched) break;
      }
    }
  }

  const rootBonusPct =
    self.roots.length === 1 ? 35 : self.roots.length === 2 ? 24 : self.roots.length === 3 ? 18 : 14;

  let physiqueBonusPct = 0;
  let clickBonusPct = 0;
  let physiqueBreakthroughBonus = 0;
  let physiqueCombatPct = 0;

  for (const pid of self.physiqueIds) {
    const trait = PHYSIQUE_MAP[pid];
    if (!trait) continue;
    physiqueBonusPct += trait.qiBonusPct;
    clickBonusPct += trait.clickBonusPct;
    physiqueBreakthroughBonus += trait.breakthroughBonus;
    physiqueCombatPct += trait.combatBonusPct;
  }

  // Active Cultivation Method bonuses
  const activeMethod = METHOD_MAP[state.activeMethodId] || CULTIVATION_METHODS[0];
  const activeMethodLevel = Math.max(1, state.methodLevels[activeMethod.id] || 1);
  const methodEval = evaluateMethodStats(activeMethod, activeMethodLevel, self.roots);

  // Classic Xianxia systems: Meridians, Artifacts, Beasts, Dao Heart, Alignment
  const meridianBonuses = evaluateMeridianBonuses(state.meridianLevels || {});
  const equippedArtifact = state.equippedArtifactId ? ARTIFACT_MAP[state.equippedArtifactId] || null : null;
  const equippedArtifactEval = evaluateArtifactStats(
    equippedArtifact,
    equippedArtifact ? state.artifactLevels[equippedArtifact.id] || 1 : 0
  );
  const activeBeast = state.activeBeastId ? BEAST_MAP[state.activeBeastId] || null : null;
  const activeBeastEval = evaluateBeastStats(
    activeBeast,
    activeBeast ? state.beastStages[activeBeast.id] || 1 : 0
  );
  const daoHeartState = getDaoHeartState(state.daoHeart);
  const daoAlignment = getDaoAlignment(state.karma);
  // Western LitRPG + Torn World: effective attributes include Gym stats
  const effectiveAttrs: CharacterAttributes = {
    str: (state.attributes?.str || BASE_ATTRIBUTE_VALUE) + (state.gymStats?.str || 0),
    spi: (state.attributes?.spi || BASE_ATTRIBUTE_VALUE) + (state.gymStats?.spi || 0),
    con: (state.attributes?.con || BASE_ATTRIBUTE_VALUE) + (state.gymStats?.con || 0),
    agi: (state.attributes?.agi || BASE_ATTRIBUTE_VALUE) + (state.gymStats?.agi || 0),
    wil: (state.attributes?.wil || BASE_ATTRIBUTE_VALUE) + (state.gymStats?.wil || 0)
  };
  const tornBonuses = aggregateTornBonuses(state);
  const worldBonuses = evaluateWorldJourneyBonuses(state);
  const maxEnergy = 100 + tornBonuses.maxEnergyBonus + worldBonuses.maxEnergyBonus;
  const maxNerve = 25 + tornBonuses.maxNerveBonus;
  const energyRegenSec = 60; // +1 Energy / 60s (fast enough to stay lively + stacks offline)
  const nerveRegenSec = 90;  // +1 Nerve / 90s
  const estateComfort = tornBonuses.estateComfort;
  const courseSpeedPct = tornBonuses.courseSpeedPct;
  const opSuccessBonusPct = tornBonuses.opSuccessBonusPct;

  const attributeBonuses = evaluateAttributeBonuses(effectiveAttrs);
  const activeClass = state.classId ? LITRPG_CLASS_MAP[state.classId] || null : null;
  const classEval = evaluateClassStats(state.classId, state.level);
  const titleBonuses = evaluateTitleBonuses(state.unlockedTitleIds || []);
  const rankBadge = getRankBadge(self.realmIndex);
  const xpRequired = getXpForNextLevel(state.level);
  const xpGainMult = 1 + titleBonuses.xpBonusPct / 100;
  const critChancePct = Math.min(
    80,
    attributeBonuses.critChancePct +
      classEval.critChancePct +
      tornBonuses.critChancePct +
      worldBonuses.critChancePct
  );
  const riftSpeedBonusPct = Math.min(75, attributeBonuses.riftSpeedBonusPct + classEval.riftSpeedBonusPct);
  const riftLootBonusPct = classEval.riftLootBonusPct + tornBonuses.riftLootBonusPct;

  const nextTribulation = nextRealm ? getTribulationInfo(nextRealm.index) : null;
  const tribulationResist =
    meridianBonuses.tribulationResist +
    equippedArtifactEval.tribulationResist +
    activeBeastEval.tribulationResist +
    attributeBonuses.tribulationResist +
    classEval.tribulationResist +
    tornBonuses.tribulationResist;
  const alchemyBonusPct =
    meridianBonuses.alchemyBonusPct +
    daoHeartState.alchemyBonusPct +
    attributeBonuses.alchemyBonusPct +
    classEval.alchemyBonusPct +
    tornBonuses.alchemyBonusPct;
  const effectiveMaxLifespan =
    self.maxLifespan +
    meridianBonuses.lifespanBonus +
    activeBeastEval.lifespanBonus +
    attributeBonuses.lifespanBonus +
    classEval.lifespanBonus +
    tornBonuses.lifespanBonus;

  // Conquered RTS Spirit Territories bonuses
  let territoryStonePerMin = 0;
  let territoryQiBonusPct = 0;
  let territoryPowerBonusPct = 0;
  let territoryDiscipleQiPct = 0;
  for (const terr of state.territories) {
    if (!terr.conquered) continue;
    territoryStonePerMin += terr.rewardStonesPerMin;
    territoryQiBonusPct += terr.rewardQiBonusPct;
    territoryPowerBonusPct += terr.rewardPowerBonusPct;
    territoryDiscipleQiPct += terr.rewardDiscipleQiPct;
  }

  // Upward Disciple -> Master Pyramid Solver
  const totalTributeAmpPct =
    methodEval.discipleTributeBonusPct +
    meridianBonuses.discipleTributePct +
    equippedArtifactEval.discipleTributePct +
    daoAlignment.discipleTributePct +
    classEval.discipleTributePct +
    tornBonuses.discipleTributePct;

  const effectiveDiscipleQiPct = methodEval.discipleQiPct + classEval.discipleQiPct;

  const pyramid = computeDisciplePyramid(
    state.disciples,
    totalTributeAmpPct,
    effectiveDiscipleQiPct,
    territoryDiscipleQiPct
  );

  const ancestors = state.cultivators.filter((c) => !c.isSelf);
  const totalInheritedContribution = ancestors.reduce((acc, a) => {
    const genFactor = Math.max(0.5, 1 - (self.generation - a.generation - 1) * 0.12);
    return acc + (a.inheritedContribution || Math.round(a.cultivationPower * 0.22)) * genFactor;
  }, 0);

  const ancestralPowerBonusPct = Math.round(totalInheritedContribution * 0.35);
  const resonanceBonusPct = activeResonances.reduce((acc, r) => acc + r.bonusPct, 0);
  const sectBonusPct = sectRank.qiBonusPct;
  const rebirthBonusPct = state.lineageRebirthBonusPct || 0;

  const ancestralMultiplier =
    1 + (ancestralPowerBonusPct + resonanceBonusPct + rebirthBonusPct) / 100;

  const baseQiRate = 2.6 + self.realmIndex * 2.4 + Math.pow(self.realmIndex, 1.8) * 1.4;
  const totalQiMultiplier =
    (1 +
      (rootBonusPct +
        physiqueBonusPct +
        sectBonusPct +
        methodEval.qiBonusPct +
        territoryQiBonusPct +
        meridianBonuses.qiBonusPct +
        equippedArtifactEval.qiBonusPct +
        activeBeastEval.qiBonusPct +
        daoHeartState.qiBonusPct +
        daoAlignment.qiBonusPct +
        attributeBonuses.qiBonusPct +
        classEval.qiBonusPct +
        titleBonuses.qiBonusPct +
        tornBonuses.qiBonusPct +
        worldBonuses.qiBonusPct) /
        100) *
    ancestralMultiplier;

  const qiPerSec = Number(
    (
      baseQiRate * totalQiMultiplier * worldBonuses.badgePowerMult +
      pyramid.discipleTributeQiPerSec * worldBonuses.badgePowerMult
    ).toFixed(1)
  );
  const qiPerClick = Math.max(
    4,
    Math.round(
      (5 + self.realmIndex * 4.5 + qiPerSec * 0.42) *
        (1 + (clickBonusPct + meridianBonuses.clickBonusPct + attributeBonuses.clickBonusPct) / 100)
    )
  );

  // Ancestor breakthrough blessings
  let ancestorBreakthroughBonus = 0;
  for (const anc of ancestors) {
    if (anc.physiqueIds.includes('dual_pupils')) ancestorBreakthroughBonus += 0.04;
    if (anc.physiqueIds.includes('chaos_dao_embryo')) ancestorBreakthroughBonus += 0.05;
    if (anc.realmIndex >= 5) ancestorBreakthroughBonus += 0.015;
  }
  ancestorBreakthroughBonus = Math.min(0.22, ancestorBreakthroughBonus);

  const tribDefBtBonus = nextTribulation ? Math.min(0.12, tribulationResist / 100) : 0;
  const rootBreakthroughBonus = self.roots.length === 1 ? 0.08 : self.roots.length === 2 ? 0.04 : 0.01;
  const breakthroughChance = nextRealm
    ? Math.min(
        0.99,
        Math.max(
          0.1,
          nextRealm.baseSuccessChance +
            rootBreakthroughBonus +
            physiqueBreakthroughBonus +
            methodEval.breakthroughBonus +
            meridianBonuses.breakthroughBonus +
            equippedArtifactEval.breakthroughBonus +
            daoHeartState.breakthroughBonus +
            daoAlignment.breakthroughBonus +
            attributeBonuses.breakthroughBonus +
            classEval.breakthroughBonus +
            titleBonuses.breakthroughBonus +
            tornBonuses.breakthroughBonus +
            worldBonuses.breakthroughBonus +
            tribDefBtBonus +
            ancestorBreakthroughBonus +
            pyramid.discipleBreakthroughBonus +
            state.breakthroughPillBuff
        )
      )
    : 0;

  const disciplePowerMultPct = 0;
  const realmBase = realm.powerBase;
  const cultivationBonus = Math.round(Math.max(0, self.cultivationPower * 1.15));
  const methodPowerPct = methodEval.powerBonusPct;
  const sectPowerPct = Math.round(sectRank.qiBonusPct * 0.65);
  const resPowerPct = Math.round(resonanceBonusPct * 0.5);

  const ownComputedPower =
    (realmBase + cultivationBonus) *
    (1 +
      (methodPowerPct +
        physiqueCombatPct +
        sectPowerPct +
        territoryPowerBonusPct +
        meridianBonuses.powerBonusPct +
        equippedArtifactEval.powerBonusPct +
        activeBeastEval.powerBonusPct +
        daoAlignment.powerBonusPct +
        attributeBonuses.powerBonusPct +
        classEval.powerBonusPct +
        titleBonuses.powerBonusPct +
        tornBonuses.powerBonusPct +
        worldBonuses.powerBonusPct) /
        100) *
    (1 + resPowerPct / 100) *
    worldBonuses.badgePowerMult;

  const combatPower = Math.round(
    ownComputedPower + pyramid.discipleTributePower * worldBonuses.badgePowerMult
  );

  const discipleCap = Math.min(
    22,
    3 +
      Math.floor(self.realmIndex / 2) +
      sectRank.order +
      classEval.extraDiscipleCap +
      tornBonuses.discipleCapBonus +
      worldBonuses.discipleCapBonus
  );
  const grandDiscipleCapPerElder = 2;

  const lifespanExhausted = self.age >= effectiveMaxLifespan && realm.index < REALMS.length - 1;
  const canBreakthrough = Boolean(nextRealm && state.qi >= realm.qiRequired && !lifespanExhausted);
  const canFoundNextGeneration =
    self.realmIndex >= FOUNDATION_REALM_INDEX || self.age >= effectiveMaxLifespan - 5;

  const rawStonePerMin = sectRank.stonePerMin + territoryStonePerMin + pyramid.discipleStonePerMin;
  const totalStonePerMin = Math.round(
    rawStonePerMin *
      (1 + (daoAlignment.stoneBonusPct + classEval.stoneBonusPct + titleBonuses.stoneBonusPct + tornBonuses.stoneBonusPct) / 100)
  );

  return {
    self,
    realm,
    nextRealm,
    sectRank,
    qiPerSec,
    qiPerClick,
    rootBonusPct,
    physiqueBonusPct,
    sectBonusPct,
    ancestralPowerBonusPct,
    resonanceBonusPct,
    rebirthBonusPct,
    ancestralMultiplier,
    activeResonances,
    breakthroughChance,
    combatPower,
    canBreakthrough,
    canFoundNextGeneration,
    lifespanExhausted,
    ancestorBreakthroughBonus,
    activeMethod,
    activeMethodLevel: methodEval.level,
    methodAffinityActive: methodEval.affinityActive,
    methodQiBonusPct: methodEval.qiBonusPct,
    methodPowerBonusPct: methodEval.powerBonusPct,
    methodBreakthroughBonus: methodEval.breakthroughBonus,
    methodDiscipleQiPct: effectiveDiscipleQiPct,
    discipleCap,
    grandDiscipleCapPerElder,
    discipleEffectivePowers: pyramid.discipleEffectivePowers,
    discipleTributePowerById: pyramid.discipleTributePowerById,
    discipleTributeQiById: pyramid.discipleTributeQiById,
    discipleTributePower: pyramid.discipleTributePower,
    discipleTributeQiPerSec: pyramid.discipleTributeQiPerSec,
    discipleStonePerMin: pyramid.discipleStonePerMin,
    discipleBreakthroughBonus: pyramid.discipleBreakthroughBonus,
    territoryStonePerMin,
    territoryQiBonusPct,
    territoryPowerBonusPct,
    territoryDiscipleQiPct,
    totalStonePerMin,
    daoHeartState,
    daoAlignment,
    meridianBonuses,
    equippedArtifact,
    equippedArtifactEval,
    activeBeast,
    activeBeastEval,
    tribulationResist,
    alchemyBonusPct,
    effectiveMaxLifespan,
    nextTribulation,
    rankBadge,
    xpRequired,
    xpGainMult,
    critChancePct,
    riftSpeedBonusPct,
    riftLootBonusPct,
    attributeBonuses,
    activeClass,
    classEval,
    titleBonuses,
    maxEnergy,
    maxNerve,
    energyRegenSec,
    nerveRegenSec,
    estateComfort,
    courseSpeedPct,
    opSuccessBonusPct,
    tornBonuses,
    worldBonuses,
    powerBreakdown: {
      realmBase,
      cultivationBonus,
      methodBonusPct: methodPowerPct,
      physiqueBonusPct: physiqueCombatPct,
      sectBonusPct: sectPowerPct,
      resonanceBonusPct: resPowerPct,
      territoryBonusPct: territoryPowerBonusPct,
      meridianBonusPct: meridianBonuses.powerBonusPct,
      artifactBonusPct: equippedArtifactEval.powerBonusPct,
      beastBonusPct: activeBeastEval.powerBonusPct,
      alignmentBonusPct: daoAlignment.powerBonusPct,
      attributeBonusPct: attributeBonuses.powerBonusPct,
      classBonusPct: classEval.powerBonusPct,
      titleBonusPct: titleBonuses.powerBonusPct,
      tornBonusPct: tornBonuses.powerBonusPct,
      worldBonusPct: worldBonuses.powerBonusPct,
      discipleTributePower: pyramid.discipleTributePower,
      disciplePowerMultPct,
      totalPower: combatPower,
      tierTitle: getPowerTierTitle(combatPower)
    }
  };
}

export function resolveCloudSyncDecision(params: {
  hadLocalSave: boolean;
  localSavedAt: number;
  serverSave: GameState | null;
  serverSavedAt: number;
}): 'use_server' | 'push_local' {
  const { hadLocalSave, localSavedAt, serverSave, serverSavedAt } = params;
  if (!serverSave) return 'push_local';
  if (!hadLocalSave) return 'use_server';
  if (serverSavedAt > localSavedAt + 2000) return 'use_server';
  return 'push_local';
}

export function applyOfflineCatchup(
  rawState: GameState,
  now = Date.now()
): { state: GameState; offlineGainText: string | null } {
  const migrated = migrateGameState(rawState);
  const stats = computeCultivationStats(migrated);
  const elapsedSec = Math.min(
    MAX_OFFLINE_SECONDS,
    Math.max(0, Math.floor((now - (migrated.lastSavedAt || now)) / 1000))
  );
  if (elapsedSec >= 15 && !stats.lifespanExhausted) {
    const gainedQi = Math.round(elapsedSec * stats.qiPerSec * 0.55);
    const gainedStones = Math.max(0, Math.floor((elapsedSec / 60) * stats.totalStonePerMin * 0.5));
    const updatedDisciples = migrated.disciples.map((d) => {
      const dRate = getDiscipleQiGainPerSec(
        d,
        evaluateMethodStats(stats.activeMethod, stats.activeMethodLevel, stats.self.roots).discipleQiPct,
        stats.territoryDiscipleQiPct
      );
      const nextQi = d.qi + dRate * elapsedSec * 0.45;
      return {
        ...d,
        qi: nextQi,
        power: Math.max(d.power, getDisciplePersonalPower(d.realmIndex, d.potential, nextQi))
      };
    });
    const offlineExtra: Partial<GameState> = {};
    let extraMsg = '';
    const nextExp = migrated.activeExpedition;
    if (nextExp) {
      const gainPct =
        (elapsedSec / Math.max(1, nextExp.durationSeconds)) *
        100 *
        (1 + stats.riftSpeedBonusPct / 100);
      const nextProg = Math.min(100, nextExp.progress + gainPct);
      const realmDef = SECRET_REALM_MAP[nextExp.secretRealmId];
      if (nextProg >= 100 && realmDef) {
        const report = resolveSecretRealmExpedition(
          realmDef,
          stats.combatPower,
          stats.realm.qiRequired,
          stats.activeBeastEval.herbYieldPct + stats.riftLootBonusPct
        );
        offlineExtra.activeExpedition = null;
        offlineExtra.completedExpeditions = migrated.completedExpeditions + 1;
        offlineExtra.lastExpeditionReport = report;
        offlineExtra.spiritHerbs = migrated.spiritHerbs + report.herbsGained;
        offlineExtra.refiningEssence = migrated.refiningEssence + report.essenceGained;
        offlineExtra.daoHeart = Math.max(0, Math.min(100, migrated.daoHeart + report.daoHeartDelta));
        offlineExtra.clearedSecretRealmIds = Array.from(
          new Set([...migrated.clearedSecretRealmIds, realmDef.id])
        );
        extraMsg = ` • ${realmDef.name} cleared (+${report.herbsGained} Herbs, +${report.essenceGained} Essence)`;
      } else {
        offlineExtra.activeExpedition = { ...nextExp, progress: nextProg };
      }
    }

    const energyGain = elapsedSec / stats.energyRegenSec;
    const nerveGain = elapsedSec / stats.nerveRegenSec;
    let nextActiveCourse = migrated.activeCourse;
    let nextCompletedCourses = migrated.completedCourseIds;
    if (nextActiveCourse && now >= nextActiveCourse.endsAt) {
      const doneCourse = ACADEMY_COURSE_MAP[nextActiveCourse.courseId];
      if (doneCourse && !nextCompletedCourses.includes(doneCourse.id)) {
        nextCompletedCourses = [...nextCompletedCourses, doneCourse.id];
        extraMsg += ` • Completed Course: ${doneCourse.name}`;
      }
      nextActiveCourse = null;
    }

    const updated: GameState = {
      ...migrated,
      ...offlineExtra,
      energy: Math.min(stats.maxEnergy, migrated.energy + energyGain),
      nerve: Math.min(stats.maxNerve, migrated.nerve + nerveGain),
      activeCourse: nextActiveCourse,
      completedCourseIds: nextCompletedCourses,
      qi: migrated.qi + gainedQi + (offlineExtra.lastExpeditionReport?.qiGained || 0),
      totalQiEarned:
        migrated.totalQiEarned + gainedQi + (offlineExtra.lastExpeditionReport?.qiGained || 0),
      spiritStones:
        migrated.spiritStones + gainedStones + (offlineExtra.lastExpeditionReport?.stonesGained || 0),
      disciples: updatedDisciples,
      lastSavedAt: now
    };
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    return {
      state: updated,
      offlineGainText: `Meditation offline (${mins}m): +${gainedQi.toLocaleString()} Essence${
        gainedStones > 0 ? `, +${gainedStones} Spirit Stones` : ''
      }${extraMsg}`
    };
  }
  return { state: { ...migrated, lastSavedAt: now }, offlineGainText: null };
}

function loadStateForUser(userId: string | number): {
  state: GameState;
  offlineGainText: string | null;
  hadLocalSave: boolean;
  initialLocalSavedAt: number;
} {
  const key = getSaveKey(userId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidGameState(parsed)) {
        const initialLocalSavedAt = Number(parsed.lastSavedAt) || 0;
        const caughtUp = applyOfflineCatchup(parsed);
        return {
          ...caughtUp,
          hadLocalSave: true,
          initialLocalSavedAt
        };
      }
    }
  } catch {
    // Corrupted save falls back to fresh lineage
  }
  return {
    state: createInitialGameState(),
    offlineGainText: null,
    hadLocalSave: false,
    initialLocalSavedAt: 0
  };
}

export function useGameState(userId: string | number) {
  const isLocalPreview = String(userId) === 'local_dev_preview';
  const initialLoad = useMemo(() => loadStateForUser(userId), [userId]);
  const [state, setState] = useState<GameState>(initialLoad.state);
  const [activeEvent, setActiveEvent] = useState<CultivationEvent | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastTrialResult, setLastTrialResult] = useState<LastTrialResult | null>(null);
  const [breakthroughFlash, setBreakthroughFlash] = useState(false);
  const [cloudSync, setCloudSync] = useState<CloudSyncState>(() => ({
    status: isLocalPreview ? 'local' : 'idle',
    lastSyncedAt: null,
    errorText: null
  }));

  const stateRef = useRef(state);
  stateRef.current = state;
  const activeEventRef = useRef(activeEvent);
  activeEventRef.current = activeEvent;
  const cloudReadyRef = useRef(false);
  const pushInFlightRef = useRef(false);
  const quickSyncTimerRef = useRef<number | null>(null);
  const prevMilestoneKeyRef = useRef<string | null>(null);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'jade') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const persistLocalSnapshot = useCallback(
    (snapshot: GameState) => {
      try {
        localStorage.setItem(getSaveKey(userId), JSON.stringify(snapshot));
      } catch {
        // Ignore quota errors cleanly
      }
    },
    [userId]
  );

  const pushToCloud = useCallback(
    async (
      snapshotOverride?: GameState,
      opts?: { force?: boolean; keepalive?: boolean; silent?: boolean }
    ): Promise<boolean> => {
      if (isLocalPreview) {
        setCloudSync({ status: 'local', lastSyncedAt: null, errorText: null });
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setCloudSync((prev) => ({
          status: 'offline',
          lastSyncedAt: prev.lastSyncedAt,
          errorText: 'Offline — progress cached locally'
        }));
        return false;
      }
      if (pushInFlightRef.current && !opts?.force && !opts?.keepalive) {
        return false;
      }

      const now = Date.now();
      const base = snapshotOverride || stateRef.current;
      const payloadSave: GameState = { ...base, lastSavedAt: now };
      const combatPower = computeCultivationStats(payloadSave).combatPower;
      pushInFlightRef.current = true;
      if (!opts?.silent) {
        setCloudSync((prev) => ({ status: 'syncing', lastSyncedAt: prev.lastSyncedAt, errorText: null }));
      }

      try {
        const res = await fetch('/api/taorpg/save', {
          method: 'PUT',
          credentials: 'include',
          keepalive: Boolean(opts?.keepalive),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            save: payloadSave,
            force: Boolean(opts?.force),
            combatPower
          })
        });

        if (res.status === 409 && !opts?.force) {
          const data = await res.json().catch(() => null);
          if (data?.serverSave && isValidGameState(data.serverSave)) {
            const adopted = applyOfflineCatchup(data.serverSave, now);
            persistLocalSnapshot(adopted.state);
            setState(adopted.state);
            setCloudSync({ status: 'synced', lastSyncedAt: now, errorText: null });
            pushToast('Synced newer cloud save from Manifest database!', 'gold');
            return true;
          }
        }

        if (!res.ok) {
          setCloudSync((prev) => ({
            status: res.status === 401 ? 'offline' : 'error',
            lastSyncedAt: prev.lastSyncedAt,
            errorText: res.status === 401 ? 'Sign in online to sync' : `Sync failed (${res.status})`
          }));
          return false;
        }

        persistLocalSnapshot(payloadSave);
        setCloudSync({ status: 'synced', lastSyncedAt: now, errorText: null });
        return true;
      } catch {
        setCloudSync((prev) => ({
          status: 'offline',
          lastSyncedAt: prev.lastSyncedAt,
          errorText: 'Offline — progress cached locally'
        }));
        return false;
      } finally {
        pushInFlightRef.current = false;
      }
    },
    [isLocalPreview, persistLocalSnapshot, pushToast]
  );

  const syncNow = useCallback(async () => {
    const ok = await pushToCloud(undefined, { force: false });
    if (ok) {
      pushToast('Synced all stats to Manifest database!', 'jade');
    } else if (isLocalPreview) {
      pushToast('Local preview saves in browser only.', 'gold');
    } else {
      pushToast('Could not reach Manifest database right now — saved locally.', 'gold');
    }
  }, [isLocalPreview, pushToCloud, pushToast]);

  useEffect(() => {
    if (initialLoad.offlineGainText) {
      pushToast(initialLoad.offlineGainText, 'gold');
    }
  }, [initialLoad.offlineGainText, pushToast]);

  // Reload state & run initial Manifest DB cloud handshake whenever userId changes
  useEffect(() => {
    const loaded = loadStateForUser(userId);
    setState(loaded.state);
    setActiveEvent(null);
    setLastTrialResult(null);
    cloudReadyRef.current = false;
    prevMilestoneKeyRef.current = null;

    if (isLocalPreview) {
      setCloudSync({ status: 'local', lastSyncedAt: null, errorText: null });
      return;
    }

    let cancelled = false;
    const bootstrapCloudSync = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        cloudReadyRef.current = true;
        setCloudSync({ status: 'offline', lastSyncedAt: null, errorText: 'Offline — progress cached locally' });
        return;
      }

      setCloudSync({ status: 'syncing', lastSyncedAt: null, errorText: null });
      try {
        const res = await fetch('/api/taorpg/save', { credentials: 'include' });
        if (cancelled) return;
        if (!res.ok) {
          cloudReadyRef.current = true;
          setCloudSync({
            status: res.status === 401 ? 'offline' : 'error',
            lastSyncedAt: null,
            errorText: res.status === 401 ? 'Sign in online to sync' : `Sync check failed (${res.status})`
          });
          return;
        }
        const data = await res.json();
        if (cancelled) return;

        const serverSave =
          data?.save && isValidGameState(data.save) ? (data.save as GameState) : null;
        const serverSavedAt = Number(data?.clientSavedAt) || 0;
        const decision = resolveCloudSyncDecision({
          hadLocalSave: loaded.hadLocalSave,
          localSavedAt: loaded.initialLocalSavedAt,
          serverSave,
          serverSavedAt
        });

        if (decision === 'use_server' && serverSave) {
          const adopted = applyOfflineCatchup(serverSave);
          persistLocalSnapshot(adopted.state);
          setState(adopted.state);
          cloudReadyRef.current = true;
          setCloudSync({ status: 'synced', lastSyncedAt: Date.now(), errorText: null });
          pushToast(
            adopted.offlineGainText
              ? `Loaded cloud save • ${adopted.offlineGainText}`
              : 'Loaded your cloud save from Manifest database!',
            'jade'
          );
        } else {
          cloudReadyRef.current = true;
          await pushToCloud(loaded.state, { force: !serverSave, silent: false });
        }
      } catch {
        if (cancelled) return;
        cloudReadyRef.current = true;
        setCloudSync({
          status: 'offline',
          lastSyncedAt: null,
          errorText: 'Offline — progress cached locally'
        });
      }
    };

    bootstrapCloudSync();
    return () => {
      cancelled = true;
    };
  }, [isLocalPreview, persistLocalSnapshot, pushToCloud, pushToast, userId]);

  const stats = useMemo(() => computeCultivationStats(state), [state]);

  // Persist save regularly to localStorage (offline-first cache)
  useEffect(() => {
    persistLocalSnapshot({ ...state, lastSavedAt: Date.now() });
  }, [persistLocalSnapshot, state]);

  // Quick debounced cloud push after major milestones (level up, breakthrough, class, trial, relic, etc.)
  const milestoneKey = useMemo(() => {
    const channelSum = Object.values(state.meridianLevels || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    return [
      state.level,
      state.highestRealmIndex,
      state.generation,
      state.classId || '',
      state.totalTrialsWon || 0,
      state.totalPillsBrewed || 0,
      state.completedExpeditions || 0,
      state.unlockedArtifactIds.length,
      state.unlockedBeastIds.length,
      state.unlockedTitleIds.length,
      state.disciples.length,
      state.completedCourseIds.length,
      state.unlockedHonorIds.length,
      state.ownedEstateIds.length,
      state.careerTrackId || '',
      state.careerRankIndex,
      state.meritPoints,
      state.earnedBadgeIds.length,
      state.leagueClearedStage,
      state.bestiarySpeciesIds.length,
      state.discoveredTreasureIds.length,
      state.capturedMonsters.length,
      Object.values(state.stockHoldings || {}).reduce((s, n) => s + (Number(n) || 0), 0),
      channelSum
    ].join('|');
  }, [
    state.bestiarySpeciesIds.length,
    state.capturedMonsters.length,
    state.careerRankIndex,
    state.careerTrackId,
    state.classId,
    state.completedCourseIds.length,
    state.completedExpeditions,
    state.disciples.length,
    state.discoveredTreasureIds.length,
    state.earnedBadgeIds.length,
    state.generation,
    state.highestRealmIndex,
    state.leagueClearedStage,
    state.level,
    state.meridianLevels,
    state.meritPoints,
    state.ownedEstateIds.length,
    state.stockHoldings,
    state.totalPillsBrewed,
    state.totalTrialsWon,
    state.unlockedArtifactIds.length,
    state.unlockedBeastIds.length,
    state.unlockedHonorIds.length,
    state.unlockedTitleIds.length
  ]);

  useEffect(() => {
    if (prevMilestoneKeyRef.current === null) {
      prevMilestoneKeyRef.current = milestoneKey;
      return;
    }
    if (prevMilestoneKeyRef.current === milestoneKey) return;
    prevMilestoneKeyRef.current = milestoneKey;
    if (isLocalPreview || !cloudReadyRef.current) return;

    if (quickSyncTimerRef.current) {
      window.clearTimeout(quickSyncTimerRef.current);
    }
    quickSyncTimerRef.current = window.setTimeout(() => {
      pushToCloud(undefined, { silent: true });
    }, 1200);
    return () => {
      if (quickSyncTimerRef.current) {
        window.clearTimeout(quickSyncTimerRef.current);
      }
    };
  }, [isLocalPreview, milestoneKey, pushToCloud]);

  // Periodic 15s Manifest DB sync + flush on online / hidden / pagehide
  useEffect(() => {
    if (isLocalPreview) return;

    const interval = window.setInterval(() => {
      if (cloudReadyRef.current && navigator.onLine !== false) {
        pushToCloud(undefined, { silent: true });
      }
    }, 15000);

    const handleOnline = () => {
      if (cloudReadyRef.current) {
        pushToCloud(undefined, { silent: false });
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && cloudReadyRef.current) {
        pushToCloud(undefined, { keepalive: true, silent: true });
      }
    };
    const handlePageHide = () => {
      if (cloudReadyRef.current) {
        pushToCloud(undefined, { keepalive: true, silent: true });
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isLocalPreview, pushToCloud]);

  const appendChronicle = useCallback(
    (
      prev: GameState,
      text: string,
      tone: GameState['chronicle'][number]['tone'] = 'normal'
    ): GameState['chronicle'] => {
      const entry = {
        id: makeId('chr'),
        year: Math.floor(prev.sectYear),
        text,
        tone
      };
      return [entry, ...prev.chronicle].slice(0, 40);
    },
    []
  );

  // 250ms simulation tick: Qi, Stones, Disciples auto-growth, RTS Territory raids, Events
  useEffect(() => {
    let tickCount = 0;
    const timer = window.setInterval(() => {
      tickCount += 1;
      const conqueredNotices: string[] = [];
      const expeditionNotices: string[] = [];
      let tickLevelNotice: string | null = null;
      const tickTitleNotices: string[] = [];

      setState((prev) => {
        const s = computeCultivationStats(prev);
        if (s.lifespanExhausted) return prev;

        const dt = 0.25;
        const qiGain = s.qiPerSec * dt;
        const stoneGain = (s.totalStonePerMin / 60) * dt;
        const ageGain = activeEventRef.current ? 0 : 0.035;

        const methodEval = evaluateMethodStats(
          s.activeMethod,
          s.activeMethodLevel,
          s.self.roots
        );

        const updatedCultivators = prev.cultivators.map((c) => {
          if (!c.isSelf) return c;
          const nextAge = Math.min(s.effectiveMaxLifespan, c.age + ageGain);
          return {
            ...c,
            age: nextAge,
            cultivationPower: computeNextSelfCultivationPower(
              c.cultivationPower,
              s.realm.powerBase,
              prev.totalQiEarned + qiGain
            )
          };
        });

        const updatedDisciples = prev.disciples.map((d) => {
          const dRate = getDiscipleQiGainPerSec(
            d,
            methodEval.discipleQiPct,
            s.territoryDiscipleQiPct
          );
          let nextQi = d.qi + dRate * dt;
          let nextRealm = d.realmIndex;

          const req = getDiscipleQiRequired(nextRealm);
          if (
            prev.autoAdvanceDisciples &&
            nextRealm < s.self.realmIndex &&
            nextRealm < REALMS.length - 1 &&
            nextQi >= req
          ) {
            nextQi -= req;
            nextRealm += 1;
          }

          return {
            ...d,
            qi: nextQi,
            realmIndex: nextRealm,
            power: Math.max(d.power, getDisciplePersonalPower(nextRealm, d.potential, nextQi))
          };
        });

        // Compute raiding squad powers per territory for RTS conquest progression
        const pyramid = computeDisciplePyramid(
          updatedDisciples,
          methodEval.discipleTributeBonusPct,
          methodEval.discipleQiPct,
          s.territoryDiscipleQiPct
        );

        let nextChronicle = prev.chronicle;
        const updatedTerritories = prev.territories.map((terr) => {
          if (terr.conquered) return terr;
          const squadPower = pyramid.territorySquadPowers[terr.id] || 0;
          if (squadPower <= 0) return terr;
          const ratio = Math.max(0.25, Math.min(3.5, squadPower / Math.max(1, terr.requiredPower)));
          const gainPct = (dt / Math.max(8, terr.siegeSeconds)) * 100 * ratio;
          const nextProgress = Math.min(100, terr.progress + gainPct);
          if (nextProgress >= 100) {
            conqueredNotices.push(terr.name);
            nextChronicle = [
              {
                id: makeId('chr'),
                year: Math.floor(prev.sectYear),
                text: `Disciples conquered ${terr.name}! (+${terr.rewardStonesPerMin} Stones/min, +${terr.rewardPowerBonusPct}% Power)`,
                tone: 'sect' as const
              },
              ...nextChronicle
            ].slice(0, 40);
            return { ...terr, progress: 100, conquered: true };
          }
          return { ...terr, progress: nextProgress };
        });

        // If a territory was just conquered, recall raiders on that territory back to tribute
        const conqueredIds = new Set(updatedTerritories.filter((t) => t.conquered).map((t) => t.id));
        const finalDisciples =
          conqueredNotices.length > 0
            ? updatedDisciples.map((d) =>
                d.assignment === 'raid' && d.assignedTerritoryId && conqueredIds.has(d.assignedTerritoryId)
                  ? { ...d, assignment: 'tribute' as DiscipleAssignment, assignedTerritoryId: undefined }
                  : d
              )
            : updatedDisciples;

        // Advance active Mystic Rift expedition (accelerated by AGI + Spellblade speed!)
        let nextExpedition = prev.activeExpedition;
        let nextHerbs = prev.spiritHerbs;
        let nextEssence = prev.refiningEssence;
        let extraExpQi = 0;
        let extraExpStones = 0;
        let extraExpXp = 0;
        let nextDaoHeart = prev.daoHeart < 75 ? Math.min(75, prev.daoHeart + 0.02) : prev.daoHeart;
        let nextCompletedExp = prev.completedExpeditions;
        let nextLastReport = prev.lastExpeditionReport;
        let nextClearedRealms = prev.clearedSecretRealmIds;

        if (nextExpedition) {
          const realmDef = SECRET_REALM_MAP[nextExpedition.secretRealmId];
          const expGainPct =
            (dt / Math.max(1, nextExpedition.durationSeconds)) *
            100 *
            (1 + s.riftSpeedBonusPct / 100);
          const nextExpProg = Math.min(100, nextExpedition.progress + expGainPct);
          if (nextExpProg >= 100 && realmDef) {
            const report = resolveSecretRealmExpedition(
              realmDef,
              s.combatPower,
              s.realm.qiRequired,
              s.activeBeastEval.herbYieldPct + s.riftLootBonusPct
            );
            nextExpedition = null;
            nextHerbs += report.herbsGained;
            nextEssence += report.essenceGained;
            extraExpStones = report.stonesGained;
            extraExpQi = report.qiGained;
            extraExpXp = Math.round((35 + realmDef.minRealmIndex * 18) * s.xpGainMult);
            nextDaoHeart = Math.max(0, Math.min(100, nextDaoHeart + report.daoHeartDelta));
            nextCompletedExp += 1;
            nextLastReport = report;
            if (!nextClearedRealms.includes(realmDef.id)) {
              nextClearedRealms = [...nextClearedRealms, realmDef.id];
            }
            expeditionNotices.push(
              `Rift Cleared: ${realmDef.name}! +${report.herbsGained} Herbs, +${report.essenceGained} Essence, +${extraExpXp} XP`
            );
            nextChronicle = [
              {
                id: makeId('chr'),
                year: Math.floor(prev.sectYear),
                text: `Cleared ${realmDef.name} (${realmDef.cnName}): +${report.herbsGained} Herbs, +${report.essenceGained} Essence, +${extraExpXp} XP.`,
                tone: 'event' as const
              },
              ...nextChronicle
            ].slice(0, 40);
          } else {
            nextExpedition = { ...nextExpedition, progress: nextExpProg };
          }
        }

        // System XP & automatic Level-Up / Title checks
        const passiveXp = (1.1 + s.self.realmIndex * 0.45) * dt * s.xpGainMult;
        const lvRes = applyXpGain(prev.level, prev.xp, passiveXp + extraExpXp);
        let nextUnspent = prev.unspentStatPoints;
        let finalCultivators = updatedCultivators;
        if (lvRes.levelsGained > 0) {
          const pts = lvRes.levelsGained * 3;
          nextUnspent += pts;
          finalCultivators = updatedCultivators.map((c) =>
            c.isSelf ? { ...c, cultivationPower: c.cultivationPower + lvRes.levelsGained * 5 } : c
          );
          tickLevelNotice = `[SYSTEM] LEVEL UP! Lv.${lvRes.level} (+${pts} Stat Pts${
            lvRes.level >= 2 && !prev.classId ? ' • Class Ready!' : ''
          })`;
          nextChronicle = [
            {
              id: makeId('chr'),
              year: Math.floor(prev.sectYear),
              text: `[SYSTEM] Reached Level ${lvRes.level}! Gained +${pts} Attribute Points.`,
              tone: 'breakthrough' as const
            },
            ...nextChronicle
          ].slice(0, 40);
        }

        // Real-time Energy/Nerve regen + Academy Course auto-completion
        const nextEnergy = Math.min(s.maxEnergy, (prev.energy || 0) + dt / s.energyRegenSec);
        const nextNerve = Math.min(s.maxNerve, (prev.nerve || 0) + dt / s.nerveRegenSec);
        let nextCourse = prev.activeCourse;
        let nextCompletedCourses = prev.completedCourseIds;
        if (nextCourse && Date.now() >= nextCourse.endsAt) {
          const courseDef = ACADEMY_COURSE_MAP[nextCourse.courseId];
          if (courseDef && !nextCompletedCourses.includes(courseDef.id)) {
            nextCompletedCourses = [...nextCompletedCourses, courseDef.id];
            tickTitleNotices.push(`[ACADEMY] Completed ${courseDef.name}! (${courseDef.summary})`);
            nextChronicle = [
              {
                id: makeId('chr'),
                year: Math.floor(prev.sectYear),
                text: `[ACADEMY] Graduated ${courseDef.name}: ${courseDef.summary}.`,
                tone: 'breakthrough' as const
              },
              ...nextChronicle
            ].slice(0, 40);
          }
          nextCourse = null;
        }

        // Daily / Weekly key check
        const dkNow = getUtcDateKey();
        const wkNow = getUtcWeekKey();
        const nextDraft: GameState = {
          ...prev,
          qi: prev.qi + qiGain + extraExpQi,
          totalQiEarned: prev.totalQiEarned + qiGain + extraExpQi,
          spiritStones: prev.spiritStones + stoneGain + extraExpStones,
          spiritHerbs: nextHerbs,
          refiningEssence: nextEssence,
          daoHeart: nextDaoHeart,
          energy: nextEnergy,
          nerve: nextNerve,
          activeCourse: nextCourse,
          completedCourseIds: nextCompletedCourses,
          activeExpedition: nextExpedition,
          completedExpeditions: nextCompletedExp,
          lastExpeditionReport: nextLastReport,
          clearedSecretRealmIds: nextClearedRealms,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: nextUnspent,
          dailyKey: dkNow,
          dailyCounters: prev.dailyKey === dkNow ? prev.dailyCounters : {},
          dailyClaimedIds: prev.dailyKey === dkNow ? prev.dailyClaimedIds : [],
          weeklyKey: wkNow,
          weeklyCounters: prev.weeklyKey === wkNow ? prev.weeklyCounters : {},
          weeklyClaimedIds: prev.weeklyKey === wkNow ? prev.weeklyClaimedIds : [],
          loginStreak: advanceLoginStreak(prev.lastLoginDateKey, prev.loginStreak, dkNow),
          lastLoginDateKey: dkNow,
          sectYear: prev.sectYear + ageGain,
          cultivators: finalCultivators,
          disciples: finalDisciples,
          territories: updatedTerritories,
          chronicle: nextChronicle,
          lastSavedAt: tickCount % 16 === 0 ? Date.now() : prev.lastSavedAt
        };

        const newlyUnlocked = checkNewTitles(nextDraft);
        if (newlyUnlocked.length > 0) {
          for (const t of newlyUnlocked) {
            tickTitleNotices.push(`[TITLE] ${t.name} unlocked! (${t.bonusText})`);
          }
          nextDraft.unlockedTitleIds = [
            ...prev.unlockedTitleIds,
            ...newlyUnlocked.map((t) => t.id)
          ];
        }

        const newHonors = checkNewHonors(nextDraft, s);
        if (newHonors.length > 0) {
          let meritGain = 0;
          for (const h of newHonors) {
            meritGain += h.meritReward;
            tickTitleNotices.push(`[HONOR] ${h.name}! (+${h.meritReward} Merit)`);
          }
          nextDraft.unlockedHonorIds = [...prev.unlockedHonorIds, ...newHonors.map((h) => h.id)];
          nextDraft.meritPoints = (prev.meritPoints || 0) + meritGain;
        }
        return nextDraft;
      });

      if (conqueredNotices.length > 0) {
        for (const name of conqueredNotices) {
          pushToast(`Conquered ${name}! Passive stronghold bonuses active.`, 'gold');
        }
      }
      if (expeditionNotices.length > 0) {
        for (const msg of expeditionNotices) {
          pushToast(msg, 'gold');
        }
      }
      if (tickLevelNotice) {
        pushToast(tickLevelNotice, 'mythic');
      }
      for (const msg of tickTitleNotices) {
        pushToast(msg, 'gold');
      }

      // Check periodic random cultivation event
      if (tickCount % 8 === 0 && !activeEventRef.current) {
        const curr = stateRef.current;
        const elapsed = Date.now() - curr.lastEventAt;
        if (elapsed >= AUTO_EVENT_INTERVAL_MS) {
          const picked = CULTIVATION_EVENTS[Math.floor(Math.random() * CULTIVATION_EVENTS.length)];
          setActiveEvent(picked);
          setState((prev) => ({ ...prev, lastEventAt: Date.now() }));
        }
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [pushToast]);

  const meditate = useCallback((): number => {
    const curr = stateRef.current;
    const s = computeCultivationStats(curr);
    if (s.lifespanExhausted) {
      pushToast('Mortal lifespan exhausted — Found the Next Generation!', 'crimson');
      return 0;
    }
    const gain = s.qiPerClick;
    const xpGain = Math.max(2, Math.round((4 + s.self.realmIndex * 1.2) * s.xpGainMult));
    setState((prev) => {
      const lvRes = applyXpGain(prev.level, prev.xp, xpGain);
      return {
        ...prev,
        ...bumpQuestCounters(prev, 'meditate', 1),
        qi: prev.qi + gain,
        totalQiEarned: prev.totalQiEarned + gain,
        level: lvRes.level,
        xp: lvRes.xp,
        unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
        totalMeditations: (prev.totalMeditations || 0) + 1,
        cultivators: prev.cultivators.map((c) =>
          c.isSelf
            ? {
                ...c,
                cultivationPower:
                  c.cultivationPower + Math.max(1, Math.round(gain * 0.04)) + lvRes.levelsGained * 5
              }
            : c
        )
      };
    });
    return gain;
  }, [pushToast]);

  const attemptBreakthrough = useCallback(
    (stance: BreakthroughStance = 'balanced'): BreakthroughResult | null => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (!s.nextRealm || curr.qi < s.realm.qiRequired || s.lifespanExhausted) {
        return null;
      }

      const guardCost = stance === 'guarded' ? Math.max(20, Math.round(s.realm.spiritStoneGain * 0.6)) : 0;
      if (stance === 'guarded' && curr.spiritStones < guardCost) {
        pushToast(`Need ${guardCost} Spirit Stones for a Guarded Breakthrough.`, 'crimson');
        return null;
      }

      const chanceDelta = stance === 'guarded' ? 0.1 : stance === 'gamble' ? -0.1 : 0;
      const effectiveChance = Math.min(0.99, Math.max(0.08, s.breakthroughChance + chanceDelta));
      const oddsPct = Math.round(effectiveChance * 100);
      const nextRealm = s.nextRealm;
      const trib = s.nextTribulation;
      const succeeded = Math.random() <= effectiveChance;
      const tribLogs = trib
        ? generateTribulationLogs(
            trib,
            succeeded,
            s.equippedArtifact?.name,
            s.tribulationResist
          )
        : undefined;

      if (succeeded) {
        setBreakthroughFlash(true);
        window.setTimeout(() => setBreakthroughFlash(false), 950);

        const bonusPower = stance === 'gamble' ? Math.round(nextRealm.powerBase * 0.25) : 0;
        const bonusStones = stance === 'gamble' ? nextRealm.spiritStoneGain * 2 : nextRealm.spiritStoneGain;
        const essenceBonus = trib ? (trib.severity === 'celestial' ? 4 : trib.severity === 'major' ? 2 : 1) : 0;
        const btXp = Math.round((65 + nextRealm.index * 35) * s.xpGainMult);

        setState((prev) => {
          const selfPrev = prev.cultivators.find((c) => c.isSelf);
          const lifespanDelta = Math.max(20, nextRealm.lifespanGrant - s.realm.lifespanGrant);
          const lvRes = applyXpGain(prev.level, prev.xp, btXp);
          const newSelfPower =
            Math.max(
              nextRealm.powerBase + bonusPower,
              (selfPrev?.cultivationPower || 100) + Math.round(nextRealm.powerBase * 0.35) + bonusPower
            ) + lvRes.levelsGained * 5;
          const nextState: GameState = {
            ...prev,
            qi: Math.max(0, prev.qi - s.realm.qiRequired),
            spiritStones: Math.max(0, prev.spiritStones - guardCost) + bonusStones,
            refiningEssence: prev.refiningEssence + essenceBonus,
            daoHeart: Math.min(100, prev.daoHeart + 6),
            breakthroughPillBuff: 0,
            highestRealmIndex: Math.max(prev.highestRealmIndex, nextRealm.index),
            level: lvRes.level,
            xp: lvRes.xp,
            unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
            totalBreakthroughs: (prev.totalBreakthroughs || 0) + 1,
            cultivators: prev.cultivators.map((c) =>
              c.isSelf
                ? {
                    ...c,
                    realmIndex: nextRealm.index,
                    cultivationPower: newSelfPower,
                    maxLifespan: Math.max(c.maxLifespan + lifespanDelta, nextRealm.lifespanGrant)
                  }
                : c
            ),
            chronicle: appendChronicle(
              prev,
              `${trib ? `Survived ${trib.name}! ` : ''}Breakthrough (${stance})! Ascended to ${nextRealm.name} (+${bonusStones} Stones, +${btXp} XP${
                essenceBonus > 0 ? `, +${essenceBonus} Essence` : ''
              }${bonusPower > 0 ? `, +${bonusPower.toLocaleString()} Bonus Power` : ''}).`,
              'breakthrough'
            )
          };
          const titles = checkNewTitles(nextState);
          if (titles.length > 0) {
            nextState.unlockedTitleIds = [...prev.unlockedTitleIds, ...titles.map((t) => t.id)];
          }
          return nextState;
        });

        pushToast(
          trib ? `Survived ${trib.cnName}! ${nextRealm.name}` : `Breakthrough Success! ${nextRealm.name}`,
          stance === 'gamble' || trib ? 'mythic' : 'gold'
        );
        return {
          won: true,
          stance,
          fromRealmName: s.realm.name,
          toRealmName: nextRealm.name,
          oddsPct,
          bonusPower,
          bonusStones,
          tribulationName: trib?.name,
          tribulationCnName: trib?.cnName,
          tribulationLogs: tribLogs
        };
      }

      const retention = stance === 'guarded' ? 0.75 : stance === 'gamble' ? 0.45 : 0.6;
      const insightGain = stance === 'gamble' ? 0.1 : 0.06;
      const retainedQi = Math.floor(s.realm.qiRequired * retention);

      setState((prev) => ({
        ...prev,
        qi: Math.max(0, prev.qi - s.realm.qiRequired + retainedQi),
        spiritStones: Math.max(0, prev.spiritStones - guardCost),
        daoHeart: Math.max(20, prev.daoHeart - 6),
        breakthroughPillBuff: Math.min(0.45, prev.breakthroughPillBuff + insightGain),
        chronicle: appendChronicle(
          prev,
          `${trib ? `${trib.name} resisted` : 'Breakthrough tribulation resisted'} at ${s.realm.name} (${stance}). Retained ${Math.round(
            retention * 100
          )}% Qi and gained +${Math.round(insightGain * 100)}% insight.`,
          'normal'
        )
      }));
      pushToast(`Tribulation setback! +${Math.round(insightGain * 100)}% permanent insight.`, 'crimson');
      return {
        won: false,
        stance,
        fromRealmName: s.realm.name,
        toRealmName: nextRealm.name,
        oddsPct,
        insightGained: Math.round(insightGain * 100),
        retainedPct: Math.round(retention * 100),
        tribulationName: trib?.name,
        tribulationCnName: trib?.cnName,
        tribulationLogs: tribLogs
      };
    },
    [appendChronicle, pushToast]
  );

  const unlockOrEquipMethod = useCallback(
    (methodId: string) => {
      const method = METHOD_MAP[methodId];
      if (!method) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);

      if (curr.unlockedMethodIds.includes(methodId)) {
        if (curr.activeMethodId === methodId) return;
        const afterStats = computeCultivationStats({ ...curr, activeMethodId: methodId });
        const delta = afterStats.combatPower - s.combatPower;
        setState((prev) => ({
          ...prev,
          activeMethodId: methodId,
          chronicle: appendChronicle(prev, `Switched cultivation manual to ${method.name}.`, 'normal')
        }));
        const deltaSuffix =
          delta !== 0 ? ` (Power ${delta > 0 ? '+' : ''}${delta.toLocaleString()})` : '';
        pushToast(`Equipped ${method.name}${deltaSuffix}`, delta < 0 ? 'gold' : 'jade');
        return;
      }

      if (s.self.realmIndex < method.minRealmIndex) {
        pushToast(`Requires ${getRealmByIndex(method.minRealmIndex).shortTag} realm.`, 'crimson');
        return;
      }

      if (curr.spiritStones < method.unlockCost) {
        pushToast(`Need ${method.unlockCost.toLocaleString()} Spirit Stones.`, 'crimson');
        return;
      }

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - method.unlockCost,
        unlockedMethodIds: [...prev.unlockedMethodIds, methodId],
        methodLevels: { ...prev.methodLevels, [methodId]: 1 },
        activeMethodId: methodId,
        chronicle: appendChronicle(prev, `Comprehended ${method.name} (${method.cnTitle})!`, 'breakthrough')
      }));
      pushToast(`Learned & equipped ${method.name}!`, 'gold');
    },
    [appendChronicle, pushToast]
  );

  const upgradeMethod = useCallback(
    (methodId: string) => {
      const method = METHOD_MAP[methodId];
      if (!method) return;
      const curr = stateRef.current;
      if (!curr.unlockedMethodIds.includes(methodId)) return;
      const level = curr.methodLevels[methodId] || 1;
      if (level >= method.maxLevel) {
        pushToast(`${method.name} already at max mastery!`, 'gold');
        return;
      }
      const cost = getMethodUpgradeCost(method, level);
      if (curr.spiritStones < cost) {
        pushToast(`Need ${cost.toLocaleString()} Spirit Stones to advance mastery.`, 'crimson');
        return;
      }

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        methodLevels: { ...prev.methodLevels, [methodId]: level + 1 },
        chronicle: appendChronicle(prev, `Refined ${method.name} to Lv.${level + 1}.`, 'normal')
      }));
      pushToast(`${method.name} reached Lv.${level + 1}!`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const recruitDisciple = useCallback(
    (masterId: 'self' | string, tier: 1 | 2) => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);

      if (tier === 1) {
        const currentDirect = curr.disciples.filter((d) => d.tier === 1).length;
        if (currentDirect >= s.discipleCap) {
          pushToast('Disciple cap reached — advance Realm or Sect Rank!', 'crimson');
          return;
        }
        const cost = getDiscipleRecruitCost(currentDirect, 1);
        if (curr.spiritStones < cost) {
          pushToast(`Need ${cost.toLocaleString()} Spirit Stones to recruit a disciple.`, 'crimson');
          return;
        }
        const novice = generateDiscipleCandidate('self', 1, s.self.realmIndex, curr.sectYear);
        setState((prev) => ({
          ...prev,
          spiritStones: prev.spiritStones - cost,
          disciples: [...prev.disciples, novice],
          chronicle: appendChronicle(
            prev,
            `Accepted ${novice.name} as a direct disciple (↑ feeding Power upward).`,
            'sect'
          )
        }));
        pushToast(`${novice.name} knelt and joined your peak!`, 'gold');
        return;
      }

      // Tier 2 Grand-Disciple under a Senior Disciple
      const master = curr.disciples.find((d) => d.id === masterId && d.tier === 1);
      if (!master) return;
      if (master.realmIndex < 3) {
        pushToast(`${master.name} must reach Qi Refining I to take apprentices.`, 'crimson');
        return;
      }
      const existingChildren = curr.disciples.filter((d) => d.tier === 2 && d.masterId === masterId).length;
      if (existingChildren >= s.grandDiscipleCapPerElder) {
        pushToast(`${master.name} already mentors ${s.grandDiscipleCapPerElder} grand-disciples.`, 'crimson');
        return;
      }
      const totalT2 = curr.disciples.filter((d) => d.tier === 2).length;
      const cost = getDiscipleRecruitCost(totalT2, 2);
      if (curr.spiritStones < cost) {
        pushToast(`Need ${cost.toLocaleString()} Spirit Stones to recruit a grand-disciple.`, 'crimson');
        return;
      }
      const acolyte = generateDiscipleCandidate(masterId, 2, master.realmIndex, curr.sectYear);
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        disciples: [...prev.disciples, acolyte],
        chronicle: appendChronicle(
          prev,
          `${master.name} accepted grand-disciple ${acolyte.name}!`,
          'sect'
        )
      }));
      pushToast(`${acolyte.name} joined under ${master.name}!`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const setDiscipleAssignment = useCallback(
    (discipleId: string, assignment: DiscipleAssignment, territoryId?: string) => {
      const curr = stateRef.current;
      const target = curr.disciples.find((d) => d.id === discipleId);
      if (!target) return;

      const firstOpenTerr =
        curr.territories.find((t) => !t.conquered)?.id || curr.territories[0]?.id;
      const nextTerritoryId =
        assignment === 'raid' ? territoryId || target.assignedTerritoryId || firstOpenTerr : undefined;

      if (target.assignment === assignment && target.assignedTerritoryId === nextTerritoryId) {
        return;
      }

      const updatedTarget = {
        ...target,
        assignment,
        assignedTerritoryId: nextTerritoryId
      };
      const nextDisciples = curr.disciples.map((d) => (d.id === discipleId ? updatedTarget : d));
      const beforeStats = computeCultivationStats(curr);
      const afterStats = computeCultivationStats({ ...curr, disciples: nextDisciples });
      const powerDelta = afterStats.combatPower - beforeStats.combatPower;

      setState((prev) => ({
        ...prev,
        disciples: prev.disciples.map((d) =>
          d.id === discipleId
            ? {
                ...d,
                assignment,
                assignedTerritoryId: nextTerritoryId
              }
            : d
        )
      }));

      let actionNote = '';
      if (assignment === 'tribute') {
        actionNote = 'Tribute (55% Power ↑)';
      } else if (assignment === 'cultivate') {
        actionNote = 'Cultivate (1.8× Qi growth)';
      } else if (assignment === 'mine') {
        const stoneRate = Math.round(getDiscipleStoneRatePerMin(updatedTarget));
        actionNote = `Mine (+${stoneRate} Stones/m)`;
      } else {
        const terrName =
          curr.territories.find((t) => t.id === nextTerritoryId)?.name || 'RTS Peak';
        actionNote = `Raid ${terrName}`;
      }

      const deltaText =
        powerDelta > 0
          ? `Power +${powerDelta.toLocaleString()}`
          : powerDelta < 0
            ? `Power ${powerDelta.toLocaleString()}${
                target.assignment === 'tribute' && assignment !== 'tribute'
                  ? ' (off Tribute aura)'
                  : ''
              }`
            : 'Power steady';

      pushToast(`${target.name} → ${actionNote} • ${deltaText}`, powerDelta < 0 ? 'gold' : 'jade');
    },
    [pushToast]
  );

  const promoteDisciple = useCallback(
    (discipleId: string) => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const disc = curr.disciples.find((d) => d.id === discipleId);
      if (!disc) return;
      const req = getDiscipleQiRequired(disc.realmIndex);
      if (disc.qi < req) {
        pushToast(`${disc.name} needs more Qi to break through.`, 'crimson');
        return;
      }
      if (disc.realmIndex >= s.self.realmIndex) {
        pushToast(`A disciple cannot surpass Master's realm (${s.realm.shortTag}).`, 'gold');
        return;
      }
      const nextRealmIdx = Math.min(REALMS.length - 1, disc.realmIndex + 1);
      setState((prev) => ({
        ...prev,
        disciples: prev.disciples.map((d) =>
          d.id === discipleId
            ? {
                ...d,
                qi: Math.max(0, d.qi - req),
                realmIndex: nextRealmIdx,
                power: Math.max(
                  d.power,
                  getDisciplePersonalPower(nextRealmIdx, d.potential, Math.max(0, d.qi - req))
                )
              }
            : d
        ),
        chronicle: appendChronicle(
          prev,
          `Disciple ${disc.name} advanced to ${getRealmByIndex(nextRealmIdx).shortTag}!`,
          'breakthrough'
        )
      }));
      pushToast(`${disc.name} broke through to ${getRealmByIndex(nextRealmIdx).shortTag}!`, 'gold');
    },
    [appendChronicle, pushToast]
  );

  const dismissDisciple = useCallback(
    (discipleId: string) => {
      setState((prev) => ({
        ...prev,
        disciples: prev.disciples.filter((d) => d.id !== discipleId && d.masterId !== discipleId)
      }));
      pushToast('Disciple departed the mountain peak.', 'jade');
    },
    [pushToast]
  );

  const setPreference = useCallback(
    (key: 'autoAdvanceDisciples' | 'showFloatingText', value: boolean) => {
      setState((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const buyPill = useCallback(
    (pill: AlchemyPill) => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.spiritStones < pill.cost) {
        pushToast('Insufficient Spirit Stones.', 'crimson');
        return;
      }

      if (pill.kind === 'breakthrough' && curr.breakthroughPillBuff >= 0.45) {
        pushToast('Breakthrough Elixir effect already at max (+45%).', 'gold');
        return;
      }

      if (pill.kind === 'root_purify' && s.self.roots.length >= 4) {
        pushToast('Your Spirit Roots are already richly harmonized.', 'gold');
        return;
      }

      setState((prev) => {
        const ps = computeCultivationStats(prev);
        let nextQi = prev.qi;
        let nextTotalQi = prev.totalQiEarned;
        let nextBuff = prev.breakthroughPillBuff;
        let nextCultivators = prev.cultivators;
        let logMsg = `Consumed ${pill.name}.`;

        if (pill.kind === 'qi') {
          const bonus = Math.round(ps.realm.qiRequired * pill.value);
          nextQi += bonus;
          nextTotalQi += bonus;
          logMsg = `Refined ${pill.name} and absorbed +${bonus.toLocaleString()} Qi.`;
        } else if (pill.kind === 'breakthrough') {
          nextBuff = Math.min(0.45, prev.breakthroughPillBuff + pill.value);
          logMsg = `Took ${pill.name} (+${Math.round(pill.value * 100)}% breakthrough chance).`;
        } else if (pill.kind === 'lifespan') {
          nextCultivators = prev.cultivators.map((c) =>
            c.isSelf ? { ...c, maxLifespan: c.maxLifespan + pill.value } : c
          );
          logMsg = `Drank ${pill.name}, extending lifespan by +${pill.value} years.`;
        } else if (pill.kind === 'root_purify') {
          const missing = ELEMENT_LIST.filter((e) => !ps.self.roots.includes(e));
          const added = missing[Math.floor(Math.random() * missing.length)];
          if (added) {
            nextCultivators = prev.cultivators.map((c) =>
              c.isSelf ? { ...c, roots: [...c.roots, added] } : c
            );
            logMsg = `${pill.name} awakened the ${ELEMENTS[added].label} Spirit Root!`;
          }
        }

        return {
          ...prev,
          qi: nextQi,
          totalQiEarned: nextTotalQi,
          spiritStones: prev.spiritStones - pill.cost,
          breakthroughPillBuff: nextBuff,
          cultivators: nextCultivators,
          chronicle: appendChronicle(prev, logMsg, 'normal')
        };
      });

      pushToast(`Used ${pill.name}!`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const challengeSectTrial = useCallback(
    (trial: SectTrialOpponent): LastTrialResult => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const selfElement = s.self.roots[0] || 'wood';
      const selfAdv = doesElementOvercome(selfElement, trial.element);
      const foeAdv = doesElementOvercome(trial.element, selfElement);

      const selfPower = s.combatPower * (selfAdv ? 1.2 : 1.0);
      const foePower = trial.power * (foeAdv ? 1.18 : 1.0);

      let selfHp = 100;
      let foeHp = 100;
      const logs: CombatLogEntry[] = [
        {
          round: 0,
          text: `${s.self.name} (${ELEMENTS[selfElement].label}, ${s.combatPower.toLocaleString()} Pwr) faces ${trial.name} (${ELEMENTS[trial.element].label}, ${trial.power.toLocaleString()} Pwr).`,
          tone: 'system'
        }
      ];

      if (selfAdv) {
        logs.push({
          round: 0,
          text: `Elemental Advantage! ${ELEMENTS[selfElement].label} overcomes ${ELEMENTS[trial.element].label} (+20% strike power).`,
          tone: 'self'
        });
      } else if (foeAdv) {
        logs.push({
          round: 0,
          text: `Elemental Disadvantage: ${ELEMENTS[trial.element].label} counters ${ELEMENTS[selfElement].label}.`,
          tone: 'foe'
        });
      }

      for (let round = 1; round <= 6 && selfHp > 0 && foeHp > 0; round++) {
        const selfVariance = 0.88 + Math.random() * 0.28;
        const foeVariance = 0.86 + Math.random() * 0.26;
        const isCrit = Math.random() * 100 < s.critChancePct;
        const selfDmg = Math.max(
          8,
          Math.round((selfPower / Math.max(60, foePower)) * 28 * selfVariance * (isCrit ? 1.55 : 1.0))
        );
        const foeDmg = Math.max(7, Math.round((foePower / Math.max(60, selfPower)) * 24 * foeVariance));

        foeHp = Math.max(0, foeHp - selfDmg);
        logs.push({
          round,
          text: `Round ${round}: ${isCrit ? '[CRIT!] ' : ''}Your ${s.activeMethod.name} strikes for ${selfDmg}% damage (${foeHp}% left).`,
          tone: 'self'
        });
        if (foeHp <= 0) break;

        selfHp = Math.max(0, selfHp - foeDmg);
        logs.push({
          round,
          text: `Round ${round}: ${trial.name} counters with ${ELEMENTS[trial.element].label} energy for ${foeDmg}% (${selfHp}% left).`,
          tone: 'foe'
        });
      }

      const won = foeHp <= 0 || selfHp >= foeHp;
      let promotedTo: LastTrialResult['promotedTo'];
      let rewardText = '';

      if (won) {
        const alreadyCleared = curr.clearedTrialIds.includes(trial.id);
        const stoneGain = alreadyCleared ? Math.round(trial.rewardStones * 0.4) : trial.rewardStones;
        const qiGain = alreadyCleared ? Math.round(trial.rewardQi * 0.45) : trial.rewardQi;
        const trialXp = Math.round((alreadyCleared ? 24 : 58 + trial.realmIndex * 14) * s.xpGainMult);
        const targetRankOrder = SECT_RANKS[trial.targetRank].order;
        if (targetRankOrder > s.sectRank.order) {
          promotedTo = trial.targetRank;
        }
        rewardText = `+${stoneGain} Spirit Stones, +${qiGain.toLocaleString()} Essence, +${trialXp} XP${
          promotedTo ? ` • Promoted to ${SECT_RANKS[promotedTo].name}!` : ''
        }`;

        logs.push({ round: 7, text: `Victory! ${rewardText}`, tone: 'victory' });

        setState((prev) => {
          const lvRes = applyXpGain(prev.level, prev.xp, trialXp);
          const nextState: GameState = {
            ...prev,
            qi: prev.qi + qiGain,
            totalQiEarned: prev.totalQiEarned + qiGain,
            spiritStones: prev.spiritStones + stoneGain,
            level: lvRes.level,
            xp: lvRes.xp,
            unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
            totalTrialsWon: (prev.totalTrialsWon || 0) + 1,
            clearedTrialIds: alreadyCleared
              ? prev.clearedTrialIds
              : [...prev.clearedTrialIds, trial.id],
            cultivators: prev.cultivators.map((c) => {
              if (!c.isSelf) return c;
              const nextOrder = SECT_RANKS[trial.targetRank].order;
              const curOrder = SECT_RANKS[c.sectRank].order;
              return {
                ...c,
                sectRank: nextOrder > curOrder ? trial.targetRank : c.sectRank,
                cultivationPower:
                  c.cultivationPower + (alreadyCleared ? 12 : 45) + lvRes.levelsGained * 5
              };
            }),
            chronicle: appendChronicle(
              prev,
              promotedTo
                ? `Defeated ${trial.name} and rose to ${SECT_RANKS[promotedTo].name}! (+${trialXp} XP)`
                : `Sparred victoriously against ${trial.name} (+${stoneGain} Stones, +${trialXp} XP).`,
              'sect'
            )
          };
          const titles = checkNewTitles(nextState);
          if (titles.length > 0) {
            nextState.unlockedTitleIds = [...prev.unlockedTitleIds, ...titles.map((t) => t.id)];
          }
          return nextState;
        });
        pushToast(
          promotedTo ? `Promoted to ${SECT_RANKS[promotedTo].name}!` : `Victory vs ${trial.name}!`,
          'gold'
        );
      } else {
        const consolationQi = Math.max(15, Math.round(trial.rewardQi * 0.14));
        rewardText = `Retreated safely • +${consolationQi} Qi from battle insight`;
        logs.push({
          round: 7,
          text: `Defeated. ${rewardText}. Cultivate or empower disciples and return stronger!`,
          tone: 'defeat'
        });
        setState((prev) => ({
          ...prev,
          qi: prev.qi + consolationQi,
          totalQiEarned: prev.totalQiEarned + consolationQi,
          chronicle: appendChronicle(
            prev,
            `Tested strength against ${trial.name} and withdrew with +${consolationQi} Qi insight.`,
            'sect'
          )
        }));
        pushToast(`Defeated by ${trial.name} — cultivate further!`, 'crimson');
      }

      const result: LastTrialResult = {
        opponentName: trial.name,
        targetRankName: SECT_RANKS[trial.targetRank].name,
        won,
        promotedTo,
        logs,
        rewardText,
        timestamp: Date.now()
      };
      setLastTrialResult(result);
      return result;
    },
    [appendChronicle, pushToast]
  );

  const resolveEvent = useCallback(
    (choice: CultivationEventChoice) => {
      if (!activeEvent) return;
      const evtTitle = activeEvent.title;
      setActiveEvent(null);

      const triggeredRisk = choice.riskOutcome && Math.random() < choice.riskOutcome.chance;
      const outcome = triggeredRisk && choice.riskOutcome ? choice.riskOutcome.outcome : choice.outcome;

      setState((prev) => {
        const s = computeCultivationStats(prev);
        let nextQi = prev.qi;
        let nextTotalQi = prev.totalQiEarned;
        let nextStones = prev.spiritStones;
        let nextBuff = prev.breakthroughPillBuff;
        const nextDiscovered = new Set(prev.discoveredPhysiqueIds);
        let nextCultivators = prev.cultivators;

        if (outcome.qiDelta) {
          nextQi = Math.max(0, nextQi + outcome.qiDelta);
          if (outcome.qiDelta > 0) nextTotalQi += outcome.qiDelta;
        }
        if (outcome.qiPctOfReq) {
          const delta = Math.round(s.realm.qiRequired * outcome.qiPctOfReq);
          nextQi = Math.max(0, nextQi + delta);
          if (delta > 0) nextTotalQi += delta;
        }
        if (outcome.spiritStonesDelta) {
          nextStones = Math.max(0, nextStones + outcome.spiritStonesDelta);
        }
        if (outcome.breakthroughBuffDelta) {
          nextBuff = Math.min(0.45, Math.max(0, nextBuff + outcome.breakthroughBuffDelta));
        }

        const nextKarma = outcome.karmaDelta
          ? Math.max(-100, Math.min(100, prev.karma + outcome.karmaDelta))
          : prev.karma;
        const nextDaoHeart = outcome.daoHeartDelta
          ? Math.max(0, Math.min(100, prev.daoHeart + outcome.daoHeartDelta))
          : prev.daoHeart;
        const nextHerbs = outcome.herbsDelta
          ? Math.max(0, prev.spiritHerbs + outcome.herbsDelta)
          : prev.spiritHerbs;
        const nextEssence = outcome.essenceDelta
          ? Math.max(0, prev.refiningEssence + outcome.essenceDelta)
          : prev.refiningEssence;

        nextCultivators = prev.cultivators.map((c) => {
          if (!c.isSelf) return c;
          const updated = { ...c };
          if (outcome.lifespanDelta) {
            updated.maxLifespan = Math.max(c.age + 1, c.maxLifespan + outcome.lifespanDelta);
          }
          if (outcome.cultivationPowerDelta && outcome.cultivationPowerDelta > 0) {
            updated.cultivationPower = c.cultivationPower + outcome.cultivationPowerDelta;
          }
          if (outcome.addRoot && !c.roots.includes(outcome.addRoot) && c.roots.length < 4) {
            updated.roots = [...c.roots, outcome.addRoot];
          }
          if (outcome.grantPhysiqueId && !c.physiqueIds.includes(outcome.grantPhysiqueId)) {
            updated.physiqueIds = [...c.physiqueIds.slice(0, 2), outcome.grantPhysiqueId];
            nextDiscovered.add(outcome.grantPhysiqueId);
          }
          return updated;
        });

        return {
          ...prev,
          qi: nextQi,
          totalQiEarned: nextTotalQi,
          spiritStones: nextStones,
          spiritHerbs: nextHerbs,
          refiningEssence: nextEssence,
          karma: nextKarma,
          daoHeart: nextDaoHeart,
          breakthroughPillBuff: nextBuff,
          cultivators: nextCultivators,
          discoveredPhysiqueIds: Array.from(nextDiscovered),
          eventCount: prev.eventCount + 1,
          lastEventAt: Date.now(),
          chronicle: appendChronicle(prev, `[${evtTitle}] ${outcome.logText}`, 'event')
        };
      });

      pushToast(outcome.logText, triggeredRisk ? 'crimson' : 'jade');
    },
    [activeEvent, appendChronicle, pushToast]
  );

  const triggerManualEncounter = useCallback(() => {
    const picked = CULTIVATION_EVENTS[Math.floor(Math.random() * CULTIVATION_EVENTS.length)];
    setActiveEvent(picked);
    setState((prev) => ({ ...prev, lastEventAt: Date.now() }));
  }, []);

  const getCompanionCandidates = useCallback((): DaoCompanionCandidate[] => {
    const curr = stateRef.current;
    const s = computeCultivationStats(curr);
    return generateCompanionCandidates(s.self, curr.generation);
  }, []);

  const foundNextGeneration = useCallback(
    (companion: DaoCompanionCandidate, heirNameRaw: string) => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const heirName = heirNameRaw.trim() || 'Self';
      const nextGen = curr.generation + 1;

      const spouseId = makeId('spouse');
      const heirId = makeId(`self_gen${nextGen}`);
      const oldSelf = s.self;

      const { physiqueIds, mutatedFrom, mutatedTo } = breedNextGenerationPhysiques(oldSelf, companion);
      const inheritedRootList = inheritRoots(oldSelf.roots, companion.roots);
      const earlyRealm = getRealmByIndex(0);
      const lifespanBonus = physiqueIds.reduce(
        (sum, id) => sum + (PHYSIQUE_MAP[id]?.lifespanBonus || 0),
        0
      );

      const oldSelfContribution = Math.max(
        35,
        Math.round(oldSelf.cultivationPower * 0.25 + oldSelf.realmIndex * 24)
      );
      const spouseContribution = Math.max(
        25,
        Math.round(getRealmByIndex(companion.realmIndex).powerBase * 0.14)
      );
      const rebirthBonusGain = 15 + oldSelf.realmIndex * 8;

      const archivedSelf: Cultivator = {
        ...oldSelf,
        isSelf: false,
        name: oldSelf.name === 'Self' ? `Ancestor Gen ${oldSelf.generation}` : oldSelf.name,
        title: `Gen ${oldSelf.generation} Elder`,
        spouseId,
        isDeceased: oldSelf.age >= oldSelf.maxLifespan - 2,
        inheritedContribution: oldSelfContribution,
        bio: `Reached ${s.realm.name} and passed down the lineage flame to ${heirName}.`
      };

      const spouseNode: Cultivator = {
        id: spouseId,
        name: companion.name,
        title: companion.title,
        generation: oldSelf.generation,
        isSelf: false,
        isDeceased: false,
        parentIds: [],
        spouseId: oldSelf.id,
        realmIndex: companion.realmIndex,
        cultivationPower: Math.round(getRealmByIndex(companion.realmIndex).powerBase * 0.65),
        roots: companion.roots,
        physiqueIds: companion.physiqueIds,
        sectRank: companion.sectRank,
        age: Math.max(20, Math.round(oldSelf.age * 0.9)),
        maxLifespan: getRealmByIndex(companion.realmIndex).lifespanGrant,
        inheritedContribution: spouseContribution,
        avatar: companion.avatar,
        bio: companion.flavorText
      };

      const heirNode: Cultivator = {
        id: heirId,
        name: heirName,
        title: `Generation ${nextGen} Scion`,
        generation: nextGen,
        isSelf: true,
        isDeceased: false,
        parentIds: [archivedSelf.id, spouseId],
        realmIndex: 0,
        cultivationPower: 110 + nextGen * 18,
        roots: inheritedRootList,
        physiqueIds,
        sectRank: 'outer',
        age: 16,
        maxLifespan: earlyRealm.lifespanGrant + lifespanBonus,
        inheritedContribution: 0,
        avatar: generateAvatar(inheritedRootList[0]),
        bio: mutatedTo
          ? `Born of ${archivedSelf.name} & ${companion.name}. Bloodline mutated from ${mutatedFrom} into ${mutatedTo}!`
          : `Heir of ${archivedSelf.name} & ${companion.name}, carrying ancestral blessings into Generation ${nextGen}.`
      };

      setState((prev) => {
        const nextDiscovered = new Set(prev.discoveredPhysiqueIds);
        companion.physiqueIds.forEach((id) => nextDiscovered.add(id));
        physiqueIds.forEach((id) => nextDiscovered.add(id));

        const note = mutatedTo
          ? `Gen ${nextGen} born! ${archivedSelf.name} & ${companion.name} passed down mutated ${mutatedTo}! (+${rebirthBonusGain}% Ancestral Qi)`
          : `Gen ${nextGen} founded with ${companion.name}! (+${rebirthBonusGain}% permanent Ancestral Qi; disciples & methods preserved)`;

        return {
          ...prev,
          generation: nextGen,
          qi: Math.round(25 + prev.lineageRebirthBonusPct * 0.8),
          spiritStones: prev.spiritStones + 40 + oldSelf.realmIndex * 10,
          daoHeart: Math.max(85, prev.daoHeart),
          karma: Math.round(prev.karma * 0.5),
          unspentStatPoints: prev.unspentStatPoints + 3,
          breakthroughPillBuff: 0,
          lineageRebirthBonusPct: prev.lineageRebirthBonusPct + rebirthBonusGain,
          clearedTrialIds: [],
          cultivators: [
            ...prev.cultivators.map((c) => (c.isSelf ? archivedSelf : c)),
            spouseNode,
            heirNode
          ],
          discoveredPhysiqueIds: Array.from(nextDiscovered),
          sectYear: prev.sectYear + 18,
          chronicle: appendChronicle(prev, note, 'lineage')
        };
      });

      setLastTrialResult(null);
      pushToast(
        mutatedTo
          ? `Bloodline Mutated! Awakened ${mutatedTo}!`
          : `Generation ${nextGen} founded (+${rebirthBonusGain}% Qi)!`,
        mutatedTo ? 'mythic' : 'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const cultivateMeridian = useCallback(
    (meridianId: MeridianId) => {
      const def = MERIDIAN_MAP[meridianId];
      if (!def) return;
      const curr = stateRef.current;
      const curLv = curr.meridianLevels[meridianId] || 0;
      if (curLv >= def.maxLevel) {
        pushToast(`${def.name} (${def.cnName}) is already fully unblocked!`, 'gold');
        return;
      }
      const cost = getMeridianUpgradeCost(def, curLv);
      if (curr.spiritStones < cost.stones || curr.refiningEssence < cost.essence) {
        pushToast(`Need ${cost.stones.toLocaleString()} Stones & ${cost.essence} Essence.`, 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const nextLevels = { ...curr.meridianLevels, [meridianId]: curLv + 1 };
      const after = computeCultivationStats({ ...curr, meridianLevels: nextLevels });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost.stones,
        refiningEssence: prev.refiningEssence - cost.essence,
        meridianLevels: { ...prev.meridianLevels, [meridianId]: (prev.meridianLevels[meridianId] || 0) + 1 },
        chronicle: appendChronicle(
          prev,
          `Unblocked ${def.name} (${def.cnName}) to Lv.${curLv + 1}!`,
          'breakthrough'
        )
      }));
      pushToast(
        `${def.cnName} Lv.${curLv + 1}!${delta > 0 ? ` Power +${delta.toLocaleString()}` : ''}`,
        'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const forgeOrEquipArtifact = useCallback(
    (artifactId: string) => {
      const art = ARTIFACT_MAP[artifactId];
      if (!art) return;
      const curr = stateRef.current;
      const before = computeCultivationStats(curr);

      if (curr.unlockedArtifactIds.includes(artifactId)) {
        if (curr.equippedArtifactId === artifactId) return;
        const after = computeCultivationStats({ ...curr, equippedArtifactId: artifactId });
        const delta = after.combatPower - before.combatPower;
        setState((prev) => ({ ...prev, equippedArtifactId: artifactId }));
        pushToast(
          `Equipped ${art.name}${delta !== 0 ? ` (Power ${delta > 0 ? '+' : ''}${delta.toLocaleString()})` : ''}`,
          delta < 0 ? 'gold' : 'jade'
        );
        return;
      }

      if (before.self.realmIndex < art.minRealmIndex) {
        pushToast(`Requires ${getRealmByIndex(art.minRealmIndex).shortTag} realm.`, 'crimson');
        return;
      }
      if (curr.spiritStones < art.forgeStoneCost || curr.refiningEssence < art.forgeEssenceCost) {
        pushToast(`Need ${art.forgeStoneCost.toLocaleString()} Stones & ${art.forgeEssenceCost} Essence.`, 'crimson');
        return;
      }

      const nextUnlocked = [...curr.unlockedArtifactIds, artifactId];
      const nextLevels = { ...curr.artifactLevels, [artifactId]: 1 };
      const after = computeCultivationStats({
        ...curr,
        unlockedArtifactIds: nextUnlocked,
        artifactLevels: nextLevels,
        equippedArtifactId: artifactId
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - art.forgeStoneCost,
        refiningEssence: prev.refiningEssence - art.forgeEssenceCost,
        unlockedArtifactIds: [...prev.unlockedArtifactIds, artifactId],
        artifactLevels: { ...prev.artifactLevels, [artifactId]: 1 },
        equippedArtifactId: artifactId,
        chronicle: appendChronicle(prev, `Forged Natal Artifact ${art.name} (${art.cnName})!`, 'breakthrough')
      }));
      pushToast(`Forged ${art.name}! Power +${Math.max(0, delta).toLocaleString()}`, 'mythic');
    },
    [appendChronicle, pushToast]
  );

  const refineArtifact = useCallback(
    (artifactId: string) => {
      const art = ARTIFACT_MAP[artifactId];
      if (!art) return;
      const curr = stateRef.current;
      if (!curr.unlockedArtifactIds.includes(artifactId)) return;
      const lv = curr.artifactLevels[artifactId] || 1;
      if (lv >= art.maxLevel) {
        pushToast(`${art.name} is already refined to max rank!`, 'gold');
        return;
      }
      const cost = getArtifactRefineCost(art, lv);
      if (curr.spiritStones < cost.stones || curr.refiningEssence < cost.essence) {
        pushToast(`Need ${cost.stones.toLocaleString()} Stones & ${cost.essence} Essence.`, 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const after = computeCultivationStats({
        ...curr,
        artifactLevels: { ...curr.artifactLevels, [artifactId]: lv + 1 }
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost.stones,
        refiningEssence: prev.refiningEssence - cost.essence,
        artifactLevels: { ...prev.artifactLevels, [artifactId]: lv + 1 },
        chronicle: appendChronicle(prev, `Refined ${art.name} to Lv.${lv + 1}.`, 'normal')
      }));
      pushToast(
        `${art.name} Lv.${lv + 1}!${delta > 0 ? ` Power +${delta.toLocaleString()}` : ''}`,
        'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const tameOrBondBeast = useCallback(
    (beastId: string) => {
      const beast = BEAST_MAP[beastId];
      if (!beast) return;
      const curr = stateRef.current;
      const before = computeCultivationStats(curr);

      if (curr.unlockedBeastIds.includes(beastId)) {
        if (curr.activeBeastId === beastId) return;
        const after = computeCultivationStats({ ...curr, activeBeastId: beastId });
        const delta = after.combatPower - before.combatPower;
        setState((prev) => ({ ...prev, activeBeastId: beastId }));
        pushToast(
          `Bonded ${beast.name}${delta !== 0 ? ` (Power ${delta > 0 ? '+' : ''}${delta.toLocaleString()})` : ''}`,
          delta < 0 ? 'gold' : 'jade'
        );
        return;
      }

      if (before.self.realmIndex < beast.minRealmIndex) {
        pushToast(`Requires ${getRealmByIndex(beast.minRealmIndex).shortTag} realm.`, 'crimson');
        return;
      }
      if (curr.spiritStones < beast.tameStoneCost || curr.spiritHerbs < beast.tameHerbCost) {
        pushToast(`Need ${beast.tameStoneCost.toLocaleString()} Stones & ${beast.tameHerbCost} Herbs.`, 'crimson');
        return;
      }

      const after = computeCultivationStats({
        ...curr,
        unlockedBeastIds: [...curr.unlockedBeastIds, beastId],
        beastStages: { ...curr.beastStages, [beastId]: 1 },
        activeBeastId: beastId
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - beast.tameStoneCost,
        spiritHerbs: prev.spiritHerbs - beast.tameHerbCost,
        unlockedBeastIds: [...prev.unlockedBeastIds, beastId],
        beastStages: { ...prev.beastStages, [beastId]: 1 },
        activeBeastId: beastId,
        chronicle: appendChronicle(prev, `Tamed Guardian Beast ${beast.name} (${beast.cnName})!`, 'sect')
      }));
      pushToast(`Tamed ${beast.name}! Power +${Math.max(0, delta).toLocaleString()}`, 'gold');
    },
    [appendChronicle, pushToast]
  );

  const feedBeast = useCallback(
    (beastId: string) => {
      const beast = BEAST_MAP[beastId];
      if (!beast) return;
      const curr = stateRef.current;
      if (!curr.unlockedBeastIds.includes(beastId)) return;
      const st = curr.beastStages[beastId] || 1;
      if (st >= beast.maxStage) {
        pushToast(`${beast.name} reached Ancient stage!`, 'gold');
        return;
      }
      const cost = getBeastFeedCost(beast, st);
      if (curr.spiritStones < cost.stones || curr.spiritHerbs < cost.herbs) {
        pushToast(`Need ${cost.stones.toLocaleString()} Stones & ${cost.herbs} Herbs.`, 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const after = computeCultivationStats({
        ...curr,
        beastStages: { ...curr.beastStages, [beastId]: st + 1 }
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost.stones,
        spiritHerbs: prev.spiritHerbs - cost.herbs,
        beastStages: { ...prev.beastStages, [beastId]: st + 1 },
        chronicle: appendChronicle(prev, `${beast.name} evolved to Stage ${st + 1}!`, 'sect')
      }));
      pushToast(
        `${beast.name} evolved (Stage ${st + 1})!${delta > 0 ? ` Power +${delta.toLocaleString()}` : ''}`,
        'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const brewCauldronPill = useCallback(
    (recipeId: string) => {
      const recipe = BREW_RECIPE_MAP[recipeId];
      if (!recipe) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.spiritHerbs < recipe.herbCost || curr.spiritStones < recipe.stoneCost) {
        pushToast(`Need ${recipe.herbCost} Herbs & ${recipe.stoneCost} Stones to brew.`, 'crimson');
        return;
      }
      if (recipe.kind === 'breakthrough_buff' && curr.breakthroughPillBuff >= 0.45) {
        pushToast('Breakthrough Elixir buff already maxed (+45%).', 'gold');
        return;
      }

      const rolled = rollPillGrade(s.alchemyBonusPct, curr.daoHeart);
      let msg = '';

      setState((prev) => {
        const ps = computeCultivationStats(prev);
        let nextQi = prev.qi;
        let nextTotalQi = prev.totalQiEarned;
        let nextBuff = prev.breakthroughPillBuff;
        let nextDaoHeart = prev.daoHeart;
        let nextCultivators = prev.cultivators;

        if (recipe.kind === 'qi_pct') {
          const gain = Math.round(ps.realm.qiRequired * recipe.baseValue * rolled.multiplier);
          nextQi += gain;
          nextTotalQi += gain;
          msg = `${rolled.grade} ${recipe.name}: +${gain.toLocaleString()} Qi`;
        } else if (recipe.kind === 'breakthrough_buff') {
          const gain = Math.min(0.45 - prev.breakthroughPillBuff, recipe.baseValue * rolled.multiplier);
          nextBuff = Math.min(0.45, prev.breakthroughPillBuff + recipe.baseValue * rolled.multiplier);
          msg = `${rolled.grade} ${recipe.name}: +${Math.round(Math.max(0.01, gain) * 100)}% BT Buff`;
        } else if (recipe.kind === 'dao_heart') {
          const dhGain = Math.round(recipe.baseValue * rolled.multiplier);
          const spanGain = Math.round(10 * rolled.multiplier);
          nextDaoHeart = Math.min(100, prev.daoHeart + dhGain);
          nextCultivators = prev.cultivators.map((c) =>
            c.isSelf ? { ...c, maxLifespan: c.maxLifespan + spanGain } : c
          );
          msg = `${rolled.grade} ${recipe.name}: +${dhGain} Dao Heart & +${spanGain}y Span`;
        } else {
          const pwrGain = Math.round(recipe.baseValue * rolled.multiplier);
          const spanGain = Math.round(22 * rolled.multiplier);
          nextCultivators = prev.cultivators.map((c) =>
            c.isSelf
              ? {
                  ...c,
                  cultivationPower: c.cultivationPower + pwrGain,
                  maxLifespan: c.maxLifespan + spanGain
                }
              : c
          );
          msg = `${rolled.grade} ${recipe.name}: +${pwrGain} Perm Power & +${spanGain}y Span`;
        }

        const brewXp = Math.round(22 * rolled.multiplier * ps.xpGainMult);
        const lvRes = applyXpGain(prev.level, prev.xp, brewXp);
        const nextState: GameState = {
          ...prev,
          qi: nextQi,
          totalQiEarned: nextTotalQi,
          spiritHerbs: prev.spiritHerbs - recipe.herbCost,
          spiritStones: prev.spiritStones - recipe.stoneCost,
          breakthroughPillBuff: nextBuff,
          daoHeart: nextDaoHeart,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          totalPillsBrewed: (prev.totalPillsBrewed || 0) + 1,
          cultivators: nextCultivators,
          chronicle: appendChronicle(prev, `Furnace glowed ${rolled.cnGrade}! Brewed ${msg} (+${brewXp} XP).`, 'breakthrough')
        };
        const titles = checkNewTitles(nextState);
        if (titles.length > 0) {
          nextState.unlockedTitleIds = [...prev.unlockedTitleIds, ...titles.map((t) => t.id)];
        }
        return nextState;
      });

      pushToast(
        `${rolled.cnGrade} ${msg}!`,
        rolled.grade === 'Heaven-Patterned' ? 'mythic' : rolled.grade === 'Earth' ? 'gold' : 'jade'
      );
    },
    [appendChronicle, pushToast]
  );

  const attuneDaoHeart = useCallback(
    (mode: 'calm' | 'righteous' | 'demonic') => {
      const cost = 15;
      const curr = stateRef.current;
      if (curr.spiritStones < cost) {
        pushToast(`Need ${cost} Spirit Stones to offer incense.`, 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const nextDaoHeart = Math.min(100, curr.daoHeart + (mode === 'calm' ? 18 : 12));
      const nextKarma =
        mode === 'righteous'
          ? Math.min(100, curr.karma + 15)
          : mode === 'demonic'
            ? Math.max(-100, curr.karma - 15)
            : curr.karma > 0
              ? Math.max(0, curr.karma - 10)
              : Math.min(0, curr.karma + 10);

      const after = computeCultivationStats({
        ...curr,
        daoHeart: nextDaoHeart,
        karma: nextKarma
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        daoHeart: nextDaoHeart,
        karma: nextKarma,
        chronicle: appendChronicle(
          prev,
          mode === 'calm'
            ? `Burned calming incense (Dao Heart ${Math.round(nextDaoHeart)}).`
            : mode === 'righteous'
              ? `Recited Righteous Sutra (${after.daoAlignment.name}).`
              : `Embraced Blood Resolve (${after.daoAlignment.name}).`,
          'normal'
        )
      }));
      pushToast(
        `${after.daoAlignment.cnName} ${after.daoAlignment.name} • Focus ${Math.round(nextDaoHeart)}${
          delta !== 0 ? ` • Power ${delta > 0 ? '+' : ''}${delta.toLocaleString()}` : ''
        }`,
        delta < 0 ? 'gold' : 'jade'
      );
    },
    [appendChronicle, pushToast]
  );

  const allocateAttribute = useCallback(
    (key: AttributeKey, amount = 1) => {
      const curr = stateRef.current;
      const spend = Math.min(Math.max(1, Math.floor(amount)), curr.unspentStatPoints);
      if (spend <= 0) {
        pushToast('No unspent Stat Points! Level up to earn +3 pts per level.', 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const nextAttrs: CharacterAttributes = {
        ...curr.attributes,
        [key]: (curr.attributes[key] || BASE_ATTRIBUTE_VALUE) + spend
      };
      const after = computeCultivationStats({
        ...curr,
        attributes: nextAttrs,
        unspentStatPoints: curr.unspentStatPoints - spend
      });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        unspentStatPoints: prev.unspentStatPoints - spend,
        attributes: {
          ...prev.attributes,
          [key]: (prev.attributes[key] || BASE_ATTRIBUTE_VALUE) + spend
        }
      }));
      pushToast(
        `${ATTRIBUTE_META[key].short} +${spend}${delta > 0 ? ` • Power +${delta.toLocaleString()}` : ''}`,
        'jade'
      );
    },
    [pushToast]
  );

  const respecAttributes = useCallback(() => {
    const cost = 25;
    const curr = stateRef.current;
    const defaults = createDefaultAttributes();
    const spent =
      (curr.attributes.str - defaults.str) +
      (curr.attributes.spi - defaults.spi) +
      (curr.attributes.con - defaults.con) +
      (curr.attributes.agi - defaults.agi) +
      (curr.attributes.wil - defaults.wil);
    if (spent <= 0) {
      pushToast('Attributes are already at base values.', 'gold');
      return;
    }
    if (curr.spiritStones < cost) {
      pushToast(`Need ${cost} Spirit Stones to respec attributes.`, 'crimson');
      return;
    }
    setState((prev) => ({
      ...prev,
      spiritStones: prev.spiritStones - cost,
      attributes: defaults,
      unspentStatPoints: prev.unspentStatPoints + spent,
      chronicle: appendChronicle(prev, `[SYSTEM] Respecced attributes (+${spent} points refunded).`, 'normal')
    }));
    pushToast(`[SYSTEM] Attributes reset! +${spent} Stat Points refunded.`, 'gold');
  }, [appendChronicle, pushToast]);

  const selectClass = useCallback(
    (classId: LitRpgClassId) => {
      const def = LITRPG_CLASS_MAP[classId];
      if (!def) return;
      const curr = stateRef.current;
      if (curr.level < 2) {
        pushToast('Reach System Level 2 to choose an Ascension Class.', 'crimson');
        return;
      }
      if (curr.classId === classId) return;
      const cost = curr.classId ? 50 : 0;
      if (curr.spiritStones < cost) {
        pushToast(`Need ${cost} Spirit Stones to retrain your class.`, 'crimson');
        return;
      }
      const before = computeCultivationStats(curr);
      const after = computeCultivationStats({ ...curr, classId });
      const delta = after.combatPower - before.combatPower;

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        classId,
        chronicle: appendChronicle(
          prev,
          `[SYSTEM] Awakened class: ${after.classEval.tierName}!`,
          'breakthrough'
        )
      }));
      pushToast(
        `[SYSTEM] Class: ${after.classEval.tierName}${
          delta !== 0 ? ` • Power ${delta > 0 ? '+' : ''}${delta.toLocaleString()}` : ''
        }`,
        'mythic'
      );
    },
    [appendChronicle, pushToast]
  );

  const startExpedition = useCallback(
    (secretRealmId: string) => {
      const realmDef = SECRET_REALM_MAP[secretRealmId];
      if (!realmDef) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.activeExpedition) {
        pushToast('Already exploring a Secret Realm — wait to return!', 'gold');
        return;
      }
      if (s.self.realmIndex < realmDef.minRealmIndex) {
        pushToast(`Requires ${getRealmByIndex(realmDef.minRealmIndex).shortTag} realm.`, 'crimson');
        return;
      }
      if (curr.spiritStones < realmDef.entryStoneCost) {
        pushToast(`Need ${realmDef.entryStoneCost} Spirit Stones to enter.`, 'crimson');
        return;
      }

      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - realmDef.entryStoneCost,
        activeExpedition: {
          secretRealmId: realmDef.id,
          startedAt: Date.now(),
          durationSeconds: realmDef.durationSeconds,
          progress: 0
        },
        chronicle: appendChronicle(
          prev,
          `Entered Secret Realm ${realmDef.name} (${realmDef.cnName}) for ${realmDef.durationSeconds}s.`,
          'event'
        )
      }));
      pushToast(`Entered ${realmDef.name} (${realmDef.durationSeconds}s)`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const applyArenaRewards = useCallback(
    (params: {
      rewards: ArenaRewards;
      defenderName: string;
      defenderIsNpc: boolean;
      won: boolean;
      ratingDelta: number;
    }) => {
      const { rewards, defenderName, defenderIsNpc, won, ratingDelta } = params;
      setState((prev) => {
        const lvRes = applyXpGain(prev.level, prev.xp, rewards.xp);
        const nextState: GameState = {
          ...prev,
          ...bumpQuestCounters(prev, 'battle', won ? 1 : 0),
          qi: prev.qi + rewards.qi,
          totalQiEarned: prev.totalQiEarned + rewards.qi,
          spiritStones: prev.spiritStones + rewards.stones,
          spiritHerbs: prev.spiritHerbs + rewards.herbs,
          refiningEssence: prev.refiningEssence + rewards.essence,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          totalTrialsWon: (prev.totalTrialsWon || 0) + (won ? 1 : 0),
          cultivators: prev.cultivators.map((c) =>
            c.isSelf
              ? {
                  ...c,
                  cultivationPower:
                    c.cultivationPower + Math.max(0, rewards.power) + lvRes.levelsGained * 5
                }
              : c
          ),
          chronicle: appendChronicle(
            prev,
            `[ARENA] ${won ? 'Defeated' : 'Sparred with'} ${defenderName}${
              defenderIsNpc ? '' : ' (Player)'
            } (${ratingDelta >= 0 ? '+' : ''}${ratingDelta} Rating, +${rewards.stones} Stones, +${rewards.xp} XP).`,
            'sect'
          )
        };
        const titles = checkNewTitles(nextState);
        if (titles.length > 0) {
          nextState.unlockedTitleIds = [...prev.unlockedTitleIds, ...titles.map((t) => t.id)];
        }
        return nextState;
      });
      pushToast(
        won
          ? `Arena Victory vs ${defenderName}! +${rewards.stones} Stones, +${rewards.xp} XP`
          : `Arena Spar vs ${defenderName}: +${rewards.stones} Stones, +${rewards.xp} XP`,
        won ? 'gold' : 'jade'
      );
    },
    [appendChronicle, pushToast]
  );

  const trainInGym = useCallback(
    (attr: AttributeKey, gymId?: string) => {
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const gym = GYM_HALL_MAP[gymId || curr.activeGymId] || GYM_HALL_MAP.bamboo_courtyard;
      if (curr.totalGymEnergySpent < gym.unlockEnergy) {
        pushToast(`Spend ${gym.unlockEnergy.toLocaleString()} total Gym Energy to unlock ${gym.name}.`, 'crimson');
        return;
      }
      if (curr.energy < gym.energyCost) {
        pushToast(`Need ${gym.energyCost} Energy (currently ${Math.floor(curr.energy)}).`, 'crimson');
        return;
      }
      // Comfort multiplier gives Torn-style Happy/Estate scaling!
      const comfortMult = 1 + Math.log10(Math.max(10, s.estateComfort)) * 0.42;
      const gain = Number((0.18 * (gym.energyCost / 5) * gym.gainMult * comfortMult).toFixed(2));
      const xpGain = Math.max(4, Math.round(gym.energyCost * 1.4 * s.xpGainMult));

      setState((prev) => {
        const lvRes = applyXpGain(prev.level, prev.xp, xpGain);
        return {
          ...prev,
          ...bumpQuestCounters(prev, 'gym', 1),
          energy: Math.max(0, prev.energy - gym.energyCost),
          activeGymId: gym.id,
          totalGymEnergySpent: prev.totalGymEnergySpent + gym.energyCost,
          gymStats: {
            ...prev.gymStats,
            [attr]: Number(((prev.gymStats[attr] || 0) + gain).toFixed(2))
          },
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3
        };
      });
      pushToast(`Trained ${ATTRIBUTE_META[attr].short} +${gain.toFixed(2)} (${gym.name}, +${xpGain} XP)`, 'jade');
    },
    [pushToast]
  );

  const enrollCourse = useCallback(
    (courseId: string) => {
      const course = ACADEMY_COURSE_MAP[courseId];
      if (!course) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.activeCourse) {
        pushToast('Already enrolled in an Academy Course!', 'gold');
        return;
      }
      if (curr.completedCourseIds.includes(courseId)) return;
      if (course.tier > 1 && !curr.completedCourseIds.includes(`course_${course.discipline}_${course.tier - 1}`)) {
        pushToast(`Complete Tier ${course.tier - 1} in this discipline first.`, 'crimson');
        return;
      }
      if (curr.spiritStones < course.costStones) {
        pushToast(`Need ${course.costStones.toLocaleString()} Spirit Stones to enroll.`, 'crimson');
        return;
      }
      const effSec = Math.max(30, Math.round(course.durationSec / (1 + s.courseSpeedPct / 100)));
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - course.costStones,
        activeCourse: {
          courseId: course.id,
          startedAt: now,
          endsAt: now + effSec * 1000,
          durationSec: effSec
        },
        chronicle: appendChronicle(prev, `[ACADEMY] Enrolled in ${course.name}.`, 'normal')
      }));
      pushToast(`Enrolled in ${course.name}!`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const joinOrPromoteCareer = useCallback(
    (trackId: CareerTrackId) => {
      const track = CAREER_TRACK_MAP[trackId];
      if (!track) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const effectiveAttrs: CharacterAttributes = {
        str: (curr.attributes?.str || 5) + (curr.gymStats?.str || 0),
        spi: (curr.attributes?.spi || 5) + (curr.gymStats?.spi || 0),
        con: (curr.attributes?.con || 5) + (curr.gymStats?.con || 0),
        agi: (curr.attributes?.agi || 5) + (curr.gymStats?.agi || 0),
        wil: (curr.attributes?.wil || 5) + (curr.gymStats?.wil || 0)
      };

      if (curr.careerTrackId === trackId) {
        const nextRankIdx = curr.careerRankIndex + 1;
        const nextRank = track.ranks[nextRankIdx];
        if (!nextRank) {
          pushToast('Already at max rank in this career!', 'gold');
          return;
        }
        if (curr.level < nextRank.reqLevel || effectiveAttrs[nextRank.reqAttrKey] < nextRank.reqAttrValue) {
          pushToast(
            `Requires Lv.${nextRank.reqLevel} & ${ATTRIBUTE_META[nextRank.reqAttrKey].short} ${nextRank.reqAttrValue}.`,
            'crimson'
          );
          return;
        }
        setState((prev) => ({
          ...prev,
          careerRankIndex: nextRankIdx,
          chronicle: appendChronicle(prev, `[CAREER] Promoted to ${nextRank.title} (${track.name})!`, 'sect')
        }));
        pushToast(`Promoted to ${nextRank.title}!`, 'gold');
        return;
      }

      setState((prev) => ({
        ...prev,
        careerTrackId: trackId,
        careerRankIndex: 0,
        lastSalaryClaimAt: prev.lastSalaryClaimAt || Date.now(),
        chronicle: appendChronicle(prev, `[CAREER] Joined ${track.name} as ${track.ranks[0].title}.`, 'sect')
      }));
      void s;
      pushToast(`Joined ${track.name} — ${track.ranks[0].title}!`, 'jade');
    },
    [appendChronicle, pushToast]
  );

  const claimJobSalary = useCallback(() => {
    const curr = stateRef.current;
    if (!curr.careerTrackId) return;
    const track = CAREER_TRACK_MAP[curr.careerTrackId];
    const rank = track?.ranks[Math.max(0, Math.min(4, curr.careerRankIndex || 0))];
    if (!rank) return;
    const now = Date.now();
    const elapsedHours = Math.max(0, (now - (curr.lastSalaryClaimAt || now)) / 3600000);
    if (elapsedHours < 1) {
      const minsLeft = Math.ceil((1 - elapsedHours) * 60);
      pushToast(`Next paycheck ready in ~${minsLeft}m (accrues every hour).`, 'gold');
      return;
    }
    const dayMult = Math.min(7, elapsedHours / 24);
    const stones = Math.max(5, Math.round(rank.salaryStones * dayMult));
    const jp = Math.max(1, Math.round(rank.jobPointsPerDay * dayMult));
    setState((prev) => ({
      ...prev,
      spiritStones: prev.spiritStones + stones,
      jobPoints: prev.jobPoints + jp,
      lastSalaryClaimAt: now
    }));
    pushToast(`Paycheck Claimed! +${stones.toLocaleString()} Stones, +${jp} JP`, 'gold');
  }, [pushToast]);

  const useJobSpecial = useCallback(
    (specialId: string) => {
      const sp = JOB_SPECIALS.find((j) => j.id === specialId);
      if (!sp) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.jobPoints < sp.jpCost) {
        pushToast(`Need ${sp.jpCost} Job Points.`, 'crimson');
        return;
      }
      setState((prev) => {
        const next: GameState = { ...prev, jobPoints: prev.jobPoints - sp.jpCost };
        if (sp.id === 'jp_energy_tonic') next.energy = Math.min(s.maxEnergy, prev.energy + 35);
        if (sp.id === 'jp_nerve_vial') next.nerve = Math.min(s.maxNerve, prev.nerve + 15);
        if (sp.id === 'jp_focus_incense') next.daoHeart = Math.min(100, prev.daoHeart + 20);
        if (sp.id === 'jp_course_skip' && prev.activeCourse) {
          next.activeCourse = { ...prev.activeCourse, endsAt: prev.activeCourse.endsAt - 7200000 };
        }
        if (sp.id === 'jp_herb_crate') next.spiritHerbs = prev.spiritHerbs + 6;
        if (sp.id === 'jp_essence_cache') next.refiningEssence = prev.refiningEssence + 4;
        return next;
      });
      pushToast(`Used ${sp.name}: ${sp.shortEffect}!`, 'jade');
    },
    [pushToast]
  );

  const runShadowOp = useCallback(
    (opId: string) => {
      const op = SHADOW_OP_MAP[opId];
      if (!op) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      if (curr.nerve < op.nerveCost) {
        pushToast(`Need ${op.nerveCost} Nerve (currently ${Math.floor(curr.nerve)}).`, 'crimson');
        return;
      }
      const chance = evaluateShadowOpChance(op, curr.contractSkill, s.opSuccessBonusPct);
      const ok = Math.random() * 100 < chance;
      const stoneGain = ok
        ? op.stoneRange[0] + Math.floor(Math.random() * (op.stoneRange[1] - op.stoneRange[0] + 1))
        : 0;
      const gotHerb = ok && Math.random() * 100 < op.herbChancePct ? 1 + (op.nerveCost >= 10 ? 1 : 0) : 0;
      const gotEssence = ok && Math.random() * 100 < op.essenceChancePct ? 1 : 0;
      const skillGain = Number((ok ? 0.8 + op.nerveCost * 0.08 : 0.25).toFixed(2));
      const xpGain = Math.round((ok ? op.xpReward : 4) * s.xpGainMult);

      setState((prev) => {
        const lvRes = applyXpGain(prev.level, prev.xp, xpGain);
        return {
          ...prev,
          ...bumpQuestCounters(prev, 'shadow_op', 1),
          nerve: Math.max(0, prev.nerve - op.nerveCost),
          spiritStones: prev.spiritStones + stoneGain,
          spiritHerbs: prev.spiritHerbs + gotHerb,
          refiningEssence: prev.refiningEssence + gotEssence,
          karma: Math.max(-100, Math.min(100, prev.karma + (ok ? op.karmaDelta : 0))),
          contractSkill: Math.min(100, Number((prev.contractSkill + skillGain).toFixed(2))),
          totalOpsCompleted: prev.totalOpsCompleted + 1,
          totalOpsSucceeded: prev.totalOpsSucceeded + (ok ? 1 : 0),
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3
        };
      });

      if (ok) {
        pushToast(
          `${op.name} Success! +${stoneGain} Stn${gotHerb ? `, +${gotHerb} Herb` : ''}${gotEssence ? `, +${gotEssence} Ess` : ''} (+${skillGain} Skill)`,
          'gold'
        );
      } else {
        pushToast(`${op.name} botched — slipped away (+${skillGain} Skill).`, 'crimson');
      }
    },
    [pushToast]
  );

  const buyOrEquipEstate = useCallback(
    (estateId: string) => {
      const est = ESTATE_MAP[estateId];
      if (!est) return;
      const curr = stateRef.current;
      if (curr.ownedEstateIds.includes(estateId)) {
        if (curr.activeEstateId === estateId) return;
        setState((prev) => ({ ...prev, activeEstateId: estateId }));
        pushToast(`Moved into ${est.name}!`, 'jade');
        return;
      }
      if (curr.spiritStones < est.costStones) {
        pushToast(`Need ${est.costStones.toLocaleString()} Spirit Stones.`, 'crimson');
        return;
      }
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - est.costStones,
        ownedEstateIds: [...prev.ownedEstateIds, estateId],
        activeEstateId: estateId,
        chronicle: appendChronicle(prev, `[ESTATE] Purchased ${est.name} (Comfort ${est.comfort})!`, 'sect')
      }));
      pushToast(`Purchased & moved into ${est.name}!`, 'gold');
    },
    [appendChronicle, pushToast]
  );

  const buyEstateUpgrade = useCallback(
    (upgradeId: string) => {
      const upg = ESTATE_UPGRADE_MAP[upgradeId];
      if (!upg) return;
      const curr = stateRef.current;
      if (curr.estateUpgrades.includes(upgradeId)) return;
      if (curr.spiritStones < upg.costStones) {
        pushToast(`Need ${upg.costStones.toLocaleString()} Spirit Stones.`, 'crimson');
        return;
      }
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - upg.costStones,
        estateUpgrades: [...prev.estateUpgrades, upgradeId],
        chronicle: appendChronicle(prev, `[ESTATE] Installed ${upg.name}!`, 'normal')
      }));
      pushToast(`Installed ${upg.name}!`, 'gold');
    },
    [appendChronicle, pushToast]
  );

  const tradeStock = useCallback(
    (stockId: string, action: 'buy' | 'sell', shares = 1) => {
      const stock = MARKET_STOCK_MAP[stockId];
      if (!stock) return;
      const qty = Math.max(1, Math.floor(shares));
      const price = getStockPrice(stock);
      const curr = stateRef.current;
      const held = Number(curr.stockHoldings?.[stockId]) || 0;

      if (action === 'buy') {
        const total = price * qty;
        if (curr.spiritStones < total) {
          pushToast(`Need ${total.toLocaleString()} Stones for ${qty} ${stock.ticker}.`, 'crimson');
          return;
        }
        const prevAvg = Number(curr.stockAvgCost?.[stockId]) || price;
        const nextAvg = Math.round((prevAvg * held + total) / (held + qty));
        setState((prev) => ({
          ...prev,
          spiritStones: prev.spiritStones - total,
          stockHoldings: { ...prev.stockHoldings, [stockId]: held + qty },
          stockAvgCost: { ...prev.stockAvgCost, [stockId]: nextAvg }
        }));
        pushToast(`Bought ${qty} ${stock.ticker} @ ${price} Stones.`, 'jade');
      } else {
        if (held < qty) {
          pushToast(`You only hold ${held} ${stock.ticker}.`, 'crimson');
          return;
        }
        const total = price * qty;
        setState((prev) => ({
          ...prev,
          spiritStones: prev.spiritStones + total,
          stockHoldings: { ...prev.stockHoldings, [stockId]: held - qty }
        }));
        pushToast(`Sold ${qty} ${stock.ticker} for +${total.toLocaleString()} Stones!`, 'gold');
      }
    },
    [pushToast]
  );

  const claimStockDividend = useCallback(
    (stockId: string) => {
      const stock = MARKET_STOCK_MAP[stockId];
      if (!stock) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const held = Number(curr.stockHoldings?.[stockId]) || 0;
      if (held < stock.dividendShares) {
        pushToast(`Hold ${stock.dividendShares} shares of ${stock.ticker} for dividends.`, 'crimson');
        return;
      }
      const now = Date.now();
      const last = Number(curr.stockLastDividendAt?.[stockId]) || 0;
      const cdMs = stock.dividendCooldownHours * 3600000;
      if (now - last < cdMs) {
        const hrs = Math.ceil((cdMs - (now - last)) / 3600000);
        pushToast(`Next ${stock.ticker} dividend ready in ~${hrs}h.`, 'gold');
        return;
      }
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones + stock.dividendStones,
        spiritHerbs: prev.spiritHerbs + stock.dividendHerbs,
        refiningEssence: prev.refiningEssence + stock.dividendEssence,
        energy: Math.min(s.maxEnergy, prev.energy + stock.dividendEnergy),
        stockLastDividendAt: { ...prev.stockLastDividendAt, [stockId]: now }
      }));
      pushToast(
        `${stock.ticker} Dividend: +${stock.dividendStones} Stn${stock.dividendHerbs ? `, +${stock.dividendHerbs} Herbs` : ''}${stock.dividendEssence ? `, +${stock.dividendEssence} Ess` : ''}${stock.dividendEnergy ? `, +${stock.dividendEnergy} E` : ''}`,
        'gold'
      );
    },
    [pushToast]
  );

  const upgradeMerit = useCallback(
    (meritId: MeritId) => {
      const def = MERIT_MAP[meritId];
      if (!def) return;
      const curr = stateRef.current;
      const curLv = Number(curr.meritLevels?.[meritId]) || 0;
      if (curLv >= def.maxLevel) return;
      const cost = getMeritCost(curLv);
      if (curr.meritPoints < cost) {
        pushToast(`Need ${cost} Merit Points.`, 'crimson');
        return;
      }
      setState((prev) => ({
        ...prev,
        meritPoints: prev.meritPoints - cost,
        meritLevels: { ...prev.meritLevels, [meritId]: curLv + 1 }
      }));
      pushToast(`${def.name} Lv.${curLv + 1}!`, 'gold');
    },
    [pushToast]
  );

  const respecMerits = useCallback(() => {
    const cost = 500;
    const curr = stateRef.current;
    let refund = 0;
    for (const lv of Object.values(curr.meritLevels || {})) {
      const n = Math.max(0, Math.floor(Number(lv) || 0));
      refund += (n * (n + 1)) / 2;
    }
    if (refund <= 0) {
      pushToast('No spent Merit Points to refund.', 'gold');
      return;
    }
    if (curr.spiritStones < cost) {
      pushToast(`Need ${cost} Stones to respec Merits.`, 'crimson');
      return;
    }
    setState((prev) => ({
      ...prev,
      spiritStones: prev.spiritStones - cost,
      meritLevels: {},
      meritPoints: prev.meritPoints + refund
    }));
    pushToast(`Merits reset! +${refund} Merit Points refunded.`, 'gold');
  }, [pushToast]);

  const claimQuest = useCallback(
    (scope: 'daily' | 'weekly', questId: string) => {
      const pool = scope === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
      const q = pool.find((item) => item.id === questId);
      if (!q) return;
      const curr = stateRef.current;
      const s = computeCultivationStats(curr);
      const counters = scope === 'daily' ? curr.dailyCounters : curr.weeklyCounters;
      const claimed = scope === 'daily' ? curr.dailyClaimedIds : curr.weeklyClaimedIds;
      if (claimed.includes(q.id)) return;
      if ((counters[q.counterKey] || 0) < q.target) {
        pushToast('Quest objective not completed yet.', 'crimson');
        return;
      }
      setState((prev) => {
        const lvRes = applyXpGain(prev.level, prev.xp, q.xpReward);
        return {
          ...prev,
          spiritStones: prev.spiritStones + q.stonesReward,
          spiritHerbs: prev.spiritHerbs + q.herbsReward,
          refiningEssence: prev.refiningEssence + q.essenceReward,
          energy: Math.min(s.maxEnergy, prev.energy + q.energyReward),
          meritPoints: prev.meritPoints + q.meritReward,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          dailyClaimedIds: scope === 'daily' ? [...prev.dailyClaimedIds, q.id] : prev.dailyClaimedIds,
          weeklyClaimedIds: scope === 'weekly' ? [...prev.weeklyClaimedIds, q.id] : prev.weeklyClaimedIds
        };
      });
      pushToast(`Claimed ${q.title}! +${q.stonesReward} Stn, +${q.xpReward} XP${q.meritReward ? `, +${q.meritReward} Merit` : ''}`, 'gold');
    },
    [pushToast]
  );

  const applyWorldBossHit = useCallback(
    (params: {
      energySpent: number;
      damage: number;
      rewards: ArenaRewards;
      bossName: string;
      killedBoss: boolean;
    }) => {
      const { energySpent, damage, rewards, bossName, killedBoss } = params;
      setState((prev) => {
        const lvRes = applyXpGain(prev.level, prev.xp, rewards.xp);
        return {
          ...prev,
          ...bumpQuestCounters(prev, 'battle', 1),
          energy: Math.max(0, prev.energy - energySpent),
          qi: prev.qi + rewards.qi,
          totalQiEarned: prev.totalQiEarned + rewards.qi,
          spiritStones: prev.spiritStones + rewards.stones,
          spiritHerbs: prev.spiritHerbs + rewards.herbs,
          refiningEssence: prev.refiningEssence + rewards.essence,
          totalWorldBossDamage: (prev.totalWorldBossDamage || 0) + damage,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          cultivators: prev.cultivators.map((c) =>
            c.isSelf
              ? { ...c, cultivationPower: c.cultivationPower + Math.max(0, rewards.power) + lvRes.levelsGained * 5 }
              : c
          ),
          chronicle: appendChronicle(
            prev,
            `[WORLD BOSS] Dealt ${damage.toLocaleString()} dmg to ${bossName}${killedBoss ? ' (FINISHING BLOW!)' : ''}.`,
            'sect'
          )
        };
      });
      pushToast(
        killedBoss
          ? `BOSS SLAIN: ${bossName}! +${rewards.stones} Stn, +${rewards.herbs} Herbs, +${rewards.essence} Ess`
          : `Dealt ${damage.toLocaleString()} dmg to ${bossName}! (+${rewards.stones} Stn)`,
        killedBoss ? 'mythic' : 'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  // =========================================================================
  // Pokémon-Style World Journey (Regions, Gyms, Monsters, Bandits, Treasures)
  // =========================================================================

  const applyMonsterXpToList = useCallback(
    (
      list: CapturedMonster[],
      targetUid: string | null,
      xpGain: number
    ): { list: CapturedMonster[]; evolvedName: string | null; leveledTo: number | null } => {
      if (!targetUid || xpGain <= 0) {
        return { list, evolvedName: null, leveledTo: null };
      }
      let evolvedName: string | null = null;
      let leveledTo: number | null = null;
      const next = list.map((m) => {
        if (m.uid !== targetUid) return m;
        const species = WILD_MONSTER_MAP[m.speciesId];
        const prevStage = getMonsterEvolutionStage(m.level);
        let lv = m.level;
        let xp = m.xp + xpGain;
        while (lv < 100 && xp >= getMonsterXpRequired(lv)) {
          xp -= getMonsterXpRequired(lv);
          lv += 1;
        }
        if (lv > m.level) {
          leveledTo = lv;
          const nextStage = getMonsterEvolutionStage(lv);
          if (nextStage > prevStage && species) {
            evolvedName = species.stageNames[nextStage];
          }
        }
        return { ...m, level: lv, xp };
      });
      return { list: next, evolvedName, leveledTo };
    },
    []
  );

  const travelToRegion = useCallback(
    (regionId: string) => {
      const curr = stateRef.current;
      const region = getRegionDefById(regionId, curr.worldSeed);
      if (region.index > curr.unlockedRegionIndex) {
        pushToast(`Earn Badge #${region.index} to unlock ${region.name}!`, 'crimson');
        return;
      }
      if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
        pushToast('Finish or flee your current encounter before traveling.', 'gold');
        return;
      }
      setState((prev) => ({
        ...prev,
        activeRegionId: region.id,
        activeWorldEncounter: null
      }));
      pushToast(`Arrived in #${region.index + 1} ${region.name} (${region.biome}).`, 'jade');
    },
    [pushToast]
  );

  const exploreCurrentRegion = useCallback(
    (useEnergy: boolean) => {
      const curr = stateRef.current;
      if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
        pushToast('Resolve your active encounter first!', 'gold');
        return;
      }
      if (useEnergy && curr.energy < 5) {
        pushToast('Need 5 Energy to explore with 2× Loot (try Free Wander!).', 'crimson');
        return;
      }
      const region = getRegionDefById(curr.activeRegionId, curr.worldSeed);
      const liveStats = computeCultivationStats(curr);
      const totalCon = (curr.attributes?.con || 5) + (curr.gymStats?.con || 0);
      const enc = createWildEncounter(region, liveStats.combatPower, totalCon, useEnergy);
      const gainPct = useEnergy ? 20 : 10;

      setState((prev) => ({
        ...prev,
        energy: useEnergy ? Math.max(0, prev.energy - 5) : prev.energy,
        regionProgress: {
          ...prev.regionProgress,
          [region.id]: Math.min(100, (prev.regionProgress?.[region.id] || 0) + gainPct)
        },
        activeWorldEncounter: enc
      }));

      if (enc.kind === 'treasure') {
        pushToast(`Found ${enc.enemyName}!`, 'gold');
      } else if (enc.kind === 'monster') {
        pushToast(
          enc.monsterIsRadiant ? `Rare Radiant ${enc.enemyName} spotted!` : `Encountered ${enc.enemyName}!`,
          enc.monsterIsRadiant ? 'mythic' : 'jade'
        );
      }
    },
    [pushToast]
  );

  const challengeRegionGym = useCallback(
    (regionId: string, bypassProgressGate = false) => {
      const curr = stateRef.current;
      const region = getRegionDefById(regionId, curr.worldSeed);
      if (region.index > curr.unlockedRegionIndex) {
        pushToast(`#${region.index + 1} ${region.name} is still locked.`, 'crimson');
        return;
      }
      const progress = curr.regionProgress?.[region.id] || 0;
      const hasBadge = curr.earnedBadgeIds.includes(region.badgeId);
      if (!bypassProgressGate && progress < 100 && !hasBadge) {
        pushToast(`Explore ${region.name} to 100% before challenging ${region.gymName}!`, 'gold');
        return;
      }
      if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
        pushToast('Finish or flee your active encounter first!', 'gold');
        return;
      }
      const liveStats = computeCultivationStats(curr);
      const totalCon = (curr.attributes?.con || 5) + (curr.gymStats?.con || 0);
      const enc = createGymEncounter(region, liveStats.combatPower, totalCon, 0);
      setState((prev) => ({ ...prev, activeWorldEncounter: enc }));
      pushToast(`Entering ${region.gymName} Gauntlet (3 Stages)!`, 'gold');
    },
    [pushToast]
  );

  const blitzRegionGym = useCallback(
    (regionId: string) => {
      const curr = stateRef.current;
      const region = getRegionDefById(regionId, curr.worldSeed);
      if (region.index > curr.unlockedRegionIndex) {
        pushToast(`#${region.index + 1} ${region.name} is still locked.`, 'crimson');
        return;
      }
      if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
        pushToast('Finish or flee your active encounter first!', 'gold');
        return;
      }
      const liveStats = computeCultivationStats(curr);
      const threshold = Math.round(region.gymStages[2].power * 2.5);
      if (liveStats.combatPower < threshold) {
        pushToast(`Need ${formatCompactNumber(threshold)} Power (2.5× leader) to Blitz this Gym.`, 'crimson');
        return;
      }
      const fakeEnc = createGymEncounter(region, liveStats.combatPower, 5, 2);
      const rewards = computeWorldBattleRewards(fakeEnc, liveStats.realm.qiRequired, curr.worldSeed);
      let newlyEarned = false;
      let nextRegionName = '';

      setState((prev) => {
        const hasBadge = prev.earnedBadgeIds.includes(region.badgeId);
        newlyEarned = !hasBadge;
        const nextBadges = hasBadge ? prev.earnedBadgeIds : [...prev.earnedBadgeIds, region.badgeId];
        const nextUnlocked = Math.max(prev.unlockedRegionIndex, region.index + 1);
        if (newlyEarned) {
          nextRegionName = getRegionDef(region.index + 1, prev.worldSeed).name;
        }
        const lvRes = applyXpGain(prev.level, prev.xp, Math.round(rewards.xp * 0.8));
        const monRes = applyMonsterXpToList(
          prev.capturedMonsters,
          prev.activeMonsterUid,
          Math.round(rewards.monsterXp * 0.8)
        );
        const nextSeals = { ...prev.spiritSeals };
        if (rewards.sealDropTier) {
          nextSeals[rewards.sealDropTier] = (nextSeals[rewards.sealDropTier] || 0) + 1;
        }
        return {
          ...prev,
          ...bumpQuestCounters(prev, 'battle', 1),
          qi: prev.qi + rewards.qi,
          totalQiEarned: prev.totalQiEarned + rewards.qi,
          spiritStones: prev.spiritStones + rewards.stones,
          spiritHerbs: prev.spiritHerbs + rewards.herbs,
          refiningEssence: prev.refiningEssence + rewards.essence,
          spiritSeals: nextSeals,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          cultivators: prev.cultivators.map((c) =>
            c.isSelf
              ? { ...c, cultivationPower: c.cultivationPower + rewards.power + lvRes.levelsGained * 5 }
              : c
          ),
          capturedMonsters: monRes.list,
          regionProgress: { ...prev.regionProgress, [region.id]: 100 },
          earnedBadgeIds: nextBadges,
          unlockedRegionIndex: nextUnlocked,
          worldBattlesWon: (prev.worldBattlesWon || 0) + 1,
          chronicle: newlyEarned
            ? appendChronicle(
                prev,
                `Blitzed ${region.gymName} for ${region.badgeName}! Unlocked #${region.index + 2} ${nextRegionName}.`,
                'sect'
              )
            : prev.chronicle
        };
      });

      pushToast(
        newlyEarned
          ? `BLITZ! Earned ${region.badgeName}! Unlocked #${region.index + 2} ${nextRegionName}!`
          : `Blitzed ${region.gymName}! +${formatCompactNumber(rewards.stones)} Stn`,
        newlyEarned ? 'mythic' : 'jade'
      );
    },
    [appendChronicle, applyMonsterXpToList, pushToast]
  );

  const setWorldSeed = useCallback(
    (newSeed: number) => {
      const safe = Math.max(1, Math.min(2_147_483_647, Math.floor(Number(newSeed) || DEFAULT_WORLD_SEED)));
      setState((prev) => ({
        ...prev,
        worldSeed: safe,
        activeWorldEncounter: prev.activeWorldEncounter?.resolved ? null : prev.activeWorldEncounter
      }));
      pushToast(`World Seed set to #${safe}! Procedural regions regenerated.`, 'gold');
    },
    [pushToast]
  );

  const triggerOverworldEncounter = useCallback(
    (kind: 'monster' | 'rogue' | 'bandit' | 'treasure', useEnergy: boolean) => {
      const curr = stateRef.current;
      if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
        return;
      }
      const spendEnergy = useEnergy && curr.energy >= 5;
      const region = getRegionDefById(curr.activeRegionId, curr.worldSeed);
      const liveStats = computeCultivationStats(curr);
      const totalCon = (curr.attributes?.con || 5) + (curr.gymStats?.con || 0);
      const enc = createWildEncounter(region, liveStats.combatPower, totalCon, spendEnergy, Math.random, kind);
      const gainPct = spendEnergy ? 20 : 10;

      setState((prev) => ({
        ...prev,
        energy: spendEnergy ? Math.max(0, prev.energy - 5) : prev.energy,
        regionProgress: {
          ...prev.regionProgress,
          [region.id]: Math.min(100, (prev.regionProgress?.[region.id] || 0) + gainPct)
        },
        activeWorldEncounter: enc
      }));

      if (enc.kind === 'treasure') {
        pushToast(`Found ${enc.enemyName}!`, 'gold');
      } else if (enc.kind === 'monster') {
        pushToast(
          enc.monsterIsRadiant ? `Rare Radiant ${enc.enemyName} appeared!` : `Wild ${enc.enemyName} jumped out!`,
          enc.monsterIsRadiant ? 'mythic' : 'jade'
        );
      } else if (enc.kind === 'bandit') {
        pushToast(`Ambushed by ${enc.enemyName}!`, 'crimson');
      } else {
        pushToast(`${enc.enemyName} challenges you to a duel!`, 'gold');
      }
    },
    [pushToast]
  );

  const restAtOverworldShrine = useCallback(() => {
    setState((prev) => {
      const liveStats = computeCultivationStats(prev);
      return {
        ...prev,
        energy: Math.min(liveStats.maxEnergy, prev.energy + 2)
      };
    });
    pushToast('Rested at the Spirit Shrine (+2 Energy).', 'jade');
  }, [pushToast]);

  const challengeDaoLeague = useCallback(() => {
    const curr = stateRef.current;
    if (curr.earnedBadgeIds.length < WORLD_REGIONS.length) {
      pushToast(`Collect all ${WORLD_REGIONS.length} Sect Badges to enter the Grand Dao League!`, 'crimson');
      return;
    }
    if (curr.activeWorldEncounter && !curr.activeWorldEncounter.resolved) {
      pushToast('Finish or flee your active encounter first!', 'gold');
      return;
    }
    const stageIdx =
      curr.leagueClearedStage >= DAO_LEAGUE_STAGES.length
        ? DAO_LEAGUE_STAGES.length - 1
        : Math.max(0, curr.leagueClearedStage);
    const liveStats = computeCultivationStats(curr);
    const totalCon = (curr.attributes?.con || 5) + (curr.gymStats?.con || 0);
    const enc = createLeagueEncounter(stageIdx, liveStats.combatPower, totalCon);
    setState((prev) => ({ ...prev, activeWorldEncounter: enc }));
    pushToast(`Grand Dao League: Challenging ${enc.enemyName}!`, 'mythic');
  }, [pushToast]);

  const performWorldBattleAction = useCallback(
    (action: 'strike' | 'art' | 'guard' | 'elixir' | 'flee', options?: { useMonsterElement?: boolean }) => {
      const curr = stateRef.current;
      const enc = curr.activeWorldEncounter;
      if (!enc || enc.kind === 'treasure' || enc.resolved) return;

      if (action === 'flee') {
        setState((prev) => ({ ...prev, activeWorldEncounter: null }));
        pushToast('You withdrew safely from battle.', 'jade');
        return;
      }

      if (action === 'elixir') {
        if ((enc.elixirsUsed || 0) >= 3) {
          pushToast('Max 3 Spirit Herb Elixirs per battle!', 'gold');
          return;
        }
        if (curr.spiritHerbs < 1) {
          pushToast('Need at least 1 Spirit Herb to sip an Elixir!', 'crimson');
          return;
        }
      }

      const liveStats = computeCultivationStats(curr);
      const selfEl = liveStats.self.roots[0] || 'wood';
      const activeMonEl = liveStats.worldBonuses.activeMonsterElement;
      const attackerEl = options?.useMonsterElement && activeMonEl ? activeMonEl : selfEl;

      const updated = resolveCombatTurn(
        enc,
        action,
        liveStats.combatPower,
        attackerEl,
        liveStats.critChancePct,
        Math.random,
        curr.worldSeed
      );

      if (updated.resolved === 'won') {
        const rewards = computeWorldBattleRewards(updated, liveStats.realm.qiRequired, curr.worldSeed);
        const region = getRegionDefById(updated.regionId, curr.worldSeed);
        let badgeEarned: string | null = null;
        let regionUnlocked: string | null = null;
        let leagueBanner: string | null = null;
        let evolvedNotice: string | null = null;

        setState((prev) => {
          const lvRes = applyXpGain(prev.level, prev.xp, rewards.xp);
          const monRes = applyMonsterXpToList(
            prev.capturedMonsters,
            prev.activeMonsterUid,
            rewards.monsterXp
          );
          if (monRes.evolvedName) {
            evolvedNotice = monRes.evolvedName;
          }

          let nextBadges = prev.earnedBadgeIds;
          let nextUnlockedIdx = prev.unlockedRegionIndex;
          let nextLeagueStage = prev.leagueClearedStage;
          let nextChronicle = prev.chronicle;

          if (updated.kind === 'gym' && !prev.earnedBadgeIds.includes(region.badgeId)) {
            nextBadges = [...prev.earnedBadgeIds, region.badgeId];
            badgeEarned = region.badgeName;
            if (region.index + 1 > nextUnlockedIdx) {
              nextUnlockedIdx = region.index + 1;
              regionUnlocked = `#${nextUnlockedIdx + 1} ${getRegionDef(nextUnlockedIdx, prev.worldSeed).name}`;
            }
            nextChronicle = appendChronicle(
              prev,
              `Earned the ${region.badgeName} at ${region.gymName}!${regionUnlocked ? ` Unlocked ${regionUnlocked}.` : ''}`,
              'sect'
            );
          } else if (updated.kind === 'league') {
            const cleared = (updated.leagueStageIndex ?? 0) + 1;
            if (cleared > nextLeagueStage) {
              nextLeagueStage = Math.min(DAO_LEAGUE_STAGES.length, cleared);
            }
            leagueBanner =
              nextLeagueStage >= DAO_LEAGUE_STAGES.length && prev.leagueClearedStage < DAO_LEAGUE_STAGES.length
                ? 'Grand Dao League Champion!'
                : `Cleared League Stage ${cleared}/5!`;
            nextChronicle = appendChronicle(
              { ...prev, chronicle: nextChronicle },
              leagueBanner === 'Grand Dao League Champion!'
                ? `Claimed the throne as Grand Dao League Champion!`
                : `Defeated ${updated.enemyName} in the Grand Dao League (${cleared}/5).`,
              'breakthrough'
            );
          }

          const nextSeals = { ...prev.spiritSeals };
          if (rewards.sealDropTier) {
            nextSeals[rewards.sealDropTier] = (nextSeals[rewards.sealDropTier] || 0) + 1;
          }

          return {
            ...prev,
            ...bumpQuestCounters(prev, 'battle', 1),
            qi: prev.qi + rewards.qi,
            totalQiEarned: prev.totalQiEarned + rewards.qi,
            spiritStones: prev.spiritStones + rewards.stones,
            spiritHerbs: Math.max(0, prev.spiritHerbs - (action === 'elixir' ? 1 : 0)) + rewards.herbs,
            refiningEssence: prev.refiningEssence + rewards.essence,
            spiritSeals: nextSeals,
            level: lvRes.level,
            xp: lvRes.xp,
            unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
            cultivators: prev.cultivators.map((c) =>
              c.isSelf
                ? { ...c, cultivationPower: c.cultivationPower + rewards.power + lvRes.levelsGained * 5 }
                : c
            ),
            capturedMonsters: monRes.list,
            earnedBadgeIds: nextBadges,
            unlockedRegionIndex: nextUnlockedIdx,
            leagueClearedStage: nextLeagueStage,
            worldBattlesWon: (prev.worldBattlesWon || 0) + 1,
            activeWorldEncounter: updated,
            chronicle: nextChronicle
          };
        });

        const sealNote = rewards.sealDropTier ? ` • +1 ${SPIRIT_SEAL_MAP[rewards.sealDropTier].name}` : '';
        if (badgeEarned) {
          pushToast(
            `BADGE EARNED: ${badgeEarned}!${regionUnlocked ? ` Unlocked ${regionUnlocked}!` : ''}`,
            'mythic'
          );
        } else if (leagueBanner) {
          pushToast(`${leagueBanner} +${formatCompactNumber(rewards.stones)} Stn`, 'mythic');
        } else {
          pushToast(
            `Victory! +${formatCompactNumber(rewards.stones)} Stn, +${formatCompactNumber(rewards.power)} Pwr, +${rewards.xp} XP${sealNote}`,
            'jade'
          );
        }
        if (evolvedNotice) {
          pushToast(`Your battle monster evolved into ${evolvedNotice}!`, 'gold');
        }
        return;
      }

      setState((prev) => ({
        ...prev,
        spiritHerbs: action === 'elixir' ? Math.max(0, prev.spiritHerbs - 1) : prev.spiritHerbs,
        activeWorldEncounter: updated
      }));
      if (updated.resolved === 'lost') {
        pushToast(`Defeated by ${updated.enemyName}. Train up and try again!`, 'crimson');
      }
    },
    [appendChronicle, applyMonsterXpToList, pushToast]
  );

  const throwSpiritSeal = useCallback(
    (tier: SpiritSealTier) => {
      const curr = stateRef.current;
      const enc = curr.activeWorldEncounter;
      if (!enc || enc.kind !== 'monster' || enc.resolved || !enc.monsterSpeciesId) return;
      const sealCount = curr.spiritSeals?.[tier] || 0;
      if (sealCount <= 0) {
        pushToast(`No ${SPIRIT_SEAL_MAP[tier].name}s left! Buy more in Bestiary.`, 'crimson');
        return;
      }
      const liveStats = computeCultivationStats(curr);
      const chance = computeCaptureChance(enc, tier, liveStats.worldBonuses.captureRateBonusPct);
      const caught = Math.random() < chance;
      const species = WILD_MONSTER_MAP[enc.monsterSpeciesId];
      const seal = SPIRIT_SEAL_MAP[tier];

      if (caught && species) {
        const monUid = `mon_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
        const newMonster: CapturedMonster = {
          uid: monUid,
          speciesId: species.id,
          level: enc.monsterLevel || 1,
          xp: 0,
          isRadiant: Boolean(enc.monsterIsRadiant),
          caughtAt: Date.now(),
          caughtRegionId: enc.regionId
        };
        const isNewSpecies = !curr.bestiarySpeciesIds.includes(species.id);
        const alreadyHasBeast = curr.capturedMonsters.length >= 1;

        setState((prev) => {
          const lvRes = applyXpGain(prev.level, prev.xp, isNewSpecies ? 65 : 30);
          const hasExisting = prev.capturedMonsters.length >= 1;
          return {
            ...prev,
            spiritSeals: { ...prev.spiritSeals, [tier]: Math.max(0, (prev.spiritSeals?.[tier] || 0) - 1) },
            capturedMonsters: hasExisting ? prev.capturedMonsters.slice(0, 1) : [newMonster],
            activeMonsterUid: hasExisting ? (prev.capturedMonsters[0]?.uid || null) : monUid,
            bestiarySpeciesIds: prev.bestiarySpeciesIds.includes(species.id)
              ? prev.bestiarySpeciesIds
              : [...prev.bestiarySpeciesIds, species.id],
            level: lvRes.level,
            xp: lvRes.xp,
            unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
            activeWorldEncounter: {
              ...enc,
              resolved: hasExisting ? 'pending_swap' : 'caught',
              pendingCaughtMonster: hasExisting ? newMonster : undefined,
              logs: [
                ...enc.logs,
                {
                  round: enc.turn,
                  text: hasExisting
                    ? `Sealed ${enc.enemyName} (${Math.round(chance * 100)}% odds)${isNewSpecies ? ' — NEW Bestiary entry!' : ''}! You can only bond 1 Spirit Beast at a time: choose whether to replace your current beast or release this catch.`
                    : `Success! Your ${seal.name} sealed ${enc.enemyName} (${Math.round(chance * 100)}% odds)${isNewSpecies ? ' — NEW Bestiary entry!' : ''}!`,
                  tone: 'victory' as const
                }
              ].slice(-14)
            },
            chronicle:
              enc.monsterIsRadiant || isNewSpecies
                ? appendChronicle(
                    prev,
                    `Tamed ${enc.monsterIsRadiant ? 'Radiant ' : ''}${species.name} (${Math.round(chance * 100)}% capture).`,
                    'event'
                  )
                : prev.chronicle
          };
        });
        pushToast(
          alreadyHasBeast
            ? `Caught ${enc.enemyName}! Choose Replace or Keep (1 Spirit Beast limit).`
            : `Captured ${enc.enemyName}!${isNewSpecies ? ' (+Bestiary)' : ''}`,
          enc.monsterIsRadiant ? 'mythic' : 'gold'
        );
        return;
      }

      // Escaped seal — enemy gets 1 counterattack turn!
      const foeDmg = Math.max(5, Math.round(enc.enemyPower * 0.2 * (0.85 + Math.random() * 0.25)));
      const nextHp = Math.max(0, enc.playerHp - foeDmg);
      const lost = nextHp <= 0;
      setState((prev) => ({
        ...prev,
        spiritSeals: { ...prev.spiritSeals, [tier]: Math.max(0, (prev.spiritSeals?.[tier] || 0) - 1) },
        activeWorldEncounter: {
          ...enc,
          playerHp: nextHp,
          turn: enc.turn + 1,
          resolved: lost ? 'lost' : undefined,
          logs: [
            ...enc.logs,
            {
              round: enc.turn,
              text: `${enc.enemyName} broke free from your ${seal.name} (${Math.round(chance * 100)}% odds) and struck for ${foeDmg.toLocaleString()} dmg!`,
              tone: 'foe' as const
            }
          ].slice(-14)
        }
      }));
      pushToast(
        lost
          ? `${enc.enemyName} broke free and knocked you back!`
          : `Broke free! Lower its HP more for higher odds.`,
        lost ? 'crimson' : 'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const resolveWorldTreasure = useCallback(
    (mode: 'absorb' | 'harvest') => {
      const curr = stateRef.current;
      const enc = curr.activeWorldEncounter;
      if (!enc || enc.kind !== 'treasure' || !enc.treasureId) return;
      const treasure = NATURAL_TREASURE_MAP[enc.treasureId];
      if (!treasure) return;

      const isNew = !curr.discoveredTreasureIds.includes(treasure.id);
      const regionDef = getRegionDefById(enc.regionId, curr.worldSeed);
      const regScale = getTreasureScaleForRegion(regionDef);
      const energyMult = (enc.usedEnergy ? 1.5 : 1.0) * regScale;

      setState((prev) => {
        const liveStats = computeCultivationStats(prev);
        const qiGain = mode === 'absorb' ? Math.round(liveStats.realm.qiRequired * treasure.absorbQiPct * energyMult) : 0;
        const pwrGain = mode === 'absorb' ? Math.round(treasure.absorbPower * energyMult) : 0;
        const essGain = mode === 'absorb' ? Math.round(treasure.absorbEssence * energyMult) : 0;
        const stoneGain = mode === 'harvest' ? Math.round(treasure.harvestStones * energyMult) : 0;
        const herbGain = mode === 'harvest' ? Math.round(treasure.harvestHerbs * energyMult) : 0;
        const lifeGain = mode === 'absorb' ? treasure.absorbLifespan : 0;
        const xpGain = Math.round((isNew ? 55 : 28) * energyMult);
        const lvRes = applyXpGain(prev.level, prev.xp, xpGain);

        const nextSeals = { ...prev.spiritSeals };
        if (mode === 'harvest' && Math.random() < 0.4) {
          nextSeals.jade = (nextSeals.jade || 0) + 1;
        }

        return {
          ...prev,
          qi: prev.qi + qiGain,
          totalQiEarned: prev.totalQiEarned + qiGain,
          spiritStones: prev.spiritStones + stoneGain,
          spiritHerbs: prev.spiritHerbs + herbGain,
          refiningEssence: prev.refiningEssence + essGain,
          spiritSeals: nextSeals,
          level: lvRes.level,
          xp: lvRes.xp,
          unspentStatPoints: prev.unspentStatPoints + lvRes.levelsGained * 3,
          cultivators: prev.cultivators.map((c) =>
            c.isSelf
              ? {
                  ...c,
                  cultivationPower: c.cultivationPower + pwrGain + lvRes.levelsGained * 5,
                  maxLifespan: c.maxLifespan + lifeGain
                }
              : c
          ),
          discoveredTreasureIds: isNew
            ? [...prev.discoveredTreasureIds, treasure.id]
            : prev.discoveredTreasureIds,
          treasureCounts: {
            ...prev.treasureCounts,
            [treasure.id]: (prev.treasureCounts?.[treasure.id] || 0) + 1
          },
          worldTreasuresFound: (prev.worldTreasuresFound || 0) + 1,
          activeWorldEncounter: null,
          chronicle: isNew
            ? appendChronicle(prev, `Discovered Natural Treasure: ${treasure.name} (${mode}).`, 'event')
            : prev.chronicle
        };
      });

      pushToast(
        mode === 'absorb'
          ? `Absorbed ${treasure.name}! +${Math.round(treasure.absorbPower * energyMult)} Pwr, +${treasure.absorbLifespan}y Life${isNew ? ' (+Atlas)' : ''}`
          : `Harvested ${treasure.name}! +${Math.round(treasure.harvestStones * energyMult)} Stn, +${Math.round(treasure.harvestHerbs * energyMult)} Herbs${isNew ? ' (+Atlas)' : ''}`,
        treasure.rarity === 'legendary' ? 'mythic' : 'gold'
      );
    },
    [appendChronicle, pushToast]
  );

  const buySpiritSeal = useCallback(
    (tier: SpiritSealTier, qty = 1) => {
      const seal = SPIRIT_SEAL_MAP[tier];
      if (!seal) return;
      const safeQty = Math.max(1, Math.floor(qty));
      const cost = seal.costStones * safeQty;
      const curr = stateRef.current;
      if (curr.spiritStones < cost) {
        pushToast(`Need ${cost.toLocaleString()} Spirit Stones.`, 'crimson');
        return;
      }
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        spiritSeals: { ...prev.spiritSeals, [tier]: (prev.spiritSeals?.[tier] || 0) + safeQty }
      }));
      pushToast(`Bought ${safeQty}× ${seal.name}!`, 'jade');
    },
    [pushToast]
  );

  const setActiveBattleMonster = useCallback(
    (uid: string | null) => {
      setState((prev) => {
        const only = prev.capturedMonsters[0] || null;
        return { ...prev, activeMonsterUid: only && (uid === only.uid || uid !== null) ? only.uid : only ? only.uid : null };
      });
      if (uid) pushToast('Your bonded Spirit Beast is active!', 'jade');
    },
    [pushToast]
  );

  const resolveMonsterSwap = useCallback(
    (choice: 'replace' | 'keep') => {
      const curr = stateRef.current;
      const enc = curr.activeWorldEncounter;
      if (!enc || enc.resolved !== 'pending_swap' || !enc.pendingCaughtMonster) return;
      const incoming = enc.pendingCaughtMonster;
      const incomingEval = getMonsterEvalBonuses(incoming);
      const outgoing = curr.capturedMonsters[0] || null;
      const outgoingEval = outgoing ? getMonsterEvalBonuses(outgoing) : null;

      if (choice === 'replace') {
        const refundStones = outgoing ? 20 + outgoing.level * 8 : 0;
        const refundEss = outgoing ? 1 : 0;
        setState((prev) => ({
          ...prev,
          spiritStones: prev.spiritStones + refundStones,
          refiningEssence: prev.refiningEssence + refundEss,
          capturedMonsters: [incoming],
          activeMonsterUid: incoming.uid,
          activeWorldEncounter: null
        }));
        pushToast(
          outgoing
            ? `Bonded ${incomingEval.stageName}! Released ${outgoingEval?.stageName || 'previous beast'} (+${refundStones} Stn, +1 Ess).`
            : `Bonded ${incomingEval.stageName}!`,
          incoming.isRadiant ? 'mythic' : 'gold'
        );
      } else {
        const refundStones = 20 + incoming.level * 8;
        setState((prev) => {
          const kept = prev.capturedMonsters.slice(0, 1);
          return {
            ...prev,
            spiritStones: prev.spiritStones + refundStones,
            refiningEssence: prev.refiningEssence + 1,
            capturedMonsters: kept,
            activeMonsterUid: kept[0]?.uid || null,
            activeWorldEncounter: null
          };
        });
        pushToast(
          `Kept your current Spirit Beast! Released ${incomingEval.stageName} (+${refundStones} Stn, +1 Ess; Bestiary saved).`,
          'jade'
        );
      }
    },
    [pushToast]
  );

  const trainBattleMonster = useCallback(
    (uid: string) => {
      const curr = stateRef.current;
      const mon = curr.capturedMonsters.find((m) => m.uid === uid);
      if (!mon) return;
      const stoneCost = 30 + mon.level * 15;
      const herbCost = 2;
      if (curr.spiritStones < stoneCost || curr.spiritHerbs < herbCost) {
        pushToast(`Need ${stoneCost} Stones & ${herbCost} Herbs to train.`, 'crimson');
        return;
      }
      const xpGain = Math.round(getMonsterXpRequired(mon.level) * 0.72 + 25);
      let evolvedName: string | null = null;
      let newLv = mon.level;

      setState((prev) => {
        const res = applyMonsterXpToList(prev.capturedMonsters, uid, xpGain);
        evolvedName = res.evolvedName;
        newLv = res.leveledTo || mon.level;
        return {
          ...prev,
          spiritStones: prev.spiritStones - stoneCost,
          spiritHerbs: prev.spiritHerbs - herbCost,
          capturedMonsters: res.list
        };
      });

      if (evolvedName) {
        pushToast(`EVOLVED into ${evolvedName} (Lv.${newLv})!`, 'mythic');
      } else {
        pushToast(`Trained monster (+${xpGain} XP)${newLv > mon.level ? ` → Lv.${newLv}!` : ''}`, 'jade');
      }
    },
    [applyMonsterXpToList, pushToast]
  );

  const releaseCapturedMonster = useCallback(
    (uid: string) => {
      const curr = stateRef.current;
      const mon = curr.capturedMonsters.find((m) => m.uid === uid);
      if (!mon) return;
      const rewardStones = 20 + mon.level * 8;
      setState((prev) => ({
        ...prev,
        spiritStones: prev.spiritStones + rewardStones,
        refiningEssence: prev.refiningEssence + 1,
        capturedMonsters: prev.capturedMonsters.filter((m) => m.uid !== uid),
        activeMonsterUid: prev.activeMonsterUid === uid ? null : prev.activeMonsterUid
      }));
      pushToast(`Released monster (+${rewardStones} Stones, +1 Essence).`, 'gold');
    },
    [pushToast]
  );

  const dismissWorldEncounter = useCallback(() => {
    setState((prev) => {
      if (prev.activeWorldEncounter?.resolved === 'pending_swap') return prev;
      return { ...prev, activeWorldEncounter: null };
    });
  }, []);

  const exportSave = useCallback((): string => {
    return JSON.stringify(stateRef.current, null, 2);
  }, []);

  const importSave = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText);
        if (!isValidGameState(parsed)) {
          pushToast('Invalid TaoRPG save file.', 'crimson');
          return false;
        }
        const imported = { ...migrateGameState(parsed), lastSavedAt: Date.now() };
        setState(imported);
        setLastTrialResult(null);
        persistLocalSnapshot(imported);
        if (!isLocalPreview && cloudReadyRef.current) {
          pushToCloud(imported, { force: true });
        }
        pushToast('Lineage scroll imported & queued for cloud sync!', 'jade');
        return true;
      } catch {
        pushToast('Could not parse save JSON.', 'crimson');
        return false;
      }
    },
    [isLocalPreview, persistLocalSnapshot, pushToCloud, pushToast]
  );

  const resetSave = useCallback(() => {
    const fresh = { ...createInitialGameState(), lastSavedAt: Date.now() };
    setState(fresh);
    setActiveEvent(null);
    setLastTrialResult(null);
    persistLocalSnapshot(fresh);
    if (!isLocalPreview && cloudReadyRef.current) {
      pushToCloud(fresh, { force: true });
    }
    pushToast('A new founding lineage has begun.', 'gold');
  }, [isLocalPreview, persistLocalSnapshot, pushToCloud, pushToast]);

  return {
    state,
    stats,
    cloudSync,
    syncNow,
    activeEvent,
    toasts,
    lastTrialResult,
    breakthroughFlash,
    availableTrials: SECT_TRIALS,
    meditate,
    attemptBreakthrough,
    unlockOrEquipMethod,
    upgradeMethod,
    recruitDisciple,
    setDiscipleAssignment,
    promoteDisciple,
    dismissDisciple,
    setPreference,
    buyPill,
    cultivateMeridian,
    forgeOrEquipArtifact,
    refineArtifact,
    tameOrBondBeast,
    feedBeast,
    brewCauldronPill,
    attuneDaoHeart,
    allocateAttribute,
    respecAttributes,
    selectClass,
    startExpedition,
    challengeSectTrial,
    applyArenaRewards,
    trainInGym,
    enrollCourse,
    joinOrPromoteCareer,
    claimJobSalary,
    useJobSpecial,
    runShadowOp,
    buyOrEquipEstate,
    buyEstateUpgrade,
    tradeStock,
    claimStockDividend,
    upgradeMerit,
    respecMerits,
    claimQuest,
    applyWorldBossHit,
    travelToRegion,
    exploreCurrentRegion,
    triggerOverworldEncounter,
    restAtOverworldShrine,
    challengeRegionGym,
    blitzRegionGym,
    setWorldSeed,
    challengeDaoLeague,
    performWorldBattleAction,
    throwSpiritSeal,
    resolveWorldTreasure,
    buySpiritSeal,
    setActiveBattleMonster,
    resolveMonsterSwap,
    trainBattleMonster,
    releaseCapturedMonster,
    dismissWorldEncounter,
    resolveEvent,
    dismissEvent: () => setActiveEvent(null),
    triggerManualEncounter,
    getCompanionCandidates,
    foundNextGeneration,
    exportSave,
    importSave,
    resetSave,
    pushToast
  };
}
