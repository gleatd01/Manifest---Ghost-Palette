import {
  ArenaBattleResult,
  ArenaOpponent,
  CombatLogEntry,
  ElementType,
  LitRpgClassId
} from '../types/game';
import { ELEMENT_LIST, ELEMENTS, doesElementOvercome } from './realms';
import { generateAvatar, generateCultivatorName } from './names';
import { getRankBadge } from './litrpg';

const NPC_TITLES = [
  'Rogue Spellblade',
  'Ashen Duelist',
  'Rift Hunter',
  'Order Enforcer',
  'Iron Bastion',
  'Storm Seeker',
  'Rune Duelist',
  'Wandering Warden'
];
const NPC_CLASSES: LitRpgClassId[] = ['spellblade', 'runemaster', 'archon', 'warden'];

export function getArenaTier(rating: number): { label: string; badgeClass: string } {
  if (rating >= 1650) {
    return {
      label: 'Mythic Sovereign',
      badgeClass: 'bg-gradient-to-r from-amber-200 to-yellow-100 text-amber-950 border-amber-500'
    };
  }
  if (rating >= 1450) {
    return {
      label: 'Diamond Archon',
      badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-500'
    };
  }
  if (rating >= 1300) {
    return {
      label: 'Platinum Warlord',
      badgeClass: 'bg-purple-100 text-purple-900 border-purple-500'
    };
  }
  if (rating >= 1150) {
    return {
      label: 'Gold Vanguard',
      badgeClass: 'bg-imperial-100 text-imperial-800 border-imperial-500'
    };
  }
  if (rating >= 1020) {
    return {
      label: 'Silver Duelist',
      badgeClass: 'bg-slate-200 text-slate-800 border-slate-400'
    };
  }
  return {
    label: 'Bronze Initiate',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-500/70'
  };
}

export function generateLocalNpcOpponents(
  basePower: number,
  baseRealmIndex: number,
  baseRating = 1000
): ArenaOpponent[] {
  const safePower = Math.max(180, Number(basePower) || 300);
  const safeRealm = Math.max(0, Math.min(15, Math.floor(Number(baseRealmIndex) || 0)));
  const safeRating = Math.max(800, Number(baseRating) || 1000);

  const specs: {
    key: string;
    tier: ArenaOpponent['tier'];
    minM: number;
    maxM: number;
    rOffset: number;
    realmDelta: number;
  }[] = [
    { key: 'challenger', tier: 'Challenger', minM: 0.76, maxM: 0.88, rOffset: -60, realmDelta: -1 },
    { key: 'rival', tier: 'Rival', minM: 0.92, maxM: 1.04, rOffset: 0, realmDelta: 0 },
    { key: 'elite', tier: 'Elite', minM: 1.06, maxM: 1.18, rOffset: 65, realmDelta: 1 },
    { key: 'bounty', tier: 'Bounty Boss', minM: 1.22, maxM: 1.38, rOffset: 135, realmDelta: 2 }
  ];

  return specs.map((s, idx) => {
    const mult = s.minM + Math.random() * (s.maxM - s.minM);
    const element: ElementType = ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
    const realmIndex = Math.max(0, Math.min(15, safeRealm + s.realmDelta));
    return {
      id: `local_npc_${s.key}_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      isNpc: true,
      isMe: false,
      displayName: generateCultivatorName(),
      title: NPC_TITLES[Math.floor(Math.random() * NPC_TITLES.length)],
      tier: s.tier,
      level: Math.max(1, realmIndex + 1 + idx),
      realmIndex,
      rankBadge: getRankBadge(realmIndex),
      generation: 1 + Math.floor(Math.random() * 4),
      combatPower: Math.max(140, Math.round(safePower * mult)),
      element,
      classId: NPC_CLASSES[Math.floor(Math.random() * NPC_CLASSES.length)],
      avatar: generateAvatar(element),
      rating: Math.max(700, Math.round(safeRating + s.rOffset + (Math.random() * 50 - 25))),
      wins: 2 + Math.floor(Math.random() * 14),
      losses: Math.floor(Math.random() * 10)
    };
  });
}

export function simulateLocalArenaBattle(params: {
  attackerName: string;
  attackerElement: ElementType;
  attackerPower: number;
  attackerCritPct: number;
  attackerMethodName: string;
  attackerRating: number;
  attackerWins: number;
  attackerLosses: number;
  attackerRealmQi: number;
  defender: ArenaOpponent;
}): ArenaBattleResult {
  const {
    attackerName,
    attackerElement,
    attackerPower,
    attackerCritPct,
    attackerMethodName,
    attackerRating,
    attackerWins,
    attackerLosses,
    attackerRealmQi,
    defender
  } = params;

  const atkAdv = doesElementOvercome(attackerElement, defender.element);
  const defAdv = doesElementOvercome(defender.element, attackerElement);
  const effAtk = attackerPower * (atkAdv ? 1.2 : 1.0);
  const effDef = defender.combatPower * (defAdv ? 1.18 : 1.0);

  let atkHp = 100;
  let defHp = 100;
  const logs: CombatLogEntry[] = [
    {
      round: 0,
      text: `${attackerName} (${ELEMENTS[attackerElement].label}, ${Math.round(attackerPower).toLocaleString()} Pwr) enters the Arena vs ${defender.displayName} (${ELEMENTS[defender.element].label}, ${defender.combatPower.toLocaleString()} Pwr).`,
      tone: 'system'
    }
  ];
  if (atkAdv) {
    logs.push({
      round: 0,
      text: `Elemental Advantage! ${ELEMENTS[attackerElement].label} overcomes ${ELEMENTS[defender.element].label} (+20% strike power).`,
      tone: 'self'
    });
  } else if (defAdv) {
    logs.push({
      round: 0,
      text: `Elemental Disadvantage: ${ELEMENTS[defender.element].label} counters ${ELEMENTS[attackerElement].label}.`,
      tone: 'foe'
    });
  }

  for (let round = 1; round <= 6 && atkHp > 0 && defHp > 0; round++) {
    const isCrit = Math.random() * 100 < attackerCritPct;
    const atkDmg = Math.max(
      7,
      Math.round((effAtk / Math.max(60, effDef)) * 27 * (0.88 + Math.random() * 0.26) * (isCrit ? 1.55 : 1))
    );
    const defDmg = Math.max(
      6,
      Math.round((effDef / Math.max(60, effAtk)) * 24 * (0.86 + Math.random() * 0.26))
    );

    defHp = Math.max(0, defHp - atkDmg);
    logs.push({
      round,
      text: `Round ${round}: ${isCrit ? '[CRIT!] ' : ''}${attackerMethodName} deals ${atkDmg}% damage (${defHp}% left).`,
      tone: 'self'
    });
    if (defHp <= 0) break;

    atkHp = Math.max(0, atkHp - defDmg);
    logs.push({
      round,
      text: `Round ${round}: ${defender.displayName} counters with ${ELEMENTS[defender.element].label} for ${defDmg}% (${atkHp}% left).`,
      tone: 'foe'
    });
  }

  const won = defHp <= 0 || atkHp >= defHp;
  const expected = 1 / (1 + Math.pow(10, (defender.rating - attackerRating) / 400));
  const ratingDelta = won
    ? Math.max(6, Math.min(28, Math.round(24 * (1 - expected))))
    : -Math.max(4, Math.min(18, Math.round(18 * expected)));

  const baseScale = Math.max(1, Math.log10(Math.max(100, defender.combatPower)) - 1);
  const tierMult =
    defender.tier === 'Bounty Boss'
      ? 1.65
      : defender.tier === 'Elite'
        ? 1.3
        : defender.tier === 'Rival'
          ? 1.05
          : 0.85;
  const rewards = won
    ? {
        stones: Math.round((24 + baseScale * 26) * tierMult),
        qi: Math.round(Math.max(80, attackerRealmQi) * 0.16 * tierMult),
        xp: Math.round((32 + baseScale * 18) * tierMult),
        power: Math.round((10 + baseScale * 10) * tierMult),
        herbs: defender.tier === 'Bounty Boss' ? 3 : defender.tier === 'Elite' ? 2 : 0,
        essence: defender.tier === 'Bounty Boss' ? 2 : defender.tier === 'Elite' ? 1 : 0
      }
    : {
        stones: 8,
        qi: Math.round(Math.max(80, attackerRealmQi) * 0.06),
        xp: 12,
        power: 0,
        herbs: 0,
        essence: 0
      };

  logs.push({
    round: 7,
    text: won
      ? `Victory (Offline Spar)! +${rewards.stones} Stones, +${rewards.xp} XP, +${rewards.power} Power`
      : `Defeated (Offline Spar). Earned +${rewards.stones} Stones & +${rewards.xp} XP insight.`,
    tone: won ? 'victory' : 'defeat'
  });

  return {
    battleId: `local_${Date.now()}`,
    won,
    logs,
    attackerRating: Math.max(600, attackerRating + ratingDelta),
    ratingDelta,
    attackerWins: attackerWins + (won ? 1 : 0),
    attackerLosses: attackerLosses + (won ? 0 : 1),
    defenderName: defender.displayName,
    defenderIsNpc: true,
    defenderPower: defender.combatPower,
    rewards
  };
}
