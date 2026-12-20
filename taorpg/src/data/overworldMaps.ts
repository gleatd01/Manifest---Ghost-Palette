export type OverworldTileChar = '.' | 'g' | '#' | '~' | 'G' | 'B' | 'R' | 'T' | 'H' | 'P' | 'N' | 'L';

export interface OverworldPalette {
  ground: string;
  path: string;
  grass: string;
  grassTuft: string;
  obstacle: string;
  obstacleTop: string;
  water: string;
  waterAccent: string;
  gymRoof: string;
}

export interface OverworldRegionMap {
  regionId: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  palette: OverworldPalette;
  grid: string[];
}

export const OVERWORLD_MAPS: OverworldRegionMap[] = [
  {
    regionId: 'verdant_valley',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#d9e3cc',
      path: '#e6d8bd',
      grass: '#9ec488',
      grassTuft: '#3c7a49',
      obstacle: '#2f5d3e',
      obstacleTop: '#4c8c58',
      water: '#68a6bd',
      waterAccent: '#c7e7f2',
      gymRoof: '#b53a2d'
    },
    grid: [
      '#############',
      '#T.gggGggg.B#',
      '#...g...g...#',
      '#..R..H..R..#',
      '#...........N',
      '#..ggg.ggg..#',
      '#~~gg...gg~~#',
      '#~~B..g..T~~#',
      '#############'
    ]
  },
  {
    regionId: 'misty_coast',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#dde4dc',
      path: '#ebe2cc',
      grass: '#8ec5c2',
      grassTuft: '#2a7b82',
      obstacle: '#55727d',
      obstacleTop: '#8aa4ad',
      water: '#4f8db8',
      waterAccent: '#bfe3fa',
      gymRoof: '#0e7490'
    },
    grid: [
      '~~~#######~~~',
      '~~.T..G..B.~~',
      '~.ggg...ggg.~',
      '~..R..H..R..~',
      'P...........N',
      '~~.gg...gg.~~',
      '~~~.g.B.g.~~~',
      '~~~..T.g..~~~',
      '~~~~~~~~~~~~~'
    ]
  },
  {
    regionId: 'ember_canyon',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#dfc4ad',
      path: '#ebd6bd',
      grass: '#c9936d',
      grassTuft: '#8f3d1e',
      obstacle: '#7c3c29',
      obstacleTop: '#a85a3d',
      water: '#d9532f',
      waterAccent: '#fcd34d',
      gymRoof: '#991b1b'
    },
    grid: [
      '#############',
      '#B.g..G..g.T#',
      '#..~~...~~..#',
      '#..g..H..R..#',
      'P....ggg....N',
      '#..R.~~~.B..#',
      '#..g.....g..#',
      '#T.ggg.ggg..#',
      '#############'
    ]
  },
  {
    regionId: 'iron_highlands',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#cfd6dc',
      path: '#e1e4e6',
      grass: '#98aeb8',
      grassTuft: '#465e6b',
      obstacle: '#475569',
      obstacleTop: '#78889b',
      water: '#647d96',
      waterAccent: '#cbd5e1',
      gymRoof: '#334155'
    },
    grid: [
      '#############',
      '#T..#.G.#..B#',
      '#gg...g...gg#',
      '#..R..H..R..#',
      'P...........N',
      '#~~g..#..g~~#',
      '#~~B..g..T~~#',
      '#..ggg.ggg..#',
      '#############'
    ]
  },
  {
    regionId: 'sunken_fen',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#d4c9aa',
      path: '#e4dac0',
      grass: '#9fb070',
      grassTuft: '#536124',
      obstacle: '#5c4a2e',
      obstacleTop: '#856e43',
      water: '#5b7263',
      waterAccent: '#b8ccb8',
      gymRoof: '#92400e'
    },
    grid: [
      '####~~~~~####',
      '#T.g..G..g.B#',
      '#..g..g..g..#',
      '#~R...H...R~#',
      'P...gg.gg...N',
      '#~g..~~~..g~#',
      '#..B..g..T..#',
      '#..ggg.ggg..#',
      '####~~~~~####'
    ]
  },
  {
    regionId: 'storm_plateau',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#ccd2e3',
      path: '#e3e6f0',
      grass: '#8f9fd1',
      grassTuft: '#3c4b8f',
      obstacle: '#3f456e',
      obstacleTop: '#6c75a8',
      water: '#5869a6',
      waterAccent: '#dbeafe',
      gymRoof: '#3730a3'
    },
    grid: [
      '~~~#######~~~',
      '~~B.ggGgg.T~~',
      '~..g..g..g..~',
      '~..R..H..R..~',
      'P...........N',
      '~..gg...gg..~',
      '~~T..~.~..B~~',
      '~~~.ggggg.~~~',
      '~~~~~~~~~~~~~'
    ]
  },
  {
    regionId: 'obsidian_wastes',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#bfb5b5',
      path: '#d8cecc',
      grass: '#9e6b6b',
      grassTuft: '#591c1c',
      obstacle: '#3f2e30',
      obstacleTop: '#63474a',
      water: '#b93822',
      waterAccent: '#fdba74',
      gymRoof: '#7f1d1d'
    },
    grid: [
      '#############',
      '#B..g.G.g..T#',
      '#~~g..g..g~~#',
      '#..R..H..R..#',
      'P...g...g...N',
      '#..g..~..g..#',
      '#T.~~.g.~~.B#',
      '#..ggg.ggg..#',
      '#############'
    ]
  },
  {
    regionId: 'astral_peaks',
    width: 13,
    height: 9,
    spawnX: 1,
    spawnY: 4,
    palette: {
      ground: '#d9d4eb',
      path: '#f0ecf7',
      grass: '#98c4b8',
      grassTuft: '#2c6b63',
      obstacle: '#4c3e75',
      obstacleTop: '#7c6aad',
      water: '#3b376e',
      waterAccent: '#fde68a',
      gymRoof: '#5b21b6'
    },
    grid: [
      '~~~#######~~~',
      '~~T.g.G.g.B~~',
      '~.gg..g..gg.~',
      '~..R..H..R..~',
      'P...........L',
      '~.gg..~..gg.~',
      '~~B.g...g.T~~',
      '~~~.ggggg.~~~',
      '~~~~~~~~~~~~~'
    ]
  }
];

export const OVERWORLD_MAP_BY_REGION: Record<string, OverworldRegionMap> = Object.fromEntries(
  OVERWORLD_MAPS.map((m) => [m.regionId, m])
);

export function getTileChar(map: OverworldRegionMap, x: number, y: number): string {
  if (y < 0 || y >= map.height || x < 0 || x >= map.width) return '#';
  return map.grid[y]?.[x] || '#';
}

export function isTileWalkable(ch: string): boolean {
  return ch !== '#' && ch !== '~';
}

export function findTilePath(
  map: OverworldRegionMap,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): { x: number; y: number }[] {
  if (goalX === startX && goalY === startY) return [];
  if (!isTileWalkable(getTileChar(map, goalX, goalY))) return [];

  const key = (x: number, y: number) => `${x},${y}`;
  const visited = new Set<string>([key(startX, startY)]);
  const parent = new Map<string, { x: number; y: number }>();
  const queue: { x: number; y: number }[] = [{ x: startX, y: startY }];
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 }
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === goalX && cur.y === goalY) {
      const path: { x: number; y: number }[] = [];
      let step: { x: number; y: number } | undefined = cur;
      while (step && !(step.x === startX && step.y === startY)) {
        path.push(step);
        step = parent.get(key(step.x, step.y));
      }
      return path.reverse();
    }
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      const k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height || visited.has(k)) continue;
      if (!isTileWalkable(getTileChar(map, nx, ny))) continue;
      visited.add(k);
      parent.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return [];
}
