import { AvatarSeed, ElementType } from '../types/game';
import { PlaneDef, V7GameState, ZoneDef, ZoneFoeDef, ZoneNodeKey } from '../types/v7';
import { ELEMENT_LIST } from './realms';
import { mulberry32 } from './worldJourney';

export const DEFAULT_V7_SEED = 777800;
export const MAX_STAGES_PER_PLANE = 10;

export const BASE_STAGE_QI: readonly number[] = [
  1_200,
  4_500,
  14_000,
  42_000,
  120_000,
  320_000,
  820_000,
  2_000_000,
  5_000_000
];

export const PLANES: readonly PlaneDef[] = [
  {
    index: 0,
    id: 'earth',
    name: 'Earth Plane',
    subtitle: 'Linear Foundation',
    exponent: 1,
    curveLabel: 'Linear (^1)',
    targetPaceLabel: '~1 mo campaign',
    campaignZones: 100,
    qiScaleMult: 1.0,
    basePower: 100,
    powerCoeff: 65,
    guardianName: 'Sovereign Terran',
    guardianTitle: 'Warden of the Earth Gate',
    guardianElement: 'earth',
    guardianMove: 'Continental Sever',
    stageNames: [
      'Breath Awakening',
      'Body Tempering',
      'Meridian Opening',
      'Spirit Gathering',
      'Cloud Foundation',
      'Core Condensation',
      'Iron Vessel',
      'Jade Marrow',
      'Earth Sovereign',
      'Gatebreaker Peak'
    ],
    accentHex: '#1f7a5c',
    skyTopHex: '#dbece2',
    skyBottomHex: '#efeadd',
    palettes: [
      {
        name: 'Emerald Meadow',
        groundHex: '#cbe0bc',
        groundAltHex: '#bdd6ad',
        pathHex: '#e7d5ad',
        grassHex: '#5ca05d',
        grassHighlightHex: '#84c777',
        treeTopHex: '#2f6d46',
        treeSideHex: '#1f4f32',
        waterHex: '#59a6c8',
        waterRimHex: '#9ad0e6',
        borderHex: '#4f6d4a'
      },
      {
        name: 'Bamboo Hollow',
        groundHex: '#c6dac1',
        groundAltHex: '#b7cfb1',
        pathHex: '#e0d3b3',
        grassHex: '#478d5f',
        grassHighlightHex: '#6cb882',
        treeTopHex: '#245d43',
        treeSideHex: '#17402e',
        waterHex: '#4d98b0',
        waterRimHex: '#8ac9dc',
        borderHex: '#3f5f4b'
      },
      {
        name: 'Amber Canyon',
        groundHex: '#e4cfab',
        groundAltHex: '#dac096',
        pathHex: '#f1e4c9',
        grassHex: '#9ca84c',
        grassHighlightHex: '#c1cc6d',
        treeTopHex: '#925d2c',
        treeSideHex: '#6e421d',
        waterHex: '#4d8da6',
        waterRimHex: '#92c4d6',
        borderHex: '#7d5b34'
      },
      {
        name: 'Misty Highlands',
        groundHex: '#d2d8cb',
        groundAltHex: '#c4ccb9',
        pathHex: '#e3dac8',
        grassHex: '#648f6e',
        grassHighlightHex: '#8db896',
        treeTopHex: '#415c50',
        treeSideHex: '#2c4138',
        waterHex: '#669eb8',
        waterRimHex: '#a3cfe3',
        borderHex: '#56645a'
      }
    ]
  },
  {
    index: 1,
    id: 'mirror_earth',
    name: 'Verdant Mirror',
    subtitle: 'Second Earth • Reflected Qi',
    exponent: 2,
    curveLabel: 'Quadratic (^2)',
    targetPaceLabel: '~2 mo ascent',
    campaignZones: 150,
    qiScaleMult: 2.4,
    basePower: 800,
    powerCoeff: 18,
    guardianName: 'Mirror Archon Veyla',
    guardianTitle: 'Keeper of the Twin Horizon',
    guardianElement: 'water',
    guardianMove: 'Glass-Tide Verdict',
    stageNames: [
      'Mirror Ripple',
      'Echoed Pulse',
      'Twin Meridian',
      'Silver Reflection',
      'Prism Core',
      'Refracted Spirit',
      'Glass Vessel',
      'Dew Domain',
      'Twin Monarch',
      'Horizon Break'
    ],
    accentHex: '#0e7490',
    skyTopHex: '#d4eaf2',
    skyBottomHex: '#e7f2f2',
    palettes: [
      {
        name: 'Prism Glade',
        groundHex: '#bddcd8',
        groundAltHex: '#afd1cc',
        pathHex: '#dce8e6',
        grassHex: '#3f9995',
        grassHighlightHex: '#6ac4bf',
        treeTopHex: '#1f646e',
        treeSideHex: '#15464d',
        waterHex: '#3989b8',
        waterRimHex: '#80c2e6',
        borderHex: '#3a666c'
      },
      {
        name: 'Silver Marsh',
        groundHex: '#ccd8e0',
        groundAltHex: '#becdd6',
        pathHex: '#e7edf0',
        grassHex: '#528ea6',
        grassHighlightHex: '#7eb7cd',
        treeTopHex: '#355670',
        treeSideHex: '#253d50',
        waterHex: '#4f7bb5',
        waterRimHex: '#93b6e3',
        borderHex: '#4c5f70'
      },
      {
        name: 'Jade Reflection',
        groundHex: '#c3ddd0',
        groundAltHex: '#b4d2c3',
        pathHex: '#e2ebe2',
        grassHex: '#459e7d',
        grassHighlightHex: '#6fc8a6',
        treeTopHex: '#23664f',
        treeSideHex: '#174737',
        waterHex: '#3798ad',
        waterRimHex: '#7fd0e0',
        borderHex: '#3d6355'
      }
    ]
  },
  {
    index: 2,
    id: 'empyrean',
    name: 'Empyrean Vault',
    subtitle: 'Cloud-Sea Sanctuaries',
    exponent: 3,
    curveLabel: 'Cubic (^3)',
    targetPaceLabel: '~1 mo realm',
    campaignZones: 150,
    qiScaleMult: 3.6,
    basePower: 25_000,
    powerCoeff: 4.5,
    guardianName: 'Sky Warden Aurelius',
    guardianTitle: 'Commander of the Brass Vault',
    guardianElement: 'metal',
    guardianMove: 'Gilded Vault Crash',
    stageNames: [
      'Gale Step',
      'Cumulus Veins',
      'Bronze Pinion',
      'Cloud Crest',
      'Nimbus Core',
      'Sunward Forge',
      'Vault Herald',
      'Tempest Crown',
      'Empyrean Lord',
      'Zenith Seal'
    ],
    accentHex: '#b8862d',
    skyTopHex: '#f4ecd2',
    skyBottomHex: '#faf6e8',
    palettes: [
      {
        name: 'Gilded Terrace',
        groundHex: '#e8dec0',
        groundAltHex: '#ded1ad',
        pathHex: '#f6f0de',
        grassHex: '#b59d43',
        grassHighlightHex: '#d9c468',
        treeTopHex: '#8d6d24',
        treeSideHex: '#664d16',
        waterHex: '#7cb5d6',
        waterRimHex: '#b8ddf2',
        borderHex: '#826b36'
      },
      {
        name: 'Alabaster Cloud',
        groundHex: '#e2e6ee',
        groundAltHex: '#d3d9e6',
        pathHex: '#f5f6fa',
        grassHex: '#889ec4',
        grassHighlightHex: '#aec2e3',
        treeTopHex: '#5a6d91',
        treeSideHex: '#3f4e69',
        waterHex: '#5fa0d9',
        waterRimHex: '#a3cff5',
        borderHex: '#5d6b82'
      },
      {
        name: 'Sunlit Spire',
        groundHex: '#ebd7b5',
        groundAltHex: '#e0c79e',
        pathHex: '#f8eed9',
        grassHex: '#c28544',
        grassHighlightHex: '#e3ad6f',
        treeTopHex: '#8c4b23',
        treeSideHex: '#663416',
        waterHex: '#68a2c2',
        waterRimHex: '#a5cde3',
        borderHex: '#7e5534'
      }
    ]
  },
  {
    index: 3,
    id: 'starweave',
    name: 'Starweave Expanse',
    subtitle: 'Woven Constellation Fields',
    exponent: 4,
    curveLabel: 'Quartic (^4)',
    targetPaceLabel: '~1 mo realm',
    campaignZones: 150,
    qiScaleMult: 5.0,
    basePower: 500_000,
    powerCoeff: 0.85,
    guardianName: 'Constellation Weaver Nyx',
    guardianTitle: 'Mistress of the Silver Thread',
    guardianElement: 'wood',
    guardianMove: 'Spindle of Seven Stars',
    stageNames: [
      'Loom Glimmer',
      'Thread Bearer',
      'Star Knot',
      'Nebula Marrow',
      'Lantern Core',
      'Orbit Weaver',
      'Twilit Braid',
      'Comet Mantle',
      'Starweave Sage',
      'Eclipse Sovereign'
    ],
    accentHex: '#6427c9',
    skyTopHex: '#ded5f2',
    skyBottomHex: '#efe9f7',
    palettes: [
      {
        name: 'Amethyst Field',
        groundHex: '#d5cce8',
        groundAltHex: '#c7bcde',
        pathHex: '#ebe5f7',
        grassHex: '#7b62b8',
        grassHighlightHex: '#a38cde',
        treeTopHex: '#4f3585',
        treeSideHex: '#372361',
        waterHex: '#5974c7',
        waterRimHex: '#96aae8',
        borderHex: '#534375'
      },
      {
        name: 'Indigo Drift',
        groundHex: '#c7d0eb',
        groundAltHex: '#b6c2e3',
        pathHex: '#e3e8f7',
        grassHex: '#5670ba',
        grassHighlightHex: '#809ae0',
        treeTopHex: '#344780',
        treeSideHex: '#23315c',
        waterHex: '#4e91c9',
        waterRimHex: '#90c3ed',
        borderHex: '#414f75'
      },
      {
        name: 'Silver Orchid',
        groundHex: '#dcd0e6',
        groundAltHex: '#cfbfe0',
        pathHex: '#f1eaf7',
        grassHex: '#9466ad',
        grassHighlightHex: '#b98fd1',
        treeTopHex: '#633c7d',
        treeSideHex: '#462859',
        waterHex: '#6882c9',
        waterRimHex: '#a6b8eb',
        borderHex: '#624873'
      }
    ]
  },
  {
    index: 4,
    id: 'law_loom',
    name: 'Loom of Law',
    subtitle: 'Edict-Carved Pillars',
    exponent: 5,
    curveLabel: 'Quintic (^5)',
    targetPaceLabel: '~1 mo realm',
    campaignZones: 150,
    qiScaleMult: 6.5,
    basePower: 10_000_000,
    powerCoeff: 0.18,
    guardianName: 'Arbiter Chronos',
    guardianTitle: 'Magistrate of the Fifth Edict',
    guardianElement: 'metal',
    guardianMove: 'Decree of Halt',
    stageNames: [
      'Glyph Scribe',
      'First Clause',
      'Weight of Ink',
      'Pillar Bound',
      'Edict Core',
      'Scale Keeper',
      'Axiom Pulse',
      'Clockwork Seal',
      'High Arbiter',
      'Final Decree'
    ],
    accentHex: '#334155',
    skyTopHex: '#d7dde6',
    skyBottomHex: '#eceff4',
    palettes: [
      {
        name: 'Slate Courtyard',
        groundHex: '#cfd6de',
        groundAltHex: '#c1c9d4',
        pathHex: '#ebeff2',
        grassHex: '#5e768c',
        grassHighlightHex: '#849fb8',
        treeTopHex: '#3d4f61',
        treeSideHex: '#2a3745',
        waterHex: '#4a7fa3',
        waterRimHex: '#8cb6d4',
        borderHex: '#485663'
      },
      {
        name: 'Bronze Archive',
        groundHex: '#d9d0c1',
        groundAltHex: '#ccc1af',
        pathHex: '#f0ebe1',
        grassHex: '#87795c',
        grassHighlightHex: '#ad9f80',
        treeTopHex: '#5c503a',
        treeSideHex: '#423828',
        waterHex: '#55879c',
        waterRimHex: '#92bdd1',
        borderHex: '#5e5545'
      }
    ]
  },
  {
    index: 5,
    id: 'prime_ember',
    name: 'Prime Ember',
    subtitle: 'First Flame Forge',
    exponent: 6,
    curveLabel: 'Sextic (^6)',
    targetPaceLabel: '~1 mo realm',
    campaignZones: 150,
    qiScaleMult: 8.5,
    basePower: 200_000_000,
    powerCoeff: 0.04,
    guardianName: 'Origin Flame Solis',
    guardianTitle: 'Sovereign of the First Spark',
    guardianElement: 'fire',
    guardianMove: 'Genesis Crucible',
    stageNames: [
      'Kindled Dust',
      'Warm Pulse',
      'Cinder Marrow',
      'Hearth Core',
      'Forge Vein',
      'Solar Crown',
      'Crucible Soul',
      'Radiant Ash',
      'Ember Sovereign',
      'Unburnt Origin'
    ],
    accentHex: '#b53a2d',
    skyTopHex: '#f5d9cf',
    skyBottomHex: '#faf0eb',
    palettes: [
      {
        name: 'Cinder Terrace',
        groundHex: '#e6c8ba',
        groundAltHex: '#dab7a7',
        pathHex: '#f7e6de',
        grassHex: '#bf6545',
        grassHighlightHex: '#e38c6d',
        treeTopHex: '#8a3724',
        treeSideHex: '#632517',
        waterHex: '#d4743b',
        waterRimHex: '#f2ad74',
        borderHex: '#7d4131'
      },
      {
        name: 'Dawn Basalt',
        groundHex: '#d6c7c5',
        groundAltHex: '#c9b7b4',
        pathHex: '#f0e5e3',
        grassHex: '#a35852',
        grassHighlightHex: '#c97f79',
        treeTopHex: '#6e322e',
        treeSideHex: '#4f221f',
        waterHex: '#c96240',
        waterRimHex: '#eb9d81',
        borderHex: '#6b4340'
      }
    ]
  }
];

export function getPlaneDef(planeIndex: number): PlaneDef {
  const safe = Math.max(0, Math.min(PLANES.length - 1, Math.floor(planeIndex)));
  return PLANES[safe];
}

export function getPlaneRecPower(planeIndex: number, zoneNumber: number): number {
  const plane = getPlaneDef(planeIndex);
  const z = Math.max(1, Math.floor(zoneNumber));
  return Math.round(plane.basePower + plane.powerCoeff * Math.pow(z, plane.exponent));
}

export function getStageQiRequired(planeIndex: number, stageIndex: number): number {
  const plane = getPlaneDef(planeIndex);
  const s = Math.max(0, Math.min(BASE_STAGE_QI.length - 1, Math.floor(stageIndex)));
  return Math.round(BASE_STAGE_QI[s] * plane.qiScaleMult);
}

export function getStagePowerBase(planeIndex: number, stageIndex: number): number {
  const plane = getPlaneDef(planeIndex);
  const s = Math.max(0, Math.min(MAX_STAGES_PER_PLANE - 1, Math.floor(stageIndex)));
  const earthStageBase = Math.round(120 * Math.pow(1.52, s));
  return Math.round(earthStageBase * Math.pow(1.85, plane.index) * (plane.index === 0 ? 1 : Math.pow(plane.basePower / 100, 0.55)));
}

export function hashZoneSeed(worldSeed: number, planeIndex: number, zoneNumber: number): number {
  let h = (Math.floor(worldSeed) ^ Math.imul(planeIndex + 1, 0x85ebca6b) ^ Math.imul(zoneNumber + 17, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeZoneKey(planeIndex: number, zoneNumber: number): string {
  return `${Math.max(0, Math.floor(planeIndex))}:${Math.max(1, Math.floor(zoneNumber))}`;
}

export function makeNodeStarKey(planeIndex: number, zoneNumber: number, nodeKey: ZoneNodeKey): string {
  return `${makeZoneKey(planeIndex, zoneNumber)}:${nodeKey}`;
}

export function makeTreasureKey(planeIndex: number, zoneNumber: number, x: number, y: number): string {
  return `${makeZoneKey(planeIndex, zoneNumber)}:${x},${y}`;
}

const ZONE_PREFIXES = [
  'Whispering', 'Emerald', 'Sunlit', 'Mistveil', 'Saffron', 'Silver',
  'Hollow', 'Crimson', 'Jade', 'Windcarved', 'Frost', 'Ashen',
  'Amber', 'Gilded', 'Lantern', 'Cloud', 'Mossy', 'Copper',
  'Twilight', 'Quiet', 'Briar', 'Dawn', 'Cobalt', 'Ochre'
];
const ZONE_LANDFORMS = [
  'Glade', 'Terrace', 'Crossing', 'Ridge', 'Hollow', 'Basin',
  'Orchard', 'Bridge', 'Clearing', 'Steppe', 'Valley', 'Overlook',
  'Bend', 'Meadow', 'Courtyard', 'Path', 'Spire', 'Garden'
];
const FOE_FIRST = [
  'Rowan', 'Mira', 'Corin', 'Sera', 'Bram', 'Talia', 'Gideon', 'Linnea',
  'Dorian', 'Fiona', 'Kael', 'Nora', 'Orson', 'Rhea', 'Silas', 'Vesper',
  'Alden', 'Lyra', 'Jude', 'Maya', 'Caleb', 'Iris', 'Wren', 'Tomas'
];
const FOE_LAST = [
  'Reed', 'Flint', 'Moss', 'Ashford', 'Thorne', 'Hawke', 'Calder', 'Vance',
  'Mercer', 'Hale', 'Pike', 'Winters', 'Gale', 'Stone', 'Cinder', 'Cross'
];
const BOSS_TITLES = [
  'Pagoda Keeper', 'Zone Warden', 'Gate Captain', 'Hall Master', 'Ridge Champion'
];
const NODE_MOVES: Record<ElementType, string[]> = {
  wood: ['Briar Snap', 'Canopy Cleave', 'Emerald Lash', 'Root Crush'],
  fire: ['Cinder Fang', 'Solar Flick', 'Furnace Palm', 'Ember Burst'],
  earth: ['Pebble Barrage', 'Quarry Slam', 'Granite Guard', 'Ridge Drop'],
  water: ['Ripple Kick', 'Frost Lance', 'Tidal Coil', 'Mist Sweep'],
  metal: ['Steel Draw', 'Iron Edge', 'Silver Thrust', 'Arc Cut']
};
const ROBES_BY_EL: Record<ElementType, string> = {
  wood: '#255a45',
  fire: '#8f2d23',
  earth: '#714d29',
  water: '#1e4f63',
  metal: '#3f4b5e'
};
const TRIMS_BY_EL: Record<ElementType, string> = {
  wood: '#86efac',
  fire: '#fdba74',
  earth: '#fcd34d',
  water: '#67e8f9',
  metal: '#e2e8f0'
};

function makeSeededAvatar(rng: () => number, element: ElementType, isBoss: boolean): AvatarSeed {
  return {
    hairStyle: Math.floor(rng() * 4) as 0 | 1 | 2 | 3,
    hairColor: isBoss ? '#e2e8f0' : rng() > 0.5 ? '#1f2421' : '#3c2a2e',
    robeColor: ROBES_BY_EL[element],
    robeTrim: isBoss ? '#f59e0b' : TRIMS_BY_EL[element],
    skinTone: rng() > 0.5 ? '#f5e0cc' : '#e7c6aa',
    ornament: isBoss ? 'crown' : rng() > 0.5 ? 'ribbon' : 'pin',
    genderPresentation: rng() > 0.5 ? 'm' : 'f',
    expression: isBoss ? 'fierce' : rng() > 0.5 ? 'calm' : 'serene'
  };
}

export function getZoneDef(planeIndex: number, zoneNumber: number, worldSeed = DEFAULT_V7_SEED): ZoneDef {
  const plane = getPlaneDef(planeIndex);
  const z = Math.max(1, Math.floor(zoneNumber));
  const rng = mulberry32(hashZoneSeed(worldSeed, plane.index, z));
  const recPower = getPlaneRecPower(plane.index, z);
  const prefix = ZONE_PREFIXES[Math.floor(rng() * ZONE_PREFIXES.length)];
  const landform = ZONE_LANDFORMS[Math.floor(rng() * ZONE_LANDFORMS.length)];
  const zoneElement = ELEMENT_LIST[Math.floor(rng() * ELEMENT_LIST.length)];
  const biomeIndex = Math.floor(rng() * plane.palettes.length);

  const makeFoe = (nodeKey: ZoneNodeKey, mult: number): ZoneFoeDef => {
    const isBoss = nodeKey === 'G';
    const el = isBoss ? zoneElement : ELEMENT_LIST[Math.floor(rng() * ELEMENT_LIST.length)];
    const moves = NODE_MOVES[el];
    const fn = FOE_FIRST[Math.floor(rng() * FOE_FIRST.length)];
    const ln = FOE_LAST[Math.floor(rng() * FOE_LAST.length)];
    const title = isBoss
      ? BOSS_TITLES[Math.floor(rng() * BOSS_TITLES.length)]
      : nodeKey === '1'
        ? 'Trail Scout'
        : nodeKey === '2'
          ? 'Bandit Adept'
          : 'Rival Blade';
    return {
      name: isBoss ? `Master ${fn} ${ln}` : `${fn} ${ln}`,
      title,
      element: el,
      moveName: moves[Math.floor(rng() * moves.length)],
      power: Math.max(50, Math.round(recPower * mult)),
      avatar: makeSeededAvatar(rng, el, isBoss)
    };
  };

  const boss = makeFoe('G', 1.38);

  return {
    planeIndex: plane.index,
    planeId: plane.id,
    zoneNumber: z,
    zoneKey: makeZoneKey(plane.index, z),
    name: `${prefix} ${landform}`,
    biomeIndex,
    element: zoneElement,
    recPower,
    isEndless: z > plane.campaignZones,
    bossName: boss.name,
    bossTitle: boss.title,
    nodes: {
      '1': makeFoe('1', 0.85),
      '2': makeFoe('2', 1.0),
      '3': makeFoe('3', 1.18),
      G: boss
    }
  };
}

export function createDefaultPlayerAvatar(element: ElementType): AvatarSeed {
  return {
    hairStyle: 2,
    hairColor: '#1f2421',
    robeColor: ROBES_BY_EL[element],
    robeTrim: '#d6a442',
    skinTone: '#f5e0cc',
    ornament: 'ribbon',
    genderPresentation: 'm',
    expression: 'calm'
  };
}

export function createInitialV7State(worldSeed = DEFAULT_V7_SEED): V7GameState {
  const now = Date.now();
  const initialElement: ElementType = 'wood';
  const avatar = createDefaultPlayerAvatar(initialElement);
  const startPower = getStagePowerBase(0, 0);

  return {
    version: 7,
    generation: 1,
    level: 1,
    qi: 0,
    totalQiEarned: 0,
    spiritStones: 80,
    cultivators: [
      {
        id: 'self',
        isSelf: true,
        name: 'Self',
        realmIndex: 0,
        cultivationPower: startPower,
        roots: [initialElement],
        avatar
      }
    ],
    combatPower: startPower,
    worldSeed,
    planeIndex: 0,
    highestPlaneIndex: 0,
    ascensionCount: 0,
    stageIndex: 0,
    playerElement: initialElement,
    playerAvatar: avatar,
    currentZoneNumber: 1,
    playerTileX: 1,
    playerTileY: 4,
    playerFacing: 'right',
    highestUnlockedZoneByPlane: { 0: 1 },
    zoneStars: {},
    openedTreasureKeys: [],
    spoilsQiBank: 0,
    spoilsPowerBank: 0,
    compositedPower: 0,
    totalSpoilsComposited: 0,
    winStreak: 0,
    bestWinStreak: 0,
    battlesWon: 0,
    bossesCleared: 0,
    totalTaps: 0,
    spiritHerbs: 4,
    spiritSeals: {
      basic: 4,
      jade: 1,
      imperial: 0
    },
    bondedBeast: null,
    bestiarySpeciesIds: [],
    disciples: [],
    activeBattle: null,
    preferences: {
      autoCompositeSpoils: false,
      showFloatingText: true
    },
    lastSavedAt: now,
    createdAt: now
  };
}
