import { MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Swords
} from 'lucide-react';
import {
  V7DerivedStats,
  V7Disciple,
  V7GameState,
  ZoneDef,
  ZoneNodeKey
} from '../types/v7';
import {
  findV7Path,
  generateV7ZoneMap,
  getV7TileChar,
  isV7GrassTile,
  isV7TileWalkable,
  TileCoord,
  V7_MAP_HEIGHT,
  V7_MAP_WIDTH
} from '../data/overworldV7';
import {
  getPlaneDef,
  makeNodeStarKey,
  makeTreasureKey,
  PLANES
} from '../data/planes';
import { ELEMENTS } from '../data/realms';
import { formatCompactNumber, WILD_MONSTER_MAP } from '../data/worldJourney';
import { MonsterEmblemSvg } from './WorldMapSvg';

interface GameOverworldProps {
  state: V7GameState;
  stats: V7DerivedStats;
  zone: ZoneDef;
  onMoveTile: (x: number, y: number, facing: V7GameState['playerFacing']) => void;
  onTriggerNode: (nodeKey: ZoneNodeKey) => void;
  onTriggerWild: () => void;
  onTriggerTreasure: (x: number, y: number) => void;
  onTriggerAscension: () => void;
  onTravelZone: (planeIndex: number, zoneNumber: number) => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
}

const TILE = 48;
const SVG_W = V7_MAP_WIDTH * TILE;
const SVG_H = V7_MAP_HEIGHT * TILE;

function MiniStars({ x, y, stars }: { x: number; y: number; stars: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {[0, 1, 2].map((i) => {
        const filled = i < stars;
        const dx = (i - 1) * 11;
        return (
          <polygon
            key={i}
            transform={`translate(${dx}, 0)`}
            points="0,-4.5 1.3,-1.4 4.5,-1.1 2.1,1 2.8,4.2 0,2.5 -2.8,4.2 -2.1,1 -4.5,-1.1 -1.3,-1.4"
            fill={filled ? '#f59e0b' : '#cbd5e1'}
            stroke={filled ? '#78350f' : '#475569'}
            strokeWidth="0.7"
          />
        );
      })}
    </g>
  );
}

export function GameOverworld({
  state,
  stats,
  zone,
  onMoveTile,
  onTriggerNode,
  onTriggerWild,
  onTriggerTreasure,
  onTriggerAscension,
  onTravelZone,
  onToast
}: GameOverworldProps) {
  const s1 = state.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '1')] || 0;
  const s2 = state.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '2')] || 0;
  const s3 = state.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, '3')] || 0;
  const sG = state.zoneStars[makeNodeStarKey(zone.planeIndex, zone.zoneNumber, 'G')] || 0;
  const bossUnlocked = s1 >= 1 && s2 >= 1 && s3 >= 1;
  const bossCleared = sG >= 1;

  const map = useMemo(
    () =>
      generateV7ZoneMap(zone.planeIndex, zone.zoneNumber, state.worldSeed, {
        bossCleared
      }),
    [zone.planeIndex, zone.zoneNumber, state.worldSeed, bossCleared]
  );

  const [walkQueue, setWalkQueue] = useState<TileCoord[]>([]);
  const [trailTile, setTrailTile] = useState<TileCoord>({
    x: Math.max(0, state.playerTileX - 1),
    y: state.playerTileY
  });
  const [grassAlert, setGrassAlert] = useState(false);

  const walkQueueRef = useRef<TileCoord[]>([]);
  walkQueueRef.current = walkQueue;
  const stateRef = useRef(state);
  stateRef.current = state;
  const mapRef = useRef(map);
  mapRef.current = map;

  // Clear queue when switching zone or entering battle
  useEffect(() => {
    setWalkQueue([]);
    setTrailTile({
      x: Math.max(0, state.playerTileX - 1),
      y: state.playerTileY
    });
  }, [zone.zoneKey, Boolean(state.activeBattle)]);

  const handleArrivalAtTile = useCallback(
    (nx: number, ny: number, fromWalk: boolean) => {
      const ch = getV7TileChar(mapRef.current, nx, ny);
      if (ch === '1' || ch === '2' || ch === '3' || ch === 'G') {
        setWalkQueue([]);
        onTriggerNode(ch);
        return true;
      }
      if (ch === 'T') {
        setWalkQueue([]);
        onTriggerTreasure(nx, ny);
        return true;
      }
      if (ch === 'P' && zone.zoneNumber > 1) {
        setWalkQueue([]);
        onTravelZone(zone.planeIndex, zone.zoneNumber - 1);
        return true;
      }
      if (ch === 'N' && bossCleared) {
        setWalkQueue([]);
        onTravelZone(zone.planeIndex, zone.zoneNumber + 1);
        return true;
      }
      if (ch === 'A' && bossCleared) {
        setWalkQueue([]);
        onTriggerAscension();
        return true;
      }
      if (fromWalk && isV7GrassTile(ch) && Math.random() < 0.26) {
        setWalkQueue([]);
        setGrassAlert(true);
        window.setTimeout(() => {
          setGrassAlert(false);
          onTriggerWild();
        }, 220);
        return true;
      }
      return false;
    },
    [bossCleared, onTravelZone, onTriggerAscension, onTriggerNode, onTriggerTreasure, onTriggerWild, zone.planeIndex, zone.zoneNumber]
  );

  const stepDirection = useCallback(
    (dx: number, dy: number, facing: V7GameState['playerFacing']) => {
      if (stateRef.current.activeBattle || grassAlert) return;
      const curX = stateRef.current.playerTileX;
      const curY = stateRef.current.playerTileY;
      const nx = curX + dx;
      const ny = curY + dy;
      const ch = getV7TileChar(mapRef.current, nx, ny);
      if (!isV7TileWalkable(ch)) {
        return;
      }
      setWalkQueue([]);
      setTrailTile({ x: curX, y: curY });
      onMoveTile(nx, ny, facing);
      handleArrivalAtTile(nx, ny, true);
    },
    [grassAlert, handleArrivalAtTile, onMoveTile]
  );

  // Tap-to-walk queue ticker
  useEffect(() => {
    if (walkQueue.length === 0 || state.activeBattle || grassAlert) return;
    const timer = window.setTimeout(() => {
      const next = walkQueueRef.current[0];
      if (!next) return;
      const rest = walkQueueRef.current.slice(1);
      const curX = stateRef.current.playerTileX;
      const curY = stateRef.current.playerTileY;
      const facing: V7GameState['playerFacing'] =
        next.x > curX ? 'right' : next.x < curX ? 'left' : next.y > curY ? 'down' : 'up';
      setTrailTile({ x: curX, y: curY });
      onMoveTile(next.x, next.y, facing);
      const stopped = handleArrivalAtTile(next.x, next.y, true);
      if (!stopped) {
        setWalkQueue(rest);
      }
    }, 115);
    return () => window.clearTimeout(timer);
  }, [walkQueue, state.activeBattle, grassAlert, onMoveTile, handleArrivalAtTile]);

  // Arrow / WASD keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.activeBattle) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        stepDirection(0, -1, 'up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        stepDirection(0, 1, 'down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stepDirection(-1, 0, 'left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stepDirection(1, 0, 'right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepDirection]);

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    if (state.activeBattle || grassAlert) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const tx = Math.floor(((e.clientX - rect.left) / rect.width) * V7_MAP_WIDTH);
    const ty = Math.floor(((e.clientY - rect.top) / rect.height) * V7_MAP_HEIGHT);
    if (tx < 0 || tx >= V7_MAP_WIDTH || ty < 0 || ty >= V7_MAP_HEIGHT) return;

    if (tx === state.playerTileX && ty === state.playerTileY) {
      handleArrivalAtTile(tx, ty, false);
      return;
    }

    const ch = getV7TileChar(map, tx, ty);
    if (!isV7TileWalkable(ch)) {
      onToast('Path blocked — tap an open tile, pedestal, or chest.', 'gold');
      return;
    }

    const path = findV7Path(map, state.playerTileX, state.playerTileY, tx, ty);
    if (path.length > 0) {
      setWalkQueue(path);
    }
  };

  // Disciples visibly working inside this zone (up to 4)
  const localDisciples: V7Disciple[] = state.disciples
    .filter((d) => d.assignedZoneKey === zone.zoneKey)
    .slice(0, 4);
  const discipleAnchors: TileCoord[] = [
    { x: 2, y: 2 },
    { x: 5, y: 2 },
    { x: 7, y: 5 },
    { x: 9, y: 3 }
  ];

  const bondedSpecies = state.bondedBeast ? WILD_MONSTER_MAP[state.bondedBeast.speciesId] : null;
  const pal = map.palette;
  const playerRobe = ELEMENTS[state.playerElement].strokeHex;
  const plane = getPlaneDef(zone.planeIndex);
  const canGoPrev = zone.zoneNumber > 1;
  const canGoNext = zone.zoneNumber < stats.highestUnlockedZone;

  return (
    <div className="flex flex-1 flex-col gap-2 min-h-0">
      {/* Zone Hop Bar */}
      <div className="flex items-center justify-between gap-1.5 rounded-xl border border-ink-700/15 bg-parchment-50/90 px-2 py-1.5 shadow-sm">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => onTravelZone(zone.planeIndex, zone.zoneNumber - 1)}
          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold ${
            canGoPrev
              ? 'border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300'
              : 'border-ink-700/10 bg-parchment-100 text-ink-400 opacity-50 cursor-not-allowed'
          }`}
          aria-label="Previous Zone"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-center leading-tight">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-900">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: plane.accentHex }}
            />
            <span className="truncate">
              {zone.name} • Z{zone.zoneNumber}
              {zone.isEndless ? ' ∞' : `/${plane.campaignZones}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-500">
            <span>{plane.name} ({plane.curveLabel})</span>
            <span>•</span>
            <span>Rec {formatCompactNumber(zone.recPower)}</span>
            {localDisciples.length > 0 && (
              <span className="text-jade-600 font-bold">
                • {localDisciples.length} farming
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => onTravelZone(zone.planeIndex, zone.zoneNumber + 1)}
          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold ${
            canGoNext
              ? 'border-jade-500/40 bg-jade-100 text-jade-700 hover:bg-jade-100/80'
              : 'border-ink-700/10 bg-parchment-100 text-ink-400 opacity-50 cursor-not-allowed'
          }`}
          aria-label="Next Zone"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Plane Selector pills once ascended past Earth */}
      {state.highestPlaneIndex > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scroll-paper">
          {PLANES.filter((p) => p.index <= state.highestPlaneIndex).map((p) => {
            const active = p.index === state.planeIndex;
            const zTarget = Math.min(state.highestUnlockedZoneByPlane[p.index] || 1, p.campaignZones);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onTravelZone(p.index, zTarget)}
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold transition-colors ${
                  active
                    ? 'border-transparent text-parchment-50 shadow-sm'
                    : 'border-ink-700/20 bg-parchment-50 text-ink-700 hover:bg-parchment-200'
                }`}
                style={active ? { backgroundColor: p.accentHex } : undefined}
              >
                {p.name} (^{p.exponent})
              </button>
            );
          })}
        </div>
      )}

      {/* 2.5D Walkable Tile Map */}
      <div
        className="relative flex-1 min-h-[250px] overflow-hidden rounded-2xl border-2 border-ink-700/30 shadow-scroll select-none"
        style={{
          background: `linear-gradient(180deg, ${plane.skyTopHex} 0%, ${plane.skyBottomHex} 100%)`
        }}
      >
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full cursor-pointer touch-manipulation"
          preserveAspectRatio="xMidYMid slice"
          onClick={handleSvgClick}
          role="img"
          aria-label={`${zone.name} walkable overworld map`}
        >
          {/* Base Terrain Grid */}
          {map.tiles.map((ch, i) => {
            const x = i % V7_MAP_WIDTH;
            const y = Math.floor(i / V7_MAP_WIDTH);
            const px = x * TILE;
            const py = y * TILE;
            const isAlt = (x + y) % 2 === 1;
            const onPath = map.pathMask[i];

            return (
              <g key={`tile_${x}_${y}`}>
                <rect
                  x={px}
                  y={py}
                  width={TILE}
                  height={TILE}
                  fill={isAlt ? pal.groundAltHex : pal.groundHex}
                />
                {onPath && (
                  <rect
                    x={px + 2}
                    y={py + 2}
                    width={TILE - 4}
                    height={TILE - 4}
                    rx={10}
                    fill={pal.pathHex}
                    opacity={0.92}
                  />
                )}
                {/* Water/Lava */}
                {ch === '~' && (
                  <g>
                    <rect
                      x={px + 1}
                      y={py + 1}
                      width={TILE - 2}
                      height={TILE - 2}
                      rx={8}
                      fill={pal.waterHex}
                    />
                    <rect
                      x={px + 4}
                      y={py + 4}
                      width={TILE - 8}
                      height={TILE - 10}
                      rx={6}
                      fill={pal.waterRimHex}
                      opacity={0.32}
                    />
                    <path
                      d={`M${px + 10} ${py + 24} Q${px + 18} ${py + 20} ${px + 26} ${py + 24} T${px + 38} ${py + 24}`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.6"
                      opacity="0.55"
                    />
                  </g>
                )}
                {/* Tall Grass (wild monsters!) */}
                {ch === 'g' && (
                  <g>
                    <rect
                      x={px + 3}
                      y={py + 5}
                      width={TILE - 6}
                      height={TILE - 8}
                      rx={9}
                      fill={pal.grassHex}
                      opacity={0.78}
                    />
                    <path
                      d={`M${px + 12} ${py + 36} Q${px + 10} ${py + 22} ${px + 14} ${py + 18} M${px + 24} ${py + 37} Q${px + 24} ${py + 20} ${px + 26} ${py + 16} M${px + 35} ${py + 36} Q${px + 37} ${py + 22} ${px + 33} ${py + 18}`}
                      fill="none"
                      stroke={pal.grassHighlightHex}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* Walk Queue Path Dots */}
          {walkQueue.map((pt, i) => (
            <circle
              key={`wq_${i}`}
              cx={pt.x * TILE + TILE / 2}
              cy={pt.y * TILE + TILE / 2}
              r={4}
              fill="#f59e0b"
              opacity={0.75}
            />
          ))}

          {/* 2.5D Obstacles, Landmarks & Props sorted back-to-front by row */}
          {map.tiles.map((ch, i) => {
            const x = i % V7_MAP_WIDTH;
            const y = Math.floor(i / V7_MAP_WIDTH);
            const cx = x * TILE + TILE / 2;
            const cy = y * TILE + TILE / 2;

            if (ch === '#') {
              return (
                <g key={`tree_${x}_${y}`}>
                  <ellipse cx={cx} cy={cy + 14} rx={18} ry={8} fill="#1f2421" opacity={0.2} />
                  {/* Trunk / rock skirt */}
                  <rect x={cx - 14} y={cy - 4} width={28} height={20} rx={8} fill={pal.treeSideHex} />
                  {/* Canopy */}
                  <ellipse cx={cx} cy={cy - 7} rx={19} ry={14} fill={pal.treeTopHex} />
                  <ellipse cx={cx - 4} cy={cy - 11} rx={10} ry={6} fill="#ffffff" opacity={0.14} />
                </g>
              );
            }

            if (ch === '1' || ch === '2' || ch === '3') {
              const stars = ch === '1' ? s1 : ch === '2' ? s2 : s3;
              const foeEl = zone.nodes[ch].element;
              return (
                <g key={`node_${ch}`}>
                  <ellipse cx={cx} cy={cy + 13} rx={17} ry={8} fill="#1f2421" opacity={0.24} />
                  {/* 2.5D pedestal */}
                  <rect
                    x={cx - 16}
                    y={cy - 2}
                    width={32}
                    height={16}
                    rx={6}
                    fill="#64748b"
                  />
                  <ellipse
                    cx={cx}
                    cy={cy - 2}
                    rx={16}
                    ry={9}
                    fill={stars >= 3 ? '#fef3c7' : '#fbf9f4'}
                    stroke={ELEMENTS[foeEl].strokeHex}
                    strokeWidth="2.5"
                  />
                  <text
                    x={cx}
                    y={cy + 2}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="800"
                    fill="#1f2421"
                  >
                    {ch}
                  </text>
                  <MiniStars x={cx} y={cy - 16} stars={stars} />
                </g>
              );
            }

            if (ch === 'G') {
              return (
                <g key="boss_pagoda">
                  <ellipse cx={cx} cy={cy + 16} rx={22} ry={9} fill="#1f2421" opacity={0.28} />
                  {/* Pagoda Base */}
                  <rect
                    x={cx - 15}
                    y={cy - 2}
                    width={30}
                    height={19}
                    rx={3}
                    fill={bossUnlocked ? '#7f1d1d' : '#475569'}
                    stroke="#1f2421"
                    strokeWidth="1.2"
                  />
                  {/* Door */}
                  <rect
                    x={cx - 5}
                    y={cy + 5}
                    width={10}
                    height={12}
                    rx={2}
                    fill={bossUnlocked ? '#fbbf24' : '#94a3b8'}
                  />
                  {/* Tiered Roof */}
                  <polygon
                    points={`${cx - 23},${cy - 1} ${cx},${cy - 18} ${cx + 23},${cy - 1}`}
                    fill={bossUnlocked ? '#b53a2d' : '#64748b'}
                    stroke="#1f2421"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points={`${cx - 14},${cy - 13} ${cx},${cy - 25} ${cx + 14},${cy - 13}`}
                    fill={bossUnlocked ? '#d6a442' : '#94a3b8'}
                    stroke="#1f2421"
                    strokeWidth="1.1"
                  />
                  {bossUnlocked ? (
                    <MiniStars x={cx} y={cy - 30} stars={sG} />
                  ) : (
                    <g transform={`translate(${cx}, ${cy - 27})`}>
                      <rect x="-6" y="-4" width="12" height="9" rx="2" fill="#1f2421" />
                      <path d="M-3 -4 V-7 A3 3 0 0 1 3 -7 V-4" fill="none" stroke="#1f2421" strokeWidth="1.8" />
                    </g>
                  )}
                </g>
              );
            }

            if (ch === 'T') {
              const tKey = makeTreasureKey(zone.planeIndex, zone.zoneNumber, x, y);
              const opened = state.openedTreasureKeys.includes(tKey);
              return (
                <g key={`tr_${x}_${y}`}>
                  <ellipse cx={cx} cy={cy + 12} rx={13} ry={6} fill="#1f2421" opacity={0.22} />
                  <rect
                    x={cx - 12}
                    y={cy - 6}
                    width={24}
                    height={17}
                    rx={4}
                    fill={opened ? '#8c7a6b' : '#d6a442'}
                    stroke="#5c3d12"
                    strokeWidth="1.6"
                  />
                  <rect
                    x={cx - 12}
                    y={cy - 6}
                    width={24}
                    height={6}
                    rx={2}
                    fill={opened ? '#6b5a4d' : '#f59e0b'}
                  />
                  {!opened && <circle cx={cx} cy={cy + 2} r={2.8} fill="#fef3c7" />}
                </g>
              );
            }

            if (ch === 'P' || ch === 'N') {
              const isNext = ch === 'N';
              return (
                <g key={`gate_${ch}`}>
                  <rect
                    x={cx - 17}
                    y={cy - 18}
                    width={34}
                    height={36}
                    rx={9}
                    fill={isNext ? '#1f7a5c' : '#475569'}
                    opacity={0.92}
                    stroke="#fbf9f4"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={cy - 2}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#fbf9f4"
                  >
                    {isNext ? `Z${zone.zoneNumber + 1}` : `Z${zone.zoneNumber - 1}`}
                  </text>
                  <text
                    x={cx}
                    y={cy + 11}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="800"
                    fill="#fde68a"
                  >
                    {isNext ? '→' : '←'}
                  </text>
                </g>
              );
            }

            if (ch === 'A') {
              return (
                <g key="ascension_gate">
                  <circle cx={cx} cy={cy} r={21} fill="#7e3af2" opacity={0.28} />
                  <circle cx={cx} cy={cy} r={16} fill="#6427c9" stroke="#fde68a" strokeWidth="2.8" />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="900"
                    fill="#fef3c7"
                  >
                    ASC
                  </text>
                </g>
              );
            }

            return null;
          })}

          {/* Disciples visibly farming in this zone */}
          {localDisciples.map((disc, i) => {
            const pt = discipleAnchors[i % discipleAnchors.length];
            const dx = pt.x * TILE + TILE / 2;
            const dy = pt.y * TILE + TILE / 2;
            return (
              <g key={disc.id} transform={`translate(${dx}, ${dy})`}>
                <ellipse cx="0" cy="11" rx="9" ry="4" fill="#1f2421" opacity="0.2" />
                <path
                  d="M-7 10 C-6 -1 6 -1 7 10 Z"
                  fill={ELEMENTS[disc.element].strokeHex}
                  stroke="#1f2421"
                  strokeWidth="1"
                />
                <circle cx="0" cy="-4" r="5.5" fill="#f5e0cc" stroke="#1f2421" strokeWidth="1" />
                <rect x="-12" y="-17" width="24" height="8" rx="4" fill="#1f2421" opacity="0.72" />
                <text y="-11" textAnchor="middle" fontSize="6" fontWeight="700" fill="#fde68a">
                  Lv.{disc.level}
                </text>
              </g>
            );
          })}

          {/* Trailing Bonded Spirit Beast */}
          {bondedSpecies && (
            <g
              transform={`translate(${trailTile.x * TILE + TILE / 2 - 14}, ${trailTile.y * TILE + TILE / 2 - 14})`}
            >
              <foreignObject width={28} height={28}>
                <MonsterEmblemSvg
                  archetype={bondedSpecies.archetype}
                  accentHex={bondedSpecies.accentHex}
                  isRadiant={state.bondedBeast?.isRadiant}
                  size={28}
                />
              </foreignObject>
            </g>
          )}

          {/* Player Cultivator Sprite */}
          <g
            transform={`translate(${state.playerTileX * TILE + TILE / 2}, ${state.playerTileY * TILE + TILE / 2})`}
          >
            <ellipse cx="0" cy="13" rx="12" ry="5.5" fill="#1f2421" opacity="0.28" />
            {/* Gold glow ring under protagonist */}
            <ellipse cx="0" cy="12" rx="15" ry="7" fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.7" />
            <g className="animate-soft-bounce">
              {/* Flowing cape / robe */}
              <path
                d="M-10 12 C-9 -4 9 -4 10 12 Z"
                fill={playerRobe}
                stroke="#1f2421"
                strokeWidth="1.5"
              />
              <path d="M-4 0 L0 8 L4 0" fill="#fde68a" opacity={0.9} />
              {/* Head */}
              <circle cx="0" cy="-7" r="7.8" fill="#f5e0cc" stroke="#1f2421" strokeWidth="1.4" />
              {/* Hair & Ribbon */}
              <path d="M-7.5 -9 Q0 -19 7.5 -9 Z" fill="#1f2421" />
              <circle cx="0" cy="-14.5" r="3.4" fill="#1f2421" />
              <path d="M-7 -10 Q0 -13 7 -10" fill="none" stroke="#d6a442" strokeWidth="2" />
              {/* Eyes shifted by facing */}
              {state.playerFacing !== 'up' && (
                <>
                  <circle
                    cx={state.playerFacing === 'left' ? -4 : state.playerFacing === 'right' ? 0 : -2.5}
                    cy="-6.5"
                    r="1.15"
                    fill="#1f2421"
                  />
                  <circle
                    cx={state.playerFacing === 'left' ? 0 : state.playerFacing === 'right' ? 4 : 2.5}
                    cy="-6.5"
                    r="1.15"
                    fill="#1f2421"
                  />
                </>
              )}
            </g>
            {grassAlert && (
              <g transform="translate(0, -28)">
                <circle r="10" fill="#b53a2d" stroke="#fef3c7" strokeWidth="2" />
                <text y="4" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fef3c7">
                  !
                </text>
              </g>
            )}
          </g>
        </svg>

        {/* Corner Legend / Quick Action Chips */}
        <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap gap-1">
          <span className="rounded-full bg-ink-900/75 px-2 py-0.5 text-[9.5px] font-bold text-parchment-50 backdrop-blur-sm">
            Tap tile or D-pad to walk
          </span>
        </div>

        <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
          {stats.canAscend && (
            <button
              type="button"
              onClick={onTriggerAscension}
              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-mythic-600 px-3 py-1.5 text-[10.5px] font-bold text-parchment-50 shadow-lg animate-qi-pulse"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ascend</span>
            </button>
          )}
          <button
            type="button"
            onClick={onTriggerWild}
            className="inline-flex items-center gap-1 rounded-full border border-parchment-50/60 bg-jade-600/95 px-2.5 py-1.5 text-[10px] font-bold text-parchment-50 shadow-md hover:bg-jade-500"
          >
            <Swords className="h-3 w-3" />
            <span>Hunt Grass</span>
          </button>
        </div>

        {/* Compact Touch D-Pad (bottom-left) */}
        <div className="absolute bottom-2 left-2 grid grid-cols-3 gap-1 rounded-xl bg-ink-900/35 p-1 backdrop-blur-sm">
          <div />
          <button
            type="button"
            onClick={() => stepDirection(0, -1, 'up')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-parchment-50/90 text-ink-900 shadow active:scale-95"
            aria-label="Move Up"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => stepDirection(-1, 0, 'left')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-parchment-50/90 text-ink-900 shadow active:scale-95"
            aria-label="Move Left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => stepDirection(0, 1, 'down')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-parchment-50/90 text-ink-900 shadow active:scale-95"
            aria-label="Move Down"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => stepDirection(1, 0, 'right')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-parchment-50/90 text-ink-900 shadow active:scale-95"
            aria-label="Move Right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick Zone Spot Bar */}
      <div className="grid grid-cols-4 gap-1.5">
        {(['1', '2', '3', 'G'] as ZoneNodeKey[]).map((key) => {
          const stars = key === '1' ? s1 : key === '2' ? s2 : key === '3' ? s3 : sG;
          const locked = key === 'G' && !bossUnlocked;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onTriggerNode(key)}
              className={`flex flex-col items-center rounded-xl border px-1.5 py-1 text-center transition-transform active:scale-95 ${
                key === 'G'
                  ? locked
                    ? 'border-ink-700/15 bg-parchment-200/70 text-ink-500'
                    : 'border-cinnabar-500/45 bg-cinnabar-100/75 text-cinnabar-600'
                  : 'border-jade-500/30 bg-parchment-50/90 text-ink-900 hover:bg-jade-100/45'
              }`}
            >
              <span className="text-[10px] font-extrabold">
                {key === 'G' ? (locked ? 'Boss 🔒' : 'Boss G') : `Spot ${key}`}
              </span>
              <span className="text-[10px] tracking-tight text-amber-500">
                {'★'.repeat(stars)}
                <span className="text-ink-400/50">{'★'.repeat(3 - stars)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
