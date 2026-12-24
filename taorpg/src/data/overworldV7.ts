import { PlaneBiomePalette } from '../types/v7';
import { getPlaneDef, getZoneDef, hashZoneSeed } from './planes';
import { mulberry32 } from './worldJourney';

export const V7_MAP_WIDTH = 13;
export const V7_MAP_HEIGHT = 9;
export const V7_TILE_SIZE = 48;
export const V7_SVG_W = V7_MAP_WIDTH * V7_TILE_SIZE;
export const V7_SVG_H = V7_MAP_HEIGHT * V7_TILE_SIZE;

export type V7CameraMode = 'follow' | 'fit';

export interface CameraViewBox {
  camX: number;
  camY: number;
  camW: number;
  camH: number;
  canPan: boolean;
}

export interface ClientRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type V7TileChar = '.' | 'g' | '#' | '~' | '1' | '2' | '3' | 'G' | 'T' | 'P' | 'N' | 'A';

export interface TileCoord {
  x: number;
  y: number;
}

export interface V7ZoneMap {
  planeIndex: number;
  zoneNumber: number;
  width: number;
  height: number;
  tiles: V7TileChar[];
  pathMask: boolean[];
  palette: PlaneBiomePalette;
  spawnX: number;
  spawnY: number;
  landmarks: {
    node1: TileCoord;
    node2: TileCoord;
    node3: TileCoord;
    boss: TileCoord;
    treasures: TileCoord[];
    prevGate: TileCoord | null;
    nextGate: TileCoord | null;
    ascensionGate: TileCoord | null;
  };
  grassCount: number;
}

const LANDMARK_CHARS = new Set<V7TileChar>(['1', '2', '3', 'G', 'T', 'P', 'N', 'A']);

function idx(x: number, y: number): number {
  return y * V7_MAP_WIDTH + x;
}

function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < V7_MAP_WIDTH && y >= 0 && y < V7_MAP_HEIGHT;
}

export function getV7TileChar(map: V7ZoneMap, x: number, y: number): V7TileChar {
  if (!inBounds(x, y)) return '#';
  return map.tiles[idx(x, y)];
}

export function isV7TileWalkable(ch: V7TileChar): boolean {
  return ch !== '#' && ch !== '~';
}

export function isV7GrassTile(ch: V7TileChar): boolean {
  return ch === 'g';
}

function carveCorridor(
  tiles: V7TileChar[],
  pathMask: boolean[],
  from: TileCoord,
  to: TileCoord,
  markPath: boolean,
  verticalFirst: boolean
) {
  let x = from.x;
  let y = from.y;
  const stepTo = (nx: number, ny: number) => {
    if (!inBounds(nx, ny)) return;
    const i = idx(nx, ny);
    if (!LANDMARK_CHARS.has(tiles[i])) {
      tiles[i] = '.';
    }
    if (markPath) {
      pathMask[i] = true;
    }
  };
  stepTo(x, y);

  if (verticalFirst) {
    while (y !== to.y) {
      y += y < to.y ? 1 : -1;
      stepTo(x, y);
    }
    while (x !== to.x) {
      x += x < to.x ? 1 : -1;
      stepTo(x, y);
    }
  } else {
    while (x !== to.x) {
      x += x < to.x ? 1 : -1;
      stepTo(x, y);
    }
    while (y !== to.y) {
      y += y < to.y ? 1 : -1;
      stepTo(x, y);
    }
  }
}

function bfsReachable(tiles: V7TileChar[], startX: number, startY: number): Set<number> {
  const visited = new Set<number>();
  const startIdx = idx(startX, startY);
  visited.add(startIdx);
  const queue: number[] = [startIdx];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cx = cur % V7_MAP_WIDTH;
    const cy = Math.floor(cur / V7_MAP_WIDTH);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (visited.has(ni)) continue;
      if (!isV7TileWalkable(tiles[ni])) continue;
      visited.add(ni);
      queue.push(ni);
    }
  }
  return visited;
}

export function findV7Path(
  map: V7ZoneMap,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): TileCoord[] {
  if (!inBounds(startX, startY) || !inBounds(goalX, goalY)) return [];
  if (startX === goalX && startY === goalY) return [];
  if (!isV7TileWalkable(getV7TileChar(map, goalX, goalY))) return [];

  const startIdx = idx(startX, startY);
  const goalIdx = idx(goalX, goalY);
  const visited = new Set<number>([startIdx]);
  const parent = new Map<number, number>();
  const queue: number[] = [startIdx];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === goalIdx) break;
    const cx = cur % V7_MAP_WIDTH;
    const cy = Math.floor(cur / V7_MAP_WIDTH);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (visited.has(ni)) continue;
      if (!isV7TileWalkable(map.tiles[ni])) continue;
      visited.add(ni);
      parent.set(ni, cur);
      queue.push(ni);
    }
  }

  if (!visited.has(goalIdx)) return [];
  const path: TileCoord[] = [];
  let cur = goalIdx;
  while (cur !== startIdx) {
    path.push({ x: cur % V7_MAP_WIDTH, y: Math.floor(cur / V7_MAP_WIDTH) });
    const prev = parent.get(cur);
    if (prev === undefined) break;
    cur = prev;
  }
  path.reverse();
  return path;
}

export function generateV7ZoneMap(
  planeIndex: number,
  zoneNumber: number,
  worldSeed: number,
  options?: {
    bossCleared?: boolean;
  }
): V7ZoneMap {
  const plane = getPlaneDef(planeIndex);
  const zone = getZoneDef(plane.index, zoneNumber, worldSeed);
  const palette = plane.palettes[zone.biomeIndex % plane.palettes.length];
  const rng = mulberry32(hashZoneSeed(worldSeed, plane.index, zone.zoneNumber) ^ 0x51a7b3c9);

  const tiles: V7TileChar[] = new Array(V7_MAP_WIDTH * V7_MAP_HEIGHT).fill('.');
  const pathMask: boolean[] = new Array(V7_MAP_WIDTH * V7_MAP_HEIGHT).fill(false);

  // Outer perimeter of 2.5D trees/cliffs
  for (let y = 0; y < V7_MAP_HEIGHT; y++) {
    for (let x = 0; x < V7_MAP_WIDTH; x++) {
      if (x === 0 || x === V7_MAP_WIDTH - 1 || y === 0 || y === V7_MAP_HEIGHT - 1) {
        tiles[idx(x, y)] = '#';
      }
    }
  }

  const spawnX = 1;
  const spawnY = 4;

  // Jittered Pokémon route waypoints
  const node1: TileCoord = { x: 3, y: 2 + Math.floor(rng() * 3) }; // y: 2..4
  const node2: TileCoord = { x: 5 + Math.floor(rng() * 2), y: 5 + Math.floor(rng() * 2) }; // x: 5..6, y: 5..6
  const node3: TileCoord = { x: 8, y: 2 + Math.floor(rng() * 2) }; // y: 2..3
  const boss: TileCoord = { x: 10, y: 4 };

  const prevGate: TileCoord | null = zone.zoneNumber > 1 ? { x: 0, y: 4 } : null;
  const nextGate: TileCoord | null = options?.bossCleared ? { x: 12, y: 4 } : null;
  const ascensionGate: TileCoord | null =
    options?.bossCleared && zone.zoneNumber === plane.campaignZones
      ? { x: 10, y: 1 }
      : null;

  // Two natural treasures tucked off the winding path
  const t1: TileCoord = {
    x: 2 + Math.floor(rng() * 2),
    y: node1.y <= 3 ? 6 + (rng() > 0.5 ? 1 : 0) : 1 + (rng() > 0.5 ? 1 : 0)
  };
  const t2: TileCoord = {
    x: 7 + Math.floor(rng() * 3),
    y: 6 + (rng() > 0.45 ? 1 : 0)
  };
  const treasures: TileCoord[] = [t1, t2];

  // Scatter small decorative rock/tree clusters and one water pond away from center route
  const pondX = rng() > 0.5 ? 4 : 6;
  const pondY = node2.y >= 6 ? 2 : 7;
  for (let dy = 0; dy <= 1; dy++) {
    for (let dx = 0; dx <= 1; dx++) {
      const px = pondX + dx;
      const py = pondY + dy;
      if (px > 1 && px < V7_MAP_WIDTH - 2 && py > 0 && py < V7_MAP_HEIGHT - 1) {
        tiles[idx(px, py)] = '~';
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    const rx = 1 + Math.floor(rng() * (V7_MAP_WIDTH - 2));
    const ry = 1 + Math.floor(rng() * (V7_MAP_HEIGHT - 2));
    if (tiles[idx(rx, ry)] === '.') {
      tiles[idx(rx, ry)] = rng() < 0.22 ? '~' : '#';
    }
  }

  // Carve winding primary route: spawn -> 1 -> 2 -> 3 -> G
  carveCorridor(tiles, pathMask, { x: spawnX, y: spawnY }, node1, true, false);
  carveCorridor(tiles, pathMask, node1, node2, true, true);
  carveCorridor(tiles, pathMask, node2, node3, true, false);
  carveCorridor(tiles, pathMask, node3, boss, true, false);

  if (prevGate) {
    carveCorridor(tiles, pathMask, { x: spawnX, y: spawnY }, prevGate, true, false);
  }
  if (nextGate) {
    carveCorridor(tiles, pathMask, boss, nextGate, true, false);
  }
  if (ascensionGate) {
    carveCorridor(tiles, pathMask, boss, ascensionGate, true, true);
  }

  // Softly clear treasure pockets & connect without cluttering main road
  for (const t of treasures) {
    tiles[idx(t.x, t.y)] = '.';
    carveCorridor(tiles, pathMask, t, { x: t.x, y: 4 }, false, true);
  }

  // Stamp landmarks
  tiles[idx(spawnX, spawnY)] = '.';
  pathMask[idx(spawnX, spawnY)] = true;
  tiles[idx(node1.x, node1.y)] = '1';
  tiles[idx(node2.x, node2.y)] = '2';
  tiles[idx(node3.x, node3.y)] = '3';
  tiles[idx(boss.x, boss.y)] = 'G';
  for (const t of treasures) {
    tiles[idx(t.x, t.y)] = 'T';
  }
  if (prevGate) tiles[idx(prevGate.x, prevGate.y)] = 'P';
  if (nextGate) tiles[idx(nextGate.x, nextGate.y)] = 'N';
  if (ascensionGate) tiles[idx(ascensionGate.x, ascensionGate.y)] = 'A';

  // Ensure every landmark is strictly reachable from spawn via BFS + automatic carving
  const targets: TileCoord[] = [node1, node2, node3, boss, ...treasures];
  if (prevGate) targets.push(prevGate);
  if (nextGate) targets.push(nextGate);
  if (ascensionGate) targets.push(ascensionGate);

  let reached = bfsReachable(tiles, spawnX, spawnY);
  for (const target of targets) {
    if (!reached.has(idx(target.x, target.y))) {
      carveCorridor(tiles, pathMask, { x: spawnX, y: spawnY }, target, true, false);
      reached = bfsReachable(tiles, spawnX, spawnY);
    }
  }

  // Fill tall grass AFTER carving paths and placing landmarks (guarantee >= 12 grass tiles)
  const grassCandidates: TileCoord[] = [];
  for (let y = 1; y < V7_MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < V7_MAP_WIDTH - 1; x++) {
      if (x === spawnX && y === spawnY) continue;
      const i = idx(x, y);
      if (tiles[i] === '.' && !pathMask[i]) {
        grassCandidates.push({ x, y });
      }
    }
  }

  // Shuffle candidates
  for (let i = grassCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [grassCandidates[i], grassCandidates[j]] = [grassCandidates[j], grassCandidates[i]];
  }

  let grassCount = 0;
  const targetGrass = 15 + Math.floor(rng() * 5); // 15..19 tall grass patches
  for (const pt of grassCandidates) {
    if (grassCount >= targetGrass) break;
    tiles[idx(pt.x, pt.y)] = 'g';
    grassCount += 1;
  }

  // If still fewer than 12 grass tiles, convert open non-spawn path floor tiles
  if (grassCount < 12) {
    for (let y = 1; y < V7_MAP_HEIGHT - 1 && grassCount < 12; y++) {
      for (let x = 1; x < V7_MAP_WIDTH - 1 && grassCount < 12; x++) {
        if (x === spawnX && y === spawnY) continue;
        const i = idx(x, y);
        if (tiles[i] === '.') {
          tiles[i] = 'g';
          grassCount += 1;
        }
      }
    }
  }

  // Final safeguard: never let grass overwrite landmarks or block spawn
  tiles[idx(spawnX, spawnY)] = '.';
  tiles[idx(node1.x, node1.y)] = '1';
  tiles[idx(node2.x, node2.y)] = '2';
  tiles[idx(node3.x, node3.y)] = '3';
  tiles[idx(boss.x, boss.y)] = 'G';
  for (const t of treasures) tiles[idx(t.x, t.y)] = 'T';
  if (prevGate) tiles[idx(prevGate.x, prevGate.y)] = 'P';
  if (nextGate) tiles[idx(nextGate.x, nextGate.y)] = 'N';
  if (ascensionGate) tiles[idx(ascensionGate.x, ascensionGate.y)] = 'A';

  grassCount = tiles.reduce((sum, ch) => sum + (ch === 'g' ? 1 : 0), 0);

  return {
    planeIndex: plane.index,
    zoneNumber: zone.zoneNumber,
    width: V7_MAP_WIDTH,
    height: V7_MAP_HEIGHT,
    tiles,
    pathMask,
    palette,
    spawnX,
    spawnY,
    landmarks: {
      node1,
      node2,
      node3,
      boss,
      treasures,
      prevGate,
      nextGate,
      ascensionGate
    },
    grassCount
  };
}

export function computeCameraViewBox(
  containerW: number,
  containerH: number,
  playerTileX: number,
  playerTileY: number,
  mode: V7CameraMode
): CameraViewBox {
  if (
    mode === 'fit' ||
    containerW <= 0 ||
    containerH <= 0 ||
    containerW / containerH >= V7_SVG_W / V7_SVG_H
  ) {
    return {
      camX: 0,
      camY: 0,
      camW: V7_SVG_W,
      camH: V7_SVG_H,
      canPan: false
    };
  }

  const aspect = containerW / containerH;
  const camH = V7_SVG_H;
  const camW = Math.max(
    V7_TILE_SIZE * 5,
    Math.min(V7_SVG_W, Math.round(V7_SVG_H * aspect))
  );
  const maxCamX = Math.max(0, V7_SVG_W - camW);
  const focusX = (playerTileX + 0.5) * V7_TILE_SIZE;
  const camX = Math.max(0, Math.min(maxCamX, focusX - camW / 2));
  const maxCamY = Math.max(0, V7_SVG_H - camH);
  const focusY = (playerTileY + 0.5) * V7_TILE_SIZE;
  const camY = Math.max(0, Math.min(maxCamY, focusY - camH / 2));

  return {
    camX,
    camY,
    camW,
    camH,
    canPan: camW < V7_SVG_W - 1
  };
}

export function mapClientToTile(
  clientX: number,
  clientY: number,
  rect: ClientRectLike,
  viewBox: Pick<CameraViewBox, 'camX' | 'camY' | 'camW' | 'camH'>
): { tx: number; ty: number } | null {
  if (rect.width <= 0 || rect.height <= 0 || viewBox.camW <= 0 || viewBox.camH <= 0) {
    return null;
  }
  const scale = Math.min(rect.width / viewBox.camW, rect.height / viewBox.camH);
  if (scale <= 0) return null;

  const offsetX = (rect.width - viewBox.camW * scale) / 2;
  const offsetY = (rect.height - viewBox.camH * scale) / 2;
  const svgX = viewBox.camX + (clientX - rect.left - offsetX) / scale;
  const svgY = viewBox.camY + (clientY - rect.top - offsetY) / scale;
  const tx = Math.floor(svgX / V7_TILE_SIZE);
  const ty = Math.floor(svgY / V7_TILE_SIZE);

  if (tx < 0 || tx >= V7_MAP_WIDTH || ty < 0 || ty >= V7_MAP_HEIGHT) {
    return null;
  }
  return { tx, ty };
}
