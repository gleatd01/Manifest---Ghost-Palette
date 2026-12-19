import { useState } from 'react';
import { Coins, Gem, Sparkles } from 'lucide-react';
import { DerivedCultivationStats, GameState, MeridianId } from '../types/game';
import { MERIDIANS, getMeridianUpgradeCost } from '../data/xianxia';

interface MeridianMapProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onCultivateMeridian: (meridianId: MeridianId) => void;
}

export function MeridianMap({ state, stats, onCultivateMeridian }: MeridianMapProps) {
  const [selectedId, setSelectedId] = useState<MeridianId>('ren_mai');
  const selected = MERIDIANS.find((m) => m.id === selectedId) || MERIDIANS[0];
  const curLv = state.meridianLevels[selected.id] || 0;
  const cost = getMeridianUpgradeCost(selected, curLv);
  const maxed = curLv >= selected.maxLevel;
  const affordable =
    !maxed && state.spiritStones >= cost.stones && state.refiningEssence >= cost.essence;
  const mb = stats.meridianBonuses;

  return (
    <div className="flex flex-col gap-3">
      {/* Resource & progress banner */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-jade-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>奇经八脉 • Eight Extraordinary Meridians</span>
            </div>
            <h3 className="font-serif text-base font-bold text-ink-900 mt-0.5">
              Channel Your Inner Vessels
            </h3>
          </div>
          <span className="shrink-0 rounded-full border border-jade-500/40 bg-jade-100/80 px-2 py-0.5 text-[10px] font-bold text-jade-700">
            {mb.totalLevels}/{mb.maxTotalLevels}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="flex items-center gap-1.5 rounded-lg border border-imperial-500/30 bg-imperial-100/55 px-2 py-1 font-bold text-ink-900">
            <Coins className="h-3.5 w-3.5 text-imperial-600" />
            <span>{Math.floor(state.spiritStones).toLocaleString()} Stones</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-mythic-500/35 bg-purple-100/55 px-2 py-1 font-bold text-purple-900">
            <Gem className="h-3.5 w-3.5 text-mythic-600" />
            <span>{state.refiningEssence.toLocaleString()} Essence (灵材)</span>
          </div>
        </div>

        {/* Inline SVG Meditating Figure with 8 clickable Meridian Nodes */}
        <div className="mt-3 flex flex-col items-center rounded-xl border border-ink-700/15 bg-gradient-to-b from-parchment-50 to-parchment-200/75 py-2.5">
          <svg
            viewBox="0 0 180 220"
            className="h-[210px] w-[176px] select-none"
            role="img"
            aria-label="Interactive Eight Extraordinary Meridians Map"
          >
            {/* Outer aura rings */}
            <circle cx="90" cy="112" r="78" fill="none" stroke="#1f7a5c" strokeWidth="1" strokeDasharray="3 4" opacity="0.3" />
            <circle cx="90" cy="132" r="24" fill="#d6a442" opacity={mb.totalLevels > 0 ? 0.16 : 0.08} />

            {/* Stylized meditating cultivator silhouette */}
            <circle cx="90" cy="40" r="16" fill="#ebe6da" stroke="#2d332f" strokeWidth="1.6" />
            {/* Hair bun */}
            <circle cx="90" cy="21" r="6" fill="#2d332f" />
            <rect x="83" y="20" width="14" height="2" rx="1" fill="#d6a442" />
            {/* Torso & crossed lotus robes */}
            <path
              d="M72 60 Q90 54 108 60 L126 116 Q130 132 118 142 L138 176 Q142 192 120 194 L60 194 Q38 192 42 176 L62 142 Q50 132 54 116 Z"
              fill="#e3ddd0"
              stroke="#2d332f"
              strokeWidth="1.6"
            />
            {/* Inner meridian flow lines */}
            <line x1="90" y1="66" x2="90" y2="158" stroke="#1f7a5c" strokeWidth="1.8" opacity="0.55" />
            <path d="M52 112 Q90 96 128 112" fill="none" stroke="#b8862d" strokeWidth="1.4" opacity="0.55" />
            <path d="M60 184 Q90 154 120 184" fill="none" stroke="#0e7490" strokeWidth="1.4" opacity="0.55" />
            <path d="M52 112 L60 184 M128 112 L120 184" fill="none" stroke="#7c3aed" strokeWidth="1.1" strokeDasharray="3 2" opacity="0.45" />

            {/* Interactive meridian acupoint nodes */}
            {MERIDIANS.map((m) => {
              const lv = state.meridianLevels[m.id] || 0;
              const isSelected = m.id === selected.id;
              const unlocked = lv > 0;
              const maxedNode = lv >= m.maxLevel;
              const fill = maxedNode ? '#d6a442' : unlocked ? '#1f7a5c' : '#f4f1ea';
              const stroke = isSelected ? '#b53a2d' : maxedNode ? '#92400e' : '#1f2421';

              return (
                <g
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {isSelected && (
                    <circle
                      cx={m.svgX}
                      cy={m.svgY}
                      r="16"
                      fill="none"
                      stroke="#b53a2d"
                      strokeWidth="1.8"
                      strokeDasharray="3 2"
                      opacity="0.85"
                    />
                  )}
                  <circle
                    cx={m.svgX}
                    cy={m.svgY}
                    r="11.5"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.4 : 1.5}
                  />
                  <text
                    x={m.svgX}
                    y={m.svgY + 3.2}
                    textAnchor="middle"
                    fontSize={m.shortLabel.length > 1 ? '6.4' : '9'}
                    fontWeight="700"
                    fill={unlocked || maxedNode ? '#fbf9f4' : '#1f2421'}
                  >
                    {m.shortLabel}
                  </text>
                  {lv > 0 && (
                    <text
                      x={m.svgX + 10}
                      y={m.svgY - 8}
                      fontSize="7"
                      fontWeight="800"
                      fill="#92400e"
                    >
                      {lv}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <p className="text-[9.5px] font-semibold text-ink-500">
            Tap any meridian node above or select below
          </p>
        </div>

        {/* Total accumulated bonuses */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
          <span className="rounded-full bg-jade-100 px-2 py-0.5 text-jade-700">+{mb.qiBonusPct}% Qi</span>
          <span className="rounded-full bg-cinnabar-100 px-2 py-0.5 text-cinnabar-600">+{mb.powerBonusPct}% Pwr</span>
          <span className="rounded-full bg-imperial-100 px-2 py-0.5 text-imperial-700">+{mb.discipleTributePct}% Disc↑</span>
          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-purple-800">+{mb.tribulationResist}% Trib Def</span>
          <span className="rounded-full bg-parchment-200 px-2 py-0.5 text-ink-700">+{mb.lifespanBonus}y Span</span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">+{mb.alchemyBonusPct}% Alch</span>
        </div>
      </section>

      {/* Selected Meridian Detail Card */}
      <section className="parchment-panel rounded-2xl p-3 border-2 border-jade-500/35">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="font-serif text-sm font-bold text-ink-900">{selected.name}</h4>
              <span className="rounded bg-ink-900 px-1.5 py-px text-[9px] font-bold text-parchment-100">
                {selected.cnName}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] font-bold text-jade-700">{selected.statSummary}</p>
          </div>
          <span className="shrink-0 rounded-full bg-imperial-100 border border-imperial-500/40 px-2 py-0.5 text-[10px] font-bold text-imperial-700">
            Lv.{curLv}/{selected.maxLevel}
          </span>
        </div>
        <p className="mt-1.5 text-[10.5px] text-ink-600 leading-snug">{selected.lore}</p>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          {maxed ? (
            <div className="w-full rounded-xl bg-imperial-100 border border-imperial-400 py-2 text-center text-xs font-bold text-imperial-700">
              Meridian Fully Unblocked (Max Lv.5)
            </div>
          ) : (
            <>
              <div className="text-[10px] font-semibold text-ink-600">
                Cost: <strong className="text-ink-900">{cost.stones.toLocaleString()}</strong> Stones •{' '}
                <strong className="text-purple-800">{cost.essence}</strong> Essence
              </div>
              <button
                type="button"
                disabled={!affordable}
                onClick={() => onCultivateMeridian(selected.id)}
                className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-bold transition-all ${
                  affordable
                    ? 'bg-gradient-to-r from-jade-500 to-jade-600 text-parchment-50 shadow-sm hover:brightness-105 active:scale-95'
                    : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                Channel Lv.{curLv + 1}
              </button>
            </>
          )}
        </div>
      </section>

      {/* Quick 2-column selector */}
      <div className="grid grid-cols-2 gap-1.5">
        {MERIDIANS.map((m) => {
          const lv = state.meridianLevels[m.id] || 0;
          const active = m.id === selected.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                active
                  ? 'border-cinnabar-500 bg-cinnabar-100/45'
                  : 'border-ink-700/15 bg-parchment-50/90 hover:bg-parchment-200/75'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold text-ink-900">
                <span className="truncate">{m.cnName} {m.name.split(' ')[0]}</span>
                <span className={lv >= m.maxLevel ? 'text-imperial-600' : 'text-jade-700'}>
                  {lv}/{m.maxLevel}
                </span>
              </div>
              <div className="text-[8.5px] text-ink-500 truncate">{m.statSummary}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
