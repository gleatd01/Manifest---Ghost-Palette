import {
  ActiveWorldEncounter,
  AvatarSeed,
  CapturedMonster,
  CombatLogEntry,
  DaoLeagueStageDef,
  ElementType,
  GameState,
  MonsterOrigin,
  NaturalTreasureDef,
  SpiritSealDef,
  SpiritSealTier,
  WildMonsterDef,
  WorldJourneyBonuses,
  WorldRegionDef
} from '../types/game';
import { doesElementOvercome } from './realms';

export const DEFAULT_WORLD_SEED = 777800;
export const WORLD_CAMPAIGN_REGIONS = 800;
export const CHAPTER_SIZE = 8;

const COMPACT_SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];

export function formatCompactNumber(value: number): string {
  const safe = Number(value) || 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (!Number.isFinite(safe)) return safe > 0 ? '∞' : '0';
  if (abs < 10_000) return `${sign}${Math.floor(abs).toLocaleString()}`;
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= COMPACT_SUFFIXES.length) {
    return `${sign}${abs.toExponential(2)}`;
  }
  const scaled = abs / Math.pow(10, tier * 3);
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${sign}${scaled.toFixed(decimals)}${COMPACT_SUFFIXES[tier]}`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashRegionSeed(worldSeed: number, regionIndex: number): number {
  let h = (Math.floor(worldSeed) ^ Math.imul(regionIndex + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function getRegionRecommendedPower(index: number): number {
  const i = Math.max(0, Math.floor(index));
  return Math.round(260 * Math.pow(1 + i * 0.55, 2.2) * Math.pow(1.0142, i));
}

export function getRegionEpochName(index: number): string {
  const i = Math.max(0, Math.floor(index));
  if (i < 100) return 'Mortal Wilds';
  if (i < 200) return 'Spirit Frontier';
  if (i < 300) return 'Core Dominion';
  if (i < 400) return 'Soul Expanse';
  if (i < 500) return 'Immortal Reaches';
  if (i < 600) return 'Void Wastes';
  if (i < 700) return 'Celestial Marches';
  if (i < 800) return 'Primordial Throne';
  return `Endless Horizon (Tier ${Math.floor((i - 800) / 100) + 1})`;
}

export function getRegionIdForIndex(index: number): string {
  const i = Math.max(0, Math.floor(index));
  if (i < WORLD_REGIONS.length) return WORLD_REGIONS[i].id;
  return `region_${i + 1}`;
}

export function getRegionIndexFromId(regionId: string): number {
  const found = WORLD_REGION_MAP[regionId];
  if (found) return found.index;
  const m = /^region_(\d+)$/.exec(String(regionId || ''));
  if (m) return Math.max(0, parseInt(m[1], 10) - 1);
  return 0;
}

export function getBadgeIdForIndex(index: number): string {
  const i = Math.max(0, Math.floor(index));
  if (i < WORLD_REGIONS.length) return WORLD_REGIONS[i].badgeId;
  return `badge_r_${i + 1}`;
}

export function getTreasureScaleForRegion(region: WorldRegionDef): number {
  return Math.max(1, region.recommendedPower / 50000);
}

const PROC_PREFIXES = [
  'Emerald', 'Crimson', 'Ashen', 'Azure', 'Obsidian', 'Gilded', 'Silver', 'Iron',
  'Tempest', 'Amber', 'Frost', 'Shadow', 'Sunlit', 'Mistveil', 'Starfall', 'Jade',
  'Cloud', 'Thunder', 'Bramble', 'Coral', 'Sunken', 'Hollow', 'Dawn', 'Twilight',
  'Copper', 'Scarlet', 'Sapphire', 'Basalt', 'Cinder', 'Lunar', 'Solar', 'Astral'
];
const PROC_LANDFORMS = [
  'Valley', 'Coast', 'Canyon', 'Highlands', 'Fen', 'Plateau', 'Wastes', 'Peaks',
  'Gorge', 'Marsh', 'Steppe', 'Archipelago', 'Basin', 'Ridge', 'Pass', 'Caldera',
  'Sanctum', 'Meadow', 'Crags', 'Rift', 'Spires', 'Hollow', 'Barrens', 'Summit'
];
const PROC_BIOMES = [
  'Bamboo Ravine', 'Tidal Reef', 'Red-Rock Mesa', 'Ore Cliffs',
  'Amber Bog', 'Storm Steppe', 'Volcanic Glass', 'Starlit Spires'
];
const PROC_SECT_TYPES = [
  'Blade Sect', 'Lotus Hall', 'Forge Clan', 'Storm Order',
  'Stone Pavilion', 'Eclipse Cult', 'Horizon Temple', 'Fang Lodge'
];
const PROC_FIRST_NAMES = [
  'Rowan', 'Nerissa', 'Ignis', 'Victor', 'Terra', 'Kieran', 'Malakor', 'Aurelia',
  'Kael', 'Lyra', 'Corin', 'Sera', 'Dante', 'Helena', 'Orson', 'Rhea',
  'Jonas', 'Vane', 'Selene', 'Astra', 'Orion', 'Talia', 'Gideon', 'Bram',
  'Linnea', 'Maya', 'Dorian', 'Fiona', 'Nolan', 'Eva', 'Silas', 'Iris'
];
const PROC_LAST_NAMES = [
  'Gale', 'Tide', 'Cole', 'Iron', 'Vance', 'Voss', 'Hale', 'Dawn',
  'Ashford', 'Thorne', 'Mercer', 'Sterling', 'Calder', 'Hawke', 'Winters', 'Cross',
  'Kestrel', 'Flint', 'Pike', 'Reed', 'Moss', 'Pearl', 'Dusk', 'Cinder'
];
const PROC_MOVES: Record<ElementType, string[]> = {
  wood: ['Briar Cleave', 'Emerald Spiral', 'Canopy Crash', 'World-Root Bind'],
  water: ['Riptide Surge', 'Glacial Fang', 'Abyssal Spiral', 'Mist Lance'],
  fire: ['Solar Anvil', 'Phoenix Rend', 'Cinder Rupture', 'Eclipse Flare'],
  earth: ['Tectonic Slam', 'Monolith Drop', 'Faultline Fist', 'Granite Wall'],
  metal: ['Thousandfold Edge', 'Arc Railbolt', 'Silver Halberd', 'Starfall Cut']
};
const PROC_ELEMENTS: ElementType[] = ['wood', 'water', 'fire', 'earth', 'metal'];
const PROC_ROBES: Record<ElementType, string[]> = {
  wood: ['#166534', '#14532d', '#065f46'],
  water: ['#0e7490', '#0c4a6e', '#1d4ed8'],
  fire: ['#9a3412', '#991b1b', '#7f1d1d'],
  earth: ['#78350f', '#713f12', '#5c4033'],
  metal: ['#334155', '#312e81', '#1e293b']
};

export const SPIRIT_SEALS: SpiritSealDef[] = [
  {
    tier: 'basic',
    name: 'Spirit Seal',
    costStones: 25,
    catchMult: 1.0,
    colorClass: 'border-jade-500/45 bg-jade-100/80 text-jade-800',
    description: 'Standard parchment seal for taming weakened monsters.'
  },
  {
    tier: 'jade',
    name: 'Jade Talisman Seal',
    costStones: 90,
    catchMult: 1.65,
    colorClass: 'border-cyan-500/45 bg-cyan-100/80 text-cyan-900',
    description: 'Carved jade ward boosting capture odds by 1.65x.'
  },
  {
    tier: 'imperial',
    name: 'Imperial Soul Seal',
    costStones: 280,
    catchMult: 2.6,
    colorClass: 'border-imperial-500/60 bg-imperial-100/85 text-amber-900',
    description: 'Gilded formation seal yielding 2.6x capture odds on mythic beasts.'
  }
];

export const SPIRIT_SEAL_MAP: Record<SpiritSealTier, SpiritSealDef> = {
  basic: SPIRIT_SEALS[0],
  jade: SPIRIT_SEALS[1],
  imperial: SPIRIT_SEALS[2]
};

function makeAvatar(
  hairStyle: 0 | 1 | 2 | 3,
  hairColor: string,
  robeColor: string,
  robeTrim: string,
  ornament: AvatarSeed['ornament'],
  genderPresentation: AvatarSeed['genderPresentation'],
  expression: AvatarSeed['expression'],
  skinTone = '#f1dcc7'
): AvatarSeed {
  return { hairStyle, hairColor, robeColor, robeTrim, skinTone, ornament, genderPresentation, expression };
}

export const WORLD_REGIONS: WorldRegionDef[] = [
  {
    index: 0,
    id: 'verdant_valley',
    name: 'Verdant Valley',
    biome: 'Bamboo Groves',
    element: 'wood',
    mapX: 48,
    mapY: 162,
    recommendedPower: 160,
    minRealmIndex: 0,
    gymName: 'Emerald Bamboo Sect',
    badgeId: 'badge_verdant',
    badgeName: 'Verdant Badge',
    badgeSummary: '+8% Power, +8% Qi/s, +4% Capture',
    badgePowerPct: 8,
    badgeQiPct: 8,
    badgeCritPct: 0,
    badgeMaxEnergy: 5,
    badgeCapturePct: 4,
    badgeBtBonus: 0,
    badgeDiscipleCap: 0,
    description: 'Sunlit bamboo ravines where wandering initiates test their first blade arts.',
    gymStages: [
      {
        name: 'Toby Reed',
        title: 'Gate Keeper',
        element: 'wood',
        power: 135,
        sigMoveName: 'Leaf Gale Cut',
        quote: 'Hold steady! Our outer courtyard keeps sharp eyes.',
        avatar: makeAvatar(0, '#2a2d27', '#2f6a4d', '#d6e3cc', 'ribbon', 'm', 'calm')
      },
      {
        name: 'Mira Moss',
        title: 'Vine Warden',
        element: 'wood',
        power: 165,
        sigMoveName: 'Briar Snare',
        quote: 'Roots bend before stone until they crack it wide open.',
        avatar: makeAvatar(1, '#1e3528', '#3e7f5a', '#f5d08a', 'pin', 'f', 'serene')
      },
      {
        name: 'Elder Rowan Gale',
        title: 'Bamboo Sect Master',
        element: 'wood',
        power: 210,
        sigMoveName: 'Emerald Canopy Cleave',
        quote: 'Show me a breath steady enough to carry the Verdant Badge!',
        avatar: makeAvatar(2, '#3d453f', '#1c5b40', '#d6a442', 'crown', 'm', 'fierce')
      }
    ]
  },
  {
    index: 1,
    id: 'misty_coast',
    name: 'Misty Coast',
    biome: 'Tidal Cliffs',
    element: 'water',
    mapX: 110,
    mapY: 136,
    recommendedPower: 420,
    minRealmIndex: 2,
    gymName: 'Tidal Lotus Sect',
    badgeId: 'badge_tidecrest',
    badgeName: 'Tidecrest Badge',
    badgeSummary: '+10% Qi/s, +6% Power, +10 Max E',
    badgePowerPct: 6,
    badgeQiPct: 10,
    badgeCritPct: 1,
    badgeMaxEnergy: 10,
    badgeCapturePct: 4,
    badgeBtBonus: 0.01,
    badgeDiscipleCap: 0,
    description: 'Salt-sprayed sea caves echoing with pearl tides and rogue river duelists.',
    gymStages: [
      {
        name: 'Caleb Brine',
        title: 'Pier Sentinel',
        element: 'water',
        power: 350,
        sigMoveName: 'Harpoon Current',
        quote: 'Do not fight the riptide—learn to read it.',
        avatar: makeAvatar(3, '#1e2c3a', '#1e5f7a', '#bae6fd', 'none', 'm', 'calm', '#e2c1a4')
      },
      {
        name: 'Sera Pearl',
        title: 'Mist Singer',
        element: 'water',
        power: 430,
        sigMoveName: 'Lotus Ripples',
        quote: 'One misplaced step on wet slate ends the bout.',
        avatar: makeAvatar(0, '#142636', '#0e7490', '#e0f2fe', 'pin', 'f', 'serene')
      },
      {
        name: 'Master Nerissa Tide',
        title: 'Tidal Sect Leader',
        element: 'water',
        power: 540,
        sigMoveName: 'Abyssal Spiral Surge',
        quote: 'Steel yourself. The ocean rewards calm hearts alone.',
        avatar: makeAvatar(2, '#1f3649', '#0c4a6e', '#7dd3fc', 'halo', 'f', 'calm')
      }
    ]
  },
  {
    index: 2,
    id: 'ember_canyon',
    name: 'Ember Canyon',
    biome: 'Red-Rock Caldera',
    element: 'fire',
    mapX: 166,
    mapY: 160,
    recommendedPower: 1100,
    minRealmIndex: 4,
    gymName: 'Cinder Forge Sect',
    badgeId: 'badge_pyre',
    badgeName: 'Pyre Badge',
    badgeSummary: '+12% Power, +2% Crit, +5% Capture',
    badgePowerPct: 12,
    badgeQiPct: 6,
    badgeCritPct: 2,
    badgeMaxEnergy: 5,
    badgeCapturePct: 5,
    badgeBtBonus: 0,
    badgeDiscipleCap: 0,
    description: 'Sun-scorched basalt gorges prowled by furnace bandits and flame-tailed foxes.',
    gymStages: [
      {
        name: 'Dante Flint',
        title: 'Bellows Acolyte',
        element: 'fire',
        power: 920,
        sigMoveName: 'Cinder Knuckle',
        quote: 'Step into the canyon heat and prove your mettle!',
        avatar: makeAvatar(3, '#431407', '#9a3412', '#fdba74', 'ribbon', 'm', 'fierce', '#dfb694')
      },
      {
        name: 'Tessa Ash',
        title: 'Kiln Captain',
        element: 'fire',
        power: 1140,
        sigMoveName: 'Scorched Fan Sweep',
        quote: 'Weak spirit qi turns to smoke in my furnace.',
        avatar: makeAvatar(1, '#5f1d0d', '#c2410c', '#fde68a', 'pin', 'f', 'fierce')
      },
      {
        name: 'Grandmaster Ignis Cole',
        title: 'Cinder Sect Leader',
        element: 'fire',
        power: 1420,
        sigMoveName: 'Meteor Anvil Crash',
        quote: 'Every champion is tempered by white-hot flames!',
        avatar: makeAvatar(2, '#2d1a14', '#7c2d12', '#f59e0b', 'crown', 'm', 'fierce', '#cfa27e')
      }
    ]
  },
  {
    index: 3,
    id: 'iron_highlands',
    name: 'Iron Highlands',
    biome: 'Ore Peaks',
    element: 'metal',
    mapX: 218,
    mapY: 118,
    recommendedPower: 2800,
    minRealmIndex: 5,
    gymName: 'Gilded Blade Sect',
    badgeId: 'badge_aegis',
    badgeName: 'Aegis Badge',
    badgeSummary: '+14% Power, +1 Disciple Cap, +2% Crit',
    badgePowerPct: 14,
    badgeQiPct: 6,
    badgeCritPct: 2,
    badgeMaxEnergy: 10,
    badgeCapturePct: 4,
    badgeBtBonus: 0.015,
    badgeDiscipleCap: 1,
    description: 'Wind-carved granite ridges ringing with blacksmith hammers and roaming blade-masters.',
    gymStages: [
      {
        name: 'Garrett Steel',
        title: 'Anvil Guard',
        element: 'metal',
        power: 2350,
        sigMoveName: 'Heavy Cleaver Arc',
        quote: 'Nobody crosses the bridge without ringing steel.',
        avatar: makeAvatar(3, '#334155', '#475569', '#e2e8f0', 'none', 'm', 'calm')
      },
      {
        name: 'Helena Pike',
        title: 'Vanguard Officer',
        element: 'metal',
        power: 2900,
        sigMoveName: 'Silver Lance Flurry',
        quote: 'Precision beats raw panic every single turn.',
        avatar: makeAvatar(0, '#1e293b', '#334155', '#cbd5e1', 'ribbon', 'f', 'fierce')
      },
      {
        name: 'Commander Victor Iron',
        title: 'Blade Sect Master',
        element: 'metal',
        power: 3600,
        sigMoveName: 'Thousandfold Edge',
        quote: 'Your edge is keen—let us see if it bends!',
        avatar: makeAvatar(2, '#475569', '#1e293b', '#facc15', 'crown', 'm', 'calm')
      }
    ]
  },
  {
    index: 4,
    id: 'sunken_fen',
    name: 'Sunken Fen',
    biome: 'Amber Marshes',
    element: 'earth',
    mapX: 140,
    mapY: 84,
    recommendedPower: 6800,
    minRealmIndex: 7,
    gymName: 'Quaking Stone Sect',
    badgeId: 'badge_monolith',
    badgeName: 'Monolith Badge',
    badgeSummary: '+14% Qi/s, +10% Power, +2% BT',
    badgePowerPct: 10,
    badgeQiPct: 14,
    badgeCritPct: 1,
    badgeMaxEnergy: 10,
    badgeCapturePct: 6,
    badgeBtBonus: 0.02,
    badgeDiscipleCap: 0,
    description: 'Ancient sunken ruins wrapped in golden moss where stone golems guard lost relics.',
    gymStages: [
      {
        name: 'Orson Clay',
        title: 'Causeway Monk',
        element: 'earth',
        power: 5600,
        sigMoveName: 'Tectonic Palm',
        quote: 'Still as bedrock until the earth answers my call.',
        avatar: makeAvatar(3, '#451a03', '#78350f', '#fde68a', 'none', 'm', 'serene', '#d9b596')
      },
      {
        name: 'Rhea Amber',
        title: 'Pillar Keeper',
        element: 'earth',
        power: 7000,
        sigMoveName: 'Obsidian Wall Crash',
        quote: 'Try shaking a mountain founded a millennium ago.',
        avatar: makeAvatar(1, '#3b2416', '#92400e', '#fcd34d', 'pin', 'f', 'calm')
      },
      {
        name: 'Matriarch Terra Vance',
        title: 'Stone Sect Leader',
        element: 'earth',
        power: 8800,
        sigMoveName: 'Continental Drop',
        quote: 'Earn the Monolith Badge and carry the weight of realms!',
        avatar: makeAvatar(2, '#5c4033', '#713f12', '#f59e0b', 'halo', 'f', 'fierce')
      }
    ]
  },
  {
    index: 5,
    id: 'storm_plateau',
    name: 'Storm Plateau',
    biome: 'Thunder Highlands',
    element: 'metal',
    mapX: 214,
    mapY: 62,
    recommendedPower: 16000,
    minRealmIndex: 8,
    gymName: 'Thundercall Sect',
    badgeId: 'badge_tempest',
    badgeName: 'Tempest Badge',
    badgeSummary: '+16% Power, +3% Crit, +15 Max E',
    badgePowerPct: 16,
    badgeQiPct: 10,
    badgeCritPct: 3,
    badgeMaxEnergy: 15,
    badgeCapturePct: 6,
    badgeBtBonus: 0.015,
    badgeDiscipleCap: 0,
    description: 'High cloud-swept mesas humming with static lightning and sky-roaming drakes.',
    gymStages: [
      {
        name: 'Jonas Spark',
        title: 'Lightning Runner',
        element: 'metal',
        power: 13200,
        sigMoveName: 'Arc Flash Step',
        quote: 'Blink once and the plateau sky claims your breath.',
        avatar: makeAvatar(0, '#312e81', '#3730a3', '#e0e7ff', 'ribbon', 'm', 'fierce')
      },
      {
        name: 'Lyra Volt',
        title: 'Gale Archivist',
        element: 'water',
        power: 16400,
        sigMoveName: 'Squall Convergence',
        quote: 'Thunder and rain strike hardest when paired.',
        avatar: makeAvatar(1, '#1e3a8a', '#1d4ed8', '#bae6fd', 'pin', 'f', 'calm')
      },
      {
        name: 'Stormlord Kieran Voss',
        title: 'Tempest Sect Master',
        element: 'metal',
        power: 20500,
        sigMoveName: 'Heavenly Railbolt',
        quote: 'Only those who outpace thunder deserve this plateau!',
        avatar: makeAvatar(2, '#e2e8f0', '#312e81', '#fbbf24', 'crown', 'm', 'fierce')
      }
    ]
  },
  {
    index: 6,
    id: 'obsidian_wastes',
    name: 'Obsidian Wastes',
    biome: 'Volcanic Glass',
    element: 'fire',
    mapX: 286,
    mapY: 94,
    recommendedPower: 38000,
    minRealmIndex: 10,
    gymName: 'Crimson Eclipse Sect',
    badgeId: 'badge_eclipse',
    badgeName: 'Eclipse Badge',
    badgeSummary: '+20% Power, +15% Qi/s, +1 Disciple Cap',
    badgePowerPct: 20,
    badgeQiPct: 15,
    badgeCritPct: 2,
    badgeMaxEnergy: 15,
    badgeCapturePct: 7,
    badgeBtBonus: 0.02,
    badgeDiscipleCap: 1,
    description: 'Mirror-dark glass plains where exiled rogue legends guard scorched star-metal.',
    gymStages: [
      {
        name: 'Vane Dusk',
        title: 'Eclipse Duelist',
        element: 'fire',
        power: 31500,
        sigMoveName: 'Shattered Sun Cut',
        quote: 'Light dies quick out past the glass frontier.',
        avatar: makeAvatar(3, '#1f161a', '#7f1d1d', '#fca5a5', 'none', 'm', 'fierce')
      },
      {
        name: 'Selene Cinder',
        title: 'Ash Sovereign',
        element: 'fire',
        power: 39000,
        sigMoveName: 'Crimson Veil Burst',
        quote: 'Your aura burns brightly—let me test its limits.',
        avatar: makeAvatar(0, '#111827', '#991b1b', '#fde68a', 'halo', 'f', 'calm')
      },
      {
        name: 'Archon Malakor Hale',
        title: 'Eclipse Sect Master',
        element: 'fire',
        power: 49000,
        sigMoveName: 'Supernova Eclipse',
        quote: 'Rise above ash and twilight to claim the seventh seal!',
        avatar: makeAvatar(2, '#f1f5f9', '#450a0a', '#f59e0b', 'crown', 'm', 'fierce')
      }
    ]
  },
  {
    index: 7,
    id: 'astral_peaks',
    name: 'Astral Peaks',
    biome: 'Starlit Summit',
    element: 'wood',
    mapX: 312,
    mapY: 42,
    recommendedPower: 88000,
    minRealmIndex: 12,
    gymName: 'Celestial Horizon Sect',
    badgeId: 'badge_horizon',
    badgeName: 'Horizon Badge',
    badgeSummary: '+24% Power, +20% Qi/s, +3% Crit, +3% BT',
    badgePowerPct: 24,
    badgeQiPct: 20,
    badgeCritPct: 3,
    badgeMaxEnergy: 20,
    badgeCapturePct: 8,
    badgeBtBonus: 0.03,
    badgeDiscipleCap: 1,
    description: 'Snow-crowned floating spires brushing the star sea before the Grand Dao League.',
    gymStages: [
      {
        name: 'Astra Dawn',
        title: 'Star Gate Keeper',
        element: 'water',
        power: 74000,
        sigMoveName: 'Nebula Veil',
        quote: 'Eight paths converge on this summit of endless skies.',
        avatar: makeAvatar(1, '#ede9fe', '#4c1d95', '#f5d08a', 'halo', 'f', 'serene')
      },
      {
        name: 'Orion Vale',
        title: 'Comet Sword',
        element: 'metal',
        power: 91000,
        sigMoveName: 'Shooting Star Thrust',
        quote: 'Every swing carries the cold gleam of distant stars.',
        avatar: makeAvatar(0, '#cbd5e1', '#1e1b4b', '#fde68a', 'ribbon', 'm', 'calm')
      },
      {
        name: 'Grand Sage Aurelia',
        title: 'Horizon Sect Master',
        element: 'wood',
        power: 112000,
        sigMoveName: 'World-Tree Zenith',
        quote: 'Win here and the Grand Dao League awaits your name!',
        avatar: makeAvatar(2, '#fef3c7', '#14532d', '#f59e0b', 'halo', 'f', 'serene')
      }
    ]
  }
];

export const WORLD_REGION_MAP: Record<string, WorldRegionDef> = Object.fromEntries(
  WORLD_REGIONS.map((r) => [r.id, r])
);

export const DAO_LEAGUE_STAGES: DaoLeagueStageDef[] = [
  {
    stageIndex: 0,
    name: 'Elder Flint Morrow',
    title: 'Elite One • Earth',
    element: 'earth',
    power: 140000,
    sigMoveName: 'World-Shatter Fist',
    quote: 'The League gate weighs as heavy as an unbroken continent.',
    rewardStones: 4200,
    rewardXp: 520,
    avatar: makeAvatar(3, '#78716c', '#713f12', '#fde68a', 'crown', 'm', 'fierce')
  },
  {
    stageIndex: 1,
    name: 'Lady Marina Frost',
    title: 'Elite Two • Water',
    element: 'water',
    power: 175000,
    sigMoveName: 'Glacial Mirror Tide',
    quote: 'Every flaw in your aura shines crisp against my frost.',
    rewardStones: 5500,
    rewardXp: 650,
    avatar: makeAvatar(1, '#e0f2fe', '#0c4a6e', '#7dd3fc', 'halo', 'f', 'serene')
  },
  {
    stageIndex: 2,
    name: 'Marshal Cyrus Blaze',
    title: 'Elite Three • Fire',
    element: 'fire',
    power: 215000,
    sigMoveName: 'Phoenix Coronation',
    quote: 'Burn away doubt or turn to drifting embers!',
    rewardStones: 7200,
    rewardXp: 820,
    avatar: makeAvatar(2, '#fef2f2', '#991b1b', '#fbbf24', 'crown', 'm', 'fierce')
  },
  {
    stageIndex: 3,
    name: 'Arbiter Sylvan Thorne',
    title: 'Elite Four • Wood',
    element: 'wood',
    power: 260000,
    sigMoveName: 'Genesis Sovereign',
    quote: 'Step past me and stand before the immortal throne itself.',
    rewardStones: 9500,
    rewardXp: 1050,
    avatar: makeAvatar(0, '#ecfdf5', '#065f46', '#d6a442', 'halo', 'n', 'calm')
  },
  {
    stageIndex: 4,
    name: 'Champion Cassian Vega',
    title: 'Grand Dao Champion',
    element: 'metal',
    power: 320000,
    sigMoveName: 'Starfall Imperium',
    quote: 'Claim the League Crown and carve your lineage across eternity!',
    rewardStones: 18000,
    rewardXp: 2000,
    avatar: makeAvatar(2, '#f8fafc', '#1e1b4b', '#fbbf24', 'halo', 'm', 'fierce')
  }
];

export const MONSTER_ORIGIN_META: Record<
  MonsterOrigin,
  { label: string; shortLabel: string; pillClass: string }
> = {
  china: {
    label: 'Chinese Myth',
    shortLabel: 'Chinese',
    pillClass: 'border-cinnabar-500/45 bg-cinnabar-100/75 text-cinnabar-700'
  },
  europe: {
    label: 'European Legend',
    shortLabel: 'European',
    pillClass: 'border-indigo-500/45 bg-indigo-100/75 text-indigo-800'
  },
  america: {
    label: 'American Lore',
    shortLabel: 'American',
    pillClass: 'border-amber-600/45 bg-amber-100/80 text-amber-900'
  },
  dnd: {
    label: 'D&D Fantasy',
    shortLabel: 'D&D',
    pillClass: 'border-purple-500/45 bg-purple-100/80 text-purple-800'
  }
};

export const LEGACY_SPECIES_REMAP: Record<string, string> = {
  moss_kit: 'cn_nine_tail',
  dew_crane: 'us_piasa',
  jade_stag: 'cn_qilin',
  reef_serpent: 'us_chessie',
  foam_wolf: 'eu_kelpie',
  pearl_moth: 'cn_ao_run',
  cinder_pup: 'cn_huodou',
  basalt_imp: 'dnd_rust_crawler',
  sun_drake: 'dnd_red_wyrm',
  ore_golem: 'dnd_iron_golem',
  ridge_wolf: 'cn_pixiu',
  aegis_crane: 'eu_griffin',
  amber_snake: 'us_rougarou',
  bog_stag: 'us_sasquatch',
  mire_golem: 'cn_xuanwu',
  volt_moth: 'us_mothman',
  gale_wolf: 'dnd_blink_hound',
  tempest_drake: 'us_thunderbird',
  ash_fox: 'us_coyote',
  pyre_serpent: 'cn_nian',
  eclipse_drake: 'dnd_balor',
  star_moth: 'dnd_mind_weaver',
  celestial_crane: 'eu_white_hart',
  astral_stag: 'cn_qinglong'
};

export const WILD_MONSTERS: WildMonsterDef[] = [
  // Region 1: Verdant Valley (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_nine_tail', regionId: 'verdant_valley', origin: 'china', name: 'Nine-Tail Spirit Kit', element: 'wood', rarity: 'common', archetype: 'fox', accentHex: '#15803d', basePowerPct: 5, baseQiPct: 6, catchRate: 0.58, sigMoveName: 'Foxfire Veil', stageNames: ['Nine-Tail Spirit Kit', 'Jade Fox Mystic', 'Celestial Nine-Tail'], description: 'Clever fox cub from ancient mountain tales whose tails shimmer with green qi.' },
  { id: 'cn_qilin', regionId: 'verdant_valley', origin: 'china', name: 'Jade Qilin Fawn', element: 'wood', rarity: 'rare', archetype: 'stag', accentHex: '#059669', basePowerPct: 9, baseQiPct: 10, catchRate: 0.38, sigMoveName: 'Auspicious Hoof', stageNames: ['Jade Qilin Fawn', 'Omen Qilin', 'Imperial Jade Qilin'], description: 'Gentle hooved omen of Chinese myth that walks without crushing a single blade of grass.' },
  { id: 'eu_wisp_moth', regionId: 'verdant_valley', origin: 'europe', name: 'Fae Wisp-Moth', element: 'wood', rarity: 'common', archetype: 'moth', accentHex: '#16a34a', basePowerPct: 5, baseQiPct: 6, catchRate: 0.56, sigMoveName: 'Glamour Dust', stageNames: ['Fae Wisp-Moth', 'Lantern Sprite', 'Seelie Court Moth'], description: 'Tiny glowing moth linked to old woodland fairy rings across misty glens.' },
  { id: 'eu_leshy_stag', regionId: 'verdant_valley', origin: 'europe', name: 'Celtic Leshy Stag', element: 'wood', rarity: 'rare', archetype: 'stag', accentHex: '#166534', basePowerPct: 9, baseQiPct: 9, catchRate: 0.38, sigMoveName: 'Antler Snare', stageNames: ['Celtic Leshy Stag', 'Briar Warden', 'Elder Forest Sovereign'], description: 'Antlered woodland spirit shifting paths to protect ancient oaks.' },
  { id: 'us_jackalope', regionId: 'verdant_valley', origin: 'america', name: 'Prairie Jackalope', element: 'wood', rarity: 'common', archetype: 'stag', accentHex: '#b45309', basePowerPct: 6, baseQiPct: 5, catchRate: 0.58, sigMoveName: 'Bucking Horn', stageNames: ['Prairie Jackalope', 'Antlered Runner', 'Great Plains Stag'], description: 'Swift antlered hare of frontier folklore that mimics campfire songs.' },
  { id: 'us_piasa', regionId: 'verdant_valley', origin: 'america', name: 'Piasa Cliff-Bird', element: 'wood', rarity: 'rare', archetype: 'crane', accentHex: '#0f766e', basePowerPct: 10, baseQiPct: 8, catchRate: 0.36, sigMoveName: 'Painted Wing Dive', stageNames: ['Piasa Cliff-Bird', 'River Cliff Terror', 'Piasa Sky Monarch'], description: 'Winged legend carved into limestone river bluffs along the Midwest heartland.' },
  { id: 'dnd_owlbear', regionId: 'verdant_valley', origin: 'dnd', name: 'Timber Owlbear', element: 'wood', rarity: 'common', archetype: 'wolf', accentHex: '#92400e', basePowerPct: 7, baseQiPct: 5, catchRate: 0.52, sigMoveName: 'Beak & Claw Rend', stageNames: ['Timber Owlbear', 'Alpha Owlbear', 'Primeval Dire Owlbear'], description: 'Fierce feathered tabletop icon blending a giant bear with a screeching owl.' },
  { id: 'dnd_mimic', regionId: 'verdant_valley', origin: 'dnd', name: 'Treasure Mimic', element: 'earth', rarity: 'mythic', archetype: 'golem', accentHex: '#b45309', basePowerPct: 15, baseQiPct: 14, catchRate: 0.2, sigMoveName: 'Pseudopod Snap', stageNames: ['Chest Mimic', 'Gilded Vault Mimic', 'Elder Hoard Sovereign'], description: 'Shape-shifting dungeon ambusher disguised as an ornate jade chest.' },

  // Region 2: Misty Coast (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_bixi', regionId: 'misty_coast', origin: 'china', name: 'Bixi Dragon-Turtle', element: 'water', rarity: 'common', archetype: 'golem', accentHex: '#0e7490', basePowerPct: 7, baseQiPct: 7, catchRate: 0.52, sigMoveName: 'Stele Shell Slam', stageNames: ['Bixi Dragon-Turtle', 'Tide Bearer', 'Mountain-Shell Bixi'], description: 'Steadfast dragon-headed turtle famed in legend for carrying towering stone tablets.' },
  { id: 'cn_ao_run', regionId: 'misty_coast', origin: 'china', name: 'Eastern Sea Dragon', element: 'water', rarity: 'mythic', archetype: 'serpent', accentHex: '#0284c7', basePowerPct: 17, baseQiPct: 17, catchRate: 0.18, sigMoveName: 'Dragon Palace Surge', stageNames: ['Pearl Sea-Wyrm', 'Eastern Sea Dragon', 'Ao Sovereign of Tides'], description: 'Pearl-crowned ocean ruler presiding over sunken crystal palaces.' },
  { id: 'eu_kelpie', regionId: 'misty_coast', origin: 'europe', name: 'Scottish Kelpie', element: 'water', rarity: 'common', archetype: 'wolf', accentHex: '#0369a1', basePowerPct: 7, baseQiPct: 7, catchRate: 0.52, sigMoveName: 'Loch Undertow', stageNames: ['Scottish Kelpie', 'Foam Stallion', 'Abyssal Loch Steed'], description: 'Shape-changing water steed rising from foggy highland lochs.' },
  { id: 'eu_kraken', regionId: 'misty_coast', origin: 'europe', name: 'Nordic Kraken Spawn', element: 'water', rarity: 'mythic', archetype: 'serpent', accentHex: '#1d4ed8', basePowerPct: 18, baseQiPct: 16, catchRate: 0.17, sigMoveName: 'Maelstrom Coil', stageNames: ['Nordic Kraken Spawn', 'Trench Kraken', 'Leviathan Kraken'], description: 'Colossal Norse sea-monster swirling whirlpools beneath dark waves.' },
  { id: 'us_chessie', regionId: 'misty_coast', origin: 'america', name: 'Bay Chessie', element: 'water', rarity: 'common', archetype: 'serpent', accentHex: '#0891b2', basePowerPct: 6, baseQiPct: 7, catchRate: 0.54, sigMoveName: 'Bay Wake Whip', stageNames: ['Bay Chessie', 'Channel Serpent', 'Chesapeake Elder'], description: 'Elusive looping sea-serpent sighted weaving through Chesapeake morning fog.' },
  { id: 'us_champ', regionId: 'misty_coast', origin: 'america', name: 'Lake Champ Serpent', element: 'water', rarity: 'rare', archetype: 'serpent', accentHex: '#0e7490', basePowerPct: 11, baseQiPct: 10, catchRate: 0.35, sigMoveName: 'Deep Echo Pulse', stageNames: ['Lake Champ Serpent', 'Champlain Wyrm', 'Ancient Lake Sovereign'], description: 'Famed horned lake monster patrolling cold northern depths.' },
  { id: 'dnd_ooze', regionId: 'misty_coast', origin: 'dnd', name: 'Gelatinous Ooze', element: 'water', rarity: 'common', archetype: 'golem', accentHex: '#06b6d4', basePowerPct: 7, baseQiPct: 6, catchRate: 0.55, sigMoveName: 'Acidic Engulf', stageNames: ['Gelatinous Ooze', 'Crystal Cube', 'Elder Primordial Cube'], description: 'Translucent dungeon cube quietly digesting lost swords and silver coins.' },
  { id: 'dnd_aboleth', regionId: 'misty_coast', origin: 'dnd', name: 'Tidal Aboleth', element: 'water', rarity: 'rare', archetype: 'serpent', accentHex: '#155e75', basePowerPct: 12, baseQiPct: 12, catchRate: 0.32, sigMoveName: 'Psionic Lash', stageNames: ['Tidal Aboleth', 'Elder Mind-Lurker', 'Sunken Aboleth Lord'], description: 'Ancient three-eyed aquatic aberration harboring forgotten pre-realm memories.' },

  // Region 3: Ember Canyon (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_huodou', regionId: 'ember_canyon', origin: 'china', name: 'Huodou Fire-Hound', element: 'fire', rarity: 'common', archetype: 'wolf', accentHex: '#c2410c', basePowerPct: 8, baseQiPct: 7, catchRate: 0.5, sigMoveName: 'Ember Snarl', stageNames: ['Huodou Fire-Hound', 'Cinder Wolf', 'Wildfire Huodou'], description: 'Black-furred mythical dog that spits sparks wherever it trots across dry brush.' },
  { id: 'cn_zhuque', regionId: 'ember_canyon', origin: 'china', name: 'Vermilion Bird Chick', element: 'fire', rarity: 'mythic', archetype: 'crane', accentHex: '#dc2626', basePowerPct: 20, baseQiPct: 18, catchRate: 0.16, sigMoveName: 'Southern Flame Wing', stageNames: ['Vermilion Bird Chick', 'Crimson Phoenix', 'Zhuque Sovereign'], description: 'Sacred southern phoenix guardian clad in dazzling five-color fire.' },
  { id: 'eu_salamander', regionId: 'ember_canyon', origin: 'europe', name: 'Ember Salamander', element: 'fire', rarity: 'common', archetype: 'serpent', accentHex: '#ea580c', basePowerPct: 8, baseQiPct: 7, catchRate: 0.5, sigMoveName: 'Hearth Coil', stageNames: ['Ember Salamander', 'Furnace Lizard', 'Alchemical Pyro-Drake'], description: 'Legendary elemental reptile born directly inside white-hot forge coals.' },
  { id: 'eu_chimera', regionId: 'ember_canyon', origin: 'europe', name: 'Greek Chimera', element: 'fire', rarity: 'rare', archetype: 'drake', accentHex: '#b91c1c', basePowerPct: 13, baseQiPct: 11, catchRate: 0.32, sigMoveName: 'Triple Maw Blaze', stageNames: ['Young Chimera', 'Greek Chimera', 'Lycia Dread Chimera'], description: 'Lion, goat, and serpent united into one roaring fire-breathing legend.' },
  { id: 'us_chupacabra', regionId: 'ember_canyon', origin: 'america', name: 'Mesa Chupacabra', element: 'fire', rarity: 'common', archetype: 'wolf', accentHex: '#9a3412', basePowerPct: 8, baseQiPct: 7, catchRate: 0.5, sigMoveName: 'Spined Pounce', stageNames: ['Mesa Chupacabra', 'Dusk Stalker', 'Crimson Spine Alpha'], description: 'Spined nocturnal prowler stalking canyon ranches under glowing red moons.' },
  { id: 'us_snallygaster', regionId: 'ember_canyon', origin: 'america', name: 'Ridge Snallygaster', element: 'fire', rarity: 'rare', archetype: 'drake', accentHex: '#c2410c', basePowerPct: 12, baseQiPct: 11, catchRate: 0.34, sigMoveName: 'Metallic Screech', stageNames: ['Ridge Snallygaster', 'Appalachian Wyvern', 'Iron-Beak Terror'], description: 'Half-bird, half-reptile sky hunter from dusty eastern mountain tales.' },
  { id: 'dnd_rust_crawler', regionId: 'ember_canyon', origin: 'dnd', name: 'Rust Crawler', element: 'metal', rarity: 'common', archetype: 'moth', accentHex: '#b45309', basePowerPct: 8, baseQiPct: 8, catchRate: 0.5, sigMoveName: 'Antenna Corrode', stageNames: ['Rust Crawler', 'Feeler Scavenger', 'Carapace Devourer'], description: 'Subterranean armored insect feared by knights for instantly melting iron plate.' },
  { id: 'dnd_red_wyrm', regionId: 'ember_canyon', origin: 'dnd', name: 'Crimson Red Wyrmling', element: 'fire', rarity: 'mythic', archetype: 'drake', accentHex: '#991b1b', basePowerPct: 21, baseQiPct: 17, catchRate: 0.15, sigMoveName: 'Volcanic Cone', stageNames: ['Crimson Red Wyrmling', 'Adult Red Dragon', 'Ancient Wyrm Monarch'], description: 'Proud winged terror hoarding gold mountains inside smoldering caldera caverns.' },

  // Region 4: Iron Highlands (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_pixiu', regionId: 'iron_highlands', origin: 'china', name: 'Gilded Pixiu', element: 'metal', rarity: 'rare', archetype: 'wolf', accentHex: '#ca8a04', basePowerPct: 15, baseQiPct: 13, catchRate: 0.32, sigMoveName: 'Golden Maw', stageNames: ['Gilded Pixiu', 'Treasure Guardian', 'Imperial Fortune Pixiu'], description: 'Winged fortune lion said to swallow wealth and spirit ores without losing a grain.' },
  { id: 'cn_baihu', regionId: 'iron_highlands', origin: 'china', name: 'White Tiger Baihu', element: 'metal', rarity: 'mythic', archetype: 'wolf', accentHex: '#475569', basePowerPct: 23, baseQiPct: 20, catchRate: 0.15, sigMoveName: 'Autumn Fang Cleave', stageNames: ['Silver Cub', 'White Tiger Baihu', 'West Sovereign Baihu'], description: 'Mythic western guardian embodying tempered steel and sharp autumn winds.' },
  { id: 'eu_griffin', regionId: 'iron_highlands', origin: 'europe', name: 'Alpine Griffin', element: 'metal', rarity: 'common', archetype: 'crane', accentHex: '#64748b', basePowerPct: 11, baseQiPct: 9, catchRate: 0.46, sigMoveName: 'Talon Dive', stageNames: ['Alpine Griffin', 'Crag Griffin', 'Royal Sun Griffin'], description: 'Eagle-headed lion nesting high above gleaming highland gold veins.' },
  { id: 'eu_manticore', regionId: 'iron_highlands', origin: 'europe', name: 'Iron-Mane Manticore', element: 'metal', rarity: 'rare', archetype: 'drake', accentHex: '#334155', basePowerPct: 15, baseQiPct: 12, catchRate: 0.3, sigMoveName: 'Tail Spike Volley', stageNames: ['Iron-Mane Manticore', 'Scorpion Mane', 'Dread Manticore Lord'], description: 'Winged lion launching iron-tipped tail spikes from jagged ridge perches.' },
  { id: 'us_hodag', regionId: 'iron_highlands', origin: 'america', name: 'Northwoods Hodag', element: 'metal', rarity: 'common', archetype: 'golem', accentHex: '#52525b', basePowerPct: 11, baseQiPct: 8, catchRate: 0.48, sigMoveName: 'Spine Ram', stageNames: ['Northwoods Hodag', 'Iron-Back Hodag', 'Rhinelander Alpha'], description: 'Spiked lumberjack folklore beast stomping between frost-bitten iron pines.' },
  { id: 'us_jersey_devil', regionId: 'iron_highlands', origin: 'america', name: 'Pine Jersey Devil', element: 'fire', rarity: 'rare', archetype: 'drake', accentHex: '#7f1d1d', basePowerPct: 14, baseQiPct: 13, catchRate: 0.31, sigMoveName: 'Barrens Shriek', stageNames: ['Pine Jersey Devil', 'Leathern Fiend', 'Pine Barrens Sovereign'], description: 'Hooved bat-winged cryptid howling above misty cedar swamps and ridges.' },
  { id: 'dnd_iron_golem', regionId: 'iron_highlands', origin: 'dnd', name: 'Highland Iron Golem', element: 'metal', rarity: 'common', archetype: 'golem', accentHex: '#475569', basePowerPct: 12, baseQiPct: 8, catchRate: 0.46, sigMoveName: 'Forge Hammer Slam', stageNames: ['Highland Iron Golem', 'Rune-Plate Golem', 'Adamantine Colossus'], description: 'Arcane forged sentinel shrugging off blades inside ancient dwarven halls.' },
  { id: 'dnd_phase_panther', regionId: 'iron_highlands', origin: 'dnd', name: 'Phase Panther', element: 'metal', rarity: 'mythic', archetype: 'fox', accentHex: '#312e81', basePowerPct: 22, baseQiPct: 19, catchRate: 0.15, sigMoveName: 'Mirage Tentacle', stageNames: ['Dusk Kit', 'Phase Panther', 'Displacer Alpha'], description: 'Six-legged shadow feline flickering inches away from every incoming strike.' },

  // Region 5: Sunken Fen (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_taotie', regionId: 'sunken_fen', origin: 'china', name: 'Bronze Taotie', element: 'earth', rarity: 'rare', archetype: 'wolf', accentHex: '#92400e', basePowerPct: 17, baseQiPct: 16, catchRate: 0.28, sigMoveName: 'Ravenous Maw', stageNames: ['Bronze Taotie', 'Vessel Devourer', 'Ancestral Taotie'], description: 'Masked bronze beast of old legend driven by endless hunger for spirit ore.' },
  { id: 'cn_xuanwu', regionId: 'sunken_fen', origin: 'china', name: 'Black Tortoise Xuanwu', element: 'earth', rarity: 'mythic', archetype: 'golem', accentHex: '#44403c', basePowerPct: 24, baseQiPct: 22, catchRate: 0.14, sigMoveName: 'North Bastion Shell', stageNames: ['Shell Hatchling', 'Black Tortoise Xuanwu', 'Sovereign Xuanwu'], description: 'Armored turtle intertwined with a watchful serpent guarding the northern horizon.' },
  { id: 'eu_cockatrice', regionId: 'sunken_fen', origin: 'europe', name: 'Mire Cockatrice', element: 'earth', rarity: 'common', archetype: 'crane', accentHex: '#a16207', basePowerPct: 12, baseQiPct: 11, catchRate: 0.45, sigMoveName: 'Petrify Peck', stageNames: ['Mire Cockatrice', 'Stonewing Terror', 'Basilisk Rooster'], description: 'Wyvern-tailed fowl whose startled peck turns careless boots to brittle stone.' },
  { id: 'eu_hydra', regionId: 'sunken_fen', origin: 'europe', name: 'Lernaean Hydra', element: 'water', rarity: 'mythic', archetype: 'serpent', accentHex: '#0f766e', basePowerPct: 24, baseQiPct: 21, catchRate: 0.14, sigMoveName: 'Nine-Head Snap', stageNames: ['Marsh Hydra', 'Lernaean Hydra', 'Immortal Swamp Hydra'], description: 'Multi-headed serpent from Greek legend sprouting twin fangs whenever wounded.' },
  { id: 'us_rougarou', regionId: 'sunken_fen', origin: 'america', name: 'Bayou Rougarou', element: 'earth', rarity: 'common', archetype: 'wolf', accentHex: '#78350f', basePowerPct: 12, baseQiPct: 11, catchRate: 0.45, sigMoveName: 'Cypress Howl', stageNames: ['Bayou Rougarou', 'Mire Werewolf', 'Cajun Marsh Alpha'], description: 'Wolf-headed bayou prowler pacing mossy levees under pale lantern light.' },
  { id: 'us_sasquatch', regionId: 'sunken_fen', origin: 'america', name: 'Pacific Sasquatch', element: 'earth', rarity: 'rare', archetype: 'golem', accentHex: '#6b4f3a', basePowerPct: 17, baseQiPct: 16, catchRate: 0.3, sigMoveName: 'Boulder Heave', stageNames: ['Mist Walker', 'Pacific Sasquatch', 'Redwood Giant Elder'], description: 'Towering forest legend leaving giant footprints along fern-covered ridges.' },
  { id: 'dnd_bulette', regionId: 'sunken_fen', origin: 'dnd', name: 'Armored Bulette', element: 'earth', rarity: 'common', archetype: 'golem', accentHex: '#713f12', basePowerPct: 13, baseQiPct: 10, catchRate: 0.44, sigMoveName: 'Land-Shark Leap', stageNames: ['Pebble Bulette', 'Armored Bulette', 'Quake Land-Shark'], description: 'Subterranean shark-jawed titan bursting straight up through muddy fen floors.' },
  { id: 'dnd_shambling_mound', regionId: 'sunken_fen', origin: 'dnd', name: 'Shambling Mound', element: 'wood', rarity: 'rare', archetype: 'golem', accentHex: '#15803d', basePowerPct: 16, baseQiPct: 17, catchRate: 0.3, sigMoveName: 'Root Engulf', stageNames: ['Vine Mound', 'Shambling Mound', 'Elder Bog Behemoth'], description: 'Electric-fed pile of tangled roots lumbering silently out of lightning bogs.' },

  // Region 6: Storm Plateau (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_feilian', regionId: 'storm_plateau', origin: 'china', name: 'Fei-Lian Wind Spirit', element: 'wood', rarity: 'common', archetype: 'crane', accentHex: '#047857', basePowerPct: 14, baseQiPct: 14, catchRate: 0.44, sigMoveName: 'Squall Fan', stageNames: ['Fei-Lian Wind Spirit', 'Gale Herald', 'Lord of Eight Winds'], description: 'Swift antlered wind-bearer whipping cyclones across towering cloud plateaus.' },
  { id: 'cn_kui', regionId: 'storm_plateau', origin: 'china', name: 'Kui Thunder-Ox', element: 'metal', rarity: 'rare', archetype: 'stag', accentHex: '#4338ca', basePowerPct: 19, baseQiPct: 18, catchRate: 0.28, sigMoveName: 'Drum-Roar Bolt', stageNames: ['Kui Thunder-Ox', 'Cloud Drum Ox', 'Tempest Sovereign Kui'], description: 'One-legged mythic storm ox whose bellow crashes louder than heaven drums.' },
  { id: 'eu_sleipnir', regionId: 'storm_plateau', origin: 'europe', name: 'Eight-Leg Sleipnir', element: 'metal', rarity: 'rare', archetype: 'stag', accentHex: '#334155', basePowerPct: 19, baseQiPct: 18, catchRate: 0.27, sigMoveName: 'Bifrost Gallop', stageNames: ['Sky Colt', 'Eight-Leg Sleipnir', 'Runic War Sleipnir'], description: 'Swift eight-legged Nordic steed racing smoothly across rainbow storm clouds.' },
  { id: 'eu_zmey', regionId: 'storm_plateau', origin: 'europe', name: 'Slavic Storm Zmey', element: 'metal', rarity: 'mythic', archetype: 'drake', accentHex: '#3730a3', basePowerPct: 27, baseQiPct: 25, catchRate: 0.13, sigMoveName: 'Thunder-Cloud Coil', stageNames: ['Young Zmey', 'Slavic Storm Zmey', 'High Sky Zmey King'], description: 'Three-headed Slavic sky dragon commanding hailstorms across mountain borders.' },
  { id: 'us_mothman', regionId: 'storm_plateau', origin: 'america', name: 'Omen Mothman', element: 'metal', rarity: 'common', archetype: 'moth', accentHex: '#312e81', basePowerPct: 14, baseQiPct: 14, catchRate: 0.43, sigMoveName: 'Crimson Glare', stageNames: ['Omen Mothman', 'Bridge Watcher', 'Harbinger Mothman'], description: 'Red-eyed winged figure perched atop swaying iron bridges before heavy storms.' },
  { id: 'us_thunderbird', regionId: 'storm_plateau', origin: 'america', name: 'Plains Thunderbird', element: 'metal', rarity: 'mythic', archetype: 'crane', accentHex: '#1d4ed8', basePowerPct: 28, baseQiPct: 25, catchRate: 0.12, sigMoveName: 'Sky-Drum Bolt', stageNames: ['Storm Fledgling', 'Plains Thunderbird', 'Great Sky Thunderbird'], description: 'Majestic storm eagle shooting lightning bolts straight from blinking eyes.' },
  { id: 'dnd_blink_hound', regionId: 'storm_plateau', origin: 'dnd', name: 'Warp Blink-Hound', element: 'metal', rarity: 'common', archetype: 'wolf', accentHex: '#2563eb', basePowerPct: 14, baseQiPct: 13, catchRate: 0.42, sigMoveName: 'Phase Bite', stageNames: ['Blink Pup', 'Warp Blink-Hound', 'Astral Pack Hound'], description: 'Loyal dimensional canine flickering cleanly behind foes mid-stride.' },
  { id: 'dnd_storm_wyvern', regionId: 'storm_plateau', origin: 'dnd', name: 'Blue Storm-Wyvern', element: 'metal', rarity: 'rare', archetype: 'drake', accentHex: '#1e40af', basePowerPct: 20, baseQiPct: 18, catchRate: 0.27, sigMoveName: 'Lightning Breath', stageNames: ['Spark Wyvern', 'Blue Storm-Wyvern', 'Apex Blue Dragon'], description: 'Horned blue sky-tyrant crackling with static arc lightning over high mesas.' },

  // Region 7: Obsidian Wastes (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_nian', regionId: 'obsidian_wastes', origin: 'china', name: 'Horned Nian Beast', element: 'fire', rarity: 'common', archetype: 'wolf', accentHex: '#991b1b', basePowerPct: 16, baseQiPct: 15, catchRate: 0.42, sigMoveName: 'New-Year Roar', stageNames: ['Horned Nian Beast', 'Crimson Nian', 'Calamity Nian Lord'], description: 'Fierce horned creature from lunar folklore scared only by booming thunder cracks.' },
  { id: 'cn_qiongqi', regionId: 'obsidian_wastes', origin: 'china', name: 'Winged Qiongqi', element: 'fire', rarity: 'rare', archetype: 'drake', accentHex: '#b91c1c', basePowerPct: 23, baseQiPct: 21, catchRate: 0.26, sigMoveName: 'Dusk Wing Rend', stageNames: ['Winged Qiongqi', 'Storm-Mane Qiongqi', 'Ruin Sovereign Qiongqi'], description: 'Winged tiger-fiend counted among the Four Perils of classic myth.' },
  { id: 'eu_firebird', regionId: 'obsidian_wastes', origin: 'europe', name: 'Slavic Firebird', element: 'fire', rarity: 'common', archetype: 'crane', accentHex: '#ea580c', basePowerPct: 17, baseQiPct: 16, catchRate: 0.4, sigMoveName: 'Radiant Plume', stageNames: ['Slavic Firebird', 'Gilded Emberbird', 'Tsar Firebird'], description: 'Blazing plumage bird whose single glowing feather lights up an entire castle.' },
  { id: 'eu_cerberus', regionId: 'obsidian_wastes', origin: 'europe', name: 'Three-Head Cerberus', element: 'fire', rarity: 'rare', archetype: 'wolf', accentHex: '#7f1d1d', basePowerPct: 24, baseQiPct: 20, catchRate: 0.25, sigMoveName: 'Gatekeeper Fang', stageNames: ['Hound of Ash', 'Three-Head Cerberus', 'Infernal Gatekeeper'], description: 'Relentless three-headed hound standing sentinel over sunken volcanic gates.' },
  { id: 'us_coyote', regionId: 'obsidian_wastes', origin: 'america', name: 'Skinwalker Coyote', element: 'fire', rarity: 'common', archetype: 'fox', accentHex: '#9a3412', basePowerPct: 16, baseQiPct: 16, catchRate: 0.42, sigMoveName: 'Mirage Snap', stageNames: ['Skinwalker Coyote', 'Ash Trickster', 'Mesa Spirit Trickster'], description: 'Cunning desert shape-shifter weaving dust devils across red-glass flats.' },
  { id: 'us_wendigo', regionId: 'obsidian_wastes', origin: 'america', name: 'Algonquian Wendigo', element: 'water', rarity: 'mythic', archetype: 'stag', accentHex: '#334155', basePowerPct: 31, baseQiPct: 27, catchRate: 0.12, sigMoveName: 'Rime Hunger', stageNames: ['Frost Stalker', 'Algonquian Wendigo', 'Winter Famine Lord'], description: 'Gaunt antlered frost spirit carrying endless bitter chill into fiery wastes.' },
  { id: 'dnd_balor', regionId: 'obsidian_wastes', origin: 'dnd', name: 'Obsidian Pit-Balor', element: 'fire', rarity: 'rare', archetype: 'drake', accentHex: '#7f1d1d', basePowerPct: 24, baseQiPct: 21, catchRate: 0.24, sigMoveName: 'Flame Lash', stageNames: ['Cinder Fiend', 'Obsidian Pit-Balor', 'Abyssal Balor Lord'], description: 'Wreathed-in-fire demon swinging a blazing whip across shattered obsidian plains.' },
  { id: 'dnd_gaze_tyrant', regionId: 'obsidian_wastes', origin: 'dnd', name: 'Many-Eyed Gaze Tyrant', element: 'fire', rarity: 'mythic', archetype: 'moth', accentHex: '#6b21a8', basePowerPct: 32, baseQiPct: 28, catchRate: 0.11, sigMoveName: 'Ten-Beam Ray', stageNames: ['Eye-Orb Hatchling', 'Many-Eyed Gaze Tyrant', 'Supreme Eye Tyrant'], description: 'Floating aberrant orb bristling with arcane eyestalks and unmatched paranoia.' },

  // Region 8: Astral Peaks (2 Chinese, 2 European, 2 American, 2 D&D)
  { id: 'cn_baize', regionId: 'astral_peaks', origin: 'china', name: 'Omniscient Bai Ze', element: 'wood', rarity: 'rare', archetype: 'stag', accentHex: '#047857', basePowerPct: 26, baseQiPct: 26, catchRate: 0.24, sigMoveName: 'True Name Decree', stageNames: ['Omniscient Bai Ze', 'Sage-Horn Bai Ze', 'Heavenly Scribe Bai Ze'], description: 'Snow-white horned sage said to know the name of every monster under heaven.' },
  { id: 'cn_qinglong', regionId: 'astral_peaks', origin: 'china', name: 'Azure Dragon Qinglong', element: 'wood', rarity: 'mythic', archetype: 'drake', accentHex: '#059669', basePowerPct: 36, baseQiPct: 35, catchRate: 0.11, sigMoveName: 'East Star Ascension', stageNames: ['Azure Dragon Qinglong', 'Celestial Lung', 'Emperor Qinglong'], description: 'Supreme spring dragon weaving through galaxies along the eastern sky.' },
  { id: 'eu_white_hart', regionId: 'astral_peaks', origin: 'europe', name: 'Celtic White-Hart', element: 'wood', rarity: 'common', archetype: 'stag', accentHex: '#4f46e5', basePowerPct: 20, baseQiPct: 21, catchRate: 0.38, sigMoveName: 'Moonlight Bound', stageNames: ['Celtic White-Hart', 'Starlit Stag', 'Arthurian Quest Hart'], description: 'Radiant uncatchable stag leading noble knights toward hidden star realms.' },
  { id: 'eu_nidhogg', regionId: 'astral_peaks', origin: 'europe', name: 'Cosmic Nidhogg', element: 'earth', rarity: 'mythic', archetype: 'serpent', accentHex: '#5b21b6', basePowerPct: 35, baseQiPct: 33, catchRate: 0.11, sigMoveName: 'World-Root Gnaw', stageNames: ['Root Wyrm', 'Cosmic Nidhogg', 'Yggdrasil Ender'], description: 'Legendary Norse dragon coiled beneath the starlit roots of the World Tree.' },
  { id: 'us_uktena', regionId: 'astral_peaks', origin: 'america', name: 'Horned Uktena', element: 'water', rarity: 'rare', archetype: 'serpent', accentHex: '#0e7490', basePowerPct: 27, baseQiPct: 26, catchRate: 0.23, sigMoveName: 'Ulunsuti Flash', stageNames: ['Horned Uktena', 'Crystal-Brow Serpent', 'Sovereign Uktena'], description: 'Diamond-crowned giant serpent of Cherokee lore radiating blinding starlight.' },
  { id: 'us_quetzalcoatl', regionId: 'astral_peaks', origin: 'america', name: 'Plumed Quetzalcoatl', element: 'wood', rarity: 'mythic', archetype: 'serpent', accentHex: '#15803d', basePowerPct: 36, baseQiPct: 34, catchRate: 0.11, sigMoveName: 'Dawn Wind Coil', stageNames: ['Emerald Plume', 'Plumed Quetzalcoatl', 'Morning Star Sovereign'], description: 'Iridescent feathered serpent soaring between sunlit clouds and morning stars.' },
  { id: 'dnd_mind_weaver', regionId: 'astral_peaks', origin: 'dnd', name: 'Astral Mind-Weaver', element: 'water', rarity: 'rare', archetype: 'moth', accentHex: '#6d28d9', basePowerPct: 27, baseQiPct: 28, catchRate: 0.23, sigMoveName: 'Mind Blast', stageNames: ['Psi Larva', 'Astral Mind-Weaver', 'Elder Brain Seraph'], description: 'Floating psychic sovereign drifting gracefully along astral silver streams.' },
  { id: 'dnd_tarrasque', regionId: 'astral_peaks', origin: 'dnd', name: 'Dread Tarrasque', element: 'earth', rarity: 'mythic', archetype: 'golem', accentHex: '#7c2d12', basePowerPct: 38, baseQiPct: 34, catchRate: 0.1, sigMoveName: 'Cataclysm Stampede', stageNames: ['Young Tarrasque', 'Dread Tarrasque', 'Worldbreaker Tarrasque'], description: 'Unstoppable armored apex legend whose awakening shakes entire campaigns.' }
];

export const WILD_MONSTER_MAP: Record<string, WildMonsterDef> = Object.fromEntries(
  WILD_MONSTERS.map((m) => [m.id, m])
);

export const NATURAL_TREASURES: NaturalTreasureDef[] = [
  // Verdant Valley
  { id: 't_morning_lotus', regionId: 'verdant_valley', name: 'Morning Dew Lotus', rarity: 'common', element: 'wood', absorbPower: 18, absorbQiPct: 0.22, absorbEssence: 1, absorbLifespan: 2, harvestStones: 55, harvestHerbs: 4, description: 'Translucent petal bud glistening with first-light valley qi.' },
  { id: 't_emerald_ginseng', regionId: 'verdant_valley', name: 'Emerald Century Ginseng', rarity: 'rare', element: 'wood', absorbPower: 42, absorbQiPct: 0.4, absorbEssence: 2, absorbLifespan: 5, harvestStones: 115, harvestHerbs: 7, description: 'Sweet root humming with pure woodland vitality.' },
  { id: 't_heartwood_amber', regionId: 'verdant_valley', name: 'Heartwood Spirit Amber', rarity: 'legendary', element: 'wood', absorbPower: 95, absorbQiPct: 0.72, absorbEssence: 4, absorbLifespan: 12, harvestStones: 260, harvestHerbs: 12, description: 'Golden sap crystallized at the core of an ancient guardian tree.' },

  // Misty Coast
  { id: 't_tide_pearl', regionId: 'misty_coast', name: 'Luminous Tide Pearl', rarity: 'common', element: 'water', absorbPower: 34, absorbQiPct: 0.24, absorbEssence: 1, absorbLifespan: 3, harvestStones: 95, harvestHerbs: 5, description: 'Polished sea pearl pulsing gently with the lunar tide.' },
  { id: 't_frost_coral', regionId: 'misty_coast', name: 'Azure Frost Coral', rarity: 'rare', element: 'water', absorbPower: 78, absorbQiPct: 0.42, absorbEssence: 3, absorbLifespan: 6, harvestStones: 190, harvestHerbs: 8, description: 'Icy branching reef piece cooling volatile meridians.' },
  { id: 't_leviathan_tear', regionId: 'misty_coast', name: 'Leviathan Tear Crystal', rarity: 'legendary', element: 'water', absorbPower: 180, absorbQiPct: 0.75, absorbEssence: 5, absorbLifespan: 14, harvestStones: 420, harvestHerbs: 14, description: 'Deep-sea gem steeped in centuries of ocean essence.' },

  // Ember Canyon
  { id: 't_fire_petal', regionId: 'ember_canyon', name: 'Sunburst Fire Petal', rarity: 'common', element: 'fire', absorbPower: 65, absorbQiPct: 0.24, absorbEssence: 2, absorbLifespan: 3, harvestStones: 165, harvestHerbs: 6, description: 'Warm scarlet bloom growing directly along basalt steam cracks.' },
  { id: 't_phoenix_cinder', regionId: 'ember_canyon', name: 'Phoenix Cinder Core', rarity: 'rare', element: 'fire', absorbPower: 145, absorbQiPct: 0.44, absorbEssence: 4, absorbLifespan: 7, harvestStones: 340, harvestHerbs: 10, description: 'Ever-burning ember heart prized by furnace alchemists.' },
  { id: 't_solar_geode', regionId: 'ember_canyon', name: 'Canyon Solar Geode', rarity: 'legendary', element: 'fire', absorbPower: 320, absorbQiPct: 0.78, absorbEssence: 6, absorbLifespan: 16, harvestStones: 720, harvestHerbs: 16, description: 'Hollowed stone bursting with condensed noon-sun radiance.' },

  // Iron Highlands
  { id: 't_silver_vein', regionId: 'iron_highlands', name: 'Spirit Silver Nugget', rarity: 'common', element: 'metal', absorbPower: 120, absorbQiPct: 0.25, absorbEssence: 2, absorbLifespan: 4, harvestStones: 280, harvestHerbs: 7, description: 'Conductive ore perfect for tempering meridians and blades.' },
  { id: 't_meteor_iron', regionId: 'iron_highlands', name: 'Sky-Forged Star Iron', rarity: 'rare', element: 'metal', absorbPower: 265, absorbQiPct: 0.45, absorbEssence: 5, absorbLifespan: 8, harvestStones: 560, harvestHerbs: 11, description: 'Cool dense ingot chipped from an ancient fallen comet.' },
  { id: 't_aegis_prism', regionId: 'iron_highlands', name: 'Highland Aegis Prism', rarity: 'legendary', element: 'metal', absorbPower: 580, absorbQiPct: 0.8, absorbEssence: 8, absorbLifespan: 18, harvestStones: 1150, harvestHerbs: 18, description: 'Mirrored crystal humming with indestructible sword intent.' },

  // Sunken Fen
  { id: 't_amber_moss', regionId: 'sunken_fen', name: 'Golden Mire Moss', rarity: 'common', element: 'earth', absorbPower: 220, absorbQiPct: 0.26, absorbEssence: 3, absorbLifespan: 5, harvestStones: 480, harvestHerbs: 9, description: 'Velvety swamp herb rich in stabilizing earth aura.' },
  { id: 't_fossil_jade', regionId: 'sunken_fen', name: 'Fossilized Titan Jade', rarity: 'rare', element: 'earth', absorbPower: 480, absorbQiPct: 0.46, absorbEssence: 6, absorbLifespan: 10, harvestStones: 940, harvestHerbs: 13, description: 'Dense green-brown slab carrying ancient mountain echoes.' },
  { id: 't_gaia_seed', regionId: 'sunken_fen', name: 'Primordial Gaia Seed', rarity: 'legendary', element: 'earth', absorbPower: 1050, absorbQiPct: 0.82, absorbEssence: 10, absorbLifespan: 22, harvestStones: 1950, harvestHerbs: 20, description: 'Unbroken stone seed waiting for a sovereign aura to sprout.' },

  // Storm Plateau
  { id: 't_static_quartz', regionId: 'storm_plateau', name: 'Fulminite Storm Quartz', rarity: 'common', element: 'metal', absorbPower: 420, absorbQiPct: 0.27, absorbEssence: 4, absorbLifespan: 5, harvestStones: 820, harvestHerbs: 10, description: 'Jagged glass spire fused by repeated lightning strikes.' },
  { id: 't_gale_feather', regionId: 'storm_plateau', name: 'Tempest Roc Feather', rarity: 'rare', element: 'water', absorbPower: 920, absorbQiPct: 0.48, absorbEssence: 7, absorbLifespan: 11, harvestStones: 1620, harvestHerbs: 15, description: 'Light blue plume that whips miniature cyclones when held.' },
  { id: 't_thunder_fruit', regionId: 'storm_plateau', name: 'Nine-Bolt Thunder Fruit', rarity: 'legendary', element: 'metal', absorbPower: 1980, absorbQiPct: 0.85, absorbEssence: 12, absorbLifespan: 24, harvestStones: 3300, harvestHerbs: 22, description: 'Rare fruit ripened strictly during celestial storm surges.' },

  // Obsidian Wastes
  { id: 't_glass_rose', regionId: 'obsidian_wastes', name: 'Obsidian Flame Rose', rarity: 'common', element: 'fire', absorbPower: 820, absorbQiPct: 0.28, absorbEssence: 5, absorbLifespan: 6, harvestStones: 1450, harvestHerbs: 12, description: 'Razor-thin black glass blossom holding a trapped ruby ember.' },
  { id: 't_eclipse_shard', regionId: 'obsidian_wastes', name: 'Crimson Eclipse Shard', rarity: 'rare', element: 'fire', absorbPower: 1750, absorbQiPct: 0.5, absorbEssence: 9, absorbLifespan: 14, harvestStones: 2850, harvestHerbs: 17, description: 'Warm dusk mineral mirroring faint crescent starlight.' },
  { id: 't_inferno_crown', regionId: 'obsidian_wastes', name: 'Magma Sovereign Jewel', rarity: 'legendary', element: 'fire', absorbPower: 3800, absorbQiPct: 0.9, absorbEssence: 15, absorbLifespan: 28, harvestStones: 5800, harvestHerbs: 26, description: 'Radiant gemstone born deep under the obsidian fault.' },

  // Astral Peaks
  { id: 't_comet_dust', regionId: 'astral_peaks', name: 'Silver Comet Essence', rarity: 'common', element: 'water', absorbPower: 1650, absorbQiPct: 0.3, absorbEssence: 7, absorbLifespan: 8, harvestStones: 2600, harvestHerbs: 14, description: 'Weightless luminous powder dusted across high peak glaciers.' },
  { id: 't_nebula_orchid', regionId: 'astral_peaks', name: 'Celestial Nebula Orchid', rarity: 'rare', element: 'wood', absorbPower: 3600, absorbQiPct: 0.55, absorbEssence: 12, absorbLifespan: 18, harvestStones: 5100, harvestHerbs: 20, description: 'Violet orchid opening only under cloudless polar starlight.' },
  { id: 't_horizon_fruit', regionId: 'astral_peaks', name: 'Immortal Horizon Fruit', rarity: 'legendary', element: 'wood', absorbPower: 7800, absorbQiPct: 1.0, absorbEssence: 20, absorbLifespan: 36, harvestStones: 10500, harvestHerbs: 32, description: 'Legendary peach of the summit said to grant a glimpse of eternity.' }
];

export const NATURAL_TREASURE_MAP: Record<string, NaturalTreasureDef> = Object.fromEntries(
  NATURAL_TREASURES.map((t) => [t.id, t])
);

const BANDIT_ARCHETYPES: Record<string, { name: string; title: string; move: string; element: ElementType }[]> = {
  verdant_valley: [
    { name: 'Reedfoot Cutpurse', title: 'Trail Bandit', move: 'Dust Kick Slash', element: 'earth' },
    { name: 'Bamboo Snare Gangster', title: 'Toll Collector', move: 'Rope Trap Cleave', element: 'wood' }
  ],
  misty_coast: [
    { name: 'Saltfang Raider', title: 'Cove Pirate', move: 'Rusty Cutlass Arc', element: 'water' },
    { name: 'Smuggler Captain Pike', title: 'Reef Bandit', move: 'Anchor Swing', element: 'metal' }
  ],
  ember_canyon: [
    { name: 'Red-Sand Outlaw', title: 'Canyon Marauder', move: 'Scorch Bomb Toss', element: 'fire' },
    { name: 'Ash-Mask Bruiser', title: 'Caravan Raider', move: 'Blazing Chain Whip', element: 'fire' }
  ],
  iron_highlands: [
    { name: 'Forgebreaker Thug', title: 'Ore Bandit', move: 'Iron Pick Slam', element: 'metal' },
    { name: 'Highland Claim Jumper', title: 'Armed Highwayman', move: 'Buckler Bash', element: 'earth' }
  ],
  sunken_fen: [
    { name: 'Mire Lantern Poacher', title: 'Swamp Outlaw', move: 'Poison Dart Fan', element: 'wood' },
    { name: 'Bog-Boot Marauder', title: 'Ruin Looter', move: 'Mud Club Crush', element: 'earth' }
  ],
  storm_plateau: [
    { name: 'Sky-Hook Raider', title: 'Storm Bandit', move: 'Copper Chain Whip', element: 'metal' },
    { name: 'Gale-Cloak Cutthroat', title: 'Peak Hijacker', move: 'Tempest Dagger', element: 'water' }
  ],
  obsidian_wastes: [
    { name: 'Glass-Blade Pillager', title: 'Waste Warlord', move: 'Obsidian Rend', element: 'fire' },
    { name: 'Cinder-Brand Brigand', title: 'Ash Raider', move: 'Sear Fist', element: 'fire' }
  ],
  astral_peaks: [
    { name: 'Star-Thief Captain', title: 'Summit Outlaw', move: 'Void Snare Blade', element: 'metal' },
    { name: 'Eclipse Relic Hunter', title: 'Astral Raider', move: 'Meteor Crossbow', element: 'wood' }
  ]
};

const ROGUE_ARCHETYPES: Record<string, { name: string; title: string; move: string; element: ElementType }[]> = {
  verdant_valley: [
    { name: 'Wandering Initiate Cole', title: 'Rogue Cultivator', move: 'Unbound Palm', element: 'wood' },
    { name: 'Drifter Linnea', title: 'Freelance Duelist', move: 'Pine Needle Thrust', element: 'water' }
  ],
  misty_coast: [
    { name: 'Surf Exiled Kael', title: 'Rogue Cultivator', move: 'Salt Wave Kick', element: 'water' },
    { name: 'Lone Scholar Bram', title: 'Tidal Wanderer', move: 'Fog Spear Sweep', element: 'earth' }
  ],
  ember_canyon: [
    { name: 'Hearthless Pyromancer Rex', title: 'Rogue Cultivator', move: 'Cinder Lash', element: 'fire' },
    { name: 'Saffron Duelist Maya', title: 'Canyon Nomad', move: 'Heatwave Step', element: 'wood' }
  ],
  iron_highlands: [
    { name: 'Sword-Exile Dorian', title: 'Rogue Cultivator', move: 'Severing Steel', element: 'metal' },
    { name: 'Broken-Crest Fiona', title: 'Mercenary Blade', move: 'Twin Edge Draw', element: 'fire' }
  ],
  sunken_fen: [
    { name: 'Swamp Alchemist Gideon', title: 'Rogue Cultivator', move: 'Acid Fume Burst', element: 'earth' },
    { name: 'Reed Seeker Talia', title: 'Hermit Sage', move: 'Gnarled Staff Strike', element: 'wood' }
  ],
  storm_plateau: [
    { name: 'Cloud-Chaser Nolan', title: 'Rogue Cultivator', move: 'Thunder Bolt Thrust', element: 'metal' },
    { name: 'Exiled Cantor Eva', title: 'Storm Mystic', move: 'Tempest Chord', element: 'water' }
  ],
  obsidian_wastes: [
    { name: 'Ashen Blade Silas', title: 'Rogue Cultivator', move: 'Ruin Flash', element: 'fire' },
    { name: 'Cinder Monk Iris', title: 'Wastes Wanderer', move: 'Volcanic Palm', element: 'earth' }
  ],
  astral_peaks: [
    { name: 'Star-Exile Zephyr', title: 'Rogue Cultivator', move: 'Comet Arc', element: 'water' },
    { name: 'Peak Sovereign Mara', title: 'Rogue Legend', move: 'Horizon Cleave', element: 'wood' }
  ]
};

export function getMonsterEvolutionStage(level: number): 0 | 1 | 2 {
  if (level >= 25) return 2;
  if (level >= 10) return 1;
  return 0;
}

export function getMonsterXpRequired(level: number): number {
  return Math.round(35 * Math.pow(1.24, Math.max(0, level - 1)));
}

export function getMonsterEvalBonuses(monster: CapturedMonster) {
  const species = WILD_MONSTER_MAP[monster.speciesId] || WILD_MONSTERS[0];
  const stageIndex = getMonsterEvolutionStage(monster.level);
  const stageMult = stageIndex === 2 ? 2.15 : stageIndex === 1 ? 1.5 : 1.0;
  const levelMult = 1 + (Math.max(1, monster.level) - 1) * 0.05;
  const radiantMult = monster.isRadiant ? 1.25 : 1.0;
  return {
    species,
    stageIndex,
    stageName: species.stageNames[stageIndex],
    powerBonusPct: Math.round(species.basePowerPct * stageMult * levelMult * radiantMult),
    qiBonusPct: Math.round(species.baseQiPct * stageMult * levelMult * radiantMult)
  };
}

export function getRegionDef(index: number, worldSeed = DEFAULT_WORLD_SEED): WorldRegionDef {
  const safeIdx = Math.max(0, Math.floor(index));
  const recPower = getRegionRecommendedPower(safeIdx);
  const epochName = getRegionEpochName(safeIdx);

  if (safeIdx < WORLD_REGIONS.length) {
    const base = WORLD_REGIONS[safeIdx];
    const stageMults = [1.0, 1.2, 1.42];
    const scaledStages: WorldRegionDef['gymStages'] = [
      { ...base.gymStages[0], power: Math.round(recPower * stageMults[0]) },
      { ...base.gymStages[1], power: Math.round(recPower * stageMults[1]) },
      { ...base.gymStages[2], power: Math.round(recPower * stageMults[2]) }
    ];
    return {
      ...base,
      recommendedPower: recPower,
      epochName,
      gymStages: scaledStages
    };
  }

  const rng = mulberry32(hashRegionSeed(worldSeed, safeIdx));
  const prefix = PROC_PREFIXES[Math.floor(rng() * PROC_PREFIXES.length)];
  const landform = PROC_LANDFORMS[Math.floor(rng() * PROC_LANDFORMS.length)];
  const biome = PROC_BIOMES[Math.floor(rng() * PROC_BIOMES.length)];
  const element = PROC_ELEMENTS[Math.floor(rng() * PROC_ELEMENTS.length)];
  const sectType = PROC_SECT_TYPES[Math.floor(rng() * PROC_SECT_TYPES.length)];
  const name = `${prefix} ${landform}`;
  const gymName = `${prefix} ${sectType}`;
  const slotInChapter = safeIdx % CHAPTER_SIZE;
  const mapXs = [42, 92, 138, 186, 152, 214, 266, 304];
  const baseYs = [160, 130, 156, 114, 78, 56, 90, 42];
  const jitterX = Math.round((rng() - 0.5) * 18);
  const jitterY = Math.round((rng() - 0.5) * 16);

  const makeGymOpp = (stageIdx: number) => {
    const fn = PROC_FIRST_NAMES[Math.floor(rng() * PROC_FIRST_NAMES.length)];
    const ln = PROC_LAST_NAMES[Math.floor(rng() * PROC_LAST_NAMES.length)];
    const oppEl = stageIdx === 2 ? element : PROC_ELEMENTS[Math.floor(rng() * PROC_ELEMENTS.length)];
    const moves = PROC_MOVES[oppEl];
    const robes = PROC_ROBES[oppEl];
    const mult = stageIdx === 0 ? 1.0 : stageIdx === 1 ? 1.2 : 1.42;
    const title = stageIdx === 0 ? 'Gate Warden' : stageIdx === 1 ? 'Inner Captain' : `${sectType} Master`;
    const quote =
      stageIdx === 0
        ? `Turn back—Region #${safeIdx + 1} breaks unprepared challengers!`
        : stageIdx === 1
          ? `Your aura holds steady, yet ${gymName} demands sharper teeth.`
          : `Prove you belong in the ${epochName} and claim Badge #${safeIdx + 1}!`;
    return {
      name: `${fn} ${ln}`,
      title,
      element: oppEl,
      power: Math.round(recPower * mult),
      sigMoveName: moves[Math.floor(rng() * moves.length)],
      quote,
      avatar: makeAvatar(
        (Math.floor(rng() * 4) as 0 | 1 | 2 | 3),
        stageIdx === 2 ? '#e2e8f0' : '#27272a',
        robes[Math.floor(rng() * robes.length)],
        stageIdx === 2 ? '#f59e0b' : '#fde68a',
        stageIdx === 2 ? 'crown' : stageIdx === 1 ? 'pin' : 'ribbon',
        rng() > 0.5 ? 'm' : 'f',
        stageIdx === 2 ? 'fierce' : 'calm'
      )
    };
  };

  const badgeId = getBadgeIdForIndex(safeIdx);
  const badgeName = `${prefix} Badge #${safeIdx + 1}`;
  const isEnergyMilestone = (safeIdx + 1) % 25 === 0;
  const isCapMilestone = (safeIdx + 1) % 100 === 0;

  return {
    index: safeIdx,
    id: getRegionIdForIndex(safeIdx),
    name,
    biome,
    element,
    mapX: Math.max(30, Math.min(312, mapXs[slotInChapter] + jitterX)),
    mapY: Math.max(30, Math.min(176, baseYs[slotInChapter] + jitterY)),
    recommendedPower: recPower,
    minRealmIndex: Math.min(15, Math.floor(safeIdx / 50)),
    gymName,
    badgeId,
    badgeName,
    badgeSummary: `×1.0138 Power & Qi${isEnergyMilestone ? ', +5 Max E' : ''}${isCapMilestone ? ', +1 Disciple Cap' : ''}`,
    badgePowerPct: 0,
    badgeQiPct: 0,
    badgeCritPct: 0,
    badgeMaxEnergy: isEnergyMilestone ? 5 : 0,
    badgeCapturePct: (safeIdx + 1) % 10 === 0 ? 1 : 0,
    badgeBtBonus: 0,
    badgeDiscipleCap: isCapMilestone ? 1 : 0,
    epochName,
    gymStages: [makeGymOpp(0), makeGymOpp(1), makeGymOpp(2)],
    description: `${epochName} frontier shaped by ${biome.toLowerCase()} and ${element} currents.`
  };
}

export function getRegionDefById(regionId: string, worldSeed = DEFAULT_WORLD_SEED): WorldRegionDef {
  return getRegionDef(getRegionIndexFromId(regionId), worldSeed);
}

export function getChapterRegions(chapterIndex: number, worldSeed = DEFAULT_WORLD_SEED): WorldRegionDef[] {
  const safeChapter = Math.max(0, Math.floor(chapterIndex));
  const out: WorldRegionDef[] = [];
  for (let i = 0; i < CHAPTER_SIZE; i++) {
    out.push(getRegionDef(safeChapter * CHAPTER_SIZE + i, worldSeed));
  }
  return out;
}

export function evaluateWorldJourneyBonuses(state: GameState): WorldJourneyBonuses {
  const badgeList = Array.from(new Set(state.earnedBadgeIds || []));
  const badgeSet = new Set(badgeList);
  let powerBonusPct = 0;
  let qiBonusPct = 0;
  let critChancePct = 0;
  let breakthroughBonus = 0;
  let maxEnergyBonus = 0;
  let discipleCapBonus = 0;
  let captureRateBonusPct = 0;
  let highestBadgeIndex = -1;

  for (const r of WORLD_REGIONS) {
    if (!badgeSet.has(r.badgeId)) continue;
    powerBonusPct += r.badgePowerPct;
    qiBonusPct += r.badgeQiPct;
    critChancePct += r.badgeCritPct;
    maxEnergyBonus += r.badgeMaxEnergy;
    captureRateBonusPct += r.badgeCapturePct;
    breakthroughBonus += r.badgeBtBonus;
    discipleCapBonus += r.badgeDiscipleCap;
    highestBadgeIndex = Math.max(highestBadgeIndex, r.index);
  }

  let procEnergy = 0;
  let procCap = 0;
  let procCapture = 0;
  for (const bid of badgeList) {
    const m = /^badge_r_(\d+)$/.exec(bid);
    if (!m) continue;
    const num = parseInt(m[1], 10);
    highestBadgeIndex = Math.max(highestBadgeIndex, num - 1);
    if (num % 25 === 0) procEnergy += 5;
    if (num % 100 === 0) procCap += 1;
    if (num % 10 === 0) procCapture += 1;
  }
  maxEnergyBonus += Math.min(250, procEnergy);
  discipleCapBonus += Math.min(6, procCap);
  captureRateBonusPct += Math.min(40, procCapture);

  const badgeCount = badgeList.length;
  const badgePowerMult = Number(Math.pow(1.0138, Math.min(2000, badgeCount)).toFixed(4));

  const leagueChampion = (state.leagueClearedStage || 0) >= DAO_LEAGUE_STAGES.length;
  if (leagueChampion) {
    powerBonusPct += 40;
    qiBonusPct += 35;
    critChancePct += 5;
    maxEnergyBonus += 25;
  }

  const discoveredTreasures = new Set(state.discoveredTreasureIds || []);
  const uniqueTreasureCount = NATURAL_TREASURES.filter((t) => discoveredTreasures.has(t.id)).length;
  powerBonusPct += uniqueTreasureCount * 2;
  qiBonusPct += uniqueTreasureCount * 2;

  let completedTreasureRegions = 0;
  for (const r of WORLD_REGIONS) {
    const regionTreasures = NATURAL_TREASURES.filter((t) => t.regionId === r.id);
    if (regionTreasures.length > 0 && regionTreasures.every((t) => discoveredTreasures.has(t.id))) {
      completedTreasureRegions += 1;
      powerBonusPct += 6;
      qiBonusPct += 6;
    }
  }

  const bestiarySet = new Set(state.bestiarySpeciesIds || []);
  const uniqueSpeciesCount = WILD_MONSTERS.filter((m) => bestiarySet.has(m.id)).length;
  powerBonusPct += uniqueSpeciesCount;
  qiBonusPct += uniqueSpeciesCount;

  const activeMonster =
    (state.activeMonsterUid
      ? (state.capturedMonsters || []).find((m) => m.uid === state.activeMonsterUid)
      : null) ||
    (state.capturedMonsters || [])[0] ||
    null;
  let activeMonsterName: string | null = null;
  let activeMonsterStageName: string | null = null;
  let activeMonsterLevel = 0;
  let activeMonsterElement: ElementType | null = null;

  if (activeMonster) {
    const evalM = getMonsterEvalBonuses(activeMonster);
    powerBonusPct += evalM.powerBonusPct;
    qiBonusPct += evalM.qiBonusPct;
    activeMonsterName = activeMonster.nickname || evalM.stageName;
    activeMonsterStageName = evalM.stageName;
    activeMonsterLevel = activeMonster.level;
    activeMonsterElement = evalM.species.element;
  }

  return {
    badgeCount,
    badgePowerMult,
    highestBadgeIndex,
    leagueChampion,
    powerBonusPct,
    qiBonusPct,
    critChancePct,
    breakthroughBonus: Number(breakthroughBonus.toFixed(3)),
    maxEnergyBonus,
    discipleCapBonus,
    captureRateBonusPct,
    uniqueSpeciesCount,
    uniqueTreasureCount,
    completedTreasureRegions,
    activeMonsterName,
    activeMonsterStageName,
    activeMonsterLevel,
    activeMonsterElement
  };
}

function pickWeighted<T>(items: { item: T; weight: number }[], rng: () => number): T {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = rng() * total;
  for (const x of items) {
    r -= x.weight;
    if (r <= 0) return x.item;
  }
  return items[items.length - 1].item;
}

function computePlayerHp(playerPower: number, playerCon: number): number {
  return Math.max(120, Math.round(playerPower * 0.95 + playerCon * 12));
}

export function createWildEncounter(
  region: WorldRegionDef,
  playerPower: number,
  playerCon: number,
  usedEnergy: boolean,
  rng: () => number = Math.random,
  forcedKind?: 'monster' | 'rogue' | 'bandit' | 'treasure'
): ActiveWorldEncounter {
  const kind =
    forcedKind ||
    pickWeighted<'monster' | 'rogue' | 'bandit' | 'treasure'>(
      usedEnergy
        ? [
            { item: 'monster', weight: 34 },
            { item: 'rogue', weight: 24 },
            { item: 'bandit', weight: 22 },
            { item: 'treasure', weight: 20 }
          ]
        : [
            { item: 'monster', weight: 36 },
            { item: 'rogue', weight: 28 },
            { item: 'bandit', weight: 26 },
            { item: 'treasure', weight: 10 }
          ],
      rng
    );

  const playerMaxHp = computePlayerHp(playerPower, playerCon);
  const encId = `enc_${Date.now()}_${Math.floor(rng() * 99999)}`;

  if (kind === 'treasure') {
    const regTreasuresRaw =
      region.index < WORLD_REGIONS.length
        ? NATURAL_TREASURES.filter((t) => t.regionId === region.id)
        : (() => {
            const trng = mulberry32(hashRegionSeed(DEFAULT_WORLD_SEED, region.index + 9999));
            const commons = NATURAL_TREASURES.filter((t) => t.rarity === 'common');
            const rares = NATURAL_TREASURES.filter((t) => t.rarity === 'rare');
            const legends = NATURAL_TREASURES.filter((t) => t.rarity === 'legendary');
            return [
              commons[Math.floor(trng() * commons.length)],
              rares[Math.floor(trng() * rares.length)],
              legends[Math.floor(trng() * legends.length)]
            ];
          })();
    const treasure = pickWeighted(
      regTreasuresRaw.map((t) => ({
        item: t,
        weight: t.rarity === 'legendary' ? (usedEnergy ? 18 : 6) : t.rarity === 'rare' ? (usedEnergy ? 36 : 24) : 50
      })),
      rng
    );
    return {
      id: encId,
      kind: 'treasure',
      regionId: region.id,
      usedEnergy,
      enemyName: treasure.name,
      enemyTitle: `${treasure.rarity.toUpperCase()} Natural Treasure`,
      enemyElement: treasure.element,
      enemyPower: 0,
      enemyMaxHp: 1,
      enemyHp: 1,
      enemySigMove: '',
      treasureId: treasure.id,
      playerMaxHp,
      playerHp: playerMaxHp,
      guardedNextBoost: false,
      turn: 1,
      logs: [
        {
          round: 0,
          text: `You discovered a ${treasure.rarity} natural treasure: ${treasure.name}!`,
          tone: 'victory'
        }
      ]
    };
  }

  if (kind === 'monster') {
    const regionMonsters =
      region.index < WORLD_REGIONS.length
        ? WILD_MONSTERS.filter((m) => m.regionId === region.id)
        : (() => {
            const mrng = mulberry32(hashRegionSeed(DEFAULT_WORLD_SEED, region.index + 50000));
            const picked: WildMonsterDef[] = [];
            for (const orig of ['china', 'europe', 'america', 'dnd'] as MonsterOrigin[]) {
              const pool = WILD_MONSTERS.filter((m) => m.origin === orig);
              const aIdx = Math.floor(mrng() * pool.length);
              const bIdx = (aIdx + 1 + Math.floor(mrng() * (pool.length - 1))) % pool.length;
              picked.push(pool[aIdx], pool[bIdx]);
            }
            return picked;
          })();
    const species = pickWeighted(
      regionMonsters.map((m) => ({
        item: m,
        weight: m.rarity === 'mythic' ? (usedEnergy ? 14 : 6) : m.rarity === 'rare' ? (usedEnergy ? 34 : 22) : 56
      })),
      rng
    );
    const isRadiant = rng() < 0.03;
    const baseLv = Math.min(100, region.index * 2 + 1 + Math.floor(rng() * 4));
    const scale = (0.85 + rng() * 0.3) * (species.rarity === 'mythic' ? 1.15 : species.rarity === 'rare' ? 1.02 : 0.94);
    const enemyPower = Math.max(90, Math.round(region.recommendedPower * scale));
    const enemyMaxHp = Math.max(100, Math.round(enemyPower * 0.9));
    return {
      id: encId,
      kind: 'monster',
      regionId: region.id,
      usedEnergy,
      enemyName: `${isRadiant ? 'Radiant ' : ''}${species.name}`,
      enemyTitle: `Lv.${baseLv} ${species.rarity.toUpperCase()} • ${MONSTER_ORIGIN_META[species.origin].label}`,
      enemyElement: species.element,
      enemyPower,
      enemyMaxHp,
      enemyHp: enemyMaxHp,
      enemySigMove: species.sigMoveName,
      monsterSpeciesId: species.id,
      monsterLevel: baseLv,
      monsterIsRadiant: isRadiant,
      playerMaxHp,
      playerHp: playerMaxHp,
      guardedNextBoost: false,
      turn: 1,
      logs: [
        {
          round: 0,
          text: isRadiant
            ? `A gleaming Radiant ${species.name} appeared in ${region.name}! Weaken it and cast a Spirit Seal!`
            : `A wild ${species.name} lunges out of the brush! Weaken it to capture with a Spirit Seal.`,
          tone: 'system'
        }
      ]
    };
  }

  if (kind === 'bandit') {
    const pool = BANDIT_ARCHETYPES[region.id] || BANDIT_ARCHETYPES[WORLD_REGIONS[region.index % WORLD_REGIONS.length].id];
    const arch = pool[Math.floor(rng() * pool.length)];
    const enemyPower = Math.max(95, Math.round(region.recommendedPower * (0.95 + rng() * 0.25)));
    const enemyMaxHp = Math.max(105, Math.round(enemyPower * 0.92));
    return {
      id: encId,
      kind: 'bandit',
      regionId: region.id,
      usedEnergy,
      enemyName: arch.name,
      enemyTitle: arch.title,
      enemyElement: arch.element,
      enemyPower,
      enemyMaxHp,
      enemyHp: enemyMaxHp,
      enemySigMove: arch.move,
      playerMaxHp,
      playerHp: playerMaxHp,
      guardedNextBoost: false,
      turn: 1,
      logs: [{ round: 0, text: `${arch.name} blocks the trail demanding Spirit Stones!`, tone: 'foe' }]
    };
  }

  // Rogue Cultivator
  const rPool = ROGUE_ARCHETYPES[region.id] || ROGUE_ARCHETYPES[WORLD_REGIONS[region.index % WORLD_REGIONS.length].id];
  const rogue = rPool[Math.floor(rng() * rPool.length)];
  const enemyPower = Math.max(105, Math.round(region.recommendedPower * (1.05 + rng() * 0.27)));
  const enemyMaxHp = Math.max(115, Math.round(enemyPower * 0.98));
  return {
    id: encId,
    kind: 'rogue',
    regionId: region.id,
    usedEnergy,
    enemyName: rogue.name,
    enemyTitle: rogue.title,
    enemyElement: rogue.element,
    enemyPower,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: rogue.move,
    enemyAvatar: makeAvatar(
      (Math.floor(rng() * 4) as 0 | 1 | 2 | 3),
      '#27272a',
      rogue.element === 'fire' ? '#7c2d12' : rogue.element === 'water' ? '#155e75' : rogue.element === 'wood' ? '#166534' : rogue.element === 'earth' ? '#713f12' : '#334155',
      '#fde68a',
      'ribbon',
      rng() > 0.5 ? 'm' : 'f',
      'fierce'
    ),
    playerMaxHp,
    playerHp: playerMaxHp,
    guardedNextBoost: false,
    turn: 1,
    logs: [{ round: 0, text: `${rogue.name} draws their blade: "Care to spar for glory and stones?"`, tone: 'system' }]
  };
}

export function createGymEncounter(
  region: WorldRegionDef,
  playerPower: number,
  playerCon: number,
  stageIndex = 0
): ActiveWorldEncounter {
  const safeStage = Math.max(0, Math.min(2, stageIndex));
  const opp = region.gymStages[safeStage];
  const playerMaxHp = computePlayerHp(playerPower, playerCon);
  const enemyMaxHp = Math.max(120, Math.round(opp.power * 0.92));
  return {
    id: `gym_${region.id}_${safeStage}_${Date.now()}`,
    kind: 'gym',
    regionId: region.id,
    usedEnergy: false,
    enemyName: opp.name,
    enemyTitle: `${region.gymName} • ${opp.title}`,
    enemyElement: opp.element,
    enemyPower: opp.power,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: opp.sigMoveName,
    enemyAvatar: opp.avatar,
    gymStageIndex: safeStage,
    gymTotalStages: 3,
    playerMaxHp,
    playerHp: playerMaxHp,
    guardedNextBoost: false,
    turn: 1,
    logs: [
      {
        round: 0,
        text: `Gym Stage ${safeStage + 1}/3 — ${opp.name}: "${opp.quote}"`,
        tone: 'system'
      }
    ]
  };
}

export function createLeagueEncounter(
  stageIndex: number,
  playerPower: number,
  playerCon: number
): ActiveWorldEncounter {
  const safeIdx = Math.max(0, Math.min(DAO_LEAGUE_STAGES.length - 1, stageIndex));
  const stage = DAO_LEAGUE_STAGES[safeIdx];
  const playerMaxHp = computePlayerHp(playerPower, playerCon);
  const enemyMaxHp = Math.max(500, Math.round(stage.power * 0.95));
  return {
    id: `league_${safeIdx}_${Date.now()}`,
    kind: 'league',
    regionId: 'astral_peaks',
    usedEnergy: false,
    enemyName: stage.name,
    enemyTitle: stage.title,
    enemyElement: stage.element,
    enemyPower: stage.power,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemySigMove: stage.sigMoveName,
    enemyAvatar: stage.avatar,
    leagueStageIndex: safeIdx,
    playerMaxHp,
    playerHp: playerMaxHp,
    guardedNextBoost: false,
    turn: 1,
    logs: [
      {
        round: 0,
        text: `Grand Dao League (${safeIdx + 1}/5) — ${stage.name}: "${stage.quote}"`,
        tone: 'system'
      }
    ]
  };
}

export function computeCaptureChance(
  encounter: ActiveWorldEncounter,
  sealTier: SpiritSealTier,
  captureBonusPct = 0
): number {
  if (encounter.kind !== 'monster' || !encounter.monsterSpeciesId) return 0;
  const species = WILD_MONSTER_MAP[encounter.monsterSpeciesId];
  const seal = SPIRIT_SEAL_MAP[sealTier];
  if (!species || !seal) return 0;

  const hpRatio = Math.max(0.01, Math.min(1, encounter.enemyHp / Math.max(1, encounter.enemyMaxHp)));
  const weakenMult = 1 + (1 - hpRatio) * 2.15;
  const bonusMult = 1 + Math.max(0, captureBonusPct) / 100;
  const raw = species.catchRate * seal.catchMult * weakenMult * bonusMult;
  return Math.max(0.06, Math.min(0.96, Number(raw.toFixed(3))));
}

export function resolveCombatTurn(
  encounter: ActiveWorldEncounter,
  action: 'strike' | 'art' | 'guard' | 'elixir',
  playerPower: number,
  attackerElement: ElementType,
  critChancePct: number,
  rng: () => number = Math.random,
  worldSeed = DEFAULT_WORLD_SEED
): ActiveWorldEncounter {
  if (encounter.resolved) return encounter;
  const logs: CombatLogEntry[] = [...encounter.logs];
  let enemyHp = encounter.enemyHp;
  let playerHp = encounter.playerHp;
  let guardedNextBoost = encounter.guardedNextBoost;
  let enemyCharging = Boolean(encounter.enemyCharging);
  let elixirsUsed = encounter.elixirsUsed || 0;
  const turn = encounter.turn;

  const isSuper = doesElementOvercome(attackerElement, encounter.enemyElement);
  const isResisted = doesElementOvercome(encounter.enemyElement, attackerElement);
  const foeSuper = doesElementOvercome(encounter.enemyElement, attackerElement);
  const isCrit = rng() * 100 < critChancePct;

  let guardingNow = false;
  if (action === 'guard') {
    guardingNow = true;
    guardedNextBoost = true;
    const heal = Math.round(encounter.playerMaxHp * 0.2);
    playerHp = Math.min(encounter.playerMaxHp, playerHp + heal);
    logs.push({
      round: turn,
      text: `You brace your guard (+${formatCompactNumber(heal)} HP) and prime a +55% Counter-Surge!`,
      tone: 'self'
    });
  } else if (action === 'elixir') {
    elixirsUsed += 1;
    const heal = Math.round(encounter.playerMaxHp * 0.35);
    playerHp = Math.min(encounter.playerMaxHp, playerHp + heal);
    logs.push({
      round: turn,
      text: `You drink a Spirit Herb Elixir, restoring +${formatCompactNumber(heal)} HP (${elixirsUsed}/3 used)!`,
      tone: 'self'
    });
  } else {
    const baseMult = action === 'art' ? 1.24 : 1.0;
    const elemMult = action === 'art' ? (isSuper ? 1.32 : isResisted ? 0.8 : 1.0) : 1.0;
    const boostMult = guardedNextBoost ? 1.55 : 1.0;
    const wasCounter = guardedNextBoost;
    guardedNextBoost = false;
    const variance = 0.88 + rng() * 0.24;
    const dmg = Math.max(
      12,
      Math.round(playerPower * 0.28 * baseMult * elemMult * boostMult * (isCrit ? 1.5 : 1.0) * variance)
    );
    enemyHp = Math.max(0, enemyHp - dmg);
    const tags: string[] = [];
    if (wasCounter) tags.push('COUNTER +55%');
    if (action === 'art' && isSuper) tags.push('SUPER EFFECTIVE');
    if (action === 'art' && isResisted) tags.push('resisted');
    if (isCrit) tags.push('CRIT');
    logs.push({
      round: turn,
      text: `Your ${action === 'art' ? `${attackerElement.toUpperCase()} Art` : 'Strike'} deals ${formatCompactNumber(dmg)} dmg${tags.length ? ` (${tags.join(' • ')})` : ''}!`,
      tone: 'self'
    });
  }

  // Victory or Gym Stage progression check
  if (enemyHp <= 0) {
    if (encounter.kind === 'gym' && typeof encounter.gymStageIndex === 'number' && encounter.gymStageIndex < 2) {
      const region = getRegionDefById(encounter.regionId, worldSeed);
      const nextStageIdx = encounter.gymStageIndex + 1;
      const nextOpp = region.gymStages[nextStageIdx];
      const recoveredHp = Math.min(encounter.playerMaxHp, playerHp + Math.round(encounter.playerMaxHp * 0.25));
      const nextMaxHp = Math.max(120, Math.round(nextOpp.power * 0.96));
      logs.push({
        round: turn,
        text: `${encounter.enemyName} defeated! (+25% HP recovered). Next: ${nextOpp.name} (Stage ${nextStageIdx + 1}/3)!`,
        tone: 'victory'
      });
      return {
        ...encounter,
        enemyName: nextOpp.name,
        enemyTitle: `${region.gymName} • ${nextOpp.title}`,
        enemyElement: nextOpp.element,
        enemyPower: nextOpp.power,
        enemyMaxHp: nextMaxHp,
        enemyHp: nextMaxHp,
        enemySigMove: nextOpp.sigMoveName,
        enemyAvatar: nextOpp.avatar,
        gymStageIndex: nextStageIdx,
        playerHp: recoveredHp,
        guardedNextBoost: false,
        enemyCharging: false,
        elixirsUsed,
        turn: turn + 1,
        logs: logs.slice(-14)
      };
    }

    logs.push({
      round: turn,
      text: `${encounter.enemyName} is defeated! Victory is yours!`,
      tone: 'victory'
    });
    return {
      ...encounter,
      enemyHp: 0,
      playerHp,
      guardedNextBoost: false,
      enemyCharging: false,
      elixirsUsed,
      turn: turn + 1,
      logs: logs.slice(-14),
      resolved: 'won'
    };
  }

  // Enemy counterattack (with telegraphed Charged Ultimate!)
  const foeVariance = 0.86 + rng() * 0.26;
  const ultMult = enemyCharging ? 1.85 : 1.0;
  const guardMult = guardingNow ? (enemyCharging ? 0.25 : 0.45) : 1.0;
  const foeDmg = Math.max(
    6,
    Math.round(
      encounter.enemyPower *
        0.26 *
        (foeSuper ? 1.2 : 1.0) *
        ultMult *
        guardMult *
        foeVariance
    )
  );
  playerHp = Math.max(0, playerHp - foeDmg);
  logs.push({
    round: turn,
    text: enemyCharging
      ? `${encounter.enemyName} unleashes CHARGED ${encounter.enemySigMove} for ${formatCompactNumber(foeDmg)} dmg${guardingNow ? ' (75% BLOCKED!)' : '!'}`
      : `${encounter.enemyName} uses ${encounter.enemySigMove} for ${formatCompactNumber(foeDmg)} dmg${guardingNow ? ' (guarded)' : ''}.`,
    tone: 'foe'
  });

  if (playerHp <= 0) {
    logs.push({
      round: turn,
      text: `You retreat to recover after falling to ${encounter.enemyName}.`,
      tone: 'defeat'
    });
    return {
      ...encounter,
      enemyHp,
      playerHp: 0,
      guardedNextBoost: false,
      enemyCharging: false,
      elixirsUsed,
      turn: turn + 1,
      logs: logs.slice(-14),
      resolved: 'lost'
    };
  }

  // Telegraph next charged ultimate on tougher foes
  let nextCharging = false;
  if (!enemyCharging) {
    const canCharge =
      encounter.kind === 'gym' ||
      encounter.kind === 'league' ||
      encounter.kind === 'rogue' ||
      (encounter.kind === 'monster' && encounter.enemyTitle.includes('MYTHIC'));
    if (canCharge && (turn % 3 === 0 || (enemyHp / Math.max(1, encounter.enemyMaxHp) < 0.45 && turn === 2))) {
      nextCharging = true;
      logs.push({
        round: turn,
        text: `WARNING: ${encounter.enemyName} is charging ${encounter.enemySigMove}! Guard next turn to block 75% and counter!`,
        tone: 'system'
      });
    }
  }

  return {
    ...encounter,
    enemyHp,
    playerHp,
    guardedNextBoost,
    enemyCharging: nextCharging,
    elixirsUsed,
    turn: turn + 1,
    logs: logs.slice(-14)
  };
}

export function computeWorldBattleRewards(
  encounter: ActiveWorldEncounter,
  realmQiRequired: number,
  worldSeed = DEFAULT_WORLD_SEED
): {
  stones: number;
  qi: number;
  xp: number;
  power: number;
  herbs: number;
  essence: number;
  monsterXp: number;
  sealDropTier: SpiritSealTier | null;
} {
  const region = getRegionDefById(encounter.regionId, worldSeed);
  const rIdx = region.index;
  const energyMult = encounter.usedEnergy ? 1.85 : 1.0;

  if (encounter.kind === 'league') {
    const stage = DAO_LEAGUE_STAGES[encounter.leagueStageIndex || 0] || DAO_LEAGUE_STAGES[0];
    return {
      stones: stage.rewardStones,
      qi: Math.round(realmQiRequired * 0.45),
      xp: stage.rewardXp,
      power: 450 + (encounter.leagueStageIndex || 0) * 260,
      herbs: 8,
      essence: 6,
      monsterXp: 240,
      sealDropTier: 'imperial'
    };
  }

  const pwrBase = Math.max(6, Math.round(Math.pow(region.recommendedPower, 0.42) * 2.2));
  const stoneBase = Math.max(35, Math.round(Math.pow(region.recommendedPower, 0.48) * 3.4));

  if (encounter.kind === 'gym') {
    return {
      stones: Math.round(stoneBase * 3.2),
      qi: Math.round(realmQiRequired * 0.35),
      xp: 120 + rIdx * 40,
      power: Math.round(pwrBase * 2.8),
      herbs: Math.min(25, 4 + Math.floor(rIdx / 10)),
      essence: Math.min(20, 3 + Math.floor(rIdx / 12)),
      monsterXp: 110 + rIdx * 18,
      sealDropTier: rIdx >= 4 ? 'imperial' : 'jade'
    };
  }

  const kindMult = encounter.kind === 'rogue' ? 1.25 : encounter.kind === 'bandit' ? 1.15 : 1.0;
  const stones = Math.round(stoneBase * energyMult * kindMult);
  const qi = Math.round(Math.max(25, realmQiRequired * 0.1) * energyMult * kindMult);
  const xp = Math.round((18 + Math.min(250, rIdx * 3)) * energyMult * kindMult);
  const power = Math.round(pwrBase * energyMult * kindMult);
  const herbs = encounter.kind === 'monster' ? Math.max(1, Math.round((1 + Math.min(10, rIdx * 0.08)) * energyMult)) : 0;
  const essence = Math.max(0, encounter.usedEnergy ? Math.round(1 + Math.min(12, rIdx * 0.08)) : 0);
  const monsterXp = Math.round((22 + Math.min(300, rIdx * 6)) * energyMult);
  const sealDropTier: SpiritSealTier | null =
    encounter.kind === 'bandit' && encounter.usedEnergy
      ? rIdx >= 5
        ? 'imperial'
        : 'jade'
      : encounter.kind === 'bandit'
        ? 'basic'
        : null;

  return { stones, qi, xp, power, herbs, essence, monsterXp, sealDropTier };
}
