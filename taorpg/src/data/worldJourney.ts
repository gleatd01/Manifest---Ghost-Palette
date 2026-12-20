import {
  ActiveWorldEncounter,
  AvatarSeed,
  CapturedMonster,
  CombatLogEntry,
  DaoLeagueStageDef,
  ElementType,
  GameState,
  NaturalTreasureDef,
  SpiritSealDef,
  SpiritSealTier,
  WildMonsterDef,
  WorldJourneyBonuses,
  WorldRegionDef
} from '../types/game';
import { doesElementOvercome } from './realms';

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

export const WILD_MONSTERS: WildMonsterDef[] = [
  // Region 1: Verdant Valley
  { id: 'moss_kit', regionId: 'verdant_valley', name: 'Moss Kit', element: 'wood', rarity: 'common', archetype: 'fox', accentHex: '#15803d', basePowerPct: 5, baseQiPct: 6, catchRate: 0.58, sigMoveName: 'Bramble Pounce', stageNames: ['Moss Kit', 'Briar Fox', 'Sylvan Nine-Tail'], description: 'Quick-footed spirit fox leaving glowing clover prints.' },
  { id: 'dew_crane', regionId: 'verdant_valley', name: 'Dewdrop Crane', element: 'water', rarity: 'rare', archetype: 'crane', accentHex: '#0284c7', basePowerPct: 8, baseQiPct: 9, catchRate: 0.4, sigMoveName: 'Morning Mist Wing', stageNames: ['Dewdrop Crane', 'Brook Herald', 'Sky-Lake Sovereign'], description: 'Graceful crane nesting beside valley hot springs.' },
  { id: 'jade_stag', regionId: 'verdant_valley', name: 'Jade Antler Stag', element: 'wood', rarity: 'mythic', archetype: 'stag', accentHex: '#059669', basePowerPct: 14, baseQiPct: 15, catchRate: 0.2, sigMoveName: 'Verdant Aurora Horn', stageNames: ['Jade Fawn', 'Canopy Stag', 'Primeval Grove Lord'], description: 'Rare guardian elk whose antlers bloom with healing blossoms.' },

  // Region 2: Misty Coast
  { id: 'reef_serpent', regionId: 'misty_coast', name: 'Reef Serpent', element: 'water', rarity: 'common', archetype: 'serpent', accentHex: '#0e7490', basePowerPct: 6, baseQiPct: 7, catchRate: 0.54, sigMoveName: 'Brine Coil', stageNames: ['Reef Serpent', 'Riptide Wyrm', 'Abyssal Leviathan'], description: 'Ribbon-scaled swimmer darting between coral arches.' },
  { id: 'foam_wolf', regionId: 'misty_coast', name: 'Seafog Hound', element: 'water', rarity: 'rare', archetype: 'wolf', accentHex: '#0369a1', basePowerPct: 10, baseQiPct: 10, catchRate: 0.36, sigMoveName: 'Crest Fang', stageNames: ['Seafog Pup', 'Gale Wave Hound', 'Tempest Tide Wolf'], description: 'Howls before coastal storms roll over the sea cliffs.' },
  { id: 'pearl_moth', regionId: 'misty_coast', name: 'Pearl-Wing Moth', element: 'metal', rarity: 'mythic', archetype: 'moth', accentHex: '#475569', basePowerPct: 16, baseQiPct: 17, catchRate: 0.18, sigMoveName: 'Luster Dust', stageNames: ['Silk Larva', 'Nacre Moth', 'Astral Pearl Seraph'], description: 'Shimmering nocturnal insect that drinks pure moonlight.' },

  // Region 3: Ember Canyon
  { id: 'cinder_pup', regionId: 'ember_canyon', name: 'Cinder Pup', element: 'fire', rarity: 'common', archetype: 'fox', accentHex: '#c2410c', basePowerPct: 8, baseQiPct: 7, catchRate: 0.5, sigMoveName: 'Spark Nip', stageNames: ['Cinder Pup', 'Blaze Fox', 'Solar Flare Vixen'], description: 'Playful canyon scavenger whose coat crackles like embers.' },
  { id: 'basalt_imp', regionId: 'ember_canyon', name: 'Basalt Shardling', element: 'earth', rarity: 'rare', archetype: 'golem', accentHex: '#b45309', basePowerPct: 12, baseQiPct: 10, catchRate: 0.34, sigMoveName: 'Magma Knuckle', stageNames: ['Basalt Shardling', 'Obsidian Brute', 'Caldera Titan'], description: 'Living volcanic boulder veined with glowing orange ore.' },
  { id: 'sun_drake', regionId: 'ember_canyon', name: 'Sunscale Drake', element: 'fire', rarity: 'mythic', archetype: 'drake', accentHex: '#dc2626', basePowerPct: 19, baseQiPct: 17, catchRate: 0.16, sigMoveName: 'Solar Breath', stageNames: ['Ember Hatchling', 'Sunscale Drake', 'Inferno Sky Wyvern'], description: 'Mythic winged reptile soaring straight above erupting vents.' },

  // Region 4: Iron Highlands
  { id: 'ore_golem', regionId: 'iron_highlands', name: 'Ironclaw Sentinel', element: 'metal', rarity: 'common', archetype: 'golem', accentHex: '#475569', basePowerPct: 10, baseQiPct: 8, catchRate: 0.48, sigMoveName: 'Riveted Slam', stageNames: ['Ironclaw Cub', 'Forged Sentinel', 'Bastion Colossus'], description: 'Construct awakened inside abandoned highland silver mines.' },
  { id: 'ridge_wolf', regionId: 'iron_highlands', name: 'Silverback Fang', element: 'metal', rarity: 'rare', archetype: 'wolf', accentHex: '#64748b', basePowerPct: 14, baseQiPct: 12, catchRate: 0.32, sigMoveName: 'Steel Rend', stageNames: ['Steel Pup', 'Silverback Fang', 'Mythril Pack Alpha'], description: 'Claws sharp enough to score tempered sword steel.' },
  { id: 'aegis_crane', regionId: 'iron_highlands', name: 'Bladewing Heron', element: 'metal', rarity: 'mythic', archetype: 'crane', accentHex: '#334155', basePowerPct: 21, baseQiPct: 19, catchRate: 0.15, sigMoveName: 'Feather Halberd', stageNames: ['Quill Chick', 'Bladewing Heron', 'Valkyrie Iron Crane'], description: 'Highland legend shedding razor-edged steel feathers.' },

  // Region 5: Sunken Fen
  { id: 'amber_snake', regionId: 'sunken_fen', name: 'Amber Viper', element: 'earth', rarity: 'common', archetype: 'serpent', accentHex: '#a16207', basePowerPct: 11, baseQiPct: 11, catchRate: 0.46, sigMoveName: 'Resin Bite', stageNames: ['Amber Viper', 'Bog Boa', 'Gilded Swamp Basilisk'], description: 'Patient ambush hunter coiled beneath sunlit amber pools.' },
  { id: 'bog_stag', regionId: 'sunken_fen', name: 'Lichen Elk', element: 'wood', rarity: 'rare', archetype: 'stag', accentHex: '#166534', basePowerPct: 15, baseQiPct: 16, catchRate: 0.3, sigMoveName: 'Spore Antler Charge', stageNames: ['Spore Fawn', 'Lichen Elk', 'Ancient Mire Monarch'], description: 'Silently guides lost travelers across shifting peat beds.' },
  { id: 'mire_golem', regionId: 'sunken_fen', name: 'Monolith Shell', element: 'earth', rarity: 'mythic', archetype: 'golem', accentHex: '#78350f', basePowerPct: 23, baseQiPct: 21, catchRate: 0.14, sigMoveName: 'Quake Pillar', stageNames: ['Pebble Relic', 'Monolith Shell', 'Citadel Earth Sovereign'], description: 'Carved temple guardian overgrown with glowing runes.' },

  // Region 6: Storm Plateau
  { id: 'volt_moth', regionId: 'storm_plateau', name: 'Static Moth', element: 'metal', rarity: 'common', archetype: 'moth', accentHex: '#4338ca', basePowerPct: 13, baseQiPct: 13, catchRate: 0.44, sigMoveName: 'Spark Flutter', stageNames: ['Static Cocoon', 'Volt Moth', 'Tempest Halo Moth'], description: 'Clusters around brass lightning rods during summer squalls.' },
  { id: 'gale_wolf', regionId: 'storm_plateau', name: 'Thunder Hound', element: 'water', rarity: 'rare', archetype: 'wolf', accentHex: '#1d4ed8', basePowerPct: 18, baseQiPct: 17, catchRate: 0.28, sigMoveName: 'Thunder Dash', stageNames: ['Storm Pup', 'Thunder Hound', 'Raijin Sky Wolf'], description: 'Leaves crackling ozone trails racing across cloud ridges.' },
  { id: 'tempest_drake', regionId: 'storm_plateau', name: 'Cloudbolt Drake', element: 'metal', rarity: 'mythic', archetype: 'drake', accentHex: '#3730a3', basePowerPct: 26, baseQiPct: 24, catchRate: 0.13, sigMoveName: 'Arc Tempest', stageNames: ['Cloudling', 'Cloudbolt Drake', 'Celestial Storm Dragon'], description: 'Rides high storm walls where sky lightning is born.' },

  // Region 7: Obsidian Wastes
  { id: 'ash_fox', regionId: 'obsidian_wastes', name: 'Obsidian Fox', element: 'fire', rarity: 'common', archetype: 'fox', accentHex: '#991b1b', basePowerPct: 16, baseQiPct: 15, catchRate: 0.42, sigMoveName: 'Glass Ember', stageNames: ['Ash Kit', 'Obsidian Fox', 'Eclipse Ember Kitsune'], description: 'Sleek prowler blending seamlessly against volcanic mirrors.' },
  { id: 'pyre_serpent', regionId: 'obsidian_wastes', name: 'Cinder Basilisk', element: 'fire', rarity: 'rare', archetype: 'serpent', accentHex: '#b91c1c', basePowerPct: 22, baseQiPct: 20, catchRate: 0.26, sigMoveName: 'Magma Fang', stageNames: ['Soot Viper', 'Cinder Basilisk', 'Infernal Glass Hydra'], description: 'Slithers straight across cooling lava sheets unharmed.' },
  { id: 'eclipse_drake', regionId: 'obsidian_wastes', name: 'Crimson Eclipse Wyrm', element: 'fire', rarity: 'mythic', archetype: 'drake', accentHex: '#7f1d1d', basePowerPct: 30, baseQiPct: 27, catchRate: 0.12, sigMoveName: 'Twilight Flare', stageNames: ['Dusk Drake', 'Eclipse Wyrm', 'Solar Eclipse Emperor'], description: 'Apex predator awakened once every eclipse above the glass flats.' },

  // Region 8: Astral Peaks
  { id: 'star_moth', regionId: 'astral_peaks', name: 'Comet Moth', element: 'water', rarity: 'common', archetype: 'moth', accentHex: '#4f46e5', basePowerPct: 19, baseQiPct: 20, catchRate: 0.4, sigMoveName: 'Starlight Veil', stageNames: ['Astral Larva', 'Comet Moth', 'Galactic Wing'], description: 'Glows softly with blue cosmic pollen high above the clouds.' },
  { id: 'celestial_crane', regionId: 'astral_peaks', name: 'Horizon Crane', element: 'wood', rarity: 'rare', archetype: 'crane', accentHex: '#047857', basePowerPct: 26, baseQiPct: 25, catchRate: 0.24, sigMoveName: 'Astral Glide', stageNames: ['Mist Chick', 'Horizon Crane', 'Immortal Sky Phoenix'], description: 'Said to ferry ancient cultivators between floating peaks.' },
  { id: 'astral_stag', regionId: 'astral_peaks', name: 'Starborn Qilin Stag', element: 'wood', rarity: 'mythic', archetype: 'stag', accentHex: '#6d28d9', basePowerPct: 35, baseQiPct: 34, catchRate: 0.11, sigMoveName: 'Constellation Horn', stageNames: ['Starlight Fawn', 'Astral Stag', 'Crown of the Cosmos'], description: 'Living constellation walking calmly along the edge of heaven.' }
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

export function evaluateWorldJourneyBonuses(state: GameState): WorldJourneyBonuses {
  const badgeSet = new Set(state.earnedBadgeIds || []);
  let powerBonusPct = 0;
  let qiBonusPct = 0;
  let critChancePct = 0;
  let breakthroughBonus = 0;
  let maxEnergyBonus = 0;
  let discipleCapBonus = 0;
  let captureRateBonusPct = 0;
  let badgeCount = 0;

  for (const r of WORLD_REGIONS) {
    if (!badgeSet.has(r.badgeId)) continue;
    badgeCount += 1;
    powerBonusPct += r.badgePowerPct;
    qiBonusPct += r.badgeQiPct;
    critChancePct += r.badgeCritPct;
    maxEnergyBonus += r.badgeMaxEnergy;
    captureRateBonusPct += r.badgeCapturePct;
    breakthroughBonus += r.badgeBtBonus;
    discipleCapBonus += r.badgeDiscipleCap;
  }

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
  powerBonusPct += Math.round(uniqueSpeciesCount * 1.5);
  qiBonusPct += Math.round(uniqueSpeciesCount * 1.5);

  const activeMonster = state.activeMonsterUid
    ? (state.capturedMonsters || []).find((m) => m.uid === state.activeMonsterUid) || null
    : null;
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
  rng: () => number = Math.random
): ActiveWorldEncounter {
  const kind = pickWeighted<'monster' | 'rogue' | 'bandit' | 'treasure'>(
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
    const regionTreasures = NATURAL_TREASURES.filter((t) => t.regionId === region.id);
    const treasure = pickWeighted(
      regionTreasures.map((t) => ({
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
    const regionMonsters = WILD_MONSTERS.filter((m) => m.regionId === region.id);
    const species = pickWeighted(
      regionMonsters.map((m) => ({
        item: m,
        weight: m.rarity === 'mythic' ? (usedEnergy ? 14 : 6) : m.rarity === 'rare' ? (usedEnergy ? 34 : 22) : 56
      })),
      rng
    );
    const isRadiant = rng() < 0.03;
    const baseLv = region.index * 4 + 1 + Math.floor(rng() * 4);
    const scale = (0.76 + rng() * 0.36) * (species.rarity === 'mythic' ? 1.12 : species.rarity === 'rare' ? 1.0 : 0.9);
    const enemyPower = Math.max(80, Math.round(region.recommendedPower * scale));
    const enemyMaxHp = Math.max(90, Math.round(enemyPower * 0.85));
    return {
      id: encId,
      kind: 'monster',
      regionId: region.id,
      usedEnergy,
      enemyName: `${isRadiant ? 'Radiant ' : ''}${species.name}`,
      enemyTitle: `Lv.${baseLv} ${species.rarity.toUpperCase()} Monster`,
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
    const pool = BANDIT_ARCHETYPES[region.id] || BANDIT_ARCHETYPES.verdant_valley;
    const arch = pool[Math.floor(rng() * pool.length)];
    const enemyPower = Math.max(85, Math.round(region.recommendedPower * (0.75 + rng() * 0.35)));
    const enemyMaxHp = Math.max(95, Math.round(enemyPower * 0.82));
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
  const rPool = ROGUE_ARCHETYPES[region.id] || ROGUE_ARCHETYPES.verdant_valley;
  const rogue = rPool[Math.floor(rng() * rPool.length)];
  const enemyPower = Math.max(95, Math.round(region.recommendedPower * (0.85 + rng() * 0.33)));
  const enemyMaxHp = Math.max(105, Math.round(enemyPower * 0.9));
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
  action: 'strike' | 'art' | 'guard',
  playerPower: number,
  attackerElement: ElementType,
  critChancePct: number,
  rng: () => number = Math.random
): ActiveWorldEncounter {
  if (encounter.resolved) return encounter;
  const logs: CombatLogEntry[] = [...encounter.logs];
  let enemyHp = encounter.enemyHp;
  let playerHp = encounter.playerHp;
  let guardedNextBoost = encounter.guardedNextBoost;
  const turn = encounter.turn;

  const isSuper = doesElementOvercome(attackerElement, encounter.enemyElement);
  const isResisted = doesElementOvercome(encounter.enemyElement, attackerElement);
  const foeSuper = doesElementOvercome(encounter.enemyElement, attackerElement);
  const isCrit = rng() * 100 < critChancePct;

  let guardingNow = false;
  if (action === 'guard') {
    guardingNow = true;
    guardedNextBoost = true;
    const heal = Math.round(encounter.playerMaxHp * 0.18);
    playerHp = Math.min(encounter.playerMaxHp, playerHp + heal);
    logs.push({
      round: turn,
      text: `You cycle your guard, restoring +${heal.toLocaleString()} HP and charging your next strike!`,
      tone: 'self'
    });
  } else {
    const baseMult = action === 'art' ? 1.24 : 1.0;
    const elemMult = action === 'art' ? (isSuper ? 1.32 : isResisted ? 0.8 : 1.0) : 1.0;
    const boostMult = guardedNextBoost ? 1.3 : 1.0;
    guardedNextBoost = false;
    const variance = 0.88 + rng() * 0.24;
    const dmg = Math.max(
      12,
      Math.round(playerPower * 0.28 * baseMult * elemMult * boostMult * (isCrit ? 1.5 : 1.0) * variance)
    );
    enemyHp = Math.max(0, enemyHp - dmg);
    const tags: string[] = [];
    if (action === 'art' && isSuper) tags.push('SUPER EFFECTIVE');
    if (action === 'art' && isResisted) tags.push('resisted');
    if (isCrit) tags.push('CRIT');
    logs.push({
      round: turn,
      text: `Your ${action === 'art' ? `${attackerElement.toUpperCase()} Art` : 'Strike'} deals ${dmg.toLocaleString()} dmg${tags.length ? ` (${tags.join(' • ')})` : ''}!`,
      tone: 'self'
    });
  }

  // Victory or Gym Stage progression check
  if (enemyHp <= 0) {
    if (encounter.kind === 'gym' && typeof encounter.gymStageIndex === 'number' && encounter.gymStageIndex < 2) {
      const region = WORLD_REGION_MAP[encounter.regionId] || WORLD_REGIONS[0];
      const nextStageIdx = encounter.gymStageIndex + 1;
      const nextOpp = region.gymStages[nextStageIdx];
      const recoveredHp = Math.min(encounter.playerMaxHp, playerHp + Math.round(encounter.playerMaxHp * 0.25));
      const nextMaxHp = Math.max(120, Math.round(nextOpp.power * 0.92));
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
      turn: turn + 1,
      logs: logs.slice(-14),
      resolved: 'won'
    };
  }

  // Enemy counterattack
  const foeVariance = 0.86 + rng() * 0.26;
  const foeDmg = Math.max(
    6,
    Math.round(
      encounter.enemyPower *
        0.24 *
        (foeSuper ? 1.18 : 1.0) *
        (guardingNow ? 0.5 : 1.0) *
        foeVariance
    )
  );
  playerHp = Math.max(0, playerHp - foeDmg);
  logs.push({
    round: turn,
    text: `${encounter.enemyName} uses ${encounter.enemySigMove} for ${foeDmg.toLocaleString()} dmg${guardingNow ? ' (guarded)' : ''}.`,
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
      turn: turn + 1,
      logs: logs.slice(-14),
      resolved: 'lost'
    };
  }

  return {
    ...encounter,
    enemyHp,
    playerHp,
    guardedNextBoost,
    turn: turn + 1,
    logs: logs.slice(-14)
  };
}

export function computeWorldBattleRewards(
  encounter: ActiveWorldEncounter,
  realmQiRequired: number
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
  const region = WORLD_REGION_MAP[encounter.regionId] || WORLD_REGIONS[0];
  const rIdx = region.index;
  const energyMult = encounter.usedEnergy ? 1.85 : 1.0;

  if (encounter.kind === 'league') {
    const stage = DAO_LEAGUE_STAGES[encounter.leagueStageIndex || 0] || DAO_LEAGUE_STAGES[0];
    return {
      stones: stage.rewardStones,
      qi: Math.round(realmQiRequired * 0.45),
      xp: stage.rewardXp,
      power: 350 + (encounter.leagueStageIndex || 0) * 180,
      herbs: 8,
      essence: 6,
      monsterXp: 240,
      sealDropTier: 'imperial'
    };
  }

  if (encounter.kind === 'gym') {
    return {
      stones: Math.round((160 + rIdx * 240) * 1.4),
      qi: Math.round(realmQiRequired * 0.35),
      xp: 120 + rIdx * 55,
      power: 45 + rIdx * 48,
      herbs: 4 + rIdx,
      essence: 3 + rIdx,
      monsterXp: 110 + rIdx * 35,
      sealDropTier: rIdx >= 4 ? 'imperial' : 'jade'
    };
  }

  const kindMult = encounter.kind === 'rogue' ? 1.25 : encounter.kind === 'bandit' ? 1.15 : 1.0;
  const stones = Math.round((32 + rIdx * 42) * energyMult * kindMult);
  const qi = Math.round(Math.max(25, realmQiRequired * 0.1) * energyMult * kindMult);
  const xp = Math.round((18 + rIdx * 11) * energyMult * kindMult);
  const power = Math.round((6 + rIdx * 7) * energyMult * kindMult);
  const herbs = encounter.kind === 'monster' ? Math.max(1, Math.round((1 + rIdx * 0.5) * energyMult)) : 0;
  const essence = Math.max(0, encounter.usedEnergy ? Math.round(1 + rIdx * 0.4) : 0);
  const monsterXp = Math.round((22 + rIdx * 14) * energyMult);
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
