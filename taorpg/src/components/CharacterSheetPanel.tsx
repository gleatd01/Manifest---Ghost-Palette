import { Award, Lock, RotateCcw, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import {
  AttributeKey,
  DerivedCultivationStats,
  GameState,
  LitRpgClassId
} from '../types/game';
import {
  ATTRIBUTE_META,
  ATTRIBUTE_ORDER,
  LITRPG_CLASSES,
  LITRPG_TITLES,
  evaluateClassStats
} from '../data/litrpg';

interface CharacterSheetPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onAllocateAttribute: (key: AttributeKey, amount: number) => void;
  onRespecAttributes: () => void;
  onSelectClass: (classId: LitRpgClassId) => void;
}

export function CharacterSheetPanel({
  state,
  stats,
  onAllocateAttribute,
  onRespecAttributes,
  onSelectClass
}: CharacterSheetPanelProps) {
  const xpPct = Math.min(100, (state.xp / Math.max(1, stats.xpRequired)) * 100);
  const unlockedTitles = new Set(state.unlockedTitleIds || []);

  const getAttrEffectText = (key: AttributeKey, value: number): string => {
    switch (key) {
      case 'str':
        return `+${value * 2}% Combat Power`;
      case 'spi':
        return `+${value * 2}% Essence/s & Click`;
      case 'con':
        return `+${value * 3}y Span • +${value}% Trial Def`;
      case 'agi':
        return `+${Math.min(60, Math.round(value * 1.5))}% Crit • +${Math.min(50, Math.round(value * 1.5))}% Rift Speed`;
      case 'wil':
        return `+${(Math.min(0.25, value * 0.005) * 100).toFixed(1)}% BT • +${Math.round(value * 1.5)}% Alchemy`;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* [SYSTEM STATUS SHEET] Identity Card */}
      <section className="parchment-panel rounded-2xl p-3 border-2 border-ink-700/25">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-jade-700">
              <Zap className="h-3.5 w-3.5" />
              <span>[System Status Sheet]</span>
            </div>
            <h3 className="font-serif text-base font-bold text-ink-900 mt-0.5">
              Lv. {state.level} • {stats.classEval.tierName}
            </h3>
            <p className="text-[10px] text-ink-600">
              Grade: <strong className="text-cinnabar-600">{stats.rankBadge}</strong> • Crit:{' '}
              <strong>{stats.critChancePct}%</strong> • Rift Speed:{' '}
              <strong>+{stats.riftSpeedBonusPct}%</strong>
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              state.unspentStatPoints > 0
                ? 'bg-gradient-to-r from-imperial-500 to-cinnabar-500 text-parchment-50 shadow-glow-gold animate-pulse'
                : 'bg-parchment-200 text-ink-600 border border-ink-700/15'
            }`}
          >
            {state.unspentStatPoints} Pts
          </span>
        </div>

        {/* XP Bar */}
        <div className="mt-2.5">
          <div className="mb-1 flex items-center justify-between text-[10px] font-mono font-bold text-ink-700">
            <span>XP: {Math.floor(state.xp).toLocaleString()} / {stats.xpRequired.toLocaleString()}</span>
            <span className="text-jade-700">{Math.round(xpPct)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-600 via-jade-500 to-imperial-500 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <p className="mt-1 text-[9px] text-ink-500">
            Earn XP passively, by Meditating, clearing Mystic Rifts, winning Trials, brewing Elixirs &amp; breaking through (+3 Stat Pts/Lv).
          </p>
        </div>
      </section>

      {/* Core Attributes Allocation */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Swords className="h-4 w-4 text-cinnabar-500" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Core Attributes</h3>
          </div>
          <button
            type="button"
            disabled={state.spiritStones < 25}
            onClick={onRespecAttributes}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[9.5px] font-bold ${
              state.spiritStones >= 25
                ? 'border-ink-700/20 bg-parchment-200 text-ink-800 hover:bg-parchment-300'
                : 'border-ink-700/10 bg-parchment-200/50 text-ink-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            <span>Respec (25)</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {ATTRIBUTE_ORDER.map((key) => {
            const meta = ATTRIBUTE_META[key];
            const val = state.attributes[key] || 5;
            const can1 = state.unspentStatPoints >= 1;
            const can5 = state.unspentStatPoints >= 5;
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 px-2.5 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded border px-1.5 py-px font-mono text-[9px] font-bold ${meta.badgeClass}`}>
                      {meta.short}
                    </span>
                    <span className="text-[11.5px] font-bold text-ink-900">{meta.label}</span>
                    <span className="font-mono text-xs font-black text-ink-900">{val}</span>
                  </div>
                  <div className="mt-0.5 text-[9px] font-semibold text-jade-700 truncate">
                    {getAttrEffectText(key, val)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={!can1}
                    onClick={() => onAllocateAttribute(key, 1)}
                    className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold ${
                      can1
                        ? 'bg-jade-600 text-parchment-50 hover:bg-jade-500 active:scale-95'
                        : 'bg-parchment-300 text-ink-400 cursor-not-allowed'
                    }`}
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    disabled={!can5}
                    onClick={() => onAllocateAttribute(key, 5)}
                    className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold ${
                      can5
                        ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700 active:scale-95'
                        : 'bg-parchment-300 text-ink-400 cursor-not-allowed'
                    }`}
                  >
                    +5
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ascension Classes */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-imperial-600" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Ascension Classes</h3>
          </div>
          <span className="text-[9.5px] font-semibold text-ink-500">
            Evolves at Lv.10 &amp; Lv.20
          </span>
        </div>

        <div className="space-y-2">
          {LITRPG_CLASSES.map((cls) => {
            const active = state.classId === cls.id;
            const preview = evaluateClassStats(cls.id, Math.max(2, state.level));
            const cost = state.classId ? 50 : 0;
            const canPick = state.level >= 2 && !active && state.spiritStones >= cost;

            return (
              <div
                key={cls.id}
                className={`rounded-xl border-2 p-2.5 ${
                  active ? cls.accentClass : 'border-ink-700/15 bg-parchment-50/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[12.5px] font-bold text-ink-900">
                        {preview.tierName}
                      </span>
                      <span className="rounded-full bg-ink-900 px-1.5 py-px text-[8px] font-bold text-parchment-100">
                        {cls.shortTag}
                      </span>
                      {active && preview.nextTierLevel && (
                        <span className="text-[8.5px] font-bold text-jade-700">
                          Next Tier Lv.{preview.nextTierLevel}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">{cls.description}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-bold">
                      {preview.powerBonusPct > 0 && <span className="text-cinnabar-600">+{preview.powerBonusPct}% Pwr</span>}
                      {preview.qiBonusPct > 0 && <span className="text-jade-700">+{preview.qiBonusPct}% Ess/s</span>}
                      {preview.critChancePct > 0 && <span className="text-cyan-700">+{preview.critChancePct}% Crit</span>}
                      {preview.riftSpeedBonusPct > 0 && <span className="text-cyan-700">+{preview.riftSpeedBonusPct}% Rift Spd</span>}
                      {preview.riftLootBonusPct > 0 && <span className="text-imperial-700">+{preview.riftLootBonusPct}% Loot</span>}
                      {preview.alchemyBonusPct > 0 && <span className="text-purple-700">+{preview.alchemyBonusPct}% Alch</span>}
                      {preview.stoneBonusPct > 0 && <span className="text-amber-800">+{preview.stoneBonusPct}% Stones</span>}
                      {preview.discipleTributePct > 0 && <span className="text-imperial-700">+{preview.discipleTributePct}% Tribute</span>}
                      {preview.extraDiscipleCap > 0 && <span className="text-jade-800">+{preview.extraDiscipleCap} Cap</span>}
                      {preview.breakthroughBonus > 0 && <span className="text-indigo-700">+{Math.round(preview.breakthroughBonus * 100)}% BT</span>}
                      {preview.tribulationResist > 0 && <span className="text-indigo-700">+{preview.tribulationResist}% Trial Def</span>}
                      {preview.lifespanBonus > 0 && <span className="text-ink-700">+{preview.lifespanBonus}y Span</span>}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-end border-t border-ink-700/10 pt-2">
                  {state.level < 2 ? (
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-ink-500">
                      <Lock className="h-3 w-3" />
                      Unlocks at Level 2
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canPick}
                      onClick={() => onSelectClass(cls.id)}
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                        active
                          ? 'bg-jade-600 text-parchment-50'
                          : canPick
                            ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                      }`}
                    >
                      {active ? 'Active Class' : cost === 0 ? 'Choose Class (Free)' : `Retrain (${cost} Stones)`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* System Titles */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-imperial-500" />
            <h3 className="font-serif text-sm font-bold text-ink-900">
              System Titles ({unlockedTitles.size}/{LITRPG_TITLES.length})
            </h3>
          </div>
          <Sparkles className="h-3.5 w-3.5 text-imperial-500" />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {LITRPG_TITLES.map((t) => {
            const owned = unlockedTitles.has(t.id);
            return (
              <div
                key={t.id}
                className={`rounded-xl border p-2 text-[9.5px] ${
                  owned
                    ? 'border-imperial-500/60 bg-imperial-100/60'
                    : 'border-ink-700/15 bg-parchment-200/55 opacity-75'
                }`}
              >
                <div className={`font-bold truncate ${owned ? 'text-imperial-700' : 'text-ink-600'}`}>
                  {owned ? t.name : 'Locked Title'}
                </div>
                <div className="mt-0.5 text-[8.5px] text-ink-600 leading-snug">
                  {owned ? t.bonusText : t.conditionText}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
