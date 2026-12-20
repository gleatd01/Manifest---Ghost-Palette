import { MonsterArchetype, WorldRegionDef } from '../types/game';
import { ELEMENTS } from '../data/realms';

interface WorldMapSvgProps {
  regions: WorldRegionDef[];
  unlockedRegionIndex: number;
  activeRegionId: string;
  earnedBadgeIds: string[];
  leagueClearedStage: number;
  onSelectRegion: (regionId: string) => void;
  onSelectLeague: () => void;
}

export function WorldMapSvg({
  regions,
  unlockedRegionIndex,
  activeRegionId,
  earnedBadgeIds,
  leagueClearedStage,
  onSelectRegion,
  onSelectLeague
}: WorldMapSvgProps) {
  const badgeSet = new Set(earnedBadgeIds);
  const leagueUnlocked = earnedBadgeIds.length >= regions.length;
  const routePoints = regions.map((r) => `${r.mapX},${r.mapY}`).join(' ');

  return (
    <svg
      viewBox="0 0 360 205"
      className="w-full h-auto rounded-xl border border-ink-700/20 bg-gradient-to-b from-[#e8f0ec] via-[#f2eee4] to-[#e7dfd1] shadow-inner"
      role="img"
      aria-label="World Region Map"
    >
      {/* Distant watercolor peaks */}
      <path d="M0 130 Q55 75 115 112 T235 88 T360 110 L360 205 L0 205 Z" fill="#d9e0d6" opacity="0.55" />
      <path d="M0 155 Q70 110 140 142 T280 120 T360 148 L360 205 L0 205 Z" fill="#cfc7b7" opacity="0.45" />
      {/* Coastal bay wash */}
      <path d="M68 175 Q110 128 150 185 Q125 202 80 198 Z" fill="#93c5fd" opacity="0.32" />
      {/* Mist wisps */}
      <ellipse cx="95" cy="52" rx="58" ry="12" fill="#fbf9f4" opacity="0.55" />
      <ellipse cx="268" cy="158" rx="64" ry="14" fill="#fbf9f4" opacity="0.5" />

      {/* Connecting route path */}
      <polyline
        points={`${routePoints} 336,18`}
        fill="none"
        stroke="#4b5563"
        strokeWidth="2.5"
        strokeDasharray="5 4"
        opacity="0.45"
      />
      {/* Illuminated traveled portion */}
      {unlockedRegionIndex > 0 && (
        <polyline
          points={regions
            .slice(0, unlockedRegionIndex + 1)
            .map((r) => `${r.mapX},${r.mapY}`)
            .join(' ')}
          fill="none"
          stroke="#1f7a5c"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
      )}

      {/* Region Nodes */}
      {regions.map((region) => {
        const unlocked = region.index <= unlockedRegionIndex;
        const active = region.id === activeRegionId;
        const hasBadge = badgeSet.has(region.badgeId);
        const el = ELEMENTS[region.element];
        return (
          <g
            key={region.id}
            transform={`translate(${region.mapX}, ${region.mapY})`}
            onClick={() => onSelectRegion(region.id)}
            style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
          >
            {active && (
              <circle
                r="16"
                fill="none"
                stroke="#d6a442"
                strokeWidth="2.4"
                strokeDasharray="4 2"
                opacity="0.95"
              />
            )}
            <circle
              r={active ? 11.5 : 9.5}
              fill={unlocked ? (hasBadge ? '#fef3c7' : '#fbf9f4') : '#cbd5e1'}
              stroke={hasBadge ? '#b45309' : unlocked ? el.strokeHex : '#64748b'}
              strokeWidth={active ? 2.8 : 2}
            />
            {hasBadge ? (
              <polygon points="0,-5 1.8,-1.5 5.5,-1 2.7,1.6 3.5,5.3 0,3.4 -3.5,5.3 -2.7,1.6 -5.5,-1 -1.8,-1.5" fill="#d97706" />
            ) : unlocked ? (
              <circle r="3.6" fill={el.strokeHex} />
            ) : (
              <rect x="-3" y="-2" width="6" height="5" rx="1" fill="#475569" />
            )}
            <rect
              x="-29"
              y="12"
              width="58"
              height="12"
              rx="4"
              fill="#fbf9f4"
              opacity={active ? '0.96' : '0.84'}
              stroke={active ? '#1f7a5c' : '#94a3b8'}
              strokeWidth="0.6"
            />
            <text
              y="20.5"
              textAnchor="middle"
              fontSize="6.4"
              fontWeight="700"
              fill={unlocked ? '#1f2421' : '#64748b'}
            >
              #{region.index + 1} {region.name.split(' ')[0].slice(0, 6)}
            </text>
          </g>
        );
      })}

      {/* Grand Dao League Summit Node */}
      <g
        transform="translate(336, 18)"
        onClick={onSelectLeague}
        style={{ cursor: 'pointer' }}
      >
        <circle
          r="10"
          fill={leagueClearedStage >= 5 ? '#fef3c7' : leagueUnlocked ? '#ede9fe' : '#e2e8f0'}
          stroke={leagueClearedStage >= 5 ? '#d97706' : leagueUnlocked ? '#6d28d9' : '#64748b'}
          strokeWidth="2"
        />
        <polygon
          points="0,-5.5 1.7,-1.7 5.8,-1.2 2.9,1.7 3.7,5.7 0,3.6 -3.7,5.7 -2.9,1.7 -5.8,-1.2 -1.7,-1.7"
          fill={leagueClearedStage >= 5 ? '#d97706' : leagueUnlocked ? '#7c3aed' : '#64748b'}
        />
        <text y="18" x="-10" textAnchor="middle" fontSize="6.2" fontWeight="800" fill="#4c1d95">
          League
        </text>
      </g>
    </svg>
  );
}

interface MonsterEmblemSvgProps {
  archetype: MonsterArchetype;
  accentHex: string;
  isRadiant?: boolean;
  silhouette?: boolean;
  size?: number;
}

export function MonsterEmblemSvg({
  archetype,
  accentHex,
  isRadiant = false,
  silhouette = false,
  size = 56
}: MonsterEmblemSvgProps) {
  const fill = silhouette ? '#334155' : accentHex;
  const sub = silhouette ? '#1e293b' : '#fbf9f4';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={silhouette ? '#e2e8f0' : isRadiant ? '#fef3c7' : '#f4f1ea'}
        stroke={isRadiant ? '#d97706' : silhouette ? '#64748b' : accentHex}
        strokeWidth={isRadiant ? '3' : '2'}
      />
      {isRadiant && !silhouette && (
        <>
          <circle cx="14" cy="14" r="2.2" fill="#f59e0b" />
          <circle cx="51" cy="16" r="1.8" fill="#fbbf24" />
          <circle cx="50" cy="49" r="2" fill="#f59e0b" />
        </>
      )}
      {archetype === 'fox' && (
        <g>
          <polygon points="18,30 22,13 30,26" fill={fill} />
          <polygon points="46,30 42,13 34,26" fill={fill} />
          <circle cx="32" cy="34" r="13" fill={fill} />
          <polygon points="24,38 32,47 40,38" fill={sub} opacity="0.9" />
          <circle cx="27" cy="33" r="1.9" fill={sub} />
          <circle cx="37" cy="33" r="1.9" fill={sub} />
        </g>
      )}
      {archetype === 'serpent' && (
        <g>
          <path d="M18 46 Q20 26 36 28 T44 17" fill="none" stroke={fill} strokeWidth="9" strokeLinecap="round" />
          <circle cx="44" cy="17" r="6.5" fill={fill} />
          <circle cx="46" cy="16" r="1.4" fill={sub} />
          <path d="M50 18 L55 15 M50 18 L55 21" stroke={silhouette ? '#334155' : '#dc2626'} strokeWidth="1.4" />
        </g>
      )}
      {archetype === 'crane' && (
        <g>
          <path d="M12 34 Q24 18 35 29 Q46 18 52 28 Q36 39 22 40 Z" fill={fill} />
          <path d="M35 29 Q40 14 47 16" fill="none" stroke={fill} strokeWidth="4" strokeLinecap="round" />
          <polygon points="47,16 56,19 46,20" fill={silhouette ? '#1e293b' : '#d97706'} />
          <circle cx="45" cy="16.5" r="1.3" fill={sub} />
        </g>
      )}
      {archetype === 'golem' && (
        <g>
          <polygon points="18,46 14,28 24,18 40,18 50,28 46,46" fill={fill} />
          <rect x="21" y="29" width="22" height="5" rx="2" fill={sub} opacity="0.85" />
          <circle cx="27" cy="31.5" r="1.8" fill={fill} />
          <circle cx="37" cy="31.5" r="1.8" fill={fill} />
        </g>
      )}
      {archetype === 'wolf' && (
        <g>
          <polygon points="19,28 19,14 29,23" fill={fill} />
          <polygon points="45,28 45,14 35,23" fill={fill} />
          <polygon points="17,33 32,20 47,33 39,46 25,46" fill={fill} />
          <circle cx="26" cy="32" r="2" fill={sub} />
          <circle cx="38" cy="32" r="2" fill={sub} />
          <polygon points="29,39 35,39 32,43" fill={sub} />
        </g>
      )}
      {archetype === 'drake' && (
        <g>
          <path d="M12 22 L28 32 L18 44 Z" fill={fill} opacity="0.8" />
          <path d="M52 22 L36 32 L46 44 Z" fill={fill} opacity="0.8" />
          <path d="M24 46 L26 24 L32 14 L38 24 L40 46 Z" fill={fill} />
          <circle cx="29" cy="24" r="1.7" fill={sub} />
          <circle cx="35" cy="24" r="1.7" fill={sub} />
        </g>
      )}
      {archetype === 'stag' && (
        <g>
          <path d="M26 23 L20 12 M22 17 L16 18 M38 23 L44 12 M42 17 L48 18" stroke={silhouette ? '#334155' : '#b45309'} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="11" ry="13" fill={fill} />
          <circle cx="28" cy="33" r="1.8" fill={sub} />
          <circle cx="36" cy="33" r="1.8" fill={sub} />
        </g>
      )}
      {archetype === 'moth' && (
        <g>
          <ellipse cx="21" cy="30" rx="11" ry="8" transform="rotate(-18 21 30)" fill={fill} opacity="0.9" />
          <ellipse cx="43" cy="30" rx="11" ry="8" transform="rotate(18 43 30)" fill={fill} opacity="0.9" />
          <ellipse cx="24" cy="41" rx="7" ry="5" fill={fill} opacity="0.72" />
          <ellipse cx="40" cy="41" rx="7" ry="5" fill={fill} opacity="0.72" />
          <ellipse cx="32" cy="33" rx="3.2" ry="11" fill={sub} />
          <circle cx="21" cy="29" r="2.2" fill={sub} opacity="0.75" />
          <circle cx="43" cy="29" r="2.2" fill={sub} opacity="0.75" />
        </g>
      )}
    </svg>
  );
}
