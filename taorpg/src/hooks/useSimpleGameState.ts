import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CapturedMonster,
  CloudSyncState,
  ElementType,
  SpiritSealTier,
  ToastMessage
} from '../types/game';
import {
  JrpgBattleCommand,
  V7DerivedStats,
  V7Disciple,
  V7GameState,
  V7Preferences,
  ZoneNodeKey
} from '../types/v7';
import {
  createDefaultPlayerAvatar,
  createInitialV7State,
  DEFAULT_V7_SEED,
  getPlaneDef,
  getPlaneRecPower,
  getStagePowerBase,
  getStageQiRequired,
  getZoneDef,
  makeNodeStarKey,
  makeTreasureKey,
  MAX_STAGES_PER_PLANE,
  PLANES
} from '../data/planes';
import {
  computeV7CaptureOdds,
  computeV7Spoils,
  createAscensionBattle,
  createWildMonsterBattle,
  createZoneLevelBattle,
  MAX_ELIXIRS_PER_BATTLE,
  resolveJrpgTurn
} from '../data/jrpgCombat';
import {
  formatCompactNumber,
  getMonsterEvalBonuses,
  getMonsterXpRequired,
  SPIRIT_SEAL_MAP,
  WILD_MONSTER_MAP
} from '../data/worldJourney';
import { generateAvatar, generateCultivatorName } from '../data/names';
import { ELEMENT_LIST } from '../data/realms';

export const MAX_SAFE_DB_POWER = 9_000_000_000_000_000;
const TICK_MS = 250;
const MAX_OFFLINE_SEC = 8 * 3600;
const CLOUD_SYNC_INTERVAL_MS = 15_000;

export function getDiscipleRecruitCost(currentCount: number): number {
  return Math.round(90 * Math.pow(1.65, Math.max(0, currentCount)));
}

export function getDisciplePromoteCost(level: number): number {
  return Math.round(70 * Math.pow(1.52, Math.max(0, level - 1)));
}

export function getBeastTrainCost(level: number): number {
  return Math.round(65 * Math.pow(1.48, Math.max(0, level - 1)));
}

function clampPower(v: number): number {
  if (!Number.isFinite(v)) return 10;
  return Math.min(MAX_SAFE_DB_POWER, Math.max(10, Math.round(v)));
}

function sanitizeNumber(v: unknown, fallback: number, min = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

function sanitizeSeals(raw: unknown): Record<SpiritSealTier, number> {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    basic: Math.floor(sanitizeNumber(obj.basic, 4, 0)),
    jade: Math.floor(sanitizeNumber(obj.jade, 1, 0)),
    imperial: Math.floor(sanitizeNumber(obj.imperial, 0, 0))
  };
}

function sanitizeMonster(raw: unknown): CapturedMonster | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const speciesId = typeof m.speciesId === 'string' && WILD_MONSTER_MAP[m.speciesId] ? m.speciesId : null;
  if (!speciesId) return null;
  return {
    uid: typeof m.uid === 'string' ? m.uid : `mon_${Date.now()}`,
    speciesId,
    nickname: typeof m.nickname === 'string' ? m.nickname : undefined,
    level: Math.floor(sanitizeNumber(m.level, 1, 1)),
    xp: Math.floor(sanitizeNumber(m.xp, 0, 0)),
    isRadiant: Boolean(m.isRadiant),
    caughtAt: sanitizeNumber(m.caughtAt, Date.now(), 0),
    caughtRegionId: typeof m.caughtRegionId === 'string' ? m.caughtRegionId : 'earth:1'
  };
}

export function migrateToV7(raw: unknown): V7GameState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createInitialV7State();
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 7) {
    return createInitialV7State();
  }

  const fresh = createInitialV7State(
    Math.floor(sanitizeNumber(obj.worldSeed, DEFAULT_V7_SEED, 1))
  );
  const planeIndex = Math.min(PLANES.length - 1, Math.floor(sanitizeNumber(obj.planeIndex, 0, 0)));
  const stageIndex = Math.min(
    MAX_STAGES_PER_PLANE - 1,
    Math.floor(sanitizeNumber(obj.stageIndex, 0, 0))
  );
  const playerElement: ElementType =
    typeof obj.playerElement === 'string' && ELEMENT_LIST.includes(obj.playerElement as ElementType)
      ? (obj.playerElement as ElementType)
      : 'wood';
  const playerAvatar =
    obj.playerAvatar && typeof obj.playerAvatar === 'object'
      ? (obj.playerAvatar as V7GameState['playerAvatar'])
      : createDefaultPlayerAvatar(playerElement);

  const highestUnlocked: Record<number, number> = { 0: 1 };
  if (obj.highestUnlockedZoneByPlane && typeof obj.highestUnlockedZoneByPlane === 'object') {
    for (const [k, v] of Object.entries(obj.highestUnlockedZoneByPlane as Record<string, unknown>)) {
      const p = Number(k);
      if (Number.isInteger(p) && p >= 0 && p < PLANES.length) {
        highestUnlocked[p] = Math.max(1, Math.floor(sanitizeNumber(v, 1, 1)));
      }
    }
  }
  highestUnlocked[planeIndex] = Math.max(1, highestUnlocked[planeIndex] || 1);

  const zoneStars: Record<string, 0 | 1 | 2 | 3> = {};
  if (obj.zoneStars && typeof obj.zoneStars === 'object') {
    for (const [k, v] of Object.entries(obj.zoneStars as Record<string, unknown>)) {
      const n = Math.max(0, Math.min(3, Math.floor(Number(v) || 0))) as 0 | 1 | 2 | 3;
      if (n > 0) zoneStars[k] = n;
    }
  }

  const disciples: V7Disciple[] = Array.isArray(obj.disciples)
    ? obj.disciples
        .filter((d): d is V7Disciple => Boolean(d && typeof d === 'object' && typeof (d as V7Disciple).id === 'string'))
        .map((d) => ({
          id: d.id,
          name: typeof d.name === 'string' ? d.name : 'Disciple',
          element: ELEMENT_LIST.includes(d.element) ? d.element : 'wood',
          level: Math.max(1, Math.floor(sanitizeNumber(d.level, 1, 1))),
          xp: Math.max(0, Math.floor(sanitizeNumber(d.xp, 0, 0))),
          assignedZoneKey: typeof d.assignedZoneKey === 'string' ? d.assignedZoneKey : null,
          avatar: d.avatar || generateAvatar(d.element || 'wood'),
          recruitedAt: sanitizeNumber(d.recruitedAt, Date.now(), 0)
        }))
    : [];

  // Enforce strict 1 bonded Spirit Beast limit
  const bondedBeast = sanitizeMonster(obj.bondedBeast);
  const bestiarySpeciesIds = Array.isArray(obj.bestiarySpeciesIds)
    ? Array.from(
        new Set(
          obj.bestiarySpeciesIds.filter(
            (id): id is string => typeof id === 'string' && Boolean(WILD_MONSTER_MAP[id])
          )
        )
      )
    : [];
  if (bondedBeast && !bestiarySpeciesIds.includes(bondedBeast.speciesId)) {
    bestiarySpeciesIds.push(bondedBeast.speciesId);
  }

  const prefsObj =
    obj.preferences && typeof obj.preferences === 'object'
      ? (obj.preferences as Record<string, unknown>)
      : {};

  const merged: V7GameState = {
    ...fresh,
    generation: planeIndex + 1,
    level: stageIndex + 1,
    qi: sanitizeNumber(obj.qi, 0, 0),
    totalQiEarned: sanitizeNumber(obj.totalQiEarned, 0, 0),
    spiritStones: Math.floor(sanitizeNumber(obj.spiritStones, 80, 0)),
    combatPower: clampPower(sanitizeNumber(obj.combatPower, getStagePowerBase(planeIndex, stageIndex), 10)),
    planeIndex,
    highestPlaneIndex: Math.max(planeIndex, Math.min(PLANES.length - 1, Math.floor(sanitizeNumber(obj.highestPlaneIndex, planeIndex, 0)))),
    ascensionCount: Math.floor(sanitizeNumber(obj.ascensionCount, 0, 0)),
    stageIndex,
    playerElement,
    playerAvatar,
    currentZoneNumber: Math.max(1, Math.floor(sanitizeNumber(obj.currentZoneNumber, 1, 1))),
    playerTileX: Math.max(0, Math.min(12, Math.floor(sanitizeNumber(obj.playerTileX, 1, 0)))),
    playerTileY: Math.max(0, Math.min(8, Math.floor(sanitizeNumber(obj.playerTileY, 4, 0)))),
    playerFacing:
      obj.playerFacing === 'up' || obj.playerFacing === 'down' || obj.playerFacing === 'left' || obj.playerFacing === 'right'
        ? obj.playerFacing
        : 'right',
    highestUnlockedZoneByPlane: highestUnlocked,
    zoneStars,
    openedTreasureKeys: Array.isArray(obj.openedTreasureKeys)
      ? Array.from(new Set(obj.openedTreasureKeys.filter((k): k is string => typeof k === 'string')))
      : [],
    spoilsQiBank: sanitizeNumber(obj.spoilsQiBank, 0, 0),
    spoilsPowerBank: sanitizeNumber(obj.spoilsPowerBank, 0, 0),
    compositedPower: sanitizeNumber(obj.compositedPower, 0, 0),
    totalSpoilsComposited: Math.floor(sanitizeNumber(obj.totalSpoilsComposited, 0, 0)),
    winStreak: Math.floor(sanitizeNumber(obj.winStreak, 0, 0)),
    bestWinStreak: Math.floor(sanitizeNumber(obj.bestWinStreak, 0, 0)),
    battlesWon: Math.floor(sanitizeNumber(obj.battlesWon, 0, 0)),
    bossesCleared: Math.floor(sanitizeNumber(obj.bossesCleared, 0, 0)),
    totalTaps: Math.floor(sanitizeNumber(obj.totalTaps, 0, 0)),
    spiritHerbs: Math.floor(sanitizeNumber(obj.spiritHerbs, 4, 0)),
    spiritSeals: sanitizeSeals(obj.spiritSeals),
    bondedBeast,
    bestiarySpeciesIds,
    disciples,
    activeBattle: null, // Never lock player inside stale combat modal after reload
    preferences: {
      autoCompositeSpoils: Boolean(prefsObj.autoCompositeSpoils),
      showFloatingText: prefsObj.showFloatingText !== false
    },
    lastSavedAt: sanitizeNumber(obj.lastSavedAt, Date.now(), 0),
    createdAt: sanitizeNumber(obj.createdAt, Date.now(), 0)
  };

  return syncMirror(merged);
}

function parseZoneKey(zoneKey: string): { planeIndex: number; zoneNumber: number } | null {
  const m = /^(\d+):(\d+)$/.exec(zoneKey);
  if (!m) return null;
  const p = Number(m[1]);
  const z = Number(m[2]);
  if (!Number.isInteger(p) || p < 0 || p >= PLANES.length) return null;
  if (!Number.isInteger(z) || z < 1) return null;
  return { planeIndex: p, zoneNumber: z };
}

export function computeV7Stats(state: V7GameState): V7DerivedStats {
  const plane = getPlaneDef(state.planeIndex);
  const nextPlane = state.planeIndex + 1 < PLANES.length ? PLANES[state.planeIndex + 1] : null;
  const stageName = plane.stageNames[state.stageIndex] || `Stage ${state.stageIndex + 1}`;
  const nextStageName =
    state.stageIndex + 1 < plane.stageNames.length ? plane.stageNames[state.stageIndex + 1] : null;
  const stageQiRequired = getStageQiRequired(state.planeIndex, state.stageIndex);

  let totalStars = 0;
  let planeStars = 0;
  let zoneClearCount = 0;
  let bossesClearedInPlane = 0;
  const planePrefix = `${state.planeIndex}:`;

  for (const [k, stars] of Object.entries(state.zoneStars)) {
    if (stars <= 0) continue;
    totalStars += stars;
    if (k.startsWith(planePrefix)) {
      planeStars += stars;
      if (k.endsWith(':G')) {
        bossesClearedInPlane += 1;
      }
    }
    if (k.endsWith(':G')) {
      zoneClearCount += 1;
    }
  }

  const ascensionMult = 1 + state.ascensionCount * 0.5;
  const passiveQiPerSec = Number(
    (0.6 * Math.pow(1.42, state.stageIndex) * plane.qiScaleMult * ascensionMult).toFixed(2)
  );
  const tapQiGain = Math.max(2, Math.round(passiveQiPerSec * 2.2 + 2));

  const discipleCap = 3 + Math.min(20, Math.floor(totalStars / 15) + state.ascensionCount * 2);
  let discipleQiPerSec = 0;
  let discipleStonePerMin = 0;
  let disciplePowerBonus = 0;

  for (const d of state.disciples) {
    const parsed = d.assignedZoneKey ? parseZoneKey(d.assignedZoneKey) : null;
    if (parsed) {
      const bossStar = state.zoneStars[makeNodeStarKey(parsed.planeIndex, parsed.zoneNumber, 'G')] || 0;
      const zoneRec = getPlaneRecPower(parsed.planeIndex, parsed.zoneNumber);
      const starMult = bossStar >= 3 ? 1.5 : bossStar >= 1 ? 1.0 : 0.45;
      discipleQiPerSec += Math.max(
        0.4,
        Math.pow(zoneRec, 0.42) * 0.28 * (1 + (d.level - 1) * 0.35) * starMult
      );
      discipleStonePerMin += Math.max(
        3,
        Math.round(Math.pow(zoneRec, 0.38) * 1.4 * (1 + (d.level - 1) * 0.3) * starMult)
      );
      disciplePowerBonus += Math.max(
        5,
        Math.round(Math.pow(zoneRec, 0.4) * 1.2 * (1 + (d.level - 1) * 0.35) * starMult)
      );
    } else {
      discipleQiPerSec += 0.25 * d.level;
      disciplePowerBonus += 2 * d.level;
    }
  }

  const beastEval = state.bondedBeast ? getMonsterEvalBonuses(state.bondedBeast) : null;
  const beastPowerPct = beastEval?.powerBonusPct || 0;
  const beastQiPct = beastEval?.qiBonusPct || 0;
  const beastStageName = beastEval?.stageName || null;
  const bestiaryBonusPct = new Set(state.bestiarySpeciesIds).size;
  const starBonusPct = Number((totalStars * 0.5).toFixed(1));

  const stageBasePower = getStagePowerBase(state.planeIndex, state.stageIndex);
  const vesselPowerCap = Math.round(stageBasePower * 1.1);
  const effectiveCompositedPower =
    state.compositedPower <= vesselPowerCap
      ? Math.round(state.compositedPower)
      : Math.round(
          vesselPowerCap +
            Math.sqrt((state.compositedPower - vesselPowerCap) * vesselPowerCap * 0.35)
        );
  const pctMult = 1 + (beastPowerPct + bestiaryBonusPct + starBonusPct) / 100;
  const combatPower = clampPower(
    (stageBasePower + effectiveCompositedPower + disciplePowerBonus) * pctMult * ascensionMult
  );

  const canBreakthrough =
    state.stageIndex < MAX_STAGES_PER_PLANE - 1 && state.qi >= stageQiRequired;
  const finalBossCleared =
    (state.zoneStars[makeNodeStarKey(state.planeIndex, plane.campaignZones, 'G')] || 0) >= 1;
  const canAscend =
    state.stageIndex >= MAX_STAGES_PER_PLANE - 1 && finalBossCleared && Boolean(nextPlane);
  const highestUnlockedZone = Math.max(1, state.highestUnlockedZoneByPlane[state.planeIndex] || 1);

  // Dynamic 1-line goal strip
  const s1 = state.zoneStars[makeNodeStarKey(state.planeIndex, state.currentZoneNumber, '1')] || 0;
  const s2 = state.zoneStars[makeNodeStarKey(state.planeIndex, state.currentZoneNumber, '2')] || 0;
  const s3 = state.zoneStars[makeNodeStarKey(state.planeIndex, state.currentZoneNumber, '3')] || 0;
  const sG = state.zoneStars[makeNodeStarKey(state.planeIndex, state.currentZoneNumber, 'G')] || 0;

  let currentGoal = '';
  if (canAscend && nextPlane) {
    currentGoal = `Walk to the Ascension Gate (A) to challenge ${plane.guardianName}!`;
  } else if (state.spoilsQiBank > 0 && state.spoilsQiBank >= Math.max(40, stageQiRequired * 0.08)) {
    currentGoal = `Composite +${formatCompactNumber(state.spoilsQiBank)} Spoils Qi for fast power!`;
  } else if (canBreakthrough && nextStageName) {
    currentGoal = `Breakthrough ready! Advance to ${nextStageName}.`;
  } else if (s1 === 0) {
    currentGoal = `Walk to Spot 1 on Zone ${state.currentZoneNumber} to begin your run.`;
  } else if (s2 === 0) {
    currentGoal = `Clear Spot 2 to push closer to the Boss Pagoda.`;
  } else if (s3 === 0) {
    currentGoal = `Clear Spot 3 to unseal the Boss Pagoda (G)!`;
  } else if (sG === 0) {
    currentGoal = `Defeat the Boss at G to unlock Zone ${state.currentZoneNumber + 1}!`;
  } else if (state.disciples.length === 0 && state.spiritStones >= getDiscipleRecruitCost(0)) {
    currentGoal = `Recruit a Disciple to farm Zone ${state.currentZoneNumber} for you!`;
  } else if (state.currentZoneNumber < plane.campaignZones) {
    currentGoal = `Step through Gate N → Zone ${state.currentZoneNumber + 1} (${plane.curveLabel})!`;
  } else {
    currentGoal = `Push Endless Zone ${state.currentZoneNumber + 1} or chase 3★ mastery!`;
  }

  return {
    plane,
    nextPlane,
    stageName,
    nextStageName,
    stageQiRequired,
    passiveQiPerSec,
    tapQiGain,
    discipleQiPerSec: Number(discipleQiPerSec.toFixed(2)),
    discipleStonePerMin,
    disciplePowerBonus,
    discipleCap,
    beastPowerPct,
    beastQiPct,
    beastStageName,
    bestiaryBonusPct,
    totalStars,
    planeStars,
    starBonusPct,
    ascensionMult,
    stageBasePower,
    effectiveCompositedPower,
    vesselPowerCap,
    combatPower,
    canBreakthrough,
    canAscend,
    currentGoal,
    highestUnlockedZone,
    zoneClearCount,
    bossesClearedInPlane
  };
}

function syncMirror(state: V7GameState): V7GameState {
  const stats = computeV7Stats(state);
  return {
    ...state,
    generation: state.planeIndex + 1,
    level: state.stageIndex + 1,
    combatPower: stats.combatPower,
    cultivators: [
      {
        id: 'self',
        isSelf: true,
        name: 'Self',
        realmIndex: state.stageIndex,
        cultivationPower: stats.combatPower,
        roots: [state.playerElement],
        avatar: state.playerAvatar
      }
    ]
  };
}

function getStorageKey(userId: number | string): string {
  return `taorpg_v7_save_${userId}`;
}

function readLocalV7Save(userId: number | string): V7GameState | null {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 7) return null;
    return migrateToV7(parsed);
  } catch {
    return null;
  }
}

function writeLocalV7Save(userId: number | string, state: V7GameState) {
  try {
    const toStore: V7GameState = { ...state, activeBattle: null };
    localStorage.setItem(getStorageKey(userId), JSON.stringify(toStore));
  } catch {
    // Ignore quota errors
  }
}

function addBeastXp(beast: CapturedMonster | null, xpGain: number): { beast: CapturedMonster | null; leveledUp: boolean } {
  if (!beast || xpGain <= 0) return { beast, leveledUp: false };
  let level = beast.level;
  let xp = beast.xp + xpGain;
  let leveledUp = false;
  while (level < 100) {
    const need = getMonsterXpRequired(level);
    if (xp >= need) {
      xp -= need;
      level += 1;
      leveledUp = true;
    } else {
      break;
    }
  }
  return {
    beast: { ...beast, level, xp },
    leveledUp
  };
}

export function useSimpleGameState(userId: number | string) {
  const isLocalPreview = String(userId).startsWith('local-');
  const [state, setState] = useState<V7GameState>(() => {
    const cached = readLocalV7Save(userId);
    const base = cached || createInitialV7State();
    if (cached && cached.lastSavedAt > 0) {
      const elapsedSec = Math.min(MAX_OFFLINE_SEC, Math.max(0, (Date.now() - cached.lastSavedAt) / 1000));
      if (elapsedSec > 10) {
        const stats = computeV7Stats(base);
        const beastMult = 1 + stats.beastQiPct / 100;
        const qiGain = (stats.passiveQiPerSec * beastMult + stats.discipleQiPerSec) * elapsedSec;
        const stoneGain = Math.floor((stats.discipleStonePerMin / 60) * elapsedSec);
        return syncMirror({
          ...base,
          qi: base.qi + qiGain,
          totalQiEarned: base.totalQiEarned + qiGain,
          spiritStones: base.spiritStones + stoneGain,
          lastSavedAt: Date.now()
        });
      }
    }
    return syncMirror(base);
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cloudSync, setCloudSync] = useState<CloudSyncState>({
    status: isLocalPreview ? 'local' : 'idle',
    lastSyncedAt: null,
    errorText: null
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const pendingCloudPushRef = useRef(false);
  const inFlightSyncRef = useRef(false);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'jade') => {
    const id = `t_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const updateState = useCallback((updater: (prev: V7GameState) => V7GameState, markDirty = false) => {
    setState((prev) => {
      const next = syncMirror({ ...updater(prev), lastSavedAt: Date.now() });
      writeLocalV7Save(userId, next);
      if (markDirty) pendingCloudPushRef.current = true;
      return next;
    });
  }, [userId]);

  const pushCloudSave = useCallback(async (saveToPush: V7GameState, force = false) => {
    if (isLocalPreview || inFlightSyncRef.current) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setCloudSync((prev) => ({ ...prev, status: 'offline', errorText: 'Offline — queued locally.' }));
      return;
    }
    inFlightSyncRef.current = true;
    setCloudSync((prev) => ({ ...prev, status: 'syncing', errorText: null }));
    try {
      const payloadSave = syncMirror({ ...saveToPush, activeBattle: null });
      const res = await fetch('/api/taorpg/save', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save: payloadSave, force })
      });
      if (!res.ok) {
        if (res.status === 409) {
          setCloudSync({ status: 'error', lastSyncedAt: null, errorText: 'Sync conflict — retrying' });
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      pendingCloudPushRef.current = false;
      setCloudSync({ status: 'synced', lastSyncedAt: Date.now(), errorText: null });
    } catch {
      setCloudSync((prev) => ({
        ...prev,
        status: navigator.onLine === false ? 'offline' : 'error',
        errorText: 'Cloud save unavailable — saved locally'
      }));
    } finally {
      inFlightSyncRef.current = false;
    }
  }, [isLocalPreview]);

  // Initial cloud sync + fresh-start upgrade for legacy (< v7) server saves
  useEffect(() => {
    if (isLocalPreview) return;
    let cancelled = false;

    const loadFromCloud = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setCloudSync({ status: 'offline', lastSyncedAt: null, errorText: 'Offline — cached locally' });
        return;
      }
      try {
        setCloudSync((prev) => ({ ...prev, status: 'syncing', errorText: null }));
        const res = await fetch('/api/taorpg/save', { credentials: 'include' });
        if (!res.ok) {
          setCloudSync({ status: 'error', lastSyncedAt: null, errorText: 'Could not reach cloud save' });
          return;
        }
        const data = await res.json();
        if (cancelled) return;

        const serverSave = data?.save;
        const serverSavedAt = Number(data?.lastSavedAt || serverSave?.lastSavedAt || 0);

        // Fresh start rule: legacy v1-v6 server save is REPLACED immediately with force: true!
        if (!serverSave || typeof serverSave !== 'object' || serverSave.version !== 7) {
          const fresh = syncMirror({
            ...stateRef.current,
            lastSavedAt: Math.max(Date.now(), serverSavedAt + 1000)
          });
          setState(fresh);
          writeLocalV7Save(userId, fresh);
          await pushCloudSave(fresh, true);
          return;
        }

        const local = stateRef.current;
        if (serverSavedAt > (local.lastSavedAt || 0)) {
          const adopted = migrateToV7(serverSave);
          setState(adopted);
          writeLocalV7Save(userId, adopted);
          setCloudSync({ status: 'synced', lastSyncedAt: Date.now(), errorText: null });
          pushToast('Synced your progress from Manifest Cloud!', 'jade');
        } else {
          await pushCloudSave(local, false);
        }
      } catch {
        if (!cancelled) {
          setCloudSync({ status: 'offline', lastSyncedAt: null, errorText: 'Offline — saved locally' });
        }
      }
    };

    void loadFromCloud();
    return () => {
      cancelled = true;
    };
  }, [isLocalPreview, userId, pushCloudSave, pushToast]);

  // Passive 250ms tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const dtSec = TICK_MS / 1000;
        const stats = computeV7Stats(prev);
        const beastMult = 1 + stats.beastQiPct / 100;
        const qiDelta = (stats.passiveQiPerSec * beastMult + stats.discipleQiPerSec) * dtSec;
        const stoneDelta = (stats.discipleStonePerMin / 60) * dtSec;
        const next: V7GameState = {
          ...prev,
          qi: prev.qi + qiDelta,
          totalQiEarned: prev.totalQiEarned + qiDelta,
          spiritStones: prev.spiritStones + stoneDelta,
          lastSavedAt: Date.now()
        };
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  // Periodic local + cloud autosave
  useEffect(() => {
    const id = window.setInterval(() => {
      const snap = stateRef.current;
      writeLocalV7Save(userId, snap);
      if (!isLocalPreview && pendingCloudPushRef.current) {
        void pushCloudSave(snap, false);
      }
    }, CLOUD_SYNC_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isLocalPreview, userId, pushCloudSave]);

  const stats = useMemo(() => computeV7Stats(state), [state]);
  const currentZone = useMemo(
    () => getZoneDef(state.planeIndex, state.currentZoneNumber, state.worldSeed),
    [state.planeIndex, state.currentZoneNumber, state.worldSeed]
  );

  const movePlayerToTile = useCallback(
    (x: number, y: number, facing: V7GameState['playerFacing']) => {
      updateState((prev) => ({
        ...prev,
        playerTileX: Math.max(0, Math.min(12, x)),
        playerTileY: Math.max(0, Math.min(8, y)),
        playerFacing: facing
      }));
    },
    [updateState]
  );

  const startZoneNodeBattle = useCallback(
    (nodeKey: ZoneNodeKey) => {
      const prevState = stateRef.current;
      if (prevState.activeBattle) return;
      const pStats = computeV7Stats(prevState);
      const zone = getZoneDef(prevState.planeIndex, prevState.currentZoneNumber, prevState.worldSeed);

      if (nodeKey === 'G') {
        const s1 = prevState.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '1')] || 0;
        const s2 = prevState.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '2')] || 0;
        const s3 = prevState.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '3')] || 0;
        if (s1 < 1 || s2 < 1 || s3 < 1) {
          pushToast('Clear Levels 1, 2, and 3 first to unseal the Boss Pagoda!', 'gold');
          return;
        }
      }

      const battle = createZoneLevelBattle(zone, nodeKey, pStats.combatPower, prevState.bondedBeast);
      updateState((prev) => ({ ...prev, activeBattle: battle }));
    },
    [updateState, pushToast]
  );

  const startWildMonsterBattle = useCallback(() => {
    const prevState = stateRef.current;
    if (prevState.activeBattle) return;
    const pStats = computeV7Stats(prevState);
    const zone = getZoneDef(prevState.planeIndex, prevState.currentZoneNumber, prevState.worldSeed);
    const battle = createWildMonsterBattle(zone, prevState.worldSeed, pStats.combatPower, prevState.bondedBeast);
    updateState((prev) => ({ ...prev, activeBattle: battle }));
  }, [updateState]);

  const startAscensionBattle = useCallback(() => {
    const prevState = stateRef.current;
    if (prevState.activeBattle) return;
    const pStats = computeV7Stats(prevState);
    const plane = getPlaneDef(prevState.planeIndex);
    const bossDone =
      (prevState.zoneStars[makeNodeStarKey(plane.index, plane.campaignZones, 'G')] || 0) >= 1;
    if (!bossDone || prevState.stageIndex < MAX_STAGES_PER_PLANE - 1 || !pStats.nextPlane) {
      pushToast(`Reach Stage 10 and clear Zone ${plane.campaignZones} Boss to unlock Ascension!`, 'gold');
      return;
    }
    const battle = createAscensionBattle(plane.index, pStats.combatPower, prevState.bondedBeast);
    updateState((prev) => ({ ...prev, activeBattle: battle }));
  }, [updateState, pushToast]);

  const openZoneTreasure = useCallback(
    (x: number, y: number) => {
      const prevState = stateRef.current;
      const key = makeTreasureKey(prevState.planeIndex, prevState.currentZoneNumber, x, y);
      if (prevState.openedTreasureKeys.includes(key)) {
        pushToast('This treasure chest is already empty.', 'gold');
        return;
      }
      const plane = getPlaneDef(prevState.planeIndex);
      const rec = getPlaneRecPower(plane.index, prevState.currentZoneNumber);
      const stoneReward = Math.max(45, Math.round(Math.pow(rec, 0.52) * 3.8));
      const qiReward = Math.max(70, Math.round(Math.pow(rec, 0.72) * 1.9 * plane.qiScaleMult));
      const powerReward = Math.max(3, Math.round(Math.pow(rec, 0.36) * 0.65));
      const herbReward = 1 + (prevState.currentZoneNumber % 3 === 0 ? 1 : 0);
      const sealBonus: SpiritSealTier = prevState.currentZoneNumber % 5 === 0 ? 'jade' : 'basic';

      updateState(
        (prev) => ({
          ...prev,
          openedTreasureKeys: [...prev.openedTreasureKeys, key],
          spiritStones: prev.spiritStones + stoneReward,
          spoilsQiBank: prev.spoilsQiBank + qiReward,
          spoilsPowerBank: prev.spoilsPowerBank + powerReward,
          spiritHerbs: prev.spiritHerbs + herbReward,
          spiritSeals: {
            ...prev.spiritSeals,
            [sealBonus]: prev.spiritSeals[sealBonus] + 1
          }
        }),
        true
      );
      pushToast(
        `Treasure! +${formatCompactNumber(stoneReward)} Stones, +${formatCompactNumber(qiReward)} Spoils Qi, +1 ${SPIRIT_SEAL_MAP[sealBonus].name}!`,
        'gold'
      );
    },
    [updateState, pushToast]
  );

  const finalizeVictoryRewards = useCallback(
    (prev: V7GameState, battle: NonNullable<V7GameState['activeBattle']>) => {
      const stars = battle.starsEarned || 1;
      const spoils = computeV7Spoils(battle, prev, stars);
      const zoneStars = { ...prev.zoneStars };
      let bossesCleared = prev.bossesCleared;
      const highestUnlocked = { ...prev.highestUnlockedZoneByPlane };

      if (battle.nodeKey) {
        const starKey = makeNodeStarKey(battle.planeIndex, battle.zoneNumber, battle.nodeKey);
        const prevStar = zoneStars[starKey] || 0;
        if (stars > prevStar) zoneStars[starKey] = stars;
        if (battle.nodeKey === 'G') {
          if (prevStar === 0) bossesCleared += 1;
          highestUnlocked[battle.planeIndex] = Math.max(
            highestUnlocked[battle.planeIndex] || 1,
            battle.zoneNumber + 1
          );
        }
      }

      const beastRes = addBeastXp(prev.bondedBeast, spoils.beastXp);
      const spiritSeals = { ...prev.spiritSeals };
      if (spoils.sealDropTier) {
        spiritSeals[spoils.sealDropTier] += 1;
      }

      let qi = prev.qi + spoils.directQi;
      let totalQiEarned = prev.totalQiEarned + spoils.directQi;
      let spoilsQiBank = prev.spoilsQiBank + spoils.spoilsQi;
      let spoilsPowerBank = prev.spoilsPowerBank + spoils.spoilsPower;
      let compositedPower = prev.compositedPower;
      let totalSpoilsComposited = prev.totalSpoilsComposited;

      if (prev.preferences.autoCompositeSpoils) {
        qi += spoilsQiBank;
        totalQiEarned += spoilsQiBank;
        compositedPower += spoilsPowerBank;
        spoilsQiBank = 0;
        spoilsPowerBank = 0;
        totalSpoilsComposited += 1;
      }

      const nextStreak = prev.winStreak + 1;
      const bestWinStreak = Math.max(prev.bestWinStreak, nextStreak);

      let nextState: V7GameState = {
        ...prev,
        qi,
        totalQiEarned,
        spoilsQiBank,
        spoilsPowerBank,
        compositedPower,
        totalSpoilsComposited,
        spiritStones: prev.spiritStones + spoils.stones,
        spiritHerbs: prev.spiritHerbs + spoils.herbs,
        spiritSeals,
        zoneStars,
        highestUnlockedZoneByPlane: highestUnlocked,
        winStreak: nextStreak,
        bestWinStreak,
        battlesWon: prev.battlesWon + 1,
        bossesCleared,
        bondedBeast: beastRes.beast,
        activeBattle: {
          ...battle,
          spoilsSummary: spoils
        }
      };

      if (battle.kind === 'ascension_boss' && typeof spoils.ascendedToPlaneIndex === 'number') {
        const nextPlaneIdx = spoils.ascendedToPlaneIndex;
        nextState = {
          ...nextState,
          planeIndex: nextPlaneIdx,
          highestPlaneIndex: Math.max(nextState.highestPlaneIndex, nextPlaneIdx),
          ascensionCount: nextState.ascensionCount + 1,
          stageIndex: 0,
          qi: 0,
          currentZoneNumber: 1,
          playerTileX: 1,
          playerTileY: 4,
          playerFacing: 'right',
          highestUnlockedZoneByPlane: {
            ...nextState.highestUnlockedZoneByPlane,
            [nextPlaneIdx]: Math.max(1, nextState.highestUnlockedZoneByPlane[nextPlaneIdx] || 1)
          }
        };
      }

      return { nextState, beastLeveledUp: beastRes.leveledUp, beast: beastRes.beast };
    },
    []
  );

  const executeBattleCommand = useCallback(
    (command: JrpgBattleCommand) => {
      let pendingToast: { text: string; tone: ToastMessage['tone'] } | null = null;
      updateState((prev) => {
        const battle = prev.activeBattle;
        if (!battle || battle.resolved) return prev;
        if (command === 'elixir' && (prev.spiritHerbs <= 0 || battle.elixirsUsed >= MAX_ELIXIRS_PER_BATTLE)) {
          return prev;
        }
        const pStats = computeV7Stats(prev);
        const nextBattle = resolveJrpgTurn(
          battle,
          command,
          pStats.combatPower,
          prev.playerElement,
          prev.bondedBeast
        );
        const usedHerbs = command === 'elixir' && nextBattle.elixirsUsed > battle.elixirsUsed ? 1 : 0;

        const baseState: V7GameState = {
          ...prev,
          spiritHerbs: Math.max(0, prev.spiritHerbs - usedHerbs),
          activeBattle: nextBattle
        };

        if (nextBattle.resolved === 'won') {
          const res = finalizeVictoryRewards(baseState, nextBattle);
          if (res.beastLeveledUp && res.beast) {
            pendingToast = {
              text: `${WILD_MONSTER_MAP[res.beast.speciesId]?.name || 'Spirit Beast'} leveled up to Lv.${res.beast.level}!`,
              tone: 'mythic'
            };
          }
          return res.nextState;
        }
        if (nextBattle.resolved === 'lost') {
          return {
            ...baseState,
            winStreak: 0
          };
        }
        return baseState;
      }, true);
      if (pendingToast) {
        const t = pendingToast as { text: string; tone: ToastMessage['tone'] };
        pushToast(t.text, t.tone);
      }
    },
    [updateState, finalizeVictoryRewards, pushToast]
  );

  const throwBattleSeal = useCallback(
    (tier: SpiritSealTier) => {
      let caughtToast: string | null = null;
      updateState((prev) => {
        const battle = prev.activeBattle;
        if (!battle || battle.resolved || battle.kind !== 'wild_monster' || !battle.monsterSpeciesId) {
          return prev;
        }
        if (prev.spiritSeals[tier] <= 0) return prev;

        const odds = computeV7CaptureOdds(battle, tier);
        const success = Math.random() <= odds;
        const seals = { ...prev.spiritSeals, [tier]: prev.spiritSeals[tier] - 1 };

        if (success) {
          const species = WILD_MONSTER_MAP[battle.monsterSpeciesId];
          const caught: CapturedMonster = {
            uid: `mon_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
            speciesId: battle.monsterSpeciesId,
            level: battle.monsterLevel || 1,
            xp: 0,
            isRadiant: Boolean(battle.monsterIsRadiant),
            caughtAt: Date.now(),
            caughtRegionId: battle.zoneKey
          };
          const bestiary = prev.bestiarySpeciesIds.includes(caught.speciesId)
            ? prev.bestiarySpeciesIds
            : [...prev.bestiarySpeciesIds, caught.speciesId];

          if (!prev.bondedBeast) {
            caughtToast = `Bound ${species?.name || 'Spirit Beast'}! (+Bestiary bonus)`;
            return {
              ...prev,
              spiritSeals: seals,
              bondedBeast: caught,
              bestiarySpeciesIds: bestiary,
              battlesWon: prev.battlesWon + 1,
              activeBattle: {
                ...battle,
                resolved: 'caught',
                pendingCaughtMonster: caught,
                logs: [
                  ...battle.logs.slice(-12),
                  {
                    id: `cap_${Date.now()}`,
                    round: battle.turn,
                    text: `SUCCESS! ${species?.name} bonded to you!`,
                    tone: 'catch' as const
                  }
                ]
              }
            };
          }

          return {
            ...prev,
            spiritSeals: seals,
            bestiarySpeciesIds: bestiary,
            activeBattle: {
              ...battle,
              resolved: 'pending_swap',
              pendingCaughtMonster: caught,
              logs: [
                ...battle.logs.slice(-12),
                {
                  id: `swap_${Date.now()}`,
                  round: battle.turn,
                  text: `Caught ${species?.name}! Choose whether to swap or keep your current bonded beast.`,
                  tone: 'catch' as const
                }
              ]
            }
          };
        }

        // Failed throw — monster counterattacks!
        const foeDmg = Math.max(6, Math.round(battle.enemyPower * 0.22));
        const nextHp = Math.max(0, battle.playerHp - foeDmg);
        const failedLogs = [
          ...battle.logs.slice(-12),
          {
            id: `miss_${Date.now()}`,
            round: battle.turn,
            text: `Seal broke free (${Math.round(odds * 100)}% chance)! ${battle.enemyName} counters for ${formatCompactNumber(foeDmg)}!`,
            tone: 'foe' as const
          }
        ];

        return {
          ...prev,
          spiritSeals: seals,
          winStreak: nextHp <= 0 ? 0 : prev.winStreak,
          activeBattle: {
            ...battle,
            playerHp: nextHp,
            turn: battle.turn + 1,
            logs: failedLogs,
            lastHitFx: {
              seq: (battle.lastHitFx?.seq || 0) + 1,
              target: 'player',
              text: `-${formatCompactNumber(foeDmg)}`,
              color: 'crimson'
            },
            resolved: nextHp <= 0 ? 'lost' : undefined
          }
        };
      }, true);
      if (caughtToast) pushToast(caughtToast, 'mythic');
    },
    [updateState, pushToast]
  );

  const resolveBeastSwap = useCallback(
    (swap: boolean) => {
      let msg: string | null = null;
      updateState((prev) => {
        const battle = prev.activeBattle;
        if (!battle || battle.resolved !== 'pending_swap' || !battle.pendingCaughtMonster) return prev;
        const nextBeast = swap ? battle.pendingCaughtMonster : prev.bondedBeast;
        const sp = WILD_MONSTER_MAP[battle.pendingCaughtMonster.speciesId];
        msg = swap
          ? `Swapped bonded beast to ${sp?.name || 'New Beast'}!`
          : `Kept your companion; ${sp?.name || 'Beast'} logged in Bestiary (+1% Power)!`;
        return {
          ...prev,
          bondedBeast: nextBeast,
          battlesWon: prev.battlesWon + 1,
          activeBattle: {
            ...battle,
            resolved: 'caught'
          }
        };
      }, true);
      if (msg) pushToast(msg, 'mythic');
    },
    [updateState, pushToast]
  );

  const dismissBattle = useCallback(
    (alsoComposite = false) => {
      let compMsg: string | null = null;
      updateState((prev) => {
        let qi = prev.qi;
        let totalQiEarned = prev.totalQiEarned;
        let spoilsQiBank = prev.spoilsQiBank;
        let spoilsPowerBank = prev.spoilsPowerBank;
        let compositedPower = prev.compositedPower;
        let totalSpoilsComposited = prev.totalSpoilsComposited;
        if (alsoComposite && (spoilsQiBank > 0 || spoilsPowerBank > 0)) {
          qi += spoilsQiBank;
          totalQiEarned += spoilsQiBank;
          compositedPower += spoilsPowerBank;
          totalSpoilsComposited += 1;
          compMsg = `Composited +${formatCompactNumber(spoilsQiBank)} Qi & +${formatCompactNumber(spoilsPowerBank)} Power!`;
          spoilsQiBank = 0;
          spoilsPowerBank = 0;
        }
        return {
          ...prev,
          qi,
          totalQiEarned,
          spoilsQiBank,
          spoilsPowerBank,
          compositedPower,
          totalSpoilsComposited,
          activeBattle: null
        };
      }, alsoComposite);
      if (compMsg) pushToast(compMsg, 'gold');
    },
    [updateState, pushToast]
  );

  const fleeBattle = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      activeBattle: null
    }));
  }, [updateState]);

  const meditateTap = useCallback(() => {
    updateState((prev) => {
      const pStats = computeV7Stats(prev);
      const gain = pStats.tapQiGain;
      return {
        ...prev,
        qi: prev.qi + gain,
        totalQiEarned: prev.totalQiEarned + gain,
        totalTaps: prev.totalTaps + 1
      };
    });
  }, [updateState]);

  const compositeSpoils = useCallback(() => {
    const prevState = stateRef.current;
    if (prevState.spoilsQiBank <= 0 && prevState.spoilsPowerBank <= 0) {
      pushToast('Win battles to bank spoils before compositing!', 'gold');
      return;
    }
    const qGain = prevState.spoilsQiBank;
    const pGain = prevState.spoilsPowerBank;
    updateState(
      (prev) => ({
        ...prev,
        qi: prev.qi + prev.spoilsQiBank,
        totalQiEarned: prev.totalQiEarned + prev.spoilsQiBank,
        compositedPower: prev.compositedPower + prev.spoilsPowerBank,
        spoilsQiBank: 0,
        spoilsPowerBank: 0,
        totalSpoilsComposited: prev.totalSpoilsComposited + 1
      }),
      true
    );
    pushToast(
      `Composited +${formatCompactNumber(qGain)} Qi & +${formatCompactNumber(pGain)} Power!`,
      'gold'
    );
  }, [updateState, pushToast]);

  const attemptStageBreakthrough = useCallback(() => {
    const prevState = stateRef.current;
    const pStats = computeV7Stats(prevState);
    if (!pStats.canBreakthrough || !pStats.nextStageName) {
      pushToast(`Need ${formatCompactNumber(pStats.stageQiRequired)} Qi for next stage.`, 'crimson');
      return;
    }
    const stoneBonus = Math.round(60 * (prevState.stageIndex + 1) * (1 + prevState.planeIndex * 0.8));
    updateState(
      (prev) => ({
        ...prev,
        qi: Math.max(0, prev.qi - pStats.stageQiRequired),
        stageIndex: prev.stageIndex + 1,
        spiritStones: prev.spiritStones + stoneBonus
      }),
      true
    );
    pushToast(`BREAKTHROUGH! Reached ${pStats.nextStageName}! (+${formatCompactNumber(stoneBonus)} Stones)`, 'gold');
  }, [updateState, pushToast]);

  const travelZone = useCallback(
    (planeIndex: number, zoneNumber: number) => {
      const prevState = stateRef.current;
      const safePlane = Math.max(0, Math.min(prevState.highestPlaneIndex, Math.floor(planeIndex)));
      const maxUnlocked = Math.max(1, prevState.highestUnlockedZoneByPlane[safePlane] || 1);
      const safeZone = Math.max(1, Math.min(maxUnlocked, Math.floor(zoneNumber)));
      if (zoneNumber > maxUnlocked) {
        pushToast(`Defeat Zone ${maxUnlocked} Boss to unlock Zone ${maxUnlocked + 1}!`, 'gold');
        return;
      }
      updateState((prev) => ({
        ...prev,
        planeIndex: safePlane,
        currentZoneNumber: safeZone,
        playerTileX: 1,
        playerTileY: 4,
        playerFacing: 'right'
      }));
    },
    [updateState, pushToast]
  );

  const setPlayerElement = useCallback(
    (el: ElementType) => {
      updateState((prev) => ({
        ...prev,
        playerElement: el,
        playerAvatar: {
          ...prev.playerAvatar,
          robeColor:
            el === 'wood'
              ? '#255a45'
              : el === 'fire'
                ? '#8f2d23'
                : el === 'earth'
                  ? '#714d29'
                  : el === 'water'
                    ? '#1e4f63'
                    : '#3f4b5e'
        }
      }), true);
      pushToast(`Attuned to ${el.toUpperCase()} Element!`, 'jade');
    },
    [updateState, pushToast]
  );

  const recruitDisciple = useCallback(() => {
    const prevState = stateRef.current;
    const pStats = computeV7Stats(prevState);
    if (prevState.disciples.length >= pStats.discipleCap) {
      pushToast('Disciple cap reached! Earn more Stars to unlock slots.', 'gold');
      return;
    }
    const cost = getDiscipleRecruitCost(prevState.disciples.length);
    if (prevState.spiritStones < cost) {
      pushToast(`Need ${formatCompactNumber(cost)} Spirit Stones to recruit.`, 'crimson');
      return;
    }
    const el = ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
    const defaultZoneKey =
      (prevState.zoneStars[makeNodeStarKey(prevState.planeIndex, prevState.currentZoneNumber, 'G')] || 0) >= 1
        ? `${prevState.planeIndex}:${prevState.currentZoneNumber}`
        : `${prevState.planeIndex}:1`;
    const newD: V7Disciple = {
      id: `disc_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      name: generateCultivatorName(),
      element: el,
      level: 1,
      xp: 0,
      assignedZoneKey: defaultZoneKey,
      avatar: generateAvatar(el),
      recruitedAt: Date.now()
    };
    updateState(
      (prev) => ({
        ...prev,
        spiritStones: prev.spiritStones - cost,
        disciples: [...prev.disciples, newD]
      }),
      true
    );
    pushToast(`${newD.name} joined your sect and started farming!`, 'jade');
  }, [updateState, pushToast]);

  const assignDiscipleZone = useCallback(
    (discipleId: string, zoneKey: string | null) => {
      updateState(
        (prev) => ({
          ...prev,
          disciples: prev.disciples.map((d) =>
            d.id === discipleId ? { ...d, assignedZoneKey: zoneKey } : d
          )
        }),
        true
      );
    },
    [updateState]
  );

  const autoAssignDisciples = useCallback(() => {
    const prevState = stateRef.current;
    // Collect cleared boss zones sorted by highest recommended power
    const candidates: { zoneKey: string; power: number }[] = [];
    for (const [k, stars] of Object.entries(prevState.zoneStars)) {
      if (stars >= 1 && k.endsWith(':G')) {
        const zKey = k.slice(0, -2);
        const parsed = parseZoneKey(zKey);
        if (parsed) {
          candidates.push({
            zoneKey: zKey,
            power: getPlaneRecPower(parsed.planeIndex, parsed.zoneNumber) * (stars >= 3 ? 1.5 : 1)
          });
        }
      }
    }
    candidates.sort((a, b) => b.power - a.power);
    const bestZone = candidates[0]?.zoneKey || `${prevState.planeIndex}:1`;
    updateState(
      (prev) => ({
        ...prev,
        disciples: prev.disciples.map((d) => ({ ...d, assignedZoneKey: bestZone }))
      }),
      true
    );
    pushToast('All disciples assigned to your highest yield zone!', 'jade');
  }, [updateState, pushToast]);

  const promoteDisciple = useCallback(
    (discipleId: string) => {
      const prevState = stateRef.current;
      const target = prevState.disciples.find((d) => d.id === discipleId);
      if (!target) return;
      const cost = getDisciplePromoteCost(target.level);
      if (prevState.spiritStones < cost) {
        pushToast(`Need ${formatCompactNumber(cost)} Spirit Stones to promote ${target.name}.`, 'crimson');
        return;
      }
      updateState(
        (prev) => ({
          ...prev,
          spiritStones: prev.spiritStones - cost,
          disciples: prev.disciples.map((d) =>
            d.id === discipleId ? { ...d, level: d.level + 1 } : d
          )
        }),
        true
      );
      pushToast(`${target.name} promoted to Lv.${target.level + 1}!`, 'gold');
    },
    [updateState, pushToast]
  );

  const buySpiritSeal = useCallback(
    (tier: SpiritSealTier, qty = 1) => {
      const def = SPIRIT_SEAL_MAP[tier];
      const cost = def.costStones * qty;
      if (stateRef.current.spiritStones < cost) {
        pushToast(`Need ${formatCompactNumber(cost)} Spirit Stones.`, 'crimson');
        return;
      }
      updateState(
        (prev) => ({
          ...prev,
          spiritStones: prev.spiritStones - cost,
          spiritSeals: { ...prev.spiritSeals, [tier]: prev.spiritSeals[tier] + qty }
        }),
        true
      );
      pushToast(`Bought ${qty}× ${def.name}.`, 'jade');
    },
    [updateState, pushToast]
  );

  const trainBondedBeast = useCallback(() => {
    const beast = stateRef.current.bondedBeast;
    if (!beast) return;
    const cost = getBeastTrainCost(beast.level);
    if (stateRef.current.spiritStones < cost) {
      pushToast(`Need ${formatCompactNumber(cost)} Spirit Stones to train.`, 'crimson');
      return;
    }
    updateState(
      (prev) => {
        if (!prev.bondedBeast) return prev;
        return {
          ...prev,
          spiritStones: prev.spiritStones - cost,
          bondedBeast: {
            ...prev.bondedBeast,
            level: prev.bondedBeast.level + 1,
            xp: 0
          }
        };
      },
      true
    );
    pushToast(`Bonded Spirit Beast trained to Lv.${beast.level + 1}!`, 'mythic');
  }, [updateState, pushToast]);

  const releaseBondedBeast = useCallback(() => {
    updateState((prev) => ({ ...prev, bondedBeast: null }), true);
    pushToast('Spirit Beast released into the wild.', 'gold');
  }, [updateState, pushToast]);

  const setWorldSeed = useCallback(
    (seed: number) => {
      const clean = Math.max(1, Math.floor(Math.abs(seed)) || DEFAULT_V7_SEED);
      updateState((prev) => ({ ...prev, worldSeed: clean }), true);
      pushToast(`World map seed updated to #${clean}.`, 'jade');
    },
    [updateState, pushToast]
  );

  const setPreference = useCallback(
    <K extends keyof V7Preferences>(key: K, value: V7Preferences[K]) => {
      updateState(
        (prev) => ({
          ...prev,
          preferences: { ...prev.preferences, [key]: value }
        }),
        true
      );
    },
    [updateState]
  );

  const exportSave = useCallback(() => {
    return JSON.stringify(syncMirror({ ...stateRef.current, activeBattle: null }), null, 2);
  }, []);

  const importSave = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json);
        if (!parsed || parsed.version !== 7) {
          pushToast('Only v7 TaoRPG save files can be imported.', 'crimson');
          return false;
        }
        const migrated = migrateToV7(parsed);
        setState(migrated);
        writeLocalV7Save(userId, migrated);
        pendingCloudPushRef.current = true;
        pushToast('Save scroll imported!', 'jade');
        return true;
      } catch {
        pushToast('Invalid save JSON.', 'crimson');
        return false;
      }
    },
    [userId, pushToast]
  );

  const resetSave = useCallback(() => {
    const fresh = syncMirror(createInitialV7State(stateRef.current.worldSeed));
    setState(fresh);
    writeLocalV7Save(userId, fresh);
    void pushCloudSave(fresh, true);
    pushToast('Fresh start initiated on Earth Plane Zone 1!', 'gold');
  }, [userId, pushCloudSave, pushToast]);

  const syncNow = useCallback(() => {
    void pushCloudSave(stateRef.current, false);
  }, [pushCloudSave]);

  return {
    state,
    stats,
    currentZone,
    toasts,
    cloudSync,
    pushToast,
    movePlayerToTile,
    startZoneNodeBattle,
    startWildMonsterBattle,
    startAscensionBattle,
    openZoneTreasure,
    executeBattleCommand,
    throwBattleSeal,
    resolveBeastSwap,
    dismissBattle,
    fleeBattle,
    meditateTap,
    compositeSpoils,
    attemptStageBreakthrough,
    travelZone,
    setPlayerElement,
    recruitDisciple,
    assignDiscipleZone,
    autoAssignDisciples,
    promoteDisciple,
    buySpiritSeal,
    trainBondedBeast,
    releaseBondedBeast,
    setWorldSeed,
    setPreference,
    exportSave,
    importSave,
    resetSave,
    syncNow
  };
}
