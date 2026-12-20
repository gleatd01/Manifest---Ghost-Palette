import { DEFAULT_WORLD_SEED, hashRegionSeed, mulberry32 } from './worldJourney';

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
      'P...........N',
      '~.gg..~..gg.~',
      '~~B.g...g.T~~',
      '~~~.ggLgg.~~~',
      '~~~~~~~~~~~~~'
    ]
  }
];

export const OVERWORLD_MAP_BY_REGION: Record<string, OverworldRegionMap> = Object.fromEntries(
  OVERWORLD_MAPS.map((m) => [m.regionId, m])
);

const PROC_PALETTES: OverworldPalette[] = OVERWORLD_MAPS.map((m) => m.palette);

function carvePath(grid: string[][], x1: number, y1: number, x2: number, y2: number, preserve: Set<string>) {
  let x = x1;
  let y = y1;
  while (x !== x2) {
    const k = `${x},${y}`;
    if (!preserve.has(k) && (grid[y][x] === '#' || grid[y][x] === '~')) {
      grid[y][x] = '.';
    }
    x += x < x2 ? 1 : -1;
  }
  while (y !== y2) {
    const k = `${x},${y}`;
    if (!preserve.has(k) && (grid[y][x] === '#' || grid[y][x] === '~')) {
      grid[y][x] = '.';
    }
    y += y < y2 ? 1 : -1;
  }
}

export function generateOverworldMap(
  regionIndex: number,
  worldSeed = DEFAULT_WORLD_SEED
): OverworldRegionMap {
  const safeIdx = Math.max(0, Math.floor(regionIndex));
  if (safeIdx < OVERWORLD_MAPS.length) {
    return OVERWORLD_MAPS[safeIdx];
  }

  const width = 13;
  const height = 9;
  const spawnX = 1;
  const spawnY = 4;
  const rng = mulberry32(hashRegionSeed(worldSeed, safeIdx + 123456));
  const palette = PROC_PALETTES[Math.floor(rng() * PROC_PALETTES.length)];
  const borderChar = rng() < 0.45 ? '~' : '#';

  const grid: string[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      if (y === 0 || y === height - 1 || x === 0 || x === width - 1) return borderChar;
      return '.';
    })
  );

  // Scatter scenic obstacles & water pockets inside inner area
  const poolCount = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < poolCount; i++) {
    const px = 2 + Math.floor(rng() * (width - 4));
    const py = 1 + Math.floor(rng() * (height - 2));
    if (py === 4 && Math.abs(px - spawnX) <= 2) continue;
    const ch = rng() < 0.5 ? '~' : '#';
    grid[py][px] = ch;
    if (rng() < 0.6 && px + 1 < width - 1) grid[py][px + 1] = ch;
  }

  // Tall Spirit Grass meadows (guaranteed generous patches)
  const grassClusters = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < grassClusters; i++) {
    const cx = 2 + Math.floor(rng() * (width - 4));
    const cy = 1 + Math.floor(rng() * (height - 2));
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx <= 0 || nx >= width - 1 || ny <= 0 || ny >= height - 1) continue;
        if (Math.abs(dx) + Math.abs(dy) <= 1 && grid[ny][nx] === '.') {
          grid[ny][nx] = 'g';
        }
      }
    }
  }
  // Ensure at least 12 grass tiles even on tight RNG rolls
  let grassCount = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (grid[y][x] === 'g') grassCount += 1;
    }
  }
  for (let y = 1; y < height - 1 && grassCount < 12; y++) {
    for (let x = 2; x < width - 2 && grassCount < 12; x++) {
      if (grid[y][x] === '.' && !(x === spawnX && y === spawnY)) {
        grid[y][x] = 'g';
        grassCount += 1;
      }
    }
  }

  // Open winding road across spawn (0,4) -> (12,4)
  for (let x = 1; x < width - 1; x++) {
    grid[4][x] = x >= 5 && x <= 7 && rng() < 0.35 ? 'g' : '.';
  }
  grid[spawnY][spawnX] = '.';

  // Fixed border gates & landmarks
  const specialCoords: { x: number; y: number; ch: OverworldTileChar }[] = [
    { x: 0, y: 4, ch: 'P' },
    { x: 12, y: 4, ch: 'N' },
    { x: 4 + Math.floor(rng() * 5), y: 1, ch: 'G' }
  ];
  if ((safeIdx + 1) % 100 === 0) {
    specialCoords.push({ x: 6, y: 7, ch: 'L' });
  }

  const preserve = new Set<string>(specialCoords.map((s) => `${s.x},${s.y}`));
  preserve.add(`${spawnX},${spawnY}`);

  const candidatePool: { x: number; y: number }[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (!preserve.has(`${x},${y}`)) {
        candidatePool.push({ x, y });
      }
    }
  }
  // Fisher-Yates shuffle
  for (let i = candidatePool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidatePool[i], candidatePool[j]] = [candidatePool[j], candidatePool[i]];
  }

  const needed: OverworldTileChar[] = ['B', 'B', 'R', 'R', 'T', 'T', 'H'];
  for (const ch of needed) {
    const spot = candidatePool.pop();
    if (!spot) break;
    specialCoords.push({ x: spot.x, y: spot.y, ch });
    preserve.add(`${spot.x},${spot.y}`);
  }

  for (const s of specialCoords) {
    grid[s.y][s.x] = s.ch;
  }

  const tempMap: OverworldRegionMap = {
    regionId: `region_${safeIdx + 1}`,
    width,
    height,
    spawnX,
    spawnY,
    palette,
    grid: grid.map((r) => r.join(''))
  };

  // Guarantee 100% BFS reachability to every special landmark
  for (const s of specialCoords) {
    if (s.x === spawnX && s.y === spawnY) continue;
    const p = findTilePath(tempMap, spawnX, spawnY, s.x, s.y);
    if (p.length === 0) {
      const targetX = s.x === 0 ? 1 : s.x === width - 1 ? width - 2 : s.x;
      carvePath(grid, spawnX, spawnY, targetX, s.y, preserve);
      tempMap.grid = grid.map((r) => r.join(''));
    }
  }

  // Ensure at least 12 grass tiles remain AFTER carving roads & placing landmarks
  let finalGrass = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (grid[y][x] === 'g') finalGrass += 1;
    }
  }
  for (let y = 1; y < height - 1 && finalGrass < 12; y++) {
    for (let x = 2; x < width - 2 && finalGrass < 12; x++) {
      if (grid[y][x] === '.' && !preserve.has(`${x},${y}`)) {
        grid[y][x] = 'g';
        finalGrass += 1;
      }
    }
  }

  tempMap.grid = grid.map((r) => r.join(''));
  return tempMap;
}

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
