import { useState, MouseEvent } from 'react';
import { Flame, FlaskConical, Sparkles, Users, Zap } from 'lucide-react';
import { AlchemyPill, DerivedCultivationStats, FloatingText, GameState } from '../types/game';
import { ALCHEMY_PILLS } from '../data/events';
import { CultivatorPortrait } from './CultivatorPortrait';

interface CultivatePanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onMeditate: () => number;
  onBreakthrough: () => { won: boolean; newRealmName?: string };
  onBuyPill: (pill: AlchemyPill) => void;
  onOpenNextGeneration: () => void;
}

export function CultivatePanel({
  state,
  stats,
  onMeditate,
  onBreakthrough,
  onBuyPill,
  onOpenNextGeneration
}: CultivatePanelProps) {
  const [floats, setFloats] = useState<FloatingText[]>([]);

  const qiPct = Math.min(100, (state.qi / Math.max(1, stats.realm.qiRequired)) * 100);

  const handleMeditateClick = (e: MouseEvent<HTMLButtonElement>) => {
    const gain = onMeditate();
    if (gain <= 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(20, Math.min(80, ((e.clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(15, Math.min(70, ((e.clientY - rect.top) / rect.height) * 100));
    const id = `flt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    setFloats((prev) => [
      ...prev.slice(-8),
      { id, text: `+${gain} Qi`, x: relX, y: relY, color: '#175d46' }
    ]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 950);
  };

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Meditation Altar */}
      <section className="parchment-panel rounded-2xl p-3.5 text-center relative overflow-hidden">
        <div className="mb-1 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-jade-600">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Dantian Meditation Altar</span>
        </div>
        <h2 className="font-serif text-lg font-bold text-ink-900">{stats.self.name}</h2>
        <p className="text-[11px] font-medium text-ink-500">{stats.realm.name}</p>

        {/* Active clickable meditation circle */}
        <div className="relative mx-auto my-3 flex h-[142px] w-[142px] items-center justify-center">
          <button
            type="button"
            onClick={handleMeditateClick}
            className="group relative flex h-full w-full items-center justify-center rounded-full border-2 border-jade-500/60 bg-gradient-to-b from-parchment-50 to-parchment-200 shadow-node transition-transform duration-100 hover:scale-[1.03] active:scale-95"
            aria-label="Meditate and Gather Qi"
          >
            <div className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-imperial-500/45" />
            <CultivatorPortrait
              avatar={stats.self.avatar}
              realmIndex={stats.self.realmIndex}
              physiqueIds={stats.self.physiqueIds}
              size={96}
              uid="cultivate_altar"
            />
            {floats.map((f) => (
              <span
                key={f.id}
                className="animate-float-up pointer-events-none absolute z-20 whitespace-nowrap font-serif text-sm font-black drop-shadow-sm"
                style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color }}
              >
                {f.text}
              </span>
            ))}
          </button>
        </div>

        {/* Meditate Button */}
        <button
          type="button"
          onClick={handleMeditateClick}
          disabled={stats.lifespanExhausted}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all shadow-md ${
            stats.lifespanExhausted
              ? 'bg-parchment-300 text-ink-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-jade-500 to-jade-600 text-parchment-50 hover:brightness-105 active:scale-[0.98]'
          }`}
        >
          <Zap className="h-4 w-4" />
          <span>Meditate / Gather Qi (+{stats.qiPerClick})</span>
        </button>

        {/* Qi Progress Bar & Breakthrough */}
        <div className="mt-3 text-left">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
            <span className="text-ink-700">
              {Math.floor(state.qi).toLocaleString()} / {stats.realm.qiRequired.toLocaleString()} Qi
            </span>
            <span className="text-jade-600">{Math.round(qiPct)}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/20">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${qiPct}%`,
                background:
                  qiPct >= 100
                    ? 'linear-gradient(90deg, #1f7a5c, #d6a442)'
                    : 'linear-gradient(90deg, #2da079, #1f7a5c)'
              }}
            />
          </div>
        </div>

        {stats.nextRealm ? (
          <button
            type="button"
            onClick={onBreakthrough}
            disabled={!stats.canBreakthrough}
            className={`mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
              stats.canBreakthrough
                ? 'bg-gradient-to-r from-imperial-500 to-cinnabar-500 text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.98]'
                : 'border border-ink-700/20 bg-parchment-200 text-ink-500 cursor-not-allowed'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>
              Breakthrough to {stats.nextRealm.shortTag} ({Math.round(stats.breakthroughChance * 100)}%)
            </span>
          </button>
        ) : (
          <div className="mt-2.5 rounded-xl border border-imperial-400 bg-imperial-100 py-2 text-xs font-bold text-imperial-600 rare-glow-gold">
            Immortal Ascension Achieved!
          </div>
        )}

        {state.breakthroughPillBuff > 0 && (
          <p className="mt-1.5 text-[10px] font-semibold text-imperial-600">
            Active pill &amp; insight buff: +{Math.round(state.breakthroughPillBuff * 100)}% Breakthrough odds
          </p>
        )}
      </section>

      {/* Next Generation Card */}
      <section
        className={`rounded-2xl border p-3 ${
          stats.canFoundNextGeneration
            ? 'border-imperial-500 bg-imperial-100/80 shadow-glow-gold'
            : 'border-ink-700/20 bg-parchment-50/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-sm font-bold text-ink-900 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-imperial-600" />
              <span>Found Next Generation</span>
            </h3>
            <p className="text-[10.5px] text-ink-600 mt-0.5">
              {stats.lifespanExhausted
                ? 'Your lifespan has ended! Choose a Dao Companion to continue your lineage.'
                : stats.canFoundNextGeneration
                  ? 'Milestone reached! Enshrine yourself and birth an heir with inherited traits.'
                  : 'Unlocks at Foundation Establishment - Early or near lifespan limit.'}
            </p>
          </div>
          <button
            type="button"
            disabled={!stats.canFoundNextGeneration}
            onClick={onOpenNextGeneration}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              stats.canFoundNextGeneration
                ? 'bg-imperial-600 text-parchment-50 hover:bg-imperial-500 active:scale-95'
                : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
            }`}
          >
            Reincarnate
          </button>
        </div>
      </section>

      {/* Qi Multiplier Breakdown */}
      <section className="parchment-panel rounded-2xl p-3">
        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-600">
          Cultivation Speed Breakdown (+{stats.qiPerSec.toFixed(1)} Qi/s)
        </h3>
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Spirit Roots</span>
            <span className="font-bold text-jade-600">+{stats.rootBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Physiques</span>
            <span className="font-bold text-mythic-600">+{stats.physiqueBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Sect Rank</span>
            <span className="font-bold text-ink-900">+{stats.sectBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Ancestors</span>
            <span className="font-bold text-imperial-600">+{stats.ancestralPowerBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Wu Xing Links</span>
            <span className="font-bold text-jade-600">+{stats.resonanceBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Rebirth Legacy</span>
            <span className="font-bold text-cinnabar-600">+{stats.rebirthBonusPct}%</span>
          </div>
        </div>
      </section>

      {/* Alchemy Pavilion */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <FlaskConical className="h-4 w-4 text-cinnabar-500" />
          <h3 className="font-serif text-sm font-bold text-ink-900">Alchemy Pavilion</h3>
        </div>
        <div className="flex flex-col gap-2">
          {ALCHEMY_PILLS.map((pill) => {
            const affordable = state.spiritStones >= pill.cost;
            const maxed =
              (pill.kind === 'breakthrough' && state.breakthroughPillBuff >= 0.45) ||
              (pill.kind === 'root_purify' && stats.self.roots.length >= 4);
            return (
              <div
                key={pill.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold text-ink-900">{pill.name}</span>
                    <span className="rounded-full bg-jade-100 px-1.5 py-px text-[9px] font-bold text-jade-700">
                      {pill.shortEffect}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-ink-600 leading-snug">{pill.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!affordable || maxed}
                  onClick={() => onBuyPill(pill)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-all ${
                    maxed
                      ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                      : affordable
                        ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600 active:scale-95'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                  }`}
                >
                  {maxed ? 'Max' : `${pill.cost} 靈`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
