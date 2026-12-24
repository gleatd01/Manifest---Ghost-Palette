import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Flame, HelpCircle, Sparkles, Users, Zap } from 'lucide-react';
import { Cultivator, DerivedCultivationStats, Disciple, ResonanceBonus } from '../types/game';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { CultivatorNode } from './CultivatorNode';
import { CultivatorPortrait } from './CultivatorPortrait';

interface LineageTreeProps {
  cultivators: Cultivator[];
  disciples: Disciple[];
  stats: DerivedCultivationStats;
  onSelectCultivator: (cultivator: Cultivator) => void;
  onOpenNextGeneration: () => void;
  onOpenDisciplesTab: () => void;
  onOpenHelp: () => void;
  onGoCultivate: () => void;
  onOpenBreakthrough: () => void;
}

interface TreeEdge {
  id: string;
  path: string;
  color: string;
  glow: string;
  midX: number;
  midY: number;
  isSpouse?: boolean;
  resonance?: ResonanceBonus;
  durationSec: number;
}

export function LineageTree({
  cultivators,
  disciples,
  stats,
  onSelectCultivator,
  onOpenNextGeneration,
  onOpenDisciplesTab,
  onOpenHelp,
  onGoCultivate,
  onOpenBreakthrough
}: LineageTreeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const discRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [svgSize, setSvgSize] = useState({ width: 420, height: 600 });
  const [edges, setEdges] = useState<TreeEdge[]>([]);

  const directDisciples = useMemo(
    () => disciples.filter((d) => d.tier === 1),
    [disciples]
  );

  const generations = useMemo(() => {
    const map = new Map<number, Cultivator[]>();
    for (const c of cultivators) {
      const list = map.get(c.generation) || [];
      list.push(c);
      map.set(c.generation, list);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([gen, members]) => ({
        gen,
        members: [...members].sort((a, b) => {
          // Put bloodline descendants before spouses and Self centered
          if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
          const aHasParents = a.parentIds.length > 0 ? 0 : 1;
          const bHasParents = b.parentIds.length > 0 ? 0 : 1;
          return aHasParents - bHasParents;
        })
      }));
  }, [cultivators]);

  const resonanceByPair = useMemo(() => {
    const m = new Map<string, ResonanceBonus>();
    for (const r of stats.activeResonances) {
      m.set(`${r.fromId}->${r.toId}`, r);
    }
    return m;
  }, [stats.activeResonances]);

  const recomputeEdges = useCallback(() => {
    const rootEl = containerRef.current;
    if (!rootEl) return;

    const rootRect = rootEl.getBoundingClientRect();
    if (rootRect.width === 0 || rootRect.height === 0) return;

    setSvgSize({
      width: Math.max(rootEl.scrollWidth, rootRect.width),
      height: Math.max(rootEl.scrollHeight, rootRect.height)
    });

    const nextEdges: TreeEdge[] = [];
    const seenSpouses = new Set<string>();

    const getBox = (id: string) => {
      const el = nodeRefs.current[id];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - rootRect.left + rootEl.scrollLeft,
        right: r.right - rootRect.left + rootEl.scrollLeft,
        top: r.top - rootRect.top + rootEl.scrollTop,
        bottom: r.bottom - rootRect.top + rootEl.scrollTop,
        cx: r.left - rootRect.left + rootEl.scrollLeft + r.width / 2,
        cy: r.top - rootRect.top + rootEl.scrollTop + r.height / 2
      };
    };

    // Spouse dao-bond lines
    for (const c of cultivators) {
      if (!c.spouseId) continue;
      const pairKey = [c.id, c.spouseId].sort().join('::');
      if (seenSpouses.has(pairKey)) continue;
      seenSpouses.add(pairKey);

      const a = getBox(c.id);
      const b = getBox(c.spouseId);
      if (!a || !b) continue;

      const leftBox = a.cx <= b.cx ? a : b;
      const rightBox = a.cx <= b.cx ? b : a;
      const y = (leftBox.cy + rightBox.cy) / 2;
      nextEdges.push({
        id: `spouse_${pairKey}`,
        path: `M ${leftBox.right} ${y} L ${rightBox.left} ${y}`,
        color: '#b8862d',
        glow: 'rgba(184, 134, 45, 0.45)',
        midX: (leftBox.right + rightBox.left) / 2,
        midY: y,
        isSpouse: true,
        durationSec: 4
      });
    }

    // Parent -> Child Qi flow Bézier curves
    for (const child of cultivators) {
      const cBox = getBox(child.id);
      if (!cBox) continue;

      for (let i = 0; i < child.parentIds.length; i++) {
        const pid = child.parentIds[i];
        const pBox = getBox(pid);
        if (!pBox) continue;

        const startX = pBox.cx;
        const startY = pBox.bottom;
        const endX = cBox.cx + (child.parentIds.length === 2 ? (i === 0 ? -18 : 18) : 0);
        const endY = cBox.top;
        const dy = Math.max(26, (endY - startY) * 0.52);

        const path = `M ${startX} ${startY} C ${startX} ${startY + dy}, ${endX} ${endY - dy}, ${endX} ${endY}`;
        const resonance = resonanceByPair.get(`${pid}->${child.id}`);
        const elemMeta = resonance ? ELEMENTS[resonance.toElement] : null;

        nextEdges.push({
          id: `edge_${pid}_${child.id}`,
          path,
          color: elemMeta ? elemMeta.strokeHex : '#1f7a5c',
          glow: elemMeta ? elemMeta.glowHex : 'rgba(31, 122, 92, 0.42)',
          midX: (startX + endX) / 2,
          midY: (startY + endY) / 2,
          resonance,
          durationSec: resonance ? 2.4 : 3.2
        });
      }
    }

    // Disciple -> Self UPWARD Qi & Power Tribute Curves (animated particles travel UPWARD into Master!)
    const selfCult = cultivators.find((c) => c.isSelf);
    const selfBox = selfCult ? getBox(selfCult.id) : null;
    if (selfBox && directDisciples.length > 0) {
      for (const disc of directDisciples) {
        const el = discRefs.current[disc.id];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const startX = r.left - rootRect.left + rootEl.scrollLeft + r.width / 2;
        const startY = r.top - rootRect.top + rootEl.scrollTop;
        const endX = selfBox.cx;
        const endY = selfBox.bottom;
        const dy = Math.max(24, (startY - endY) * 0.55);
        const path = `M ${startX} ${startY} C ${startX} ${startY - dy}, ${endX} ${endY + dy}, ${endX} ${endY}`;
        nextEdges.push({
          id: `tribute_${disc.id}`,
          path,
          color: '#b8862d',
          glow: 'rgba(184, 134, 45, 0.55)',
          midX: (startX + endX) / 2,
          midY: (startY + endY) / 2,
          durationSec: disc.assignment === 'tribute' ? 1.9 : 3.0
        });
      }
    }

    setEdges(nextEdges);
  }, [cultivators, directDisciples, resonanceByPair]);

  useLayoutEffect(() => {
    const raf = window.requestAnimationFrame(recomputeEdges);
    const ro = new ResizeObserver(() => recomputeEdges());
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', recomputeEdges);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', recomputeEdges);
    };
  }, [recomputeEdges]);

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* Subtle header ribbon */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-parchment-200/75 border-b border-ink-700/15 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-900">
            <Sparkles className="h-3.5 w-3.5 text-imperial-500" />
            <span>
              ↓ Ancestors: ×{stats.ancestralMultiplier.toFixed(2)}
              {stats.discipleTributePower > 0 && (
                <span className="ml-1.5 text-imperial-600">
                  • ↑ +{stats.discipleTributePower.toLocaleString()} Pwr
                </span>
              )}
            </span>
          </div>
          <p className="text-[9.5px] text-ink-500 truncate">
            {stats.activeResonances.length} Elemental link{stats.activeResonances.length === 1 ? '' : 's'} active • Tap any cultivator to inspect
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {stats.canBreakthrough ? (
            <button
              type="button"
              onClick={onOpenBreakthrough}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-imperial-500 to-cinnabar-500 px-2 py-1 text-[9.5px] font-bold text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-95"
              title="Open Breakthrough Ritual"
            >
              <Flame className="h-3 w-3" />
              <span>Break Through</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoCultivate}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-jade-500/40 bg-jade-100/85 px-2 py-1 text-[9.5px] font-bold text-jade-700 hover:bg-jade-100 active:scale-95"
              title="Open Cultivate tab to meditate and advance"
            >
              <Zap className="h-3 w-3" />
              <span>Cultivate</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNextGeneration}
            disabled={!stats.canFoundNextGeneration}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-bold transition-all ${
              stats.canFoundNextGeneration
                ? 'bg-gradient-to-r from-imperial-500 to-imperial-600 text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-95'
                : 'bg-parchment-300 text-ink-400 border border-ink-700/15 cursor-not-allowed'
            }`}
            title={
              stats.canFoundNextGeneration
                ? 'Enshrine current cultivator and found the next generation'
                : 'Reach Foundation Establishment or near end of lifespan to found next generation'
            }
          >
            <Users className="h-3 w-3" />
            <span>{stats.canFoundNextGeneration ? 'Next Gen' : 'Fndn+'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
            title="Lineage Help"
            aria-label="Lineage Help"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable/pannable tree canvas */}
      <div
        ref={containerRef}
        className="scroll-paper ink-mountain-bg relative flex-1 overflow-auto px-3 pt-4 pb-8"
      >
        {/* Decorative background ink-wash mountains */}
        <svg
          className="pointer-events-none sticky top-0 left-0 w-full h-0 overflow-visible opacity-[0.13]"
          aria-hidden="true"
        >
          <path d="M-20 340 Q70 210 165 290 T350 245 T490 320 L490 520 L-20 520 Z" fill="#2d332f" />
          <path d="M-10 420 Q110 315 220 385 T470 330 L470 580 L-10 580 Z" fill="#1f7a5c" />
        </svg>

        {/* Curved SVG connector lines with animated flowing Qi particles */}
        <svg
          width={svgSize.width}
          height={svgSize.height}
          className="pointer-events-none absolute top-0 left-0 z-0"
          aria-hidden="true"
        >
          <defs>
            <filter id="qiGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {edges.map((edge) =>
            edge.isSpouse ? (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  opacity="0.72"
                />
                <circle cx={edge.midX} cy={edge.midY} r="5" fill="#f4f1ea" stroke="#b8862d" strokeWidth="1.5" />
                <text x={edge.midX} y={edge.midY + 2.5} textAnchor="middle" fill="#b53a2d" fontSize="7.5" fontWeight="700">
                  ∞
                </text>
              </g>
            ) : (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth="5.5"
                  opacity="0.16"
                  strokeLinecap="round"
                />
                <path
                  id={edge.id}
                  d={edge.path}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth="2.1"
                  opacity="0.82"
                  strokeLinecap="round"
                />
                <circle r="3.6" fill="#fef3c7" stroke={edge.color} strokeWidth="1.2" filter="url(#qiGlow)">
                  <animateMotion dur={`${edge.durationSec}s`} repeatCount="indefinite" rotate="auto">
                    <mpath href={`#${edge.id}`} />
                  </animateMotion>
                </circle>
                <circle r="2.6" fill={edge.color} opacity="0.88">
                  <animateMotion
                    dur={`${edge.durationSec}s`}
                    begin={`-${edge.durationSec / 2}s`}
                    repeatCount="indefinite"
                  >
                    <mpath href={`#${edge.id}`} />
                  </animateMotion>
                </circle>
              </g>
            )
          )}
        </svg>

        {/* Generation tiers */}
        <div className="relative z-10 flex min-w-max flex-col items-center gap-12 mx-auto">
          {generations.map(({ gen, members }) => {
            const compact = members.length >= 2;
            return (
              <div key={gen} className="flex flex-col items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-ink-700/20 bg-parchment-50/90 px-3 py-0.5 text-[9.5px] font-bold uppercase tracking-widest text-ink-600 shadow-sm">
                  <span>Generation {gen}</span>
                  {gen === 1 && <span className="text-imperial-600">• Founders</span>}
                  {members.some((m) => m.isSelf) && (
                    <span className="text-jade-600">• Current Scion</span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-5">
                  {members.map((cultivator) => (
                    <CultivatorNode
                      key={cultivator.id}
                      ref={(el) => {
                        nodeRefs.current[cultivator.id] = el;
                      }}
                      cultivator={cultivator}
                      compact={compact}
                      displayPower={cultivator.isSelf ? stats.combatPower : undefined}
                      onSelect={onSelectCultivator}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Direct Disciples Tier BELOW Self feeding Power & Qi UPWARDS */}
          {directDisciples.length > 0 && (
            <div className="flex flex-col items-center gap-2.5 pt-2">
              <div className="inline-flex items-center gap-1 rounded-full border border-imperial-500/45 bg-imperial-100/85 px-3 py-0.5 text-[9.5px] font-bold uppercase tracking-widest text-imperial-600 shadow-sm">
                <ArrowUpRight className="h-3 w-3" />
                <span>
                  Disciples Feeding Upward (+{stats.discipleTributePower.toLocaleString()} Pwr)
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 max-w-[390px]">
                {directDisciples.map((disc) => {
                  const dRealm = getRealmByIndex(disc.realmIndex);
                  const upPwr = stats.discipleTributePowerById[disc.id] || 0;
                  return (
                    <button
                      key={disc.id}
                      ref={(el) => {
                        discRefs.current[disc.id] = el;
                      }}
                      type="button"
                      onClick={onOpenDisciplesTab}
                      className="flex flex-col items-center gap-1 rounded-xl border border-imperial-500/45 bg-parchment-50/95 p-2 shadow-node hover:-translate-y-0.5 transition-all w-[112px]"
                    >
                      <CultivatorPortrait
                        avatar={disc.avatar}
                        realmIndex={disc.realmIndex}
                        physiqueIds={disc.physiqueIds}
                        size={38}
                        uid={`tree_disc_${disc.id}`}
                      />
                      <span className="font-serif text-[10.5px] font-bold text-ink-900 truncate max-w-full">
                        {disc.name}
                      </span>
                      <span className="text-[8.5px] font-semibold text-ink-500">{dRealm.shortTag}</span>
                      <span className="rounded-full bg-imperial-100 px-1.5 py-px text-[8px] font-bold text-imperial-600">
                        ↑ +{upPwr.toLocaleString()} Pwr
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Active Wu Xing Resonance Chips */}
        {stats.activeResonances.length > 0 && (
          <div className="relative z-10 mt-6 rounded-xl border border-jade-500/25 bg-parchment-50/90 p-2.5 shadow-sm">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-jade-600">
              Active Ancestral Resonances
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.activeResonances.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-700/15 bg-parchment-200/80 px-2 py-0.5 text-[9.5px] font-semibold text-ink-800"
                >
                  <span style={{ color: ELEMENTS[r.fromElement].strokeHex }}>
                    {ELEMENTS[r.fromElement].cn}
                  </span>
                  <span>→</span>
                  <span style={{ color: ELEMENTS[r.toElement].strokeHex }}>
                    {ELEMENTS[r.toElement].cn}
                  </span>
                  <span>{r.label}</span>
                  <span className="font-bold text-jade-600">+{r.bonusPct}%</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
