import { Award, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { GameState, MeritId } from '../types/game';
import {
  DAILY_QUESTS,
  HONORS,
  MERIT_UPGRADES,
  WEEKLY_QUESTS,
  getMeritCost
} from '../data/tornWorld';

export function QuestsView({
  state,
  onClaimQuest
}: {
  state: GameState;
  onClaimQuest: (scope: 'daily' | 'weekly', questId: string) => void;
}) {
  const renderSection = (scope: 'daily' | 'weekly') => {
    const list = scope === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
    const counters = scope === 'daily' ? state.dailyCounters : state.weeklyCounters;
    const claimed = new Set(scope === 'daily' ? state.dailyClaimedIds : state.weeklyClaimedIds);
    return (
      <section className="parchment-panel rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-sm font-bold text-ink-900">
            {scope === 'daily' ? 'Daily Contracts (UTC)' : 'Weekly Contracts (UTC)'}
          </h3>
          <span className="text-[9.5px] font-bold text-imperial-700">
            Streak: {state.loginStreak}d
          </span>
        </div>
        {list.map((q) => {
          const cur = Math.min(q.target, counters?.[q.counterKey] || 0);
          const done = cur >= q.target;
          const isClaimed = claimed.has(q.id);
          const pct = Math.min(100, (cur / q.target) * 100);
          return (
            <div key={q.id} className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink-900">
                    <span>{q.title}</span>
                    {isClaimed && <CheckCircle2 className="h-3.5 w-3.5 text-jade-600" />}
                  </div>
                  <div className="text-[8.5px] font-semibold text-ink-500">
                    +{q.stonesReward} Stn • +{q.xpReward} XP • +{q.energyReward} E
                    {q.meritReward > 0 ? ` • +${q.meritReward} Merit` : ''}
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                    <div
                      className="h-full rounded-full bg-jade-600 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!done || isClaimed}
                  onClick={() => onClaimQuest(scope, q.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[9.5px] font-bold ${
                    isClaimed
                      ? 'bg-parchment-200 text-ink-500'
                      : done
                        ? 'bg-imperial-500 text-parchment-50 animate-pulse'
                        : 'bg-parchment-200 text-ink-600'
                  }`}
                >
                  {isClaimed ? 'Done' : done ? 'Claim!' : `${cur}/${q.target}`}
                </button>
              </div>
            </div>
          );
        })}
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-2.5">
      {renderSection('daily')}
      {renderSection('weekly')}
    </div>
  );
}

export function MeritsAndHonorsView({
  state,
  onUpgradeMerit,
  onRespecMerits
}: {
  state: GameState;
  onUpgradeMerit: (meritId: MeritId) => void;
  onRespecMerits: () => void;
}) {
  const unlockedHonors = new Set(state.unlockedHonorIds || []);

  return (
    <div className="flex flex-col gap-2.5">
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-imperial-500" />
              <h3 className="font-serif text-sm font-bold text-ink-900">
                Merit Tree ({state.meritPoints} Pts Available)
              </h3>
            </div>
            <p className="text-[9.5px] text-ink-600">
              Earn permanent Merit Points from 40 long-term Honors &amp; Weekly Quests.
            </p>
          </div>
          <button
            type="button"
            disabled={state.spiritStones < 500}
            onClick={onRespecMerits}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-ink-700/20 bg-parchment-200 px-2 py-1 text-[9px] font-bold text-ink-800 disabled:opacity-45"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset (500)</span>
          </button>
        </div>

        <div className="mt-2.5 space-y-1.5">
          {MERIT_UPGRADES.map((m) => {
            const lv = Number(state.meritLevels?.[m.id]) || 0;
            const cost = getMeritCost(lv);
            const maxed = lv >= m.maxLevel;
            const canBuy = !maxed && state.meritPoints >= cost;
            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-ink-900">
                    {m.name} <span className="font-mono text-[9.5px] text-jade-700">Lv.{lv}/{m.maxLevel}</span>
                  </div>
                  <div className="text-[8.5px] text-ink-600">{m.perLevelText}</div>
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onUpgradeMerit(m.id)}
                  className={`shrink-0 rounded-lg px-2 py-1 text-[9.5px] font-bold ${
                    maxed
                      ? 'bg-imperial-100 text-imperial-700'
                      : canBuy
                        ? 'bg-ink-900 text-parchment-100'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                  }`}
                >
                  {maxed ? 'Max' : `${cost} Pt`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-imperial-500" />
            <h3 className="font-serif text-sm font-bold text-ink-900">
              Honors ({unlockedHonors.size}/{HONORS.length})
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {HONORS.map((h) => {
            const done = unlockedHonors.has(h.id);
            return (
              <div
                key={h.id}
                className={`rounded-xl border p-2 text-[9px] ${
                  done
                    ? 'border-imperial-500/60 bg-imperial-100/55'
                    : 'border-ink-700/10 bg-parchment-200/55 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-bold text-ink-900">
                  <span className="truncate">{h.name}</span>
                  <span className="text-imperial-700 shrink-0">+{h.meritReward}</span>
                </div>
                <div className="text-[8px] text-ink-600">{h.category} • {h.conditionText}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
