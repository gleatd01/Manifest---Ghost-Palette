import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlchemyPill,
  BreakthroughResult,
  BreakthroughStance,
  CombatLogEntry,
  CultivationEvent,
  CultivationEventChoice,
  Cultivator,
  DaoCompanionCandidate,
  DerivedCultivationStats,
  DiscipleAssignment,
  GameState,
  LastTrialResult,
  ResonanceBonus,
  SectTrialOpponent,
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

  return {
    ...raw,
    version: 2,
    activeMethodId,
    unlockedMethodIds: unlocked,
    methodLevels,
    disciples: Array.isArray(raw.disciples) ? raw.disciples : [],
    territories: mergedTerritories,
    autoAdvanceDisciples: typeof raw.autoAdvanceDisciples === 'boolean' ? raw.autoAdvanceDisciples : true,
    showFloatingText: typeof raw.showFloatingText === 'boolean' ? raw.showFloatingText : true
  };
}

export function computeCultivationStats(stateInput: GameState): DerivedCultivationStats {
  const state = stateInput.version >= 2 ? stateInput : migrateGameState(stateInput);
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
  const pyramid = computeDisciplePyramid(
    state.disciples,
    methodEval.discipleTributeBonusPct,
    methodEval.discipleQiPct,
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
    (1 + (rootBonusPct + physiqueBonusPct + sectBonusPct + methodEval.qiBonusPct + territoryQiBonusPct) / 100) *
    ancestralMultiplier;

  const qiPerSec = Number((baseQiRate * totalQiMultiplier + pyramid.discipleTributeQiPerSec).toFixed(1));
  const qiPerClick = Math.max(
    4,
    Math.round((5 + self.realmIndex * 4.5 + qiPerSec * 0.42) * (1 + clickBonusPct / 100))
  );

  // Ancestor breakthrough blessings
  let ancestorBreakthroughBonus = 0;
  for (const anc of ancestors) {
    if (anc.physiqueIds.includes('dual_pupils')) ancestorBreakthroughBonus += 0.04;
    if (anc.physiqueIds.includes('chaos_dao_embryo')) ancestorBreakthroughBonus += 0.05;
    if (anc.realmIndex >= 5) ancestorBreakthroughBonus += 0.015;
  }
  ancestorBreakthroughBonus = Math.min(0.22, ancestorBreakthroughBonus);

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
            ancestorBreakthroughBonus +
            pyramid.discipleBreakthroughBonus +
            state.breakthroughPillBuff
        )
      )
    : 0;

  const disciplePowerMultPct = Math.round(methodEval.discipleTributeBonusPct * 0.15);
  const realmBase = realm.powerBase;
  const cultivationBonus = Math.round(Math.max(0, self.cultivationPower * 1.15));
  const methodPowerPct = methodEval.powerBonusPct;
  const sectPowerPct = Math.round(sectRank.qiBonusPct * 0.65);
  const resPowerPct = Math.round(resonanceBonusPct * 0.5);

  const ownComputedPower =
    (realmBase + cultivationBonus) *
    (1 + (methodPowerPct + physiqueCombatPct + sectPowerPct + territoryPowerBonusPct) / 100) *
    (1 + resPowerPct / 100);

  const combatPower = Math.round(
    (ownComputedPower + pyramid.discipleTributePower) * (1 + disciplePowerMultPct / 100)
  );

  const discipleCap = Math.min(12, 3 + Math.floor(self.realmIndex / 2) + sectRank.order);
  const grandDiscipleCapPerElder = 2;

  const lifespanExhausted = self.age >= self.maxLifespan && realm.index < REALMS.length - 1;
  const canBreakthrough = Boolean(nextRealm && state.qi >= realm.qiRequired && !lifespanExhausted);
  const canFoundNextGeneration =
    self.realmIndex >= FOUNDATION_REALM_INDEX || self.age >= self.maxLifespan - 5;

  const totalStonePerMin = Math.round(
    sectRank.stonePerMin + territoryStonePerMin + pyramid.discipleStonePerMin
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
    methodDiscipleQiPct: methodEval.discipleQiPct,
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
    powerBreakdown: {
      realmBase,
      cultivationBonus,
      methodBonusPct: methodPowerPct,
      physiqueBonusPct: physiqueCombatPct,
      sectBonusPct: sectPowerPct,
      resonanceBonusPct: resPowerPct,
      territoryBonusPct: territoryPowerBonusPct,
      discipleTributePower: pyramid.discipleTributePower,
      disciplePowerMultPct,
      totalPower: combatPower,
      tierTitle: getPowerTierTitle(combatPower)
    }
  };
}

function loadStateForUser(userId: string | number): { state: GameState; offlineGainText: string | null } {
  const key = getSaveKey(userId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidGameState(parsed)) {
        const migrated = migrateGameState(parsed);
        const stats = computeCultivationStats(migrated);
        const now = Date.now();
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
          const updated: GameState = {
            ...migrated,
            qi: migrated.qi + gainedQi,
            totalQiEarned: migrated.totalQiEarned + gainedQi,
            spiritStones: migrated.spiritStones + gainedStones,
            disciples: updatedDisciples,
            lastSavedAt: now
          };
          const mins = Math.max(1, Math.round(elapsedSec / 60));
          return {
            state: updated,
            offlineGainText: `Meditation offline (${mins}m): +${gainedQi.toLocaleString()} Qi${
              gainedStones > 0 ? `, +${gainedStones} Spirit Stones` : ''
            }`
          };
        }
        return { state: { ...migrated, lastSavedAt: now }, offlineGainText: null };
      }
    }
  } catch {
    // Corrupted save falls back to fresh lineage
  }
  return { state: createInitialGameState(), offlineGainText: null };
}

export function useGameState(userId: string | number) {
  const initialLoad = useMemo(() => loadStateForUser(userId), [userId]);
  const [state, setState] = useState<GameState>(initialLoad.state);
  const [activeEvent, setActiveEvent] = useState<CultivationEvent | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastTrialResult, setLastTrialResult] = useState<LastTrialResult | null>(null);
  const [breakthroughFlash, setBreakthroughFlash] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const activeEventRef = useRef(activeEvent);
  activeEventRef.current = activeEvent;

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'jade') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    if (initialLoad.offlineGainText) {
      pushToast(initialLoad.offlineGainText, 'gold');
    }
  }, [initialLoad.offlineGainText, pushToast]);

  // Reload state if userId changes
  useEffect(() => {
    const loaded = loadStateForUser(userId);
    setState(loaded.state);
    setActiveEvent(null);
    setLastTrialResult(null);
  }, [userId]);

  const stats = useMemo(() => computeCultivationStats(state), [state]);

  // Persist save regularly to localStorage
  useEffect(() => {
    try {
      const key = getSaveKey(userId);
      localStorage.setItem(key, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [state, userId]);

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
          const nextAge = Math.min(c.maxLifespan, c.age + ageGain);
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

        return {
          ...prev,
          qi: prev.qi + qiGain,
          totalQiEarned: prev.totalQiEarned + qiGain,
          spiritStones: prev.spiritStones + stoneGain,
          sectYear: prev.sectYear + ageGain,
          cultivators: updatedCultivators,
          disciples: finalDisciples,
          territories: updatedTerritories,
          chronicle: nextChronicle,
          lastSavedAt: tickCount % 16 === 0 ? Date.now() : prev.lastSavedAt
        };
      });

      if (conqueredNotices.length > 0) {
        for (const name of conqueredNotices) {
          pushToast(`Conquered ${name}! Passive sect bonuses active.`, 'gold');
        }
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
    setState((prev) => ({
      ...prev,
      qi: prev.qi + gain,
      totalQiEarned: prev.totalQiEarned + gain,
      cultivators: prev.cultivators.map((c) =>
        c.isSelf ? { ...c, cultivationPower: c.cultivationPower + Math.max(1, Math.round(gain * 0.04)) } : c
      )
    }));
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
      const succeeded = Math.random() <= effectiveChance;

      if (succeeded) {
        setBreakthroughFlash(true);
        window.setTimeout(() => setBreakthroughFlash(false), 950);

        const bonusPower = stance === 'gamble' ? Math.round(nextRealm.powerBase * 0.25) : 0;
        const bonusStones = stance === 'gamble' ? nextRealm.spiritStoneGain * 2 : nextRealm.spiritStoneGain;

        setState((prev) => {
          const selfPrev = prev.cultivators.find((c) => c.isSelf);
          const lifespanDelta = Math.max(20, nextRealm.lifespanGrant - s.realm.lifespanGrant);
          const newSelfPower = Math.max(
            nextRealm.powerBase + bonusPower,
            (selfPrev?.cultivationPower || 100) + Math.round(nextRealm.powerBase * 0.35) + bonusPower
          );
          return {
            ...prev,
            qi: Math.max(0, prev.qi - s.realm.qiRequired),
            spiritStones: Math.max(0, prev.spiritStones - guardCost) + bonusStones,
            breakthroughPillBuff: 0,
            highestRealmIndex: Math.max(prev.highestRealmIndex, nextRealm.index),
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
              `Breakthrough (${stance})! Ascended to ${nextRealm.name} (+${bonusStones} Stones${
                bonusPower > 0 ? `, +${bonusPower.toLocaleString()} Bonus Power` : ''
              }).`,
              'breakthrough'
            )
          };
        });

        pushToast(`Breakthrough Success! ${nextRealm.name}`, stance === 'gamble' ? 'mythic' : 'gold');
        return {
          won: true,
          stance,
          fromRealmName: s.realm.name,
          toRealmName: nextRealm.name,
          oddsPct,
          bonusPower,
          bonusStones
        };
      }

      const retention = stance === 'guarded' ? 0.75 : stance === 'gamble' ? 0.45 : 0.6;
      const insightGain = stance === 'gamble' ? 0.1 : 0.06;
      const retainedQi = Math.floor(s.realm.qiRequired * retention);

      setState((prev) => ({
        ...prev,
        qi: Math.max(0, prev.qi - s.realm.qiRequired + retainedQi),
        spiritStones: Math.max(0, prev.spiritStones - guardCost),
        breakthroughPillBuff: Math.min(0.45, prev.breakthroughPillBuff + insightGain),
        chronicle: appendChronicle(
          prev,
          `Breakthrough tribulation resisted at ${s.realm.name} (${stance}). Retained ${Math.round(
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
        retainedPct: Math.round(retention * 100)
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
          text: `Wu Xing Advantage! ${ELEMENTS[selfElement].label} overcomes ${ELEMENTS[trial.element].label} (+20% strike power).`,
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
        const selfDmg = Math.max(8, Math.round((selfPower / Math.max(60, foePower)) * 28 * selfVariance));
        const foeDmg = Math.max(7, Math.round((foePower / Math.max(60, selfPower)) * 24 * foeVariance));

        foeHp = Math.max(0, foeHp - selfDmg);
        logs.push({
          round,
          text: `Round ${round}: Your ${s.activeMethod.name} strikes for ${selfDmg}% spirit damage (${foeHp}% left).`,
          tone: 'self'
        });
        if (foeHp <= 0) break;

        selfHp = Math.max(0, selfHp - foeDmg);
        logs.push({
          round,
          text: `Round ${round}: ${trial.name} counters with ${ELEMENTS[trial.element].label} Qi for ${foeDmg}% (${selfHp}% left).`,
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
        const targetRankOrder = SECT_RANKS[trial.targetRank].order;
        if (targetRankOrder > s.sectRank.order) {
          promotedTo = trial.targetRank;
        }
        rewardText = `+${stoneGain} Spirit Stones, +${qiGain.toLocaleString()} Qi${
          promotedTo ? ` • Promoted to ${SECT_RANKS[promotedTo].name}!` : ''
        }`;

        logs.push({ round: 7, text: `Victory! ${rewardText}`, tone: 'victory' });

        setState((prev) => ({
          ...prev,
          qi: prev.qi + qiGain,
          totalQiEarned: prev.totalQiEarned + qiGain,
          spiritStones: prev.spiritStones + stoneGain,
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
              cultivationPower: c.cultivationPower + (alreadyCleared ? 12 : 45)
            };
          }),
          chronicle: appendChronicle(
            prev,
            promotedTo
              ? `Defeated ${trial.name} and rose to ${SECT_RANKS[promotedTo].name}!`
              : `Sparred victoriously against ${trial.name} (+${stoneGain} Spirit Stones).`,
            'sect'
          )
        }));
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

        nextCultivators = prev.cultivators.map((c) => {
          if (!c.isSelf) return c;
          const updated = { ...c };
          if (outcome.lifespanDelta) {
            updated.maxLifespan = Math.max(c.age + 1, c.maxLifespan + outcome.lifespanDelta);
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
        setState({ ...migrateGameState(parsed), lastSavedAt: Date.now() });
        setLastTrialResult(null);
        pushToast('Lineage scroll imported successfully!', 'jade');
        return true;
      } catch {
        pushToast('Could not parse save JSON.', 'crimson');
        return false;
      }
    },
    [pushToast]
  );

  const resetSave = useCallback(() => {
    const fresh = createInitialGameState();
    setState(fresh);
    setActiveEvent(null);
    setLastTrialResult(null);
    pushToast('A new founding lineage has begun.', 'gold');
  }, [pushToast]);

  return {
    state,
    stats,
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
    challengeSectTrial,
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
