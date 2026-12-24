import { PhysiqueTrait } from '../types/game';

export const PHYSIQUES: PhysiqueTrait[] = [
  {
    id: 'iron_bone_body',
    name: 'Iron Bone Body',
    rarity: 'common',
    qiBonusPct: 10,
    clickBonusPct: 15,
    breakthroughBonus: 0.02,
    combatBonusPct: 18,
    lifespanBonus: 15,
    description: 'Dense meridians forged like tempered mountain iron; steadies combat stances.',
    mutatesTo: ['heavenly_sword_heart', 'heavenly_tribulation_body']
  },
  {
    id: 'spirit_herb_affinity',
    name: 'Spirit Herb Affinity',
    rarity: 'common',
    qiBonusPct: 14,
    clickBonusPct: 10,
    breakthroughBonus: 0.04,
    combatBonusPct: 6,
    lifespanBonus: 20,
    description: 'Natural sympathy with verdant flora; draws gentle wood Qi during meditation.',
    mutatesTo: ['azure_lotus_meridian']
  },
  {
    id: 'flowing_wind_veins',
    name: 'Flowing Wind Veins',
    rarity: 'common',
    qiBonusPct: 12,
    clickBonusPct: 22,
    breakthroughBonus: 0.03,
    combatBonusPct: 12,
    lifespanBonus: 10,
    description: 'Unobstructed breath channels speed up every active gathering cycle.',
    mutatesTo: ['nine_yin_frost_marrow', 'heavenly_sword_heart']
  },
  {
    id: 'azure_lotus_meridian',
    name: 'Azure Lotus Meridian',
    rarity: 'rare',
    qiBonusPct: 26,
    clickBonusPct: 18,
    breakthroughBonus: 0.06,
    combatBonusPct: 18,
    lifespanBonus: 45,
    description: 'Purified lotus-shaped channels filter turbid Qi and prolong mortal vitality.',
    mutatesTo: ['eternal_immortal_physique', 'dual_pupils']
  },
  {
    id: 'vermilion_flame_soul',
    name: 'Vermilion Flame Soul',
    rarity: 'rare',
    qiBonusPct: 28,
    clickBonusPct: 25,
    breakthroughBonus: 0.05,
    combatBonusPct: 30,
    lifespanBonus: 18,
    description: 'A glowing spark sleeps in the dantian, scorching foes and tempering inner fire.',
    mutatesTo: ['sovereign_dragon_bloodline', 'heavenly_tribulation_body']
  },
  {
    id: 'nine_yin_frost_marrow',
    name: 'Nine-Yin Frost Marrow',
    rarity: 'rare',
    qiBonusPct: 24,
    clickBonusPct: 22,
    breakthroughBonus: 0.08,
    combatBonusPct: 24,
    lifespanBonus: 35,
    description: 'Crystal-cold bone marrow calms heart demons during treacherous breakthroughs.',
    mutatesTo: ['dual_pupils', 'chaos_dao_embryo']
  },
  {
    id: 'heavenly_tribulation_body',
    name: 'Heavenly Tribulation Body',
    rarity: 'rare',
    qiBonusPct: 22,
    clickBonusPct: 30,
    breakthroughBonus: 0.07,
    combatBonusPct: 34,
    lifespanBonus: 30,
    description: 'Lightning-tempered vessel that converts setback pressure into sharper Qi.',
    mutatesTo: ['sovereign_dragon_bloodline', 'eternal_immortal_physique']
  },
  {
    id: 'heavenly_sword_heart',
    name: 'Heavenly Sword Heart',
    rarity: 'epic',
    qiBonusPct: 45,
    clickBonusPct: 40,
    breakthroughBonus: 0.09,
    combatBonusPct: 62,
    lifespanBonus: 55,
    description: 'Every pulse rings like a drawn blade; grants immense edge in Sect Trials.',
    mutatesTo: ['chaos_dao_embryo', 'eternal_immortal_physique']
  },
  {
    id: 'dual_pupils',
    name: 'Dual Pupils',
    rarity: 'epic',
    qiBonusPct: 52,
    clickBonusPct: 45,
    breakthroughBonus: 0.12,
    combatBonusPct: 54,
    lifespanBonus: 65,
    description: 'Twin irises pierce illusion and trace the hidden laws of heaven and earth.',
    mutatesTo: ['chaos_dao_embryo', 'sovereign_dragon_bloodline']
  },
  {
    id: 'sovereign_dragon_bloodline',
    name: 'Sovereign Dragon Bloodline',
    rarity: 'epic',
    qiBonusPct: 58,
    clickBonusPct: 36,
    breakthroughBonus: 0.10,
    combatBonusPct: 70,
    lifespanBonus: 90,
    description: 'Ancient flood-dragon majesty pulses within, overwhelming lesser cultivators.',
    mutatesTo: ['eternal_immortal_physique']
  },
  {
    id: 'chaos_dao_embryo',
    name: 'Chaos Dao Embryo',
    rarity: 'immortal',
    qiBonusPct: 95,
    clickBonusPct: 80,
    breakthroughBonus: 0.16,
    combatBonusPct: 90,
    lifespanBonus: 180,
    description: 'Primordial vessel capable of harmonizing all Five Elements into boundless Qi.'
  },
  {
    id: 'eternal_immortal_physique',
    name: 'Eternal Immortal Physique',
    rarity: 'immortal',
    qiBonusPct: 110,
    clickBonusPct: 70,
    breakthroughBonus: 0.18,
    combatBonusPct: 82,
    lifespanBonus: 320,
    description: 'Heaven-defying mortal shell that resists decay and radiates golden lotus light.'
  }
];

export const PHYSIQUE_MAP: Record<string, PhysiqueTrait> = Object.fromEntries(
  PHYSIQUES.map((p) => [p.id, p])
);

export const RARITY_STYLES: Record<
  PhysiqueTrait['rarity'],
  { label: string; pillClass: string; borderClass: string }
> = {
  common: {
    label: 'Mortal',
    pillClass: 'bg-stone-200/90 text-stone-700 border-stone-400/70',
    borderClass: 'border-stone-300'
  },
  rare: {
    label: 'Spirit',
    pillClass: 'bg-teal-100 text-teal-800 border-teal-500/80',
    borderClass: 'border-teal-400'
  },
  epic: {
    label: 'Supreme',
    pillClass: 'bg-purple-100 text-purple-900 border-purple-500 rare-glow-purple',
    borderClass: 'border-purple-500'
  },
  immortal: {
    label: 'Immortal',
    pillClass: 'bg-amber-100 text-amber-900 border-amber-500 rare-glow-gold',
    borderClass: 'border-amber-500'
  }
};

export function pickRandomPhysiqueByRarity(maxRarity: PhysiqueTrait['rarity'] = 'epic'): string {
  const roll = Math.random();
  let target: PhysiqueTrait['rarity'] = 'common';
  if (maxRarity === 'immortal' && roll > 0.94) target = 'immortal';
  else if ((maxRarity === 'epic' || maxRarity === 'immortal') && roll > 0.78) target = 'epic';
  else if (roll > 0.35) target = 'rare';
  const pool = PHYSIQUES.filter((p) => p.rarity === target);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || PHYSIQUES[0];
  return chosen.id;
}
