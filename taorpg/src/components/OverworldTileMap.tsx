import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Zap
} from 'lucide-react';
import { MonsterArchetype, WorldRegionDef } from '../types/game';
import { WORLD_REGIONS } from '../data/worldJourney';
import {
  OVERWORLD_MAPS,
  OVERWORLD_MAP_BY_REGION,
  findTilePath,
  getTileChar,
  isTileWalkable
} from '../data/overworldMaps';

const TILE_SIZE = 28;

interface ActiveCompanionSummary {
  archetype: MonsterArchetype;
  accentHex: string;
  isRadiant: boolean;
  stageName: string;
}

interface OverworldTileMapProps {
  region: WorldRegionDef;
  unlockedRegionIndex: number;
  earnedBadgeIds: string[];
  hasActiveEncounter: boolean;
  energy: number;
  activeMonster?: ActiveCompanionSummary | null;
  onTriggerEncounter: (kind: 'monster' | 'rogue' | 'bandit' | 'treasure', useEnergy: boolean) => void;
  onEnterGym: (regionId: string) => void;
  onEnterLeague: () => void;
  onTravelRegion: (regionId: string) => void;
  onRestShrine: () => void;
  onLockedGateToast: (msg: string) => void;
}

export function OverworldTileMap({
  region,
  unlockedRegionIndex,
  earnedBadgeIds,
  hasActiveEncounter,
  energy,
  activeMonster,
  onTriggerEncounter,
  onEnterGym,
  onEnterLeague,
  onTravelRegion,
  onRestShrine,
  onLockedGateToast
}: OverworldTileMapProps) {
  const map = OVERWORLD_MAP_BY_REGION[region.id] || OVERWORLD_MAPS[0];
  const hasBadge = earnedBadgeIds.includes(region.badgeId);
  const nextRegion = region.index + 1 < WORLD_REGIONS.length ? WORLD_REGIONS[region.index + 1] : null;
  const prevRegion = region.index > 0 ? WORLD_REGIONS[region.index - 1] : null;

  const [pos, setPos] = useState({ x: map.spawnX, y: map.spawnY });
  const [prevPos, setPrevPos] = useState({ x: map.spawnX, y: map.spawnY });
  const [facing, setFacing] = useState<'up' | 'down' | 'left' | 'right'>('right');
  const [boostEnergy, setBoostEnergy] = useState(false);
  const [clearedTiles, setClearedTiles] = useState<Record<string, boolean>>({});
  const [pathQueue, setPathQueue] = useState<{ x: number; y: number }[]>([]);

  const posRef = useRef(pos);
  posRef.current = pos;
  const clearedRef = useRef(clearedTiles);
  clearedRef.current = clearedTiles;
  const activeEncRef = useRef(hasActiveEncounter);
  activeEncRef.current = hasActiveEncounter;

  // Reset position when switching regions
  useEffect(() => {
    setPos({ x: map.spawnX, y: map.spawnY });
    setPrevPos({ x: map.spawnX, y: map.spawnY });
    setFacing('right');
    setPathQueue([]);
  }, [map.regionId, map.spawnX, map.spawnY]);

  // Stop auto-walking whenever an encounter pops open
  useEffect(() => {
    if (hasActiveEncounter && pathQueue.length > 0) {
      setPathQueue([]);
    }
  }, [hasActiveEncounter, pathQueue.length]);

  const tileKey = useCallback(
    (x: number, y: number) => `${region.id}_${x}_${y}`,
    [region.id]
  );

  const stepTo = useCallback(
    (nx: number, ny: number): boolean => {
      if (activeEncRef.current) return false;
      const cur = posRef.current;
      const dx = nx - cur.x;
      const dy = ny - cur.y;
      if (dx > 0) setFacing('right');
      else if (dx < 0) setFacing('left');
      else if (dy > 0) setFacing('down');
      else if (dy < 0) setFacing('up');

      const ch = getTileChar(map, nx, ny);
      if (!isTileWalkable(ch)) return false;

      setPrevPos(cur);
      setPos({ x: nx, y: ny });

      const k = tileKey(nx, ny);
      const alreadyCleared = Boolean(clearedRef.current[k]);

      if (ch === 'g') {
        if (Math.random() < 0.28) {
          setPathQueue([]);
          onTriggerEncounter('monster', boostEnergy);
          return false;
        }
        return true;
      }

      if (ch === 'B' && !alreadyCleared) {
        setClearedTiles((prev) => ({ ...prev, [k]: true }));
        setPathQueue([]);
        onTriggerEncounter('bandit', boostEnergy);
        return false;
      }

      if (ch === 'R' && !alreadyCleared) {
        setClearedTiles((prev) => ({ ...prev, [k]: true }));
        setPathQueue([]);
        onTriggerEncounter('rogue', boostEnergy);
        return false;
      }

      if (ch === 'T' && !alreadyCleared) {
        setClearedTiles((prev) => ({ ...prev, [k]: true }));
        setPathQueue([]);
        onTriggerEncounter('treasure', boostEnergy);
        return false;
      }

      if (ch === 'H' && !alreadyCleared) {
        setClearedTiles((prev) => ({ ...prev, [k]: true }));
        onRestShrine();
        return true;
      }

      if (ch === 'G') {
        setPathQueue([]);
        onEnterGym(region.id);
        return false;
      }

      if (ch === 'L') {
        setPathQueue([]);
        onEnterLeague();
        return false;
      }

      if (ch === 'P' && prevRegion) {
        setPathQueue([]);
        onTravelRegion(prevRegion.id);
        return false;
      }

      if (ch === 'N' && nextRegion) {
        setPathQueue([]);
        if (hasBadge || nextRegion.index <= unlockedRegionIndex) {
          onTravelRegion(nextRegion.id);
        } else {
          onLockedGateToast(`Defeat ${region.gymName} (${region.badgeName}) to enter ${nextRegion.name}!`);
        }
        return false;
      }

      return true;
    },
    [
      boostEnergy,
      hasBadge,
      map,
      nextRegion,
      onEnterGym,
      onEnterLeague,
      onLockedGateToast,
      onRestShrine,
      onTravelRegion,
      onTriggerEncounter,
      prevRegion,
      region.badgeName,
      region.gymName,
      region.id,
      tileKey,
      unlockedRegionIndex
    ]
  );

  const moveBy = useCallback(
    (dx: number, dy: number) => {
      if (activeEncRef.current) return;
      setPathQueue([]);
      stepTo(posRef.current.x + dx, posRef.current.y + dy);
    },
    [stepTo]
  );

  // Smooth step-by-step Tap-to-Walk loop
  useEffect(() => {
    if (pathQueue.length === 0 || hasActiveEncounter) return;
    const timer = window.setTimeout(() => {
      const [next, ...rest] = pathQueue;
      const keepGoing = stepTo(next.x, next.y);
      setPathQueue(keepGoing ? rest : []);
    }, 135);
    return () => window.clearTimeout(timer);
  }, [hasActiveEncounter, pathQueue, stepTo]);

  // Arrow keys & WASD support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (activeEncRef.current) return;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dy = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dy = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dx = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dx = 1;
      else return;
      e.preventDefault();
      moveBy(dx, dy);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveBy]);

  const handleTileClick = (tx: number, ty: number) => {
    if (hasActiveEncounter) return;
    const path = findTilePath(map, pos.x, pos.y, tx, ty);
    if (path.length > 0) {
      setPathQueue(path);
    }
  };

  const handleRespawnWilds = () => {
    setClearedTiles((prev) => {
      const next = { ...prev };
      const prefix = `${region.id}_`;
      for (const k of Object.keys(next)) {
        if (k.startsWith(prefix)) delete next[k];
      }
      return next;
    });
  };

  const p = map.palette;
  const clearedInRegion = Object.keys(clearedTiles).filter(
    (k) => k.startsWith(`${region.id}_`) && clearedTiles[k]
  ).length;

  const facingOffset =
    facing === 'right'
      ? { x: 8, y: 0 }
      : facing === 'left'
        ? { x: -8, y: 0 }
        : facing === 'up'
          ? { x: 0, y: -8 }
          : { x: 0, y: 8 };

  return (
    <div className="space-y-2">
      {/* Walkable 13x9 SVG Viewport */}
      <div className="relative overflow-hidden rounded-xl border-2 border-ink-700/25 shadow-inner">
        <svg
          viewBox={`0 0 ${map.width * TILE_SIZE} ${map.height * TILE_SIZE}`}
          className="block w-full h-auto select-none touch-manipulation"
          role="application"
          aria-label={`${region.name} walkable overworld map`}
        >
          {map.grid.map((row, y) =>
            row.split('').map((ch, x) => {
              const px = x * TILE_SIZE;
              const py = y * TILE_SIZE;
              const isCleared = Boolean(clearedTiles[tileKey(x, y)]);
              const isPathDot = pathQueue.some((pt) => pt.x === x && pt.y === y);

              return (
                <g
                  key={`${x}_${y}`}
                  onClick={() => handleTileClick(x, y)}
                  style={{ cursor: isTileWalkable(ch) ? 'pointer' : 'default' }}
                >
                  {/* Base Tile */}
                  <rect
                    x={px}
                    y={py}
                    width={TILE_SIZE}
                    height={TILE_SIZE}
                    fill={
                      ch === '~'
                        ? p.water
                        : ch === '#'
                          ? p.ground
                          : ch === 'g'
                            ? p.grass
                            : p.path
                    }
                    stroke="#000000"
                    strokeOpacity="0.06"
                    strokeWidth="0.6"
                  />

                  {/* Subtle stone path pebbles */}
                  {ch === '.' && (x + y) % 3 === 0 && (
                    <circle cx={px + 10} cy={py + 15} r="1.4" fill="#000000" opacity="0.08" />
                  )}

                  {/* Tall Spirit Grass Tufts */}
                  {ch === 'g' && (
                    <g opacity="0.9">
                      <path
                        d={`M${px + 6} ${py + 21} Q${px + 5} ${py + 11} ${px + 9} ${py + 9} Q${px + 11} ${py + 15} ${px + 10} ${py + 21}`}
                        fill={p.grassTuft}
                      />
                      <path
                        d={`M${px + 13} ${py + 22} Q${px + 15} ${py + 9} ${px + 19} ${py + 8} Q${px + 19} ${py + 16} ${px + 17} ${py + 22}`}
                        fill={p.grassTuft}
                      />
                      <path
                        d={`M${px + 20} ${py + 20} Q${px + 22} ${py + 13} ${px + 24} ${py + 12}`}
                        stroke={p.grassTuft}
                        strokeWidth="1.6"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* Trees / Cliffs / Pillars */}
                  {ch === '#' && (
                    <g>
                      <rect x={px + 11} y={py + 17} width="6" height="8" rx="1" fill="#4b3621" opacity="0.7" />
                      <circle cx={px + 14} cy={py + 12} r="10.5" fill={p.obstacle} />
                      <circle cx={px + 12} cy={py + 10} r="7" fill={p.obstacleTop} opacity="0.9" />
                    </g>
                  )}

                  {/* Water / Lava Ripples */}
                  {ch === '~' && (
                    <g opacity="0.75">
                      <path
                        d={`M${px + 4} ${py + 10} Q${px + 10} ${py + 7} ${px + 16} ${py + 10} T${px + 25} ${py + 10}`}
                        fill="none"
                        stroke={p.waterAccent}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M${px + 6} ${py + 19} Q${px + 13} ${py + 16} ${px + 20} ${py + 19}`}
                        fill="none"
                        stroke={p.waterAccent}
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* Sect Gym Pagoda Door */}
                  {ch === 'G' && (
                    <g>
                      <rect x={px + 3} y={py + 11} width="22" height="15" rx="1.5" fill="#f5efe2" stroke="#1f2421" strokeWidth="1" />
                      <rect x={px + 10} y={py + 17} width="8" height="9" fill="#5b3a29" />
                      <polygon
                        points={`${px + 1},${py + 13} ${px + 14},${py + 2} ${px + 27},${py + 13}`}
                        fill={p.gymRoof}
                        stroke="#1f2421"
                        strokeWidth="0.9"
                      />
                      <circle cx={px + 14} cy={py + 9} r={hasBadge ? 3.2 : 2.3} fill={hasBadge ? '#fbbf24' : '#f4f1ea'} />
                    </g>
                  )}

                  {/* Bandit Outlaw Sprite */}
                  {ch === 'B' && !isCleared && (
                    <g>
                      <ellipse cx={px + 14} cy={py + 23} rx="7" ry="2.5" fill="#000000" opacity="0.2" />
                      <path d={`M${px + 7} ${py + 22} L${px + 10} ${py + 11} L${px + 18} ${py + 11} L${px + 21} ${py + 22} Z`} fill="#991b1b" stroke="#1f2421" strokeWidth="0.8" />
                      <circle cx={px + 14} cy={py + 8.5} r="4.5" fill="#450a0a" />
                      <rect x={px + 11} y={py + 7.5} width="6" height="2" rx="0.6" fill="#fecaca" />
                      <line x1={px + 20} y1={py + 6} x2={px + 23} y2={py + 18} stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
                    </g>
                  )}

                  {/* Rogue Cultivator Sprite */}
                  {ch === 'R' && !isCleared && (
                    <g>
                      <ellipse cx={px + 14} cy={py + 23} rx="7" ry="2.5" fill="#000000" opacity="0.2" />
                      <path d={`M${px + 8} ${py + 22} L${px + 10} ${py + 11} L${px + 18} ${py + 11} L${px + 20} ${py + 22} Z`} fill="#4c1d95" stroke="#fde68a" strokeWidth="0.8" />
                      <circle cx={px + 14} cy={py + 8.5} r="4.5" fill="#f1dcc7" stroke="#1f2421" strokeWidth="0.7" />
                      <path d={`M${px + 9} ${py + 7} Q${px + 14} ${py + 2} ${px + 19} ${py + 7} Z`} fill="#312e81" />
                    </g>
                  )}

                  {/* Glowing Natural Treasure */}
                  {ch === 'T' && !isCleared && (
                    <g>
                      <circle cx={px + 14} cy={py + 15} r="9" fill="#fde68a" opacity="0.65" />
                      <polygon
                        points={`${px + 14},${py + 6} ${px + 21},${py + 14} ${px + 14},${py + 22} ${px + 7},${py + 14}`}
                        fill="#f59e0b"
                        stroke="#78350f"
                        strokeWidth="1"
                      />
                      <circle cx={px + 14} cy={py + 13} r="2.2" fill="#fffbeb" />
                    </g>
                  )}

                  {/* Spirit Shrine / Campfire (+2 E) */}
                  {ch === 'H' && !isCleared && (
                    <g>
                      <circle cx={px + 14} cy={py + 15} r="8.5" fill="#bbf7d0" opacity="0.75" />
                      <path d={`M${px + 14} ${py + 6} Q${px + 20} ${py + 14} ${px + 14} ${py + 21} Q${px + 8} ${py + 14} ${px + 14} ${py + 6}`} fill="#16a34a" stroke="#14532d" strokeWidth="0.9" />
                      <circle cx={px + 14} cy={py + 14.5} r="2.5" fill="#fef08a" />
                    </g>
                  )}

                  {/* Previous / Next Region Border Gate */}
                  {(ch === 'P' || ch === 'N') && (
                    <g>
                      <rect
                        x={px + 2}
                        y={py + 3}
                        width="24"
                        height="22"
                        rx="4"
                        fill={ch === 'N' && !hasBadge && (!nextRegion || nextRegion.index > unlockedRegionIndex) ? '#cbd5e1' : '#fef3c7'}
                        stroke={ch === 'N' && !hasBadge && (!nextRegion || nextRegion.index > unlockedRegionIndex) ? '#64748b' : '#b45309'}
                        strokeWidth="1.5"
                      />
                      <text
                        x={px + 14}
                        y={py + 17.5}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="900"
                        fill="#1f2421"
                      >
                        {ch === 'P' ? '←' : hasBadge || (nextRegion && nextRegion.index <= unlockedRegionIndex) ? '→' : '×'}
                      </text>
                    </g>
                  )}

                  {/* Grand Dao League Summit Gate */}
                  {ch === 'L' && (
                    <g>
                      <rect x={px + 2} y={py + 3} width="24" height="22" rx="4" fill="#ede9fe" stroke="#6d28d9" strokeWidth="1.6" />
                      <polygon
                        points={`${px + 14},${py + 7} ${px + 16},${py + 12} ${px + 21},${py + 12} ${px + 17},${py + 15} ${px + 18.5},${py + 20} ${px + 14},${py + 17} ${px + 9.5},${py + 20} ${px + 11},${py + 15} ${px + 7},${py + 12} ${px + 12},${py + 12}`}
                        fill="#7c3aed"
                      />
                    </g>
                  )}

                  {/* Tap-to-Walk Preview Dot */}
                  {isPathDot && (
                    <circle cx={px + 14} cy={py + 14} r="3" fill="#1f7a5c" opacity="0.65" />
                  )}
                </g>
              );
            })
          )}

          {/* Trailing Bonded Spirit Beast Companion */}
          {activeMonster && (prevPos.x !== pos.x || prevPos.y !== pos.y) && (
            <g
              transform={`translate(${prevPos.x * TILE_SIZE + 14}, ${prevPos.y * TILE_SIZE + 14})`}
              style={{ pointerEvents: 'none' }}
            >
              <circle
                r="8.5"
                fill={activeMonster.isRadiant ? '#fef3c7' : activeMonster.accentHex}
                stroke={activeMonster.isRadiant ? '#d97706' : '#ffffff'}
                strokeWidth="1.8"
              />
              <circle cx="-2.4" cy="-1.2" r="1.3" fill={activeMonster.isRadiant ? '#92400e' : '#ffffff'} />
              <circle cx="2.4" cy="-1.2" r="1.3" fill={activeMonster.isRadiant ? '#92400e' : '#ffffff'} />
            </g>
          )}

          {/* Player Cultivator Sprite */}
          <g
            transform={`translate(${pos.x * TILE_SIZE + 14}, ${pos.y * TILE_SIZE + 14})`}
            style={{ pointerEvents: 'none' }}
          >
            <ellipse cy="9.5" rx="7.5" ry="2.8" fill="#000000" opacity="0.28" />
            {/* Facing pointer dot */}
            <circle cx={facingOffset.x} cy={facingOffset.y} r="2.2" fill="#f59e0b" stroke="#78350f" strokeWidth="0.6" />
            {/* Robe */}
            <path d="M-7,9 L-5,-2 L5,-2 L7,9 Z" fill="#1f7a5c" stroke="#fef3c7" strokeWidth="1" />
            {/* Head */}
            <circle cy="-3" r="5" fill="#f5e0cc" stroke="#1f2421" strokeWidth="0.8" />
            {/* Bamboo Traveler Hat */}
            <ellipse cy="-6.5" rx="7.5" ry="3.2" fill="#d6a442" stroke="#78350f" strokeWidth="0.9" />
            <circle cy="-7.6" r="2" fill="#b45309" />
          </g>
        </svg>

        {hasActiveEncounter && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink-900/20">
            <span className="rounded-full bg-ink-900/85 px-3 py-1 text-[10px] font-bold text-parchment-50 shadow">
              Resolve Encounter Above ↑
            </span>
          </div>
        )}
      </div>

      {/* Tactile D-Pad + Actions + Legend */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2">
        {/* D-Pad */}
        <div className="grid grid-cols-3 gap-1 shrink-0" aria-label="Directional Pad">
          <div />
          <button
            type="button"
            onClick={() => moveBy(0, -1)}
            disabled={hasActiveEncounter}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300 active:scale-95 disabled:opacity-40"
            aria-label="Move Up"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => moveBy(-1, 0)}
            disabled={hasActiveEncounter}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300 active:scale-95 disabled:opacity-40"
            aria-label="Move Left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => moveBy(0, 1)}
            disabled={hasActiveEncounter}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300 active:scale-95 disabled:opacity-40"
            aria-label="Move Down"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => moveBy(1, 0)}
            disabled={hasActiveEncounter}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300 active:scale-95 disabled:opacity-40"
            aria-label="Move Right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right Side Controls & Legend */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setBoostEnergy((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[9.5px] font-bold transition-colors ${
                boostEnergy
                  ? 'border-imperial-500 bg-imperial-100 text-amber-900'
                  : 'border-jade-500/40 bg-jade-100/75 text-jade-800'
              }`}
              title="Toggle 5 Energy per encounter for 2x loot & higher mythic odds"
            >
              <Zap className="h-3 w-3" />
              <span>{boostEnergy ? `5E 2× Loot (${Math.floor(energy)}E)` : 'Free Roam'}</span>
            </button>
            <button
              type="button"
              onClick={handleRespawnWilds}
              className="inline-flex items-center gap-1 rounded-lg border border-ink-700/20 bg-parchment-200 px-2 py-1 text-[9.5px] font-bold text-ink-700 hover:bg-parchment-300"
              title="Respawn cleared bandits, rogues, treasures, and shrine in this region"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Respawn{clearedInRegion > 0 ? ` (${clearedInRegion})` : ''}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[8.5px] font-semibold text-ink-600">
            <span><strong className="text-emerald-700">Grass</strong> Monster</span>
            <span><strong className="text-cinnabar-700">Red</strong> Bandit</span>
            <span><strong className="text-purple-800">Purple</strong> Rogue</span>
            <span><strong className="text-amber-700">Gold</strong> Treasure</span>
            <span><strong className="text-jade-700">Flame</strong> +2E</span>
            <span><strong className="text-ink-900">Pagoda</strong> Gym</span>
          </div>
          <div className="text-[8px] text-ink-500">
            Tap any tile, use D-Pad, or press Arrow / WASD keys to walk!
          </div>
        </div>
      </div>
    </div>
  );
}
