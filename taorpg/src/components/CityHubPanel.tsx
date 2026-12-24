import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Crosshair,
  Dumbbell,
  GraduationCap,
  HelpCircle,
  Lock,
  TrendingUp,
  Zap
} from 'lucide-react';
import {
  AttributeKey,
  CareerTrackId,
  DerivedCultivationStats,
  GameState
} from '../types/game';
import { ATTRIBUTE_META, ATTRIBUTE_ORDER } from '../data/litrpg';
import {
  CAREER_TRACKS,
  CAREER_TRACK_MAP,
  GYM_HALLS,
  GYM_HALL_MAP,
  JOB_SPECIALS,
  SHADOW_OPS,
  evaluateShadowOpChance,
  formatDuration
} from '../data/tornWorld';
import {
  AcademyView,
  EstatesView,
  MarketView
} from './AcademyEstatesMarket';

export type CitySubTab = 'gym' | 'academy' | 'careers' | 'ops' | 'estates' | 'market';

interface CityHubPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onTrainInGym: (attr: AttributeKey, gymId?: string) => void;
  onEnrollCourse: (courseId: string) => void;
  onJoinOrPromoteCareer: (trackId: CareerTrackId) => void;
  onClaimJobSalary: () => void;
  onUseJobSpecial: (specialId: string) => void;
  onRunShadowOp: (opId: string) => void;
  onBuyOrEquipEstate: (estateId: string) => void;
  onBuyEstateUpgrade: (upgradeId: string) => void;
  onTradeStock: (stockId: string, action: 'buy' | 'sell', shares: number) => void;
  onClaimStockDividend: (stockId: string) => void;
  onOpenHelp: () => void;
}

export function CityHubPanel({
  state,
  stats,
  onTrainInGym,
  onEnrollCourse,
  onJoinOrPromoteCareer,
  onClaimJobSalary,
  onUseJobSpecial,
  onRunShadowOp,
  onBuyOrEquipEstate,
  onBuyEstateUpgrade,
  onTradeStock,
  onClaimStockDividend,
  onOpenHelp
}: CityHubPanelProps) {
  const [subTab, setSubTab] = useState<CitySubTab>('gym');

  const energyPct = Math.min(100, (state.energy / Math.max(1, stats.maxEnergy)) * 100);
  const nervePct = Math.min(100, (state.nerve / Math.max(1, stats.maxNerve)) * 100);
  const comfortMult = 1 + Math.log10(Math.max(10, stats.estateComfort)) * 0.42;
  const activeGym = GYM_HALL_MAP[state.activeGymId] || GYM_HALLS[0];
  const careerElapsedHrs = Math.max(0, (Date.now() - (state.lastSalaryClaimAt || Date.now())) / 3600000);
  const paycheckReady = Boolean(state.careerTrackId && careerElapsedHrs >= 1);

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Pinned Energy & Nerve HUD Card */}
      <section className="parchment-panel rounded-2xl p-3 relative">
        <button
          type="button"
          onClick={onOpenHelp}
          className="absolute top-2.5 right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100"
          title="City Hub Guide"
          aria-label="City Help"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>

        <div className="pr-7 flex items-center justify-between gap-2 text-[10px] font-bold">
          <span className="uppercase tracking-widest text-imperial-600">
            Imperial City • Day {state.loginStreak} Streak
          </span>
          <span className="text-jade-700">Comfort {stats.estateComfort.toLocaleString()}</span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          {/* Energy Bar */}
          <div>
            <div className="flex items-center justify-between text-[9.5px] font-bold text-ink-800 mb-0.5">
              <span className="inline-flex items-center gap-0.5 text-amber-800">
                <Zap className="h-3 w-3" />
                Energy
              </span>
              <span>
                {Math.floor(state.energy)}/{stats.maxEnergy}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-imperial-500 transition-all duration-300"
                style={{ width: `${energyPct}%` }}
              />
            </div>
            <div className="mt-0.5 text-[8px] text-ink-500">+1 / {stats.energyRegenSec}s (Gym &amp; Boss)</div>
          </div>

          {/* Nerve Bar */}
          <div>
            <div className="flex items-center justify-between text-[9.5px] font-bold text-ink-800 mb-0.5">
              <span className="inline-flex items-center gap-0.5 text-cinnabar-700">
                <Crosshair className="h-3 w-3" />
                Nerve
              </span>
              <span>
                {Math.floor(state.nerve)}/{stats.maxNerve}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cinnabar-500 to-cinnabar-600 transition-all duration-300"
                style={{ width: `${nervePct}%` }}
              />
            </div>
            <div className="mt-0.5 text-[8px] text-ink-500">+1 / {stats.nerveRegenSec}s (Shadow Ops)</div>
          </div>
        </div>
      </section>

      {/* 6-pillar City sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1 shrink-0">
        {(
          [
            { id: 'gym', label: 'Gym', icon: Dumbbell },
            { id: 'academy', label: 'Academy', icon: GraduationCap, dot: Boolean(state.activeCourse) },
            { id: 'careers', label: 'Careers', icon: Briefcase, dot: paycheckReady },
            { id: 'ops', label: 'Shadow Ops', icon: Crosshair },
            { id: 'estates', label: 'Estates', icon: Building2 },
            { id: 'market', label: 'Market', icon: TrendingUp }
          ] as { id: CitySubTab; label: string; icon: typeof Dumbbell; dot?: boolean }[]
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`relative inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
                subTab === tab.id
                  ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                  : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{tab.label}</span>
              {tab.dot && <span className="absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full bg-imperial-500" />}
            </button>
          );
        })}
      </div>

      {/* GYM */}
      {subTab === 'gym' && (
        <div className="flex flex-col gap-2.5">
          <section className="parchment-panel rounded-2xl p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-sm font-bold text-ink-900">{activeGym.name}</h3>
                <p className="text-[9.5px] text-ink-600">
                  {activeGym.tierLabel} • Gain ×{activeGym.gainMult.toFixed(2)} • Comfort ×{comfortMult.toFixed(2)} • {activeGym.energyCost} E/rep
                </p>
              </div>
              <span className="rounded-full bg-amber-100 border border-amber-400 px-2 py-0.5 text-[9px] font-bold text-amber-900">
                {Math.floor(state.totalGymEnergySpent).toLocaleString()} E Spent
              </span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {ATTRIBUTE_ORDER.map((attr) => {
                const meta = ATTRIBUTE_META[attr];
                const estGain = Number((0.18 * (activeGym.energyCost / 5) * activeGym.gainMult * comfortMult).toFixed(2));
                const gymVal = Number(state.gymStats?.[attr] || 0);
                const canTrain = state.energy >= activeGym.energyCost;
                return (
                  <div
                    key={attr}
                    className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded border px-1.5 py-px font-mono text-[9px] font-bold ${meta.badgeClass}`}>
                          {meta.short}
                        </span>
                        <span className="text-[11px] font-bold text-ink-900">{meta.label}</span>
                        <span className="font-mono text-[10px] text-jade-700 font-bold">
                          +{gymVal.toFixed(2)} gym
                        </span>
                      </div>
                      <div className="text-[8.5px] text-ink-500">Est. +{estGain} per session</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canTrain}
                      onClick={() => onTrainInGym(attr, activeGym.id)}
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                        canTrain
                          ? 'bg-gradient-to-r from-amber-500 to-imperial-600 text-parchment-50 hover:brightness-105 active:scale-95'
                          : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                      }`}
                    >
                      Train ({activeGym.energyCost}E)
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="parchment-panel rounded-2xl p-3">
            <h4 className="font-serif text-xs font-bold text-ink-900 mb-2">
              All 10 Training Halls (Upgrade via Total Energy Spent)
            </h4>
            <div className="space-y-1.5">
              {GYM_HALLS.map((hall) => {
                const unlocked = state.totalGymEnergySpent >= hall.unlockEnergy;
                const active = activeGym.id === hall.id;
                return (
                  <div
                    key={hall.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[10px] ${
                      active
                        ? 'border-imperial-500 bg-imperial-100/55'
                        : unlocked
                          ? 'border-ink-700/15 bg-parchment-50/90'
                          : 'border-ink-700/10 bg-parchment-200/55 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-ink-900 truncate">
                        {hall.tierLabel} • {hall.name} (×{hall.gainMult.toFixed(2)})
                      </div>
                      <div className="text-[8.5px] text-ink-500">
                        {hall.energyCost} E/rep • Unlock: {hall.unlockEnergy.toLocaleString()} total E
                      </div>
                    </div>
                    {unlocked ? (
                      <button
                        type="button"
                        disabled={active}
                        onClick={() => onTrainInGym('str', hall.id)}
                        className={`shrink-0 rounded-lg px-2 py-1 text-[9.5px] font-bold ${
                          active
                            ? 'bg-imperial-600 text-parchment-50'
                            : 'border border-imperial-500/45 bg-parchment-50 text-imperial-700 hover:bg-imperial-100'
                        }`}
                      >
                        {active ? 'Active' : 'Use'}
                      </button>
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ACADEMY */}
      {subTab === 'academy' && (
        <AcademyView state={state} stats={stats} onEnrollCourse={onEnrollCourse} />
      )}

      {/* CAREERS */}
      {subTab === 'careers' && (
        <div className="flex flex-col gap-2.5">
          {state.careerTrackId && (() => {
            const tr = CAREER_TRACK_MAP[state.careerTrackId];
            const rk = tr?.ranks[Math.max(0, Math.min(4, state.careerRankIndex))];
            const nextRk = tr?.ranks[state.careerRankIndex + 1];
            const canPromote =
              nextRk &&
              state.level >= nextRk.reqLevel &&
              (state.attributes[nextRk.reqAttrKey] || 0) + (state.gymStats[nextRk.reqAttrKey] || 0) >= nextRk.reqAttrValue;
            return tr && rk ? (
              <section className="rounded-2xl border-2 border-jade-500/50 bg-jade-100/40 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-jade-700">
                      Current Career • {tr.name}
                    </div>
                    <h3 className="font-serif text-sm font-bold text-ink-900">{rk.title}</h3>
                    <p className="text-[9.5px] text-ink-700">
                      Pay: <strong>{rk.salaryStones}</strong> Stn/day • <strong>+{rk.jobPointsPerDay}</strong> JP/day • Held: <strong>{Math.floor(state.jobPoints)} JP</strong>
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={onClaimJobSalary}
                      className={`rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                        paycheckReady
                          ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600'
                          : 'bg-parchment-200 text-ink-600 border border-ink-700/15'
                      }`}
                    >
                      {paycheckReady ? `Collect (${formatDuration(Math.min(168, careerElapsedHrs) * 3600)})` : 'Accruing…'}
                    </button>
                    {nextRk && (
                      <button
                        type="button"
                        disabled={!canPromote}
                        onClick={() => onJoinOrPromoteCareer(tr.id)}
                        className={`rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                          canPromote
                            ? 'bg-jade-600 text-parchment-50 hover:bg-jade-500'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        Promote
                      </button>
                    )}
                  </div>
                </div>
                {nextRk && (
                  <p className="mt-1.5 text-[9px] text-ink-600">
                    Next rank: <strong>{nextRk.title}</strong> (Req Lv.{nextRk.reqLevel} &amp; {ATTRIBUTE_META[nextRk.reqAttrKey].short} {nextRk.reqAttrValue})
                  </p>
                )}
              </section>
            ) : null;
          })()}

          {/* Job Point Specials */}
          <section className="parchment-panel rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-serif text-xs font-bold text-ink-900">Job Point Specials</h3>
              <span className="rounded-full bg-imperial-100 px-2 py-0.5 text-[9.5px] font-bold text-imperial-700">
                {Math.floor(state.jobPoints)} JP
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {JOB_SPECIALS.map((sp) => {
                const canUse = state.jobPoints >= sp.jpCost;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={!canUse}
                    onClick={() => onUseJobSpecial(sp.id)}
                    className={`rounded-xl border p-2 text-left transition-all ${
                      canUse
                        ? 'border-jade-500/40 bg-parchment-50 hover:bg-jade-100/50'
                        : 'border-ink-700/15 bg-parchment-200/60 opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-ink-900">
                      <span className="truncate">{sp.name}</span>
                      <span className="text-imperial-700 shrink-0">{sp.jpCost}JP</span>
                    </div>
                    <div className="text-[8.5px] font-semibold text-jade-700">{sp.shortEffect}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5 Career Tracks */}
          <section className="parchment-panel rounded-2xl p-3 space-y-2">
            <h3 className="font-serif text-xs font-bold text-ink-900">All 5 Career Ladders (25 Ranks)</h3>
            {CAREER_TRACKS.map((tr) => {
              const isMine = state.careerTrackId === tr.id;
              const topRank = tr.ranks[tr.ranks.length - 1];
              return (
                <div
                  key={tr.id}
                  className={`rounded-xl border p-2.5 ${
                    isMine ? 'border-jade-500 bg-jade-100/35' : 'border-ink-700/15 bg-parchment-50/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-serif text-[12px] font-bold text-ink-900">{tr.name}</div>
                      <p className="text-[9.5px] text-ink-600 leading-snug">{tr.description}</p>
                      <p className="mt-0.5 text-[8.5px] font-semibold text-imperial-700">
                        Apex: {topRank.title} ({topRank.salaryStones} Stn/day, {topRank.jobPointsPerDay} JP/day)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isMine}
                      onClick={() => onJoinOrPromoteCareer(tr.id)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                        isMine
                          ? 'bg-jade-600 text-parchment-50'
                          : 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                      }`}
                    >
                      {isMine ? `Rank ${state.careerRankIndex + 1}/5` : 'Join'}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SHADOW OPS */}
      {subTab === 'ops' && (
        <div className="flex flex-col gap-2">
          <section className="parchment-panel rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-sm font-bold text-ink-900">Shadow Operations</h3>
                <p className="text-[9.5px] text-ink-600">
                  Contract Skill: <strong>{state.contractSkill.toFixed(1)}/100</strong> • Success Bonus:{' '}
                  <strong>+{stats.opSuccessBonusPct}%</strong> • Completed: <strong>{state.totalOpsSucceeded}/{state.totalOpsCompleted}</strong>
                </p>
              </div>
            </div>
          </section>

          {SHADOW_OPS.map((op) => {
            const chance = evaluateShadowOpChance(op, state.contractSkill, stats.opSuccessBonusPct);
            const canRun = state.nerve >= op.nerveCost;
            return (
              <section
                key={op.id}
                className="parchment-panel rounded-xl p-2.5 border border-ink-700/15"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[12px] font-bold text-ink-900">{op.name}</span>
                      <span className="rounded-full bg-parchment-200 px-1.5 py-px text-[8px] font-bold text-ink-700">
                        {op.tier}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-px text-[8px] font-bold ${
                          chance >= 75
                            ? 'bg-emerald-100 text-emerald-800'
                            : chance >= 50
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-cinnabar-100 text-cinnabar-700'
                        }`}
                      >
                        {chance}%
                      </span>
                    </div>
                    <p className="text-[9px] text-ink-600">{op.description}</p>
                    <p className="mt-0.5 text-[8.5px] font-semibold text-ink-500">
                      {op.stoneRange[0]}–{op.stoneRange[1]} Stn • +{op.xpReward} XP • Herb {op.herbChancePct}% • Ess {op.essenceChancePct}%
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canRun}
                    onClick={() => onRunShadowOp(op.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                      canRun
                        ? 'bg-cinnabar-600 text-parchment-50 hover:bg-cinnabar-500 active:scale-95'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                    }`}
                  >
                    Run ({op.nerveCost}N)
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ESTATES */}
      {subTab === 'estates' && (
        <EstatesView
          state={state}
          stats={stats}
          onBuyOrEquipEstate={onBuyOrEquipEstate}
          onBuyEstateUpgrade={onBuyEstateUpgrade}
        />
      )}

      {/* MARKET */}
      {subTab === 'market' && (
        <MarketView
          state={state}
          onTradeStock={onTradeStock}
          onClaimStockDividend={onClaimStockDividend}
        />
      )}
    </div>
  );
}
