import { useEffect, useState } from 'react';
import { Flame, Shield, Sparkles, X, Zap } from 'lucide-react';
import {
  BreakthroughResult,
  BreakthroughStance,
  DerivedCultivationStats,
  GameState
} from '../types/game';

interface BreakthroughModalProps {
  open: boolean;
  state: GameState;
  stats: DerivedCultivationStats;
  onAttempt: (stance: BreakthroughStance) => BreakthroughResult | null;
  onClose: () => void;
}

export function BreakthroughModal({
  open,
  state,
  stats,
  onAttempt,
  onClose
}: BreakthroughModalProps) {
  const [stance, setStance] = useState<BreakthroughStance>('balanced');
  const [result, setResult] = useState<BreakthroughResult | null>(null);

  useEffect(() => {
    if (open) {
      setResult(null);
      setStance('balanced');
    }
  }, [open]);

  if (!open) return null;

  const nextRealm = stats.nextRealm;
  const trib = stats.nextTribulation;
  const guardCost = Math.max(20, Math.round(stats.realm.spiritStoneGain * 0.6));
  const rootBonusPct = stats.self.roots.length === 1 ? 8 : stats.self.roots.length === 2 ? 4 : 1;
  const daoAndPathBtPct = Math.round(
    (stats.daoHeartState.breakthroughBonus + stats.daoAlignment.breakthroughBonus) * 100
  );
  const tribDefBtPct = trib ? Math.min(12, stats.tribulationResist) : 0;
  const physiqueBtPct = Math.round(
    (stats.breakthroughChance -
      (nextRealm ? nextRealm.baseSuccessChance : 0) -
      rootBonusPct / 100 -
      stats.methodBreakthroughBonus -
      stats.meridianBonuses.breakthroughBonus -
      stats.equippedArtifactEval.breakthroughBonus -
      stats.daoHeartState.breakthroughBonus -
      stats.daoAlignment.breakthroughBonus -
      tribDefBtPct / 100 -
      stats.ancestorBreakthroughBonus -
      stats.discipleBreakthroughBonus -
      state.breakthroughPillBuff) *
      100
  );

  const stanceDelta = stance === 'guarded' ? 0.1 : stance === 'gamble' ? -0.1 : 0;
  const finalChance = nextRealm
    ? Math.min(0.99, Math.max(0.08, stats.breakthroughChance + stanceDelta))
    : 0;
  const canAffordGuard = stance !== 'guarded' || state.spiritStones >= guardCost;
  const canTrigger = Boolean(stats.canBreakthrough && canAffordGuard);

  const handleConfirm = () => {
    const res = onAttempt(stance);
    if (res) setResult(res);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/60 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="parchment-panel ink-brush-border flex max-h-[90dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-2xl shadow-scroll">
        <div className="flex items-center justify-between border-b border-ink-700/15 bg-parchment-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-cinnabar-500" />
            <h2 id="bt-modal-title" className="font-serif text-base font-bold text-ink-900">
              Breakthrough Tribulation Ritual
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200/80 text-ink-700 hover:bg-parchment-300"
            aria-label="Close Breakthrough Ritual"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scroll-paper flex-1 space-y-3 overflow-y-auto p-4">
          {result ? (
            <div
              className={`rounded-2xl border-2 p-4 text-center ${
                result.won
                  ? 'border-imperial-400 bg-gradient-to-b from-imperial-100/90 to-parchment-50'
                  : 'border-cinnabar-500/60 bg-cinnabar-100/45'
              }`}
            >
              <div className="text-3xl mb-1">{result.won ? '⚡' : '🌫️'}</div>
              <h3 className="font-serif text-lg font-bold text-ink-900">
                {result.won ? 'Heavenly Gate Unsealed!' : 'Tribulation Resisted'}
              </h3>
              <p className="mt-1 text-xs font-semibold text-ink-700">
                {result.won
                  ? `${result.fromRealmName} → ${result.toRealmName}`
                  : `Remained at ${result.fromRealmName} (${result.oddsPct}% roll)`}
              </p>

              <div className="mt-3 rounded-xl bg-parchment-50/90 border border-ink-700/15 p-2.5 text-[11px] space-y-1 text-ink-800">
                {result.won ? (
                  <>
                    <div className="font-bold text-jade-700">
                      +{result.bonusStones?.toLocaleString()} Spirit Stones granted
                    </div>
                    {result.bonusPower && result.bonusPower > 0 ? (
                      <div className="font-bold text-imperial-600">
                        Heaven-Defying Surge: +{result.bonusPower.toLocaleString()} Bonus Power!
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <div>Retained <strong>{result.retainedPct}%</strong> Qi in your dantian</div>
                    <div className="font-bold text-jade-700">
                      Gained +{result.insightGained}% permanent Breakthrough Insight!
                    </div>
                  </>
                )}
              </div>

              {result.tribulationLogs && result.tribulationLogs.length > 0 && (
                <div className="mt-2.5 rounded-xl border border-indigo-400/50 bg-indigo-50/80 p-2.5 text-left text-[10px] leading-snug text-ink-800 space-y-1">
                  <div className="font-serif font-bold text-indigo-900">
                    ⚡ {result.tribulationName} ({result.tribulationCnName})
                  </div>
                  {result.tribulationLogs.map((line, i) => (
                    <p key={i} className="text-ink-700">{line}</p>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="mt-4 w-full rounded-xl bg-ink-900 py-2.5 text-sm font-bold text-parchment-50 hover:bg-ink-700"
              >
                Return to Cultivation
              </button>
            </div>
          ) : !nextRealm ? (
            <div className="rounded-xl border border-imperial-400 bg-imperial-100 p-4 text-center text-xs font-bold text-imperial-600">
              Apex Celestial Sovereignty Achieved!
            </div>
          ) : (
            <>
              {/* Realm Transition Preview */}
              <div className="rounded-xl border border-jade-500/35 bg-parchment-50 p-3 text-center">
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink-500">
                  Advancing Realm
                </div>
                <div className="mt-1 flex items-center justify-center gap-2 font-serif text-sm font-bold">
                  <span className="text-ink-700">{stats.realm.shortTag}</span>
                  <span className="text-imperial-600">→</span>
                  <span className="text-jade-700">{nextRealm.name}</span>
                </div>
                <div className="text-[10px] font-semibold text-ink-500">
                  {nextRealm.cnName}
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
                  <div className="rounded-lg bg-parchment-200/80 py-1 px-1.5">
                    <div className="text-ink-500">Base Power</div>
                    <div className="font-bold text-cinnabar-600">
                      {nextRealm.powerBase.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg bg-parchment-200/80 py-1 px-1.5">
                    <div className="text-ink-500">Lifespan</div>
                    <div className="font-bold text-ink-900">
                      {nextRealm.lifespanGrant >= 9000 ? '∞' : `${nextRealm.lifespanGrant}y`}
                    </div>
                  </div>
                  <div className="rounded-lg bg-parchment-200/80 py-1 px-1.5">
                    <div className="text-ink-500">Stones</div>
                    <div className="font-bold text-imperial-600">
                      +{nextRealm.spiritStoneGain.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Heavenly Lightning Tribulation Warning Banner */}
              {trib && (
                <div className="rounded-xl border-2 border-indigo-500/50 bg-indigo-50/85 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-[12px] font-bold text-indigo-950">
                      ⚡ {trib.name} ({trib.cnName})
                    </span>
                    <span className="shrink-0 rounded-full bg-indigo-700 px-2 py-0.5 text-[8.5px] font-bold text-parchment-50">
                      {trib.strikes} Strikes
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-indigo-900/85 leading-snug">{trib.summary}</p>
                  <p className="mt-1 text-[9.5px] font-bold text-indigo-800">
                    Your Tribulation Defense: +{stats.tribulationResist}% (grants +{tribDefBtPct}% BT odds)
                  </p>
                </div>
              )}

              {/* Odds Breakdown */}
              <div className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                  <span className="uppercase tracking-wider text-ink-600">Odds Breakdown</span>
                  <span className="text-jade-700 text-sm">{Math.round(finalChance * 100)}%</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Base Realm</span>
                    <span className="font-bold">{Math.round(nextRealm.baseSuccessChance * 100)}%</span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Spirit Roots</span>
                    <span className="font-bold text-jade-700">+{rootBonusPct}%</span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Method</span>
                    <span className="font-bold text-jade-700">
                      +{Math.round(stats.methodBreakthroughBonus * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Disciple Array</span>
                    <span className="font-bold text-imperial-600">
                      +{Math.round(stats.discipleBreakthroughBonus * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Ancestors</span>
                    <span className="font-bold text-imperial-600">
                      +{Math.round(stats.ancestorBreakthroughBonus * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Pills &amp; Insight</span>
                    <span className="font-bold text-mythic-600">
                      +{Math.round(state.breakthroughPillBuff * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Dao Heart &amp; Path</span>
                    <span className={`font-bold ${daoAndPathBtPct >= 0 ? 'text-jade-700' : 'text-cinnabar-600'}`}>
                      {daoAndPathBtPct >= 0 ? '+' : ''}{daoAndPathBtPct}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                    <span className="text-ink-600">Meridians/Artifact</span>
                    <span className="font-bold text-indigo-700">
                      +{Math.round((stats.meridianBonuses.breakthroughBonus + stats.equippedArtifactEval.breakthroughBonus) * 100)}%
                    </span>
                  </div>
                  {trib && (
                    <div className="flex justify-between rounded bg-indigo-100/80 px-2 py-1">
                      <span className="text-indigo-900">Tribulation Def</span>
                      <span className="font-bold text-indigo-800">+{tribDefBtPct}%</span>
                    </div>
                  )}
                  {physiqueBtPct > 0 && (
                    <div className="col-span-2 flex justify-between rounded bg-parchment-200/70 px-2 py-1">
                      <span className="text-ink-600">Physique Traits</span>
                      <span className="font-bold text-mythic-600">+{physiqueBtPct}%</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Stance Selector */}
              <div className="space-y-1.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-ink-600">
                  Choose Tribulation Stance
                </div>
                {(
                  [
                    {
                      id: 'guarded',
                      title: 'Guarded Formation',
                      icon: Shield,
                      badge: '+10% Odds',
                      desc: `Costs ${guardCost.toLocaleString()} Stones • Retains 75% Qi on fail`,
                      activeClass: 'border-jade-500 bg-jade-100/70'
                    },
                    {
                      id: 'balanced',
                      title: 'Balanced Dao Heart',
                      icon: Sparkles,
                      badge: 'Standard',
                      desc: 'No extra cost • Retains 60% Qi + 6% insight on fail',
                      activeClass: 'border-imperial-500 bg-imperial-100/60'
                    },
                    {
                      id: 'gamble',
                      title: 'Heaven-Defying Gamble',
                      icon: Zap,
                      badge: '2× Reward',
                      desc: '-10% odds • +25% bonus Power & 2× Stones on win (+10% insight on fail)',
                      activeClass: 'border-cinnabar-500 bg-cinnabar-100/55'
                    }
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = stance === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStance(opt.id)}
                      className={`w-full rounded-xl border-2 p-2.5 text-left transition-all ${
                        active
                          ? opt.activeClass
                          : 'border-ink-700/15 bg-parchment-50/90 hover:border-ink-700/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-900">
                          <Icon className="h-3.5 w-3.5" />
                          <span>{opt.title}</span>
                        </span>
                        <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[9px] font-bold text-parchment-100">
                          {opt.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-ink-600">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canTrigger}
                onClick={handleConfirm}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
                  canTrigger
                    ? 'bg-gradient-to-r from-imperial-500 to-cinnabar-500 text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.98]'
                    : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                <Flame className="h-4 w-4" />
                <span>
                  {!stats.canBreakthrough
                    ? 'Fill Qi Bar to Break Through'
                    : !canAffordGuard
                      ? `Need ${guardCost.toLocaleString()} Spirit Stones`
                      : `Trigger Breakthrough (${Math.round(finalChance * 100)}%)`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
