import { CapturedMonster, ElementType, MonsterOrigin, SpiritSealTier, WildMonsterDef } from '../types/game';
import {
  JrpgBattleCommand,
  JrpgBattleState,
  JrpgLogEntry,
  JrpgSpoilsSummary,
  V7GameState,
  ZoneDef,
  ZoneNodeKey
} from '../types/v7';
import { getPlaneDef, getPlaneRecPower, hashZoneSeed, makeNodeStarKey } from './planes';
import { doesElementOvercome, ELEMENTS } from './realms';
import {
  formatCompactNumber,
  getMonsterEvalBonuses,
  mulberry32,
  SPIRIT_SEAL_MAP,
  WILD_MONSTER_MAP,
  WILD_MONSTERS
} from './worldJourney';

export const TECH_MP_COSTS = {
  elem_slash: 15,
  armor_shatter: 25,
  dual_tech: 45,
  lotus_mend: 20
} as const;

export const MAX_ELIXIRS_PER_BATTLE = 3;

const DUAL_TECH_BY_ELEMENT: Record<ElementType, string> = {
  wood: 'Emerald Vine Break',
  fire: 'Solar Twin Flare',
  earth: 'Bastion Quake',
  water: 'Mirror Tide Crash',
  metal: 'Silver Comet Rend'
};

export function getDualTechName(playerElement: ElementType, beastElement?: ElementType | null): string {
  if (!beastElement || beastElement === playerElement) {
    return `${ELEMENTS[playerElement].label} Resonance`;
  }
  const pair = [playerElement, beastElement].sort().join('+');
  const map: Record<string, string> = {
    'fire+wood': 'Wildfire Blossom',
    'earth+wood': 'Ancient World-Root',
    'water+wood': 'Verdant Monsoon',
    'metal+wood': 'Razor Leaf Volley',
    'earth+fire': 'Volcanic Crucible',
    'fire+water': 'Steam-Vein Burst',
    'fire+metal': 'Molten Blade Dance',
    'earth+water': 'Glacial Monolith',
    'earth+metal': 'Adamantine Impact',
    'metal+water': 'Frost-Steel Arc'
  };
  return map[pair] || DUAL_TECH_BY_ELEMENT[playerElement];
}

export function pickZoneMonsters(planeIndex: number, zoneNumber: number, worldSeed: number): WildMonsterDef[] {
  const rng = mulberry32(hashZoneSeed(worldSeed, planeIndex, zoneNumber) ^ 0x3b71d52f);
  const picked: WildMonsterDef[] = [];
  const origins: MonsterOrigin[] = ['china', 'europe', 'america', 'dnd'];
  for (const origin of origins) {
    const pool = WILD_MONSTERS.filter((m) => m.origin === origin);
    const a = Math.floor(rng() * pool.length);
    const b = (a + 1 + Math.floor(rng() * Math.max(1, pool.length - 1))) % pool.length;
    picked.push(pool[a], pool[b]);
  }
  return picked;
}

function makeLog(turn: number, idx: number, text: string, tone: JrpgLogEntry['tone']): JrpgLogEntry {
  return {
    id: `l_${turn}_${idx}_${Math.floor(Math.random() * 9999)}`,
    round: turn,
    text,
    tone
  };
}

function computePlayerCombatVitals(playerPower: number, bondedBeast: CapturedMonster | null) {
  const beastBoost = bondedBeast ? 1 + getMonsterEvalBonuses(bondedBeast).powerBonusPct / 400 : 1;
  const maxHp = Math.max(120, Math.round(playerPower * 1.0 * beastBoost));
  const maxMp = 100;
  return { maxHp, maxMp };
}

export function createZoneLevelBattle(
  zone: ZoneDef,
  nodeKey: ZoneNodeKey,
  playerPower: number,
  bondedBeast: CapturedMonster | null
): JrpgBattleState {
  const foe = zone.nodes[nodeKey];
  const { maxHp, maxMp } = computePlayerCombatVitals(playerPower, bondedBeast);
  const isBoss = nodeKey === 'G';
  const hpMult = isBoss ? 3.1 : nodeKey === '3' ? 2.4 : nodeKey === '2' ? 2.05 : 1.75;
  const enemyMaxHp = Math.max(140, Math.round(foe.power * hpMult));
  const kind =
    nodeKey === '1'
      ? 'level_1'
      : nodeKey === '2'
        ? 'level_2'
        : nodeKey === '3'
          ? 'level_3'
          : 'zone_boss';

  return {
    id: `bat_${zone.zoneKey}_${nodeKey}_${Date.now()}`,
    kind,
    zoneKey: zone.zoneKey,
    nodeKey,
    planeIndex: zone.planeIndex,
    zoneNumber: zone.zoneNumber,
    enemyName: foe.name,
    enemyTitle: isBoss ? `Zone ${zone.zoneNumber} Boss • ${foe.title}` : `Spot ${nodeKey} • ${foe.title}`,
    enemyElement: foe.element,
    enemyPower: foe.power,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: foe.moveName,
    enemyAvatar: foe.avatar,
    playerMaxHp: maxHp,
    playerHp: maxHp,
    playerMaxMp: maxMp,
    playerMp: 20,
    enemyWeakenedTurns: 0,
    enemyCharging: false,
    ascensionPhase: 1,
    guardCounterReady: false,
    elixirsUsed: 0,
    turn: 1,
    logs: [
      makeLog(
        0,
        0,
        isBoss
          ? `Boss Pagoda opened! ${foe.name} blocks the way to Zone ${zone.zoneNumber + 1}.`
          : `Level ${nodeKey}: ${foe.name} (${ELEMENTS[foe.element].label}) steps forward!`,
        'system'
      )
    ],
    lastHitFx: null
  };
}

export function createWildMonsterBattle(
  zone: ZoneDef,
  worldSeed: number,
  playerPower: number,
  bondedBeast: CapturedMonster | null,
  rng: () => number = Math.random
): JrpgBattleState {
  const pool = pickZoneMonsters(zone.planeIndex, zone.zoneNumber, worldSeed);
  const species = pool[Math.floor(rng() * pool.length)] || WILD_MONSTERS[0];
  const isRadiant = rng() < 0.03;
  const rarityMult = species.rarity === 'mythic' ? 1.24 : species.rarity === 'rare' ? 1.06 : 0.88;
  const enemyPower = Math.max(60, Math.round(zone.recPower * rarityMult * (isRadiant ? 1.15 : 1)));
  const monsterLevel = Math.max(1, zone.planeIndex * 20 + Math.ceil(zone.zoneNumber * 0.45));
  const enemyMaxHp = Math.max(130, Math.round(enemyPower * 1.8));
  const { maxHp, maxMp } = computePlayerCombatVitals(playerPower, bondedBeast);
  const originLabel =
    species.origin === 'china'
      ? 'Chinese Myth'
      : species.origin === 'europe'
        ? 'European Legend'
        : species.origin === 'america'
          ? 'American Lore'
          : 'D&D Fantasy';

  return {
    id: `wild_${zone.zoneKey}_${species.id}_${Date.now()}`,
    kind: 'wild_monster',
    zoneKey: zone.zoneKey,
    planeIndex: zone.planeIndex,
    zoneNumber: zone.zoneNumber,
    enemyName: `${isRadiant ? 'Radiant ' : ''}${species.name}`,
    enemyTitle: `${species.rarity.toUpperCase()} • ${originLabel} • Lv.${monsterLevel}`,
    enemyElement: species.element,
    enemyPower,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: species.sigMoveName,
    monsterSpeciesId: species.id,
    monsterLevel,
    monsterIsRadiant: isRadiant,
    playerMaxHp: maxHp,
    playerHp: maxHp,
    playerMaxMp: maxMp,
    playerMp: 20,
    enemyWeakenedTurns: 0,
    enemyCharging: false,
    ascensionPhase: 1,
    guardCounterReady: false,
    elixirsUsed: 0,
    turn: 1,
    logs: [
      makeLog(
        0,
        0,
        `A wild ${isRadiant ? 'Radiant ' : ''}${species.name} (${originLabel}) leaps from the tall grass! Weaken it and throw a Spirit Seal!`,
        'system'
      )
    ],
    lastHitFx: null
  };
}

export function createAscensionBattle(
  planeIndex: number,
  playerPower: number,
  bondedBeast: CapturedMonster | null
): JrpgBattleState {
  const plane = getPlaneDef(planeIndex);
  const finalZonePower = getPlaneRecPower(plane.index, plane.campaignZones);
  const enemyPower = Math.round(finalZonePower * 1.85);
  const enemyMaxHp = Math.round(enemyPower * 2.6);
  const { maxHp, maxMp } = computePlayerCombatVitals(playerPower, bondedBeast);

  return {
    id: `asc_${plane.index}_${Date.now()}`,
    kind: 'ascension_boss',
    zoneKey: `${plane.index}:${plane.campaignZones}`,
    planeIndex: plane.index,
    zoneNumber: plane.campaignZones,
    enemyName: plane.guardianName,
    enemyTitle: `Phase 1/3 • ${plane.guardianTitle}`,
    enemyElement: plane.guardianElement,
    enemyPower,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: plane.guardianMove,
    enemyAvatar: {
      hairStyle: 2,
      hairColor: '#f8fafc',
      robeColor: plane.accentHex,
      robeTrim: '#fbbf24',
      skinTone: '#f5e0cc',
      ornament: 'halo',
      genderPresentation: 'n',
      expression: 'fierce'
    },
    playerMaxHp: maxHp,
    playerHp: maxHp,
    playerMaxMp: maxMp,
    playerMp: 35,
    enemyWeakenedTurns: 0,
    enemyCharging: false,
    ascensionPhase: 1,
    guardCounterReady: false,
    elixirsUsed: 0,
    turn: 1,
    logs: [
      makeLog(
        0,
        0,
        `ASCENSION GATE — ${plane.guardianName} awakens (Phase 1 of 3)! Defeat all three forms to shatter the ${plane.name} seal!`,
        'warn'
      )
    ],
    lastHitFx: null
  };
}

export function computeV7CaptureOdds(battle: JrpgBattleState, sealTier: SpiritSealTier): number {
  if (battle.kind !== 'wild_monster' || !battle.monsterSpeciesId) return 0;
  const species = WILD_MONSTER_MAP[battle.monsterSpeciesId];
  const seal = SPIRIT_SEAL_MAP[sealTier];
  if (!species || !seal) return 0;

  const hpRatio = Math.max(0.01, Math.min(1, battle.enemyHp / Math.max(1, battle.enemyMaxHp)));
  const weakenMult = 1 + (1 - hpRatio) * 2.25;
  const raw = species.catchRate * seal.catchMult * weakenMult;
  return Math.max(0.06, Math.min(0.96, Number(raw.toFixed(3))));
}

export function computeStarRating(playerHpRatio: number, turn: number): 1 | 2 | 3 {
  if (playerHpRatio >= 0.7 && turn <= 10) return 3;
  if (playerHpRatio >= 0.4) return 2;
  return 1;
}

export function computeV7Spoils(
  battle: JrpgBattleState,
  state: V7GameState,
  starsEarned: 1 | 2 | 3,
  rng: () => number = Math.random
): JrpgSpoilsSummary {
  const plane = getPlaneDef(battle.planeIndex);
  const recPower = getPlaneRecPower(battle.planeIndex, battle.zoneNumber);
  const isFirstClear =
    Boolean(battle.nodeKey) &&
    (state.zoneStars[makeNodeStarKey(battle.planeIndex, battle.zoneNumber, battle.nodeKey!)] || 0) === 0;
  const prevStars = battle.nodeKey
    ? state.zoneStars[makeNodeStarKey(battle.planeIndex, battle.zoneNumber, battle.nodeKey)] || 0
    : 0;
  const starUpgradeBonus = Boolean(battle.nodeKey) && starsEarned === 3 && prevStars < 3 && !isFirstClear;

  const nextStreak = state.winStreak + 1;
  const streakMult = Number(Math.min(2.5, 1 + Math.min(15, nextStreak - 1) * 0.1).toFixed(2));
  const firstClearMult = isFirstClear ? 2.4 : 1.0;
  const starMult = starUpgradeBonus ? 1.5 : starsEarned === 3 ? 1.2 : starsEarned === 2 ? 1.05 : 1.0;

  const kindMult =
    battle.kind === 'ascension_boss'
      ? 4.5
      : battle.kind === 'zone_boss'
        ? 1.65
        : battle.kind === 'level_3'
          ? 1.2
          : battle.kind === 'level_2'
            ? 1.0
            : battle.kind === 'level_1'
              ? 0.95
              : 0.85;

  // Tuned so active battles always yield ~6x-12x+ faster Qi than passive idle cultivation
  const baseQi = Math.max(105, Math.round(Math.pow(recPower, 0.72) * 2.1 * plane.qiScaleMult));
  const totalQi = Math.max(
    60,
    Math.round(baseQi * kindMult * streakMult * firstClearMult * starMult)
  );
  const directQi = Math.round(totalQi * 0.25);
  const spoilsQi = Math.max(10, totalQi - directQi);

  const powerStreakBonus = 1 + Math.min(0.4, (streakMult - 1) * 0.25);
  const powerFirstBonus = isFirstClear ? 1.35 : 1.0;
  const spoilsPower = Math.max(
    2,
    Math.round(Math.pow(recPower, 0.42) * 0.24 * kindMult * powerStreakBonus * powerFirstBonus)
  );
  const stones = Math.max(
    20,
    Math.round(Math.pow(recPower, 0.54) * 2.4 * kindMult * streakMult * firstClearMult)
  );
  const herbs =
    battle.kind === 'ascension_boss'
      ? 5
      : battle.kind === 'zone_boss'
        ? 2
        : battle.kind === 'level_3'
          ? 1
          : battle.kind === 'wild_monster' && rng() < 0.55
            ? 1
            : 0;
  const beastXp = Math.max(
    18,
    Math.round((20 + battle.zoneNumber * 1.4) * kindMult * (1 + plane.index * 0.35))
  );
  const sealDropTier: SpiritSealTier | null =
    battle.kind === 'ascension_boss'
      ? 'imperial'
      : battle.kind === 'zone_boss'
        ? battle.zoneNumber % 10 === 0 || plane.index >= 1
          ? 'imperial'
          : 'jade'
        : battle.kind === 'level_3' && rng() < 0.35
          ? 'basic'
          : null;

  return {
    spoilsQi,
    directQi,
    spoilsPower,
    stones,
    herbs,
    beastXp,
    sealDropTier,
    streakMult,
    firstClearBonus: isFirstClear,
    starUpgradeBonus,
    ascendedToPlaneIndex:
      battle.kind === 'ascension_boss' && plane.index + 1 < 6 ? plane.index + 1 : undefined
  };
}

export function resolveJrpgTurn(
  battle: JrpgBattleState,
  command: JrpgBattleCommand,
  playerPower: number,
  playerElement: ElementType,
  bondedBeast: CapturedMonster | null,
  rng: () => number = Math.random
): JrpgBattleState {
  if (battle.resolved) return battle;

  let enemyHp = battle.enemyHp;
  let enemyMaxHp = battle.enemyMaxHp;
  let enemyPower = battle.enemyPower;
  let enemyTitle = battle.enemyTitle;
  let playerHp = battle.playerHp;
  let playerMp = battle.playerMp;
  let enemyWeakenedTurns = battle.enemyWeakenedTurns;
  let enemyCharging = battle.enemyCharging;
  let guardCounterReady = battle.guardCounterReady;
  let elixirsUsed = battle.elixirsUsed;
  let ascensionPhase = battle.ascensionPhase;
  const turn = battle.turn;
  const logs = [...battle.logs];
  let seq = (battle.lastHitFx?.seq || 0) + 1;
  let lastHitFx = battle.lastHitFx;

  const beastEval = bondedBeast ? getMonsterEvalBonuses(bondedBeast) : null;
  const beastElement = beastEval?.species.element || null;

  const playerSuper = doesElementOvercome(playerElement, battle.enemyElement);
  const playerResisted = doesElementOvercome(battle.enemyElement, playerElement);
  const beastSuper = beastElement ? doesElementOvercome(beastElement, battle.enemyElement) : false;
  const foeSuper = doesElementOvercome(battle.enemyElement, playerElement);

  let guardingNow = false;
  let usedTech = false;

  if (command === 'guard') {
    guardingNow = true;
    guardCounterReady = true;
    const heal = Math.round(battle.playerMaxHp * 0.12);
    playerHp = Math.min(battle.playerMaxHp, playerHp + heal);
    playerMp = Math.min(battle.playerMaxMp, playerMp + 24);
    lastHitFx = { seq: seq++, target: 'player', text: `+${formatCompactNumber(heal)}`, color: 'jade' };
    logs.push(
      makeLog(
        turn,
        1,
        `Guard raised! (+${formatCompactNumber(heal)} HP, +24 MP) Next attack hits +70% harder.`,
        'self'
      )
    );
  } else if (command === 'elixir') {
    if (elixirsUsed >= MAX_ELIXIRS_PER_BATTLE) {
      return battle;
    }
    elixirsUsed += 1;
    const heal = Math.round(battle.playerMaxHp * 0.45);
    playerHp = Math.min(battle.playerMaxHp, playerHp + heal);
    lastHitFx = { seq: seq++, target: 'player', text: `+${formatCompactNumber(heal)}`, color: 'jade' };
    logs.push(
      makeLog(
        turn,
        1,
        `Spirit Elixir restored +${formatCompactNumber(heal)} HP (${elixirsUsed}/${MAX_ELIXIRS_PER_BATTLE} used).`,
        'self'
      )
    );
  } else if (command === 'lotus_mend') {
    if (playerMp < TECH_MP_COSTS.lotus_mend) return battle;
    usedTech = true;
    playerMp -= TECH_MP_COSTS.lotus_mend;
    const heal = Math.round(battle.playerMaxHp * 0.35);
    playerHp = Math.min(battle.playerMaxHp, playerHp + heal);
    lastHitFx = { seq: seq++, target: 'player', text: `+${formatCompactNumber(heal)}`, color: 'jade' };
    logs.push(
      makeLog(turn, 1, `Lotus Mend restores +${formatCompactNumber(heal)} HP.`, 'self')
    );
  } else {
    let baseMult = 1.0;
    let elemMult = 1.0;
    let label = 'Strike';
    let fxColor: 'amber' | 'cyan' | 'purple' = 'amber';
    const tags: string[] = [];

    if (command === 'strike') {
      baseMult = 0.85;
      playerMp = Math.min(battle.playerMaxMp, playerMp + 24);
      label = 'Strike';
    } else if (command === 'elem_slash') {
      if (playerMp < TECH_MP_COSTS.elem_slash) return battle;
      usedTech = true;
      playerMp -= TECH_MP_COSTS.elem_slash;
      baseMult = 1.55;
      elemMult = playerSuper ? 1.5 : playerResisted ? 0.72 : 1.0;
      label = `${ELEMENTS[playerElement].label} Slash`;
      fxColor = 'cyan';
      if (playerSuper) tags.push('SUPER');
      if (playerResisted) tags.push('resisted');
    } else if (command === 'armor_shatter') {
      if (playerMp < TECH_MP_COSTS.armor_shatter) return battle;
      usedTech = true;
      playerMp -= TECH_MP_COSTS.armor_shatter;
      baseMult = 1.25;
      enemyWeakenedTurns = 3;
      label = 'Armor Shatter';
      fxColor = 'amber';
      tags.push('-30% ATK & +20% DMG 3T');
    } else if (command === 'dual_tech') {
      if (playerMp < TECH_MP_COSTS.dual_tech) return battle;
      usedTech = true;
      playerMp -= TECH_MP_COSTS.dual_tech;
      baseMult = 2.65;
      elemMult = playerSuper || beastSuper ? 1.45 : 1.0;
      label = getDualTechName(playerElement, beastElement);
      fxColor = 'purple';
      if (playerSuper || beastSuper) tags.push('DUAL SUPER');
    }

    const counterMult = guardCounterReady ? 1.7 : 1.0;
    if (guardCounterReady) {
      tags.push('COUNTER +70%');
      guardCounterReady = false;
    }

    const sunderMult = enemyWeakenedTurns > 0 ? 1.2 : 1.0;
    const isCrit = rng() < (usedTech ? 0.16 : 0.1);
    if (isCrit) tags.push('CRIT');

    const variance = 0.9 + rng() * 0.2;
    const rawDmg =
      playerPower *
      0.21 *
      baseMult *
      elemMult *
      counterMult *
      sunderMult *
      (isCrit ? 1.45 : 1.0) *
      variance;
    const dmg = Math.max(14, Math.round(rawDmg));
    enemyHp = Math.max(0, enemyHp - dmg);
    lastHitFx = {
      seq: seq++,
      target: 'enemy',
      text: `-${formatCompactNumber(dmg)}${isCrit ? '!' : ''}`,
      color: fxColor
    };
    logs.push(
      makeLog(
        turn,
        1,
        `${label} deals ${formatCompactNumber(dmg)}${tags.length ? ` (${tags.join(' • ')})` : ''}${command === 'strike' ? ' (+24 MP)' : ''}.`,
        'self'
      )
    );
  }

  // Check enemy KO (handle 3-phase Ascension Guardian!)
  if (enemyHp <= 0) {
    if (battle.kind === 'ascension_boss' && ascensionPhase < 3) {
      const nextPhase = (ascensionPhase + 1) as 2 | 3;
      const plane = getPlaneDef(battle.planeIndex);
      const nextMaxHp = Math.round(battle.enemyMaxHp * 1.18);
      const nextPower = Math.round(battle.enemyPower * 1.08);
      const recoverHp = Math.round(battle.playerMaxHp * 0.25);
      const recoverMp = Math.round(battle.playerMaxMp * 0.25);
      ascensionPhase = nextPhase;
      enemyMaxHp = nextMaxHp;
      enemyHp = nextMaxHp;
      enemyPower = nextPower;
      enemyWeakenedTurns = 0;
      enemyCharging = false;
      enemyTitle = `Phase ${nextPhase}/3 • ${plane.guardianTitle}`;
      playerHp = Math.min(battle.playerMaxHp, playerHp + recoverHp);
      playerMp = Math.min(battle.playerMaxMp, playerMp + recoverMp);
      logs.push(
        makeLog(
          turn,
          2,
          `PHASE ${nextPhase}! ${battle.enemyName} sheds its shell (+25% HP/MP recovered to you)!`,
          'victory'
        )
      );
      return {
        ...battle,
        enemyTitle,
        enemyPower,
        enemyMaxHp,
        enemyHp,
        playerHp,
        playerMp,
        enemyWeakenedTurns,
        enemyCharging,
        ascensionPhase,
        guardCounterReady,
        elixirsUsed,
        turn: turn + 1,
        logs: logs.slice(-14),
        lastHitFx
      };
    }

    const starsEarned = computeStarRating(playerHp / Math.max(1, battle.playerMaxHp), turn);
    logs.push(makeLog(turn, 2, `${battle.enemyName} defeated! Victory (${starsEarned}★)!`, 'victory'));
    return {
      ...battle,
      enemyHp: 0,
      playerHp,
      playerMp,
      enemyWeakenedTurns: 0,
      enemyCharging: false,
      guardCounterReady: false,
      elixirsUsed,
      turn: turn + 1,
      logs: logs.slice(-14),
      lastHitFx,
      resolved: 'won',
      starsEarned
    };
  }

  // Enemy turn
  const isBossEnraged =
    (battle.kind === 'zone_boss' || battle.kind === 'ascension_boss') &&
    enemyHp > 0 &&
    enemyHp / Math.max(1, enemyMaxHp) < 0.45;
  const enrageMult = isBossEnraged ? 1.18 : 1.0;
  const weakenMult = enemyWeakenedTurns > 0 ? 0.7 : 1.0;
  const ultMult = enemyCharging
    ? battle.kind === 'zone_boss' || battle.kind === 'ascension_boss'
      ? 2.15
      : 1.95
    : 1.0;
  const guardMult = guardingNow ? (enemyCharging ? 0.18 : 0.4) : 1.0;
  const foeVar = 0.88 + rng() * 0.24;
  const foeDmg = Math.max(
    8,
    Math.round(
      enemyPower *
        0.31 *
        (foeSuper ? 1.28 : 1.0) *
        weakenMult *
        enrageMult *
        ultMult *
        guardMult *
        foeVar
    )
  );
  playerHp = Math.max(0, playerHp - foeDmg);
  lastHitFx = {
    seq: seq++,
    target: 'player',
    text: `-${formatCompactNumber(foeDmg)}`,
    color: 'crimson'
  };
  logs.push(
    makeLog(
      turn,
      3,
      enemyCharging
        ? `${battle.enemyName} unleashes CHARGED ${battle.enemySigMove} for ${formatCompactNumber(foeDmg)}${guardingNow ? ' (82% BLOCKED!)' : '!'}`
        : `${battle.enemyName} uses ${battle.enemySigMove} for ${formatCompactNumber(foeDmg)}${guardingNow ? ' (guarded)' : ''}.`,
      'foe'
    )
  );

  if (enemyWeakenedTurns > 0) {
    enemyWeakenedTurns -= 1;
  }

  if (playerHp <= 0) {
    logs.push(
      makeLog(turn, 4, `You retreat to recover after facing ${battle.enemyName}.`, 'defeat')
    );
    return {
      ...battle,
      enemyHp,
      playerHp: 0,
      playerMp,
      enemyWeakenedTurns,
      enemyCharging: false,
      guardCounterReady: false,
      elixirsUsed,
      turn: turn + 1,
      logs: logs.slice(-14),
      lastHitFx,
      resolved: 'lost'
    };
  }

  // Telegraph Charged Ultimate on every 2nd turn for bosses and 3rd turn for tough encounters
  let nextCharging = false;
  if (!enemyCharging) {
    const isBossFight = battle.kind === 'zone_boss' || battle.kind === 'ascension_boss';
    const isToughNonBoss =
      battle.kind === 'level_2' ||
      battle.kind === 'level_3' ||
      (battle.kind === 'wild_monster' &&
        Boolean(
          battle.monsterSpeciesId &&
            (WILD_MONSTER_MAP[battle.monsterSpeciesId]?.rarity === 'rare' ||
              WILD_MONSTER_MAP[battle.monsterSpeciesId]?.rarity === 'mythic')
        ));
    if ((isBossFight && turn % 2 === 0) || (isToughNonBoss && turn % 3 === 0)) {
      nextCharging = true;
      logs.push(
        makeLog(
          turn,
          4,
          `WARNING: ${battle.enemyName} is charging ${battle.enemySigMove}! Guard next turn to block 82%!`,
          'warn'
        )
      );
    }
  }

  return {
    ...battle,
    enemyHp,
    playerHp,
    playerMp,
    enemyWeakenedTurns,
    enemyCharging: nextCharging,
    guardCounterReady,
    elixirsUsed,
    turn: turn + 1,
    logs: logs.slice(-14),
    lastHitFx
  };
}
