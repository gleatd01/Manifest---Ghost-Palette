import { ArrowLeft, Coins, Hourglass, Settings, Sparkles, Swords, TrendingUp } from 'lucide-react';
import { DerivedCultivationStats, GameState, ManifestUser } from '../types/game';

interface TopHudProps {
  state: GameState;
  stats: DerivedCultivationStats;
  user: ManifestUser;
  onOpenSettings: () => void;
}

function formatNum(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.floor(value).toLocaleString();
}

export function TopHud({ state, stats, user, onOpenSettings }: TopHudProps) {
  const qiPct = Math.min(100, (state.qi / Math.max(1, stats.realm.qiRequired)) * 100);
  const agePct = Math.min(100, (stats.self.age / Math.max(1, stats.self.maxLifespan)) * 100);

  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-ink-700/20 bg-parchment-50/92 backdrop-blur-md px-3 pt-2.5 pb-2 shadow-sm">
      {/* Title & Manifest link row */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <a
            href="/"
            className="inline-flex items-center gap-1 rounded-full border border-ink-700/20 bg-parchment-200/80 px-2 py-0.5 text-[10px] font-semibold text-ink-700 hover:bg-parchment-300 transition-colors shrink-0"
            title="Return to Manifest"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Manifest</span>
          </a>
          <div className="min-w-0">
            <h1 className="font-serif text-[13px] font-bold leading-tight text-ink-900 truncate">
              {stats.realm.name}
            </h1>
            <p className="text-[9.5px] text-ink-500 truncate">
              Gen {state.generation} • {stats.powerBreakdown.tierTitle}
              {user.isOfflineSession ? ' • Offline' : user.isLocalPreview ? ' (Preview)' : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[9.5px] font-semibold text-parchment-100">
            {stats.sectRank.name}
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200/85 text-ink-800 hover:bg-parchment-300 transition-colors"
            title="Settings, Offline App (PWA), & Save Scroll"
            aria-label="Open Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Stat Chips (5-column with prominent Combat Power!) */}
      <div className="grid grid-cols-5 gap-1 text-[9.5px]">
        <div className="rounded-lg bg-cinnabar-100/70 border border-cinnabar-500/35 px-1.5 py-1">
          <div className="flex items-center gap-0.5 text-cinnabar-600 font-semibold text-[8.5px]">
            <Swords className="h-2.5 w-2.5" />
            <span>Power</span>
          </div>
          <div className="font-bold text-ink-900 leading-tight truncate">
            {formatNum(stats.combatPower)}
          </div>
        </div>

        <div className="rounded-lg bg-parchment-200/80 border border-jade-500/25 px-1.5 py-1">
          <div className="flex items-center gap-0.5 text-jade-600 font-semibold text-[8.5px]">
            <Sparkles className="h-2.5 w-2.5" />
            <span>Qi</span>
          </div>
          <div className="font-bold text-ink-900 leading-tight truncate">{formatNum(state.qi)}</div>
        </div>

        <div className="rounded-lg bg-parchment-200/80 border border-jade-500/20 px-1.5 py-1">
          <div className="flex items-center gap-0.5 text-jade-600 font-semibold text-[8.5px]">
            <TrendingUp className="h-2.5 w-2.5" />
            <span>Qi/s</span>
          </div>
          <div className="font-bold text-ink-900 leading-tight truncate">
            +{stats.qiPerSec >= 100 ? formatNum(stats.qiPerSec) : stats.qiPerSec.toFixed(1)}
          </div>
        </div>

        <div className="rounded-lg bg-parchment-200/80 border border-imperial-500/30 px-1.5 py-1">
          <div className="flex items-center gap-0.5 text-imperial-600 font-semibold text-[8.5px]">
            <Coins className="h-2.5 w-2.5" />
            <span>Stones</span>
          </div>
          <div className="font-bold text-ink-900 leading-tight truncate">
            {formatNum(state.spiritStones)}
          </div>
        </div>

        <div
          className={`rounded-lg border px-1.5 py-1 ${
            agePct >= 88
              ? 'bg-cinnabar-100/90 border-cinnabar-500/50'
              : 'bg-parchment-200/80 border-ink-700/15'
          }`}
        >
          <div
            className={`flex items-center gap-0.5 font-semibold text-[8.5px] ${
              agePct >= 88 ? 'text-cinnabar-600' : 'text-ink-500'
            }`}
          >
            <Hourglass className="h-2.5 w-2.5" />
            <span>Age</span>
          </div>
          <div className="font-bold text-ink-900 leading-tight truncate">
            {Math.floor(stats.self.age)}/{stats.self.maxLifespan >= 9000 ? '∞' : stats.self.maxLifespan}
          </div>
        </div>
      </div>

      {/* Slim Qi progress track */}
      <div className="mt-1.5 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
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
        <span className="shrink-0 text-[9px] font-bold text-ink-500">
          {Math.round(qiPct)}%
        </span>
      </div>
    </header>
  );
}
