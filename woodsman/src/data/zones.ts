import { ZoneDef } from '../types/game';

export const ZONES: ZoneDef[] = [
  {
    id: 'homestead_outpost',
    name: 'Homestead Outpost',
    regionLabel: 'Safe Frontier Camp',
    levelMin: 1,
    levelMax: 100,
    isSafeTown: true,
    width: 1600,
    height: 760,
    groundY: 590,
    skyTop: '#243447',
    skyBottom: '#6a5b46',
    horizonColor: '#c79758',
    mtnBack: '#39464f',
    mtnMid: '#2d3f35',
    forestFront: '#223326',
    groundTop: '#5e7340',
    groundBody: '#3d3022',
    weather: 'mist',
    platforms: [
      { x: 0, y: 590, w: 1600, h: 170, style: 'ground' },
      { x: 260, y: 465, w: 280, h: 22, style: 'timber', oneWay: true },
      { x: 640, y: 430, w: 320, h: 22, style: 'timber', oneWay: true },
      { x: 1060, y: 465, w: 280, h: 22, style: 'timber', oneWay: true },
      { x: 450, y: 330, w: 240, h: 20, style: 'timber', oneWay: true },
      { x: 910, y: 330, w: 240, h: 20, style: 'timber', oneWay: true }
    ],
    ladders: [
      { x: 400, topY: 465, bottomY: 590, style: 'rope' },
      { x: 800, topY: 430, bottomY: 590, style: 'rope' },
      { x: 560, topY: 330, bottomY: 465, style: 'rope' },
      { x: 1030, topY: 330, bottomY: 465, style: 'rope' }
    ],
    portals: [
      { id: 'p_east', x: 1470, y: 590, toZoneId: 'appalachian_hollow', label: 'Appalachian Hollow (Lv.1–7)' }
    ],
    nodes: [
      { id: 'n_home_1', x: 180, y: 590, kind: 'timber', label: 'Stack of Cedar Logs' },
      { id: 'n_home_2', x: 570, y: 330, kind: 'spiritHerb', label: 'Camp Herb Planter' }
    ],
    mobs: [],
    lore: 'Warm log outpost where Manifest pioneers trade pelts, temper blades with Enhancement Points, and cook venison before stepping into the Dao-awakened wilds.'
  },
  {
    id: 'appalachian_hollow',
    name: 'Appalachian Hollow',
    regionLabel: 'Blue Ridge Trail • Lv.1–7',
    levelMin: 1,
    levelMax: 7,
    width: 2200,
    height: 760,
    groundY: 590,
    skyTop: '#2b3228',
    skyBottom: '#6f6241',
    horizonColor: '#b58a4c',
    mtnBack: '#3c4237',
    mtnMid: '#2d392b',
    forestFront: '#202b1e',
    groundTop: '#56643a',
    groundBody: '#352b20',
    weather: 'mist',
    platforms: [
      { x: 0, y: 590, w: 2200, h: 170, style: 'ground' },
      { x: 240, y: 465, w: 300, h: 22, style: 'timber', oneWay: true },
      { x: 640, y: 425, w: 280, h: 22, style: 'moss', oneWay: true },
      { x: 1020, y: 470, w: 300, h: 22, style: 'timber', oneWay: true },
      { x: 1420, y: 430, w: 300, h: 22, style: 'moss', oneWay: true },
      { x: 460, y: 320, w: 260, h: 20, style: 'timber', oneWay: true },
      { x: 1180, y: 325, w: 260, h: 20, style: 'timber', oneWay: true }
    ],
    ladders: [
      { x: 390, topY: 465, bottomY: 590, style: 'rope' },
      { x: 780, topY: 425, bottomY: 590, style: 'vine' },
      { x: 1170, topY: 470, bottomY: 590, style: 'rope' },
      { x: 590, topY: 320, bottomY: 465, style: 'rope' },
      { x: 1310, topY: 325, bottomY: 470, style: 'vine' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'homestead_outpost', label: 'Homestead Outpost (Safe)' },
      { id: 'p_east', x: 2090, y: 590, toZoneId: 'pine_barrens_mire', label: 'Pine Barrens Mire (Lv.7–14)' }
    ],
    nodes: [
      { id: 'ah_1', x: 340, y: 465, kind: 'timber', label: 'Spirit Pine' },
      { id: 'ah_2', x: 750, y: 425, kind: 'ginseng', label: 'Wild Ginseng' },
      { id: 'ah_3', x: 1260, y: 325, kind: 'ironOre', label: 'Creek Iron Vein' },
      { id: 'ah_4', x: 1580, y: 430, kind: 'spiritHerb', label: 'Mountain Mint' }
    ],
    mobs: [
      { id: 'mob_briar_boar', name: 'Briar Boar', hp: 110, damage: 14, xp: 34, qi: 18, gold: 18, speed: 95, size: 1.0, bodyColor: '#6d3b2d', accentColor: '#c9a27e', style: 'boar' },
      { id: 'mob_ridge_wolf', name: 'Ridge Wolf', hp: 140, damage: 18, xp: 42, qi: 22, gold: 22, speed: 135, size: 1.0, bodyColor: '#525866', accentColor: '#94a3b8', style: 'wolf' },
      { id: 'mob_timber_bandit', name: 'Poacher Lookout', hp: 165, damage: 21, xp: 48, qi: 24, gold: 28, speed: 105, size: 1.0, bodyColor: '#4b5542', accentColor: '#d97706', style: 'bandit' }
    ],
    boss: {
      id: 'boss_briar_brute',
      name: 'Briar-Back Village Brute',
      hp: 1400,
      damage: 42,
      xp: 380,
      qi: 240,
      gold: 320,
      speed: 82,
      size: 1.95,
      bodyColor: '#5d6b58',
      accentColor: '#3f6212',
      style: 'treant',
      spawnX: 1790,
      spawnY: 590
    },
    lore: 'An old logging village swallowed by mist when the first Meridian crack opened beneath the creek.'
  },
  {
    id: 'pine_barrens_mire',
    name: 'Pine Barrens Mire',
    regionLabel: 'Jersey Bog • Lv.7–14',
    levelMin: 7,
    levelMax: 14,
    width: 2200,
    height: 760,
    groundY: 590,
    skyTop: '#16282b',
    skyBottom: '#395550',
    horizonColor: '#75a694',
    mtnBack: '#1f3638',
    mtnMid: '#183029',
    forestFront: '#11241c',
    groundTop: '#3e5e46',
    groundBody: '#25261e',
    weather: 'rain',
    platforms: [
      { x: 0, y: 590, w: 2200, h: 170, style: 'ground' },
      { x: 260, y: 465, w: 300, h: 22, style: 'moss', oneWay: true },
      { x: 680, y: 430, w: 310, h: 22, style: 'timber', oneWay: true },
      { x: 1120, y: 465, w: 280, h: 22, style: 'moss', oneWay: true },
      { x: 1500, y: 420, w: 320, h: 22, style: 'timber', oneWay: true },
      { x: 500, y: 315, w: 270, h: 20, style: 'moss', oneWay: true },
      { x: 1240, y: 315, w: 270, h: 20, style: 'moss', oneWay: true }
    ],
    ladders: [
      { x: 410, topY: 465, bottomY: 590, style: 'vine' },
      { x: 830, topY: 430, bottomY: 590, style: 'rope' },
      { x: 1260, topY: 465, bottomY: 590, style: 'vine' },
      { x: 640, topY: 315, bottomY: 465, style: 'vine' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'appalachian_hollow', label: 'Appalachian Hollow' },
      { id: 'p_east', x: 2090, y: 590, toZoneId: 'ozark_spirit_caverns', label: 'Ozark Spirit Caverns (Lv.14–22)' }
    ],
    nodes: [
      { id: 'pb_1', x: 380, y: 465, kind: 'spiritHerb', label: 'Bog Lotus' },
      { id: 'pb_2', x: 850, y: 430, kind: 'timber', label: 'Cedar Snag' },
      { id: 'pb_3', x: 1380, y: 315, kind: 'ginseng', label: 'Mire Ginseng' }
    ],
    mobs: [
      { id: 'mob_bog_wisp', name: 'Lantern Wisp', hp: 260, damage: 28, xp: 68, qi: 36, gold: 34, speed: 120, size: 0.95, bodyColor: '#2dd4bf', accentColor: '#ccfbf1', style: 'wisp' },
      { id: 'mob_mire_boar', name: 'Peat-Tusk Boar', hp: 320, damage: 32, xp: 76, qi: 38, gold: 38, speed: 105, size: 1.08, bodyColor: '#3f3f46', accentColor: '#65a30d', style: 'boar' },
      { id: 'mob_swamp_wolf', name: 'Moss Stalker', hp: 350, damage: 36, xp: 82, qi: 40, gold: 42, speed: 145, size: 1.05, bodyColor: '#365314', accentColor: '#a3e635', style: 'wolf' }
    ],
    boss: {
      id: 'boss_mire_fiend',
      name: 'Jersey Mire Fiend',
      hp: 2800,
      damage: 66,
      xp: 680,
      qi: 420,
      gold: 540,
      speed: 108,
      size: 2.0,
      bodyColor: '#1e3a3a',
      accentColor: '#4ade80',
      style: 'wendigo',
      spawnX: 1790,
      spawnY: 590
    },
    lore: 'Pitch-pine fog hides cedar bog bridges and lanterns that lure hikers off the old sandy road.'
  },
  {
    id: 'ozark_spirit_caverns',
    name: 'Ozark Spirit Caverns',
    regionLabel: 'Limestone Deep • Lv.14–22',
    levelMin: 14,
    levelMax: 22,
    width: 2200,
    height: 760,
    groundY: 590,
    skyTop: '#141226',
    skyBottom: '#2d2647',
    horizonColor: '#7c5cbf',
    mtnBack: '#1f1b33',
    mtnMid: '#242038',
    forestFront: '#171525',
    groundTop: '#56526e',
    groundBody: '#282436',
    weather: 'mist',
    platforms: [
      { x: 0, y: 590, w: 2200, h: 170, style: 'ground' },
      { x: 240, y: 455, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 680, y: 410, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 1120, y: 455, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 1540, y: 415, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 460, y: 300, w: 260, h: 22, style: 'stone', oneWay: true },
      { x: 1290, y: 300, w: 260, h: 22, style: 'stone', oneWay: true }
    ],
    ladders: [
      { x: 390, topY: 455, bottomY: 590, style: 'chain' },
      { x: 830, topY: 410, bottomY: 590, style: 'chain' },
      { x: 1280, topY: 455, bottomY: 590, style: 'chain' },
      { x: 590, topY: 300, bottomY: 455, style: 'chain' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'pine_barrens_mire', label: 'Pine Barrens Mire' },
      { id: 'p_east', x: 2090, y: 590, toZoneId: 'great_plains_steppe', label: 'Great Plains Steppe (Lv.22–30)' }
    ],
    nodes: [
      { id: 'oz_1', x: 320, y: 455, kind: 'ironOre', label: 'Quartz-Iron Vein' },
      { id: 'oz_2', x: 800, y: 410, kind: 'starShard', label: 'Cavern Star-Shard' },
      { id: 'oz_3', x: 1410, y: 300, kind: 'spiritHerb', label: 'Glowcap Herb' }
    ],
    mobs: [
      { id: 'mob_cave_golem', name: 'Quartz Crawler', hp: 560, damage: 46, xp: 110, qi: 60, gold: 56, speed: 82, size: 1.15, bodyColor: '#6d28d9', accentColor: '#e879f9', style: 'golem' },
      { id: 'mob_cave_bear', name: 'Stone-Coat Bear', hp: 680, damage: 54, xp: 130, qi: 68, gold: 66, speed: 95, size: 1.25, bodyColor: '#3b3347', accentColor: '#c084fc', style: 'bear' },
      { id: 'mob_oz_wisp', name: 'Echo Lantern', hp: 480, damage: 50, xp: 115, qi: 72, gold: 58, speed: 130, size: 1.0, bodyColor: '#a78bfa', accentColor: '#f0abfc', style: 'wisp' }
    ],
    boss: {
      id: 'boss_ozark_grizzly',
      name: 'Obsidian Cavern Grizzly',
      hp: 4600,
      damage: 94,
      xp: 1100,
      qi: 680,
      gold: 880,
      speed: 96,
      size: 2.1,
      bodyColor: '#272033',
      accentColor: '#d946ef',
      style: 'bear',
      spawnX: 1790,
      spawnY: 590
    },
    lore: 'Echoing limestone halls where spirit quartz pools beneath ancient riverbeds.'
  },
  {
    id: 'great_plains_steppe',
    name: 'Great Plains Steppe',
    regionLabel: 'Tallgrass Horizon • Lv.22–30',
    levelMin: 22,
    levelMax: 30,
    width: 2300,
    height: 760,
    groundY: 590,
    skyTop: '#244572',
    skyBottom: '#d49a52',
    horizonColor: '#f5c26b',
    mtnBack: '#8f6940',
    mtnMid: '#705832',
    forestFront: '#4f4623',
    groundTop: '#a68c3e',
    groundBody: '#524024',
    weather: 'dust',
    platforms: [
      { x: 0, y: 590, w: 2300, h: 170, style: 'ground' },
      { x: 280, y: 465, w: 300, h: 22, style: 'timber', oneWay: true },
      { x: 740, y: 425, w: 320, h: 22, style: 'timber', oneWay: true },
      { x: 1200, y: 465, w: 300, h: 22, style: 'timber', oneWay: true },
      { x: 1620, y: 425, w: 320, h: 22, style: 'timber', oneWay: true },
      { x: 540, y: 315, w: 260, h: 20, style: 'timber', oneWay: true },
      { x: 1380, y: 315, w: 260, h: 20, style: 'timber', oneWay: true }
    ],
    ladders: [
      { x: 420, topY: 465, bottomY: 590, style: 'rope' },
      { x: 900, topY: 425, bottomY: 590, style: 'rope' },
      { x: 1350, topY: 465, bottomY: 590, style: 'rope' },
      { x: 1510, topY: 315, bottomY: 465, style: 'rope' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'ozark_spirit_caverns', label: 'Ozark Spirit Caverns' },
      { id: 'p_east', x: 2190, y: 590, toZoneId: 'rocky_timberline', label: 'Rocky Timberline (Lv.30–40)' }
    ],
    nodes: [
      { id: 'gp_1', x: 380, y: 465, kind: 'spiritHerb', label: 'Prairie Sage' },
      { id: 'gp_2', x: 930, y: 425, kind: 'ginseng', label: 'Sun-Root' },
      { id: 'gp_3', x: 1530, y: 315, kind: 'starShard', label: 'Sky-Stone Meteor' }
    ],
    mobs: [
      { id: 'mob_prairie_wolf', name: 'Storm Coyote', hp: 880, damage: 72, xp: 180, qi: 92, gold: 88, speed: 165, size: 1.05, bodyColor: '#a16207', accentColor: '#fef08a', style: 'wolf' },
      { id: 'mob_plains_bird', name: 'Gale Raptor', hp: 780, damage: 76, xp: 175, qi: 98, gold: 90, speed: 150, size: 1.15, bodyColor: '#0284c7', accentColor: '#fde047', style: 'bird' },
      { id: 'mob_rustler', name: 'Outlaw Rider', hp: 960, damage: 80, xp: 195, qi: 95, gold: 105, speed: 120, size: 1.05, bodyColor: '#78350f', accentColor: '#fbbf24', style: 'bandit' }
    ],
    boss: {
      id: 'boss_thunderbird',
      name: 'Prairie Thunderbird',
      hp: 7200,
      damage: 132,
      xp: 1650,
      qi: 1050,
      gold: 1300,
      speed: 135,
      size: 2.15,
      bodyColor: '#0c4a6e',
      accentColor: '#facc15',
      style: 'bird',
      spawnX: 1860,
      spawnY: 590
    },
    lore: 'Golden sea of grass charged with summer supercells and ancient wind meridians.'
  },
  {
    id: 'rocky_timberline',
    name: 'Rocky Timberline',
    regionLabel: 'Alpine Switchbacks • Lv.30–40',
    levelMin: 30,
    levelMax: 40,
    width: 2300,
    height: 760,
    groundY: 590,
    skyTop: '#1d324f',
    skyBottom: '#8fb4d4',
    horizonColor: '#dbeafe',
    mtnBack: '#48627d',
    mtnMid: '#31475c',
    forestFront: '#1d332d',
    groundTop: '#e2e8f0',
    groundBody: '#475569',
    weather: 'snow',
    platforms: [
      { x: 0, y: 590, w: 2300, h: 170, style: 'ground' },
      { x: 250, y: 455, w: 300, h: 24, style: 'ice', oneWay: true },
      { x: 690, y: 400, w: 300, h: 24, style: 'ice', oneWay: true },
      { x: 1130, y: 455, w: 300, h: 24, style: 'ice', oneWay: true },
      { x: 1550, y: 395, w: 320, h: 24, style: 'ice', oneWay: true },
      { x: 470, y: 295, w: 270, h: 22, style: 'ice', oneWay: true },
      { x: 1320, y: 285, w: 270, h: 22, style: 'ice', oneWay: true }
    ],
    ladders: [
      { x: 400, topY: 455, bottomY: 590, style: 'rope' },
      { x: 840, topY: 400, bottomY: 590, style: 'rope' },
      { x: 1280, topY: 455, bottomY: 590, style: 'rope' },
      { x: 600, topY: 295, bottomY: 455, style: 'chain' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'great_plains_steppe', label: 'Great Plains Steppe' },
      { id: 'p_east', x: 2190, y: 590, toZoneId: 'yellowstone_rift', label: 'Yellowstone Rift (Lv.40–50)' }
    ],
    nodes: [
      { id: 'rt_1', x: 350, y: 455, kind: 'ironOre', label: 'Alpine Silver Vein' },
      { id: 'rt_2', x: 820, y: 400, kind: 'timber', label: 'Frost-Pine Log' },
      { id: 'rt_3', x: 1450, y: 285, kind: 'starShard', label: 'Glacier Quartz' }
    ],
    mobs: [
      { id: 'mob_frost_wolf', name: 'White-Fang Wolf', hp: 1350, damage: 108, xp: 270, qi: 140, gold: 130, speed: 155, size: 1.1, bodyColor: '#cbd5e1', accentColor: '#38bdf8', style: 'wolf' },
      { id: 'mob_snow_bear', name: 'Timberline Grizzly', hp: 1650, damage: 122, xp: 300, qi: 155, gold: 150, speed: 105, size: 1.3, bodyColor: '#94a3b8', accentColor: '#e0f2fe', style: 'bear' },
      { id: 'mob_crag_golem', name: 'Granite Frost-Golem', hp: 1850, damage: 128, xp: 330, qi: 160, gold: 165, speed: 82, size: 1.25, bodyColor: '#475569', accentColor: '#7dd3fc', style: 'golem' }
    ],
    boss: {
      id: 'boss_yeti',
      name: 'Avalanche Yeti Patriarch',
      hp: 11000,
      damage: 185,
      xp: 2500,
      qi: 1600,
      gold: 1950,
      speed: 102,
      size: 2.2,
      bodyColor: '#e2e8f0',
      accentColor: '#0ea5e9',
      style: 'yeti',
      spawnX: 1860,
      spawnY: 590
    },
    lore: 'Above eleven thousand feet, thin cold air tempers lung Qi like quenched steel.'
  },
  {
    id: 'yellowstone_rift',
    name: 'Yellowstone Rift',
    regionLabel: 'Caldera Vents • Lv.40–50',
    levelMin: 40,
    levelMax: 50,
    width: 2300,
    height: 760,
    groundY: 590,
    skyTop: '#2e1612',
    skyBottom: '#9a4d22',
    horizonColor: '#fb923c',
    mtnBack: '#47251c',
    mtnMid: '#361c15',
    forestFront: '#26140f',
    groundTop: '#854d0e',
    groundBody: '#292524',
    weather: 'embers',
    platforms: [
      { x: 0, y: 590, w: 2300, h: 170, style: 'ground' },
      { x: 260, y: 455, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 700, y: 410, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 1160, y: 460, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 1580, y: 410, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 480, y: 300, w: 260, h: 22, style: 'stone', oneWay: true },
      { x: 1360, y: 295, w: 260, h: 22, style: 'stone', oneWay: true }
    ],
    ladders: [
      { x: 410, topY: 455, bottomY: 590, style: 'chain' },
      { x: 860, topY: 410, bottomY: 590, style: 'chain' },
      { x: 1310, topY: 460, bottomY: 590, style: 'chain' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'rocky_timberline', label: 'Rocky Timberline' },
      { id: 'p_east', x: 2190, y: 590, toZoneId: 'cascadia_canopy', label: 'Cascadia Canopy (Lv.50–62)' }
    ],
    nodes: [
      { id: 'ys_1', x: 380, y: 455, kind: 'ironOre', label: 'Sulfur-Iron Core' },
      { id: 'ys_2', x: 880, y: 410, kind: 'starShard', label: 'Caldera Crystal' },
      { id: 'ys_3', x: 1470, y: 295, kind: 'ginseng', label: 'Ember Ginseng' }
    ],
    mobs: [
      { id: 'mob_cinder_boar', name: 'Magma-Hide Boar', hp: 2200, damage: 156, xp: 410, qi: 220, gold: 210, speed: 120, size: 1.15, bodyColor: '#7c2d12', accentColor: '#fb923c', style: 'boar' },
      { id: 'mob_geyser_wisp', name: 'Thermal Spirit', hp: 1950, damage: 168, xp: 420, qi: 240, gold: 215, speed: 140, size: 1.1, bodyColor: '#ea580c', accentColor: '#fef08a', style: 'wisp' },
      { id: 'mob_basalt_golem', name: 'Basalt Sentinel', hp: 2600, damage: 175, xp: 460, qi: 250, gold: 240, speed: 88, size: 1.3, bodyColor: '#44403c', accentColor: '#f97316', style: 'golem' }
    ],
    boss: {
      id: 'boss_caldera_wyrm',
      name: 'Caldera Spirit Wyrm',
      hp: 16500,
      damage: 255,
      xp: 3600,
      qi: 2400,
      gold: 2900,
      speed: 120,
      size: 2.25,
      bodyColor: '#991b1b',
      accentColor: '#fbbf24',
      style: 'wyrm',
      spawnX: 1860,
      spawnY: 590
    },
    lore: 'Earth fire erupts beneath rainbow hot-springs, forging Core-stage meridians in steam and ash.'
  },
  {
    id: 'cascadia_canopy',
    name: 'Cascadia Canopy',
    regionLabel: 'Ancient Redwoods • Lv.50–62',
    levelMin: 50,
    levelMax: 62,
    width: 2300,
    height: 760,
    groundY: 590,
    skyTop: '#0f2922',
    skyBottom: '#356852',
    horizonColor: '#6ee7b7',
    mtnBack: '#14382c',
    mtnMid: '#122e22',
    forestFront: '#0a1f16',
    groundTop: '#365314',
    groundBody: '#2b1f16',
    weather: 'rain',
    platforms: [
      { x: 0, y: 590, w: 2300, h: 170, style: 'ground' },
      { x: 240, y: 455, w: 320, h: 24, style: 'redwood', oneWay: true },
      { x: 690, y: 390, w: 320, h: 24, style: 'redwood', oneWay: true },
      { x: 1140, y: 450, w: 320, h: 24, style: 'redwood', oneWay: true },
      { x: 1580, y: 385, w: 320, h: 24, style: 'redwood', oneWay: true },
      { x: 460, y: 280, w: 280, h: 22, style: 'redwood', oneWay: true },
      { x: 1350, y: 270, w: 280, h: 22, style: 'redwood', oneWay: true }
    ],
    ladders: [
      { x: 400, topY: 455, bottomY: 590, style: 'vine' },
      { x: 850, topY: 390, bottomY: 590, style: 'vine' },
      { x: 1300, topY: 450, bottomY: 590, style: 'vine' },
      { x: 600, topY: 280, bottomY: 455, style: 'vine' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'yellowstone_rift', label: 'Yellowstone Rift' },
      { id: 'p_east', x: 2190, y: 590, toZoneId: 'mojave_canyon', label: 'Mojave Canyon (Lv.62–75)' }
    ],
    nodes: [
      { id: 'cc_1', x: 350, y: 455, kind: 'timber', label: 'Old-Growth Redwood' },
      { id: 'cc_2', x: 840, y: 390, kind: 'spiritHerb', label: 'Dew-Fern Blossom' },
      { id: 'cc_3', x: 1470, y: 270, kind: 'ginseng', label: 'Millennium Root' }
    ],
    mobs: [
      { id: 'mob_redwood_treant', name: 'Mossbark Walker', hp: 3600, damage: 225, xp: 620, qi: 340, gold: 310, speed: 95, size: 1.3, bodyColor: '#3f6212', accentColor: '#86efac', style: 'treant' },
      { id: 'mob_rain_wolf', name: 'Cedar-Shadow Hound', hp: 3200, damage: 235, xp: 610, qi: 330, gold: 300, speed: 165, size: 1.15, bodyColor: '#1f2937', accentColor: '#34d399', style: 'wolf' },
      { id: 'mob_canopy_bird', name: 'Mist Osprey', hp: 3000, damage: 245, xp: 630, qi: 360, gold: 320, speed: 155, size: 1.2, bodyColor: '#047857', accentColor: '#a7f3d0', style: 'bird' }
    ],
    boss: {
      id: 'boss_redwood_guardian',
      name: 'Ancient Redwood Guardian',
      hp: 24000,
      damage: 345,
      xp: 5400,
      qi: 3600,
      gold: 4200,
      speed: 98,
      size: 2.35,
      bodyColor: '#365314',
      accentColor: '#4ade80',
      style: 'treant',
      spawnX: 1860,
      spawnY: 590
    },
    lore: 'Three-hundred-foot trunks hum with rain Qi so thick mortals hear their roots breathe.'
  },
  {
    id: 'mojave_canyon',
    name: 'Mojave Star Canyon',
    regionLabel: 'Red Mesa Basin • Lv.62–75',
    levelMin: 62,
    levelMax: 75,
    width: 2300,
    height: 760,
    groundY: 590,
    skyTop: '#2e1a36',
    skyBottom: '#c2693a',
    horizonColor: '#fdba74',
    mtnBack: '#7c2d12',
    mtnMid: '#5c210e',
    forestFront: '#3b150b',
    groundTop: '#d97706',
    groundBody: '#451a03',
    weather: 'dust',
    platforms: [
      { x: 0, y: 590, w: 2300, h: 170, style: 'ground' },
      { x: 260, y: 455, w: 300, h: 24, style: 'mesa', oneWay: true },
      { x: 700, y: 400, w: 320, h: 24, style: 'mesa', oneWay: true },
      { x: 1160, y: 455, w: 300, h: 24, style: 'mesa', oneWay: true },
      { x: 1580, y: 400, w: 320, h: 24, style: 'mesa', oneWay: true },
      { x: 480, y: 290, w: 260, h: 22, style: 'mesa', oneWay: true },
      { x: 1360, y: 285, w: 260, h: 22, style: 'mesa', oneWay: true }
    ],
    ladders: [
      { x: 410, topY: 455, bottomY: 590, style: 'rope' },
      { x: 860, topY: 400, bottomY: 590, style: 'rope' },
      { x: 1310, topY: 455, bottomY: 590, style: 'rope' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'cascadia_canopy', label: 'Cascadia Canopy' },
      { id: 'p_east', x: 2190, y: 590, toZoneId: 'denali_frostpeak', label: 'Denali Frostpeak (Lv.75–95)' }
    ],
    nodes: [
      { id: 'mc_1', x: 370, y: 455, kind: 'starShard', label: 'Desert Star-Jade' },
      { id: 'mc_2', x: 870, y: 400, kind: 'ironOre', label: 'Sun-Copper Vein' },
      { id: 'mc_3', x: 1470, y: 285, kind: 'spiritHerb', label: 'Night Cactus Bloom' }
    ],
    mobs: [
      { id: 'mob_sand_golem', name: 'Red-Mesa Colossus', hp: 5200, damage: 320, xp: 900, qi: 520, gold: 460, speed: 95, size: 1.3, bodyColor: '#b45309', accentColor: '#fcd34d', style: 'golem' },
      { id: 'mob_mesa_bird', name: 'Solar Vulture', hp: 4600, damage: 335, xp: 920, qi: 550, gold: 470, speed: 170, size: 1.25, bodyColor: '#7c2d12', accentColor: '#fde047', style: 'bird' },
      { id: 'mob_canyon_bandit', name: 'Dune Outlaw', hp: 5000, damage: 345, xp: 960, qi: 540, gold: 520, speed: 135, size: 1.15, bodyColor: '#57534e', accentColor: '#fb923c', style: 'bandit' }
    ],
    boss: {
      id: 'boss_sand_sovereign',
      name: 'Star-Jade Sand Sovereign',
      hp: 34000,
      damage: 480,
      xp: 8200,
      qi: 5400,
      gold: 6400,
      speed: 125,
      size: 2.3,
      bodyColor: '#d97706',
      accentColor: '#fef08a',
      style: 'wyrm',
      spawnX: 1860,
      spawnY: 590
    },
    lore: 'Painted canyons drenched in meteor dust where night skies pour pure celestial starlight.'
  },
  {
    id: 'denali_frostpeak',
    name: 'Denali Frostpeak',
    regionLabel: 'Aurora Summit • Lv.75–95',
    levelMin: 75,
    levelMax: 95,
    width: 2400,
    height: 760,
    groundY: 590,
    skyTop: '#071024',
    skyBottom: '#1c3b57',
    horizonColor: '#34d399',
    mtnBack: '#1e3a5f',
    mtnMid: '#172554',
    forestFront: '#0f172a',
    groundTop: '#e0f2fe',
    groundBody: '#334155',
    weather: 'aurora',
    platforms: [
      { x: 0, y: 590, w: 2400, h: 170, style: 'ground' },
      { x: 260, y: 455, w: 300, h: 24, style: 'ice', oneWay: true },
      { x: 720, y: 390, w: 320, h: 24, style: 'ice', oneWay: true },
      { x: 1180, y: 450, w: 320, h: 24, style: 'ice', oneWay: true },
      { x: 1620, y: 390, w: 320, h: 24, style: 'ice', oneWay: true },
      { x: 490, y: 275, w: 260, h: 22, style: 'ice', oneWay: true },
      { x: 1410, y: 270, w: 260, h: 22, style: 'ice', oneWay: true }
    ],
    ladders: [
      { x: 410, topY: 455, bottomY: 590, style: 'chain' },
      { x: 880, topY: 390, bottomY: 590, style: 'chain' },
      { x: 1340, topY: 450, bottomY: 590, style: 'chain' },
      { x: 620, topY: 275, bottomY: 455, style: 'chain' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'mojave_canyon', label: 'Mojave Star Canyon' },
      { id: 'p_east', x: 2280, y: 590, toZoneId: 'frontier_rift', label: 'Ley-Line Frontier Rift (Lv.90+)' }
    ],
    nodes: [
      { id: 'df_1', x: 380, y: 455, kind: 'starShard', label: 'Aurora Crystal' },
      { id: 'df_2', x: 870, y: 390, kind: 'ginseng', label: 'Frozen Snow-Lotus' },
      { id: 'df_3', x: 1520, y: 270, kind: 'ironOre', label: 'Star-Iron Deposit' }
    ],
    mobs: [
      { id: 'mob_frost_yeti', name: 'Summit Yeti', hp: 8200, damage: 460, xp: 1350, qi: 820, gold: 680, speed: 120, size: 1.3, bodyColor: '#e2e8f0', accentColor: '#22d3ee', style: 'yeti' },
      { id: 'mob_aurora_wolf', name: 'Aurora Dire-Wolf', hp: 7400, damage: 470, xp: 1300, qi: 800, gold: 650, speed: 175, size: 1.2, bodyColor: '#0ea5e9', accentColor: '#6ee7b7', style: 'wolf' },
      { id: 'mob_ice_wendigo', name: 'Rime Stalker', hp: 8600, damage: 495, xp: 1450, qi: 860, gold: 740, speed: 140, size: 1.3, bodyColor: '#1e293b', accentColor: '#38bdf8', style: 'wendigo' }
    ],
    boss: {
      id: 'boss_wendigo_emperor',
      name: 'Frost-Dao Wendigo Emperor',
      hp: 48000,
      damage: 660,
      xp: 12000,
      qi: 8400,
      gold: 9800,
      speed: 138,
      size: 2.4,
      bodyColor: '#0f172a',
      accentColor: '#34d399',
      style: 'wendigo',
      spawnX: 1920,
      spawnY: 590
    },
    lore: 'The roof of the continent, swept by emerald aurora currents and immortal frost.'
  },
  {
    id: 'frontier_rift',
    name: 'Ley-Line Frontier Rift',
    regionLabel: 'Infinite Expedition • Lv.90+',
    levelMin: 90,
    levelMax: 150,
    width: 2400,
    height: 760,
    groundY: 590,
    skyTop: '#0d0718',
    skyBottom: '#311a4d',
    horizonColor: '#f472b6',
    mtnBack: '#1f1033',
    mtnMid: '#2a1647',
    forestFront: '#150b24',
    groundTop: '#7e22ce',
    groundBody: '#1e1b2e',
    weather: 'aurora',
    platforms: [
      { x: 0, y: 590, w: 2400, h: 170, style: 'ground' },
      { x: 260, y: 455, w: 300, h: 24, style: 'stone', oneWay: true },
      { x: 720, y: 390, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 1180, y: 455, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 1620, y: 395, w: 320, h: 24, style: 'stone', oneWay: true },
      { x: 500, y: 275, w: 280, h: 22, style: 'stone', oneWay: true },
      { x: 1400, y: 270, w: 280, h: 22, style: 'stone', oneWay: true }
    ],
    ladders: [
      { x: 410, topY: 455, bottomY: 590, style: 'chain' },
      { x: 880, topY: 390, bottomY: 590, style: 'chain' },
      { x: 1340, topY: 455, bottomY: 590, style: 'chain' }
    ],
    portals: [
      { id: 'p_west', x: 110, y: 590, toZoneId: 'denali_frostpeak', label: 'Denali Frostpeak' },
      { id: 'p_east', x: 2280, y: 590, toZoneId: 'homestead_outpost', label: 'Return to Homestead Outpost' }
    ],
    nodes: [
      { id: 'fr_1', x: 380, y: 455, kind: 'starShard', label: 'Rift Star-Core' },
      { id: 'fr_2', x: 1520, y: 270, kind: 'starShard', label: 'Celestial Shard' }
    ],
    mobs: [
      { id: 'mob_rift_wyrm', name: 'Void-Timber Wyrm', hp: 12500, damage: 640, xp: 2100, qi: 1300, gold: 1100, speed: 150, size: 1.35, bodyColor: '#581c87', accentColor: '#f472b6', style: 'wyrm' },
      { id: 'mob_rift_golem', name: 'Ley-Stone Titan', hp: 15000, damage: 700, xp: 2400, qi: 1450, gold: 1250, speed: 100, size: 1.4, bodyColor: '#3b0764', accentColor: '#38bdf8', style: 'golem' },
      { id: 'mob_rift_wendigo', name: 'Star-Hunter Fiend', hp: 14200, damage: 720, xp: 2500, qi: 1500, gold: 1320, speed: 165, size: 1.35, bodyColor: '#1e1b4b', accentColor: '#fde047', style: 'wendigo' }
    ],
    boss: {
      id: 'boss_frontier_titan',
      name: 'Ley-Line Frontier Titan',
      hp: 72000,
      damage: 880,
      xp: 18500,
      qi: 12500,
      gold: 16000,
      speed: 132,
      size: 2.55,
      bodyColor: '#4c1d95',
      accentColor: '#fde047',
      style: 'wyrm',
      spawnX: 1920,
      spawnY: 590
    },
    lore: 'Where every American meridian converges above a bottomless celestial abyss.'
  }
];

export const ZONE_MAP: Record<string, ZoneDef> = Object.fromEntries(ZONES.map((z) => [z.id, z]));
export function getZone(id: string): ZoneDef {
  return ZONE_MAP[id] || ZONES[1];
}
