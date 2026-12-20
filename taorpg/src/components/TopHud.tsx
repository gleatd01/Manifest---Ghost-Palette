import {
  ArrowLeft,
  Cloud,
  CloudOff,
  Coins,
  Flame,
  HelpCircle,
  Hourglass,
  RefreshCw,
  Settings,
  Sparkles,
  Swords,
  TrendingUp
} from 'lucide-react';
import { CloudSyncState, DerivedCultivationStats, GameState, ManifestUser } from '../types/game';

interface TopHudProps {
  state: GameState;
  stats: DerivedCultivationStats;
  user: ManifestUser;
  cloudSync: CloudSyncState;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenBreakthrough: () => void;
  onGoCultivate: () => void;
  onOpenStatusSheet: () => void;
  onOpenNextGeneration: () => void;
}

function formatNum(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.floor(value).toLocaleString();
}

export function TopHud({
  state,
  stats,
  user,
  cloudSync,
  onOpenSettings,
  onOpenHelp,
  onOpenBreakthrough,
  onGoCultivate,
  onOpenStatusSheet,
  onOpenNextGeneration
}: TopHudProps) {
  const qiPct = Math.min(100, (state.qi / Math.max(1, stats.realm.qiRequired)) * 100);
  const agePct = Math.min(100, (stats.self.age / Math.max(1, stats.effectiveMaxLifespan)) * 100);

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
              Lv.{state.level} • {stats.rankBadge} • Gen {state.generation}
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
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
              cloudSync.status === 'synced'
                ? 'border-jade-500/40 bg-jade-100/80 text-jade-700'
                : cloudSync.status === 'syncing'
                  ? 'border-cyan-500/40 bg-cyan-100/80 text-cyan-800'
                  : cloudSync.status === 'offline' || cloudSync.status === 'error'
                    ? 'border-amber-500/45 bg-amber-100/80 text-amber-800'
                    : 'border-ink-700/20 bg-parchment-200/85 text-ink-600'
            }`}
            title={
              cloudSync.status === 'synced'
                ? 'Synced to Manifest database'
                : cloudSync.status === 'syncing'
                  ? 'Syncing to Manifest database…'
                  : cloudSync.status === 'local'
                    ? 'Local preview (browser storage only)'
                    : 'Offline — saved locally until reconnected'
            }
            aria-label="Cloud Sync Status"
          >
            {cloudSync.status === 'syncing' ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : cloudSync.status === 'offline' || cloudSync.status === 'error' ? (
              <CloudOff className="h-3 w-3" />
            ) : (
              <Cloud className="h-3 w-3" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
            title="Open Dao Guide & Help for this page"
            aria-label="Open Help"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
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
            {Math.floor(stats.self.age)}/{stats.effectiveMaxLifespan >= 9000 ? '∞' : stats.effectiveMaxLifespan}
          </div>
        </div>
      </div>

      {/* Compact Alignment, Focus & LitRPG Stat-Point / Class badge strip */}
      <div className="mt-1 flex items-center justify-between gap-1.5 text-[8.5px] font-bold">
        <span className={`rounded-full border px-1.5 py-px ${stats.daoAlignment.pillClass}`}>
          {stats.daoAlignment.name}
        </span>
        <span className={`${stats.daoHeartState.colorClass} truncate`}>
          {stats.daoHeartState.label} ({stats.daoHeartState.value})
        </span>
        <span
          className="shrink-0 rounded-full border border-amber-500/40 bg-amber-100/80 px-1.5 py-px text-amber-900"
          title={`Energy ${Math.floor(state.energy)}/${stats.maxEnergy} • Nerve ${Math.floor(state.nerve)}/${stats.maxNerve}`}
        >
          ⚡{Math.floor(state.energy)} • ✦{Math.floor(state.nerve)}
        </span>
        {state.level >= 2 && !state.classId ? (
          <button
            type="button"
            onClick={onOpenStatusSheet}
            className="shrink-0 rounded-full bg-gradient-to-r from-imperial-500 to-cinnabar-500 px-2 py-px text-parchment-50 animate-pulse"
          >
            Pick Class!
          </button>
        ) : state.unspentStatPoints > 0 ? (
          <button
            type="button"
            onClick={onOpenStatusSheet}
            className="shrink-0 rounded-full bg-jade-600 px-2 py-px text-parchment-50 hover:bg-jade-500"
          >
            +{state.unspentStatPoints} Pts
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenStatusSheet}
            className="truncate text-ink-500 hover:text-ink-900"
          >
            {stats.classEval.tierName}
          </button>
        )}
      </div>

      {/* Interactive Advancement Bar */}
      <div className="mt-1.5">
        {stats.lifespanExhausted ? (
          <button
            type="button"
            onClick={onOpenNextGeneration}
            className="w-full flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-cinnabar-600 to-cinnabar-500 py-1 px-2.5 text-[9.5px] font-bold text-parchment-50 shadow-sm hover:brightness-105 active:scale-[0.99]"
          >
            <Hourglass className="h-3 w-3 shrink-0" />
            <span className="truncate">Lifespan Ended — Tap to Found Next Generation</span>
          </button>
        ) : stats.canBreakthrough && stats.nextRealm ? (
          <button
            type="button"
            onClick={onOpenBreakthrough}
            className="w-full flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-imperial-500 to-cinnabar-500 py-1 px-2.5 text-[9.5px] font-bold text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.99] animate-pulse"
          >
            <Flame className="h-3 w-3 shrink-0" />
            <span className="truncate">
              Break Through Ready → {stats.nextRealm.shortTag} (Tap!)
            </span>
          </button>
        ) : stats.nextRealm ? (
          <button
            type="button"
            onClick={onGoCultivate}
            className="w-full flex items-center gap-2 rounded-full bg-parchment-200/70 px-1.5 py-0.5 hover:bg-parchment-300/80 transition-colors"
            title="Tap to open Cultivate tab and advance your Main Character"
          >
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${qiPct}%`,
                  background: 'linear-gradient(90deg, #2da079, #1f7a5c)'
                }}
              />
            </div>
            <span className="shrink-0 text-[9px] font-bold text-jade-700">
              Advance → {stats.nextRealm.shortTag} • {Math.round(qiPct)}%
            </span>
          </button>
        ) : (
          <div className="flex items-center justify-center gap-1 rounded-full bg-imperial-100/85 border border-imperial-400/50 py-0.5 text-[9px] font-bold text-imperial-600">
            <Sparkles className="h-2.5 w-2.5" />
            <span>Celestial Sovereign • Max Realm</span>
          </div>
        )}
      </div>
    </header>
  );
}
