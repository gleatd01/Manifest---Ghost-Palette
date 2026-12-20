import { useState } from 'react';
import { Compass, HelpCircle, Shield, Swords, Trophy } from 'lucide-react';
import {
  ArenaRewards,
  DerivedCultivationStats,
  GameState,
  LastTrialResult,
  ManifestUser,
  SectTrialOpponent,
  SpiritSealTier
} from '../types/game';
import { ELEMENTS, SECT_RANKS, doesElementOvercome, getRealmByIndex } from '../data/realms';
import { CultivatorPortrait } from './CultivatorPortrait';
import { SecretRealmsSection } from './SecretRealmsSection';
import { ArenaPanel } from './ArenaPanel';
import { WorldBossPanel } from './WorldBossPanel';
import { WorldJourneyPanel } from './WorldJourneyPanel';

interface SectPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  user: ManifestUser;
  trials: SectTrialOpponent[];
  lastTrialResult: LastTrialResult | null;
  onChallengeTrial: (trial: SectTrialOpponent) => LastTrialResult;
  onSeekEncounter: () => void;
  onStartExpedition: (secretRealmId: string) => void;
  onApplyArenaRewards: (params: {
    rewards: ArenaRewards;
    defenderName: string;
    defenderIsNpc: boolean;
    won: boolean;
    ratingDelta: number;
  }) => void;
  onApplyWorldBossHit: (params: {
    energySpent: number;
    damage: number;
    rewards: ArenaRewards;
    bossName: string;
    killedBoss: boolean;
  }) => void;
  onTravelToRegion: (regionId: string) => void;
  onExploreRegion: (useEnergy: boolean) => void;
  onTriggerOverworldEncounter: (kind: 'monster' | 'rogue' | 'bandit' | 'treasure', useEnergy: boolean) => void;
  onEnterGymFromMap: (regionId: string) => void;
  onRestShrine: () => void;
  onChallengeGym: (regionId: string) => void;
  onBlitzGym: (regionId: string) => void;
  onSetWorldSeed: (seed: number) => void;
  onChallengeLeague: () => void;
  onBattleAction: (action: 'strike' | 'art' | 'guard' | 'elixir' | 'flee', options?: { useMonsterElement?: boolean }) => void;
  onThrowSeal: (tier: SpiritSealTier) => void;
  onResolveTreasure: (mode: 'absorb' | 'harvest') => void;
  onBuySeal: (tier: SpiritSealTier, qty?: number) => void;
  onSetActiveMonster?: (uid: string | null) => void;
  onResolveMonsterSwap: (choice: 'replace' | 'keep') => void;
  onTrainMonster: (uid: string) => void;
  onReleaseMonster: (uid: string) => void;
  onDismissEncounter: () => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
  onOpenHelp: () => void;
}

export function SectPanel({
  state,
  stats,
  user,
  trials,
  lastTrialResult,
  onChallengeTrial,
  onSeekEncounter,
  onStartExpedition,
  onApplyArenaRewards,
  onApplyWorldBossHit,
  onTravelToRegion,
  onExploreRegion,
  onTriggerOverworldEncounter,
  onEnterGymFromMap,
  onRestShrine,
  onChallengeGym,
  onBlitzGym,
  onSetWorldSeed,
  onChallengeLeague,
  onBattleAction,
  onThrowSeal,
  onResolveTreasure,
  onBuySeal,
  onSetActiveMonster,
  onResolveMonsterSwap,
  onTrainMonster,
  onReleaseMonster,
  onDismissEncounter,
  onToast,
  onOpenHelp
}: SectPanelProps) {
  const [subTab, setSubTab] = useState<'journey' | 'trials' | 'realms' | 'arena' | 'boss'>('journey');
  const selfElement = stats.self.roots[0] || 'wood';

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Sect Mountain Banner */}
      <section className="parchment-panel rounded-2xl p-3.5 relative overflow-hidden">
        <button
          type="button"
          onClick={onOpenHelp}
          className="absolute top-2.5 right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
          title="Sect Trials & Elemental Counters Help"
          aria-label="Sect Help"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
        <div className="flex items-center gap-3 pr-7">
          <svg width="56" height="56" viewBox="0 0 80 80" className="shrink-0" aria-hidden="true">
            <circle cx="40" cy="40" r="36" fill="#ece7dc" stroke="#1f2421" strokeWidth="1.8" />
            <path d="M12 56 L30 28 L42 44 L54 24 L68 56 Z" fill="#2d332f" opacity="0.88" />
            <path d="M24 56 L39 36 L55 56 Z" fill="#1f7a5c" opacity="0.72" />
            <rect x="33" y="45" width="14" height="10" rx="1.5" fill="#f4f1ea" stroke="#b53a2d" strokeWidth="1.2" />
            <path d="M29 45 L40 39 L51 45 Z" fill="#b53a2d" />
            <circle cx="58" cy="21" r="6" fill="#d6a442" opacity="0.85" />
          </svg>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-serif text-base font-bold text-ink-900">Azure Mist Sect</h2>
              <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[9.5px] font-semibold text-parchment-100">
                {stats.sectRank.name}
              </span>
            </div>
            <p className="text-[10.5px] text-ink-600 mt-0.5">{stats.sectRank.badgeNote}</p>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] font-bold">
              <span className="text-jade-600">+{stats.sectRank.qiBonusPct}% Qi</span>
              <span className="text-imperial-600">+{stats.sectRank.stonePerMin} Stones/min</span>
              <span className="text-cinnabar-600">Power: {stats.combatPower.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSeekEncounter}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-jade-500/40 bg-jade-100/80 py-2 text-xs font-bold text-jade-700 hover:bg-jade-100 active:scale-[0.99]"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Roam Mountain Peaks (Trigger Random Event)</span>
        </button>
      </section>

      {/* Sub-tabs */}
      <div className="grid grid-cols-5 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1">
        <button
          type="button"
          onClick={() => setSubTab('journey')}
          className={`rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
            subTab === 'journey'
              ? 'bg-parchment-50 text-jade-700 shadow-sm border border-jade-500/25'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          World
        </button>
        <button
          type="button"
          onClick={() => setSubTab('trials')}
          className={`rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
            subTab === 'trials'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Trials
        </button>
        <button
          type="button"
          onClick={() => setSubTab('realms')}
          className={`rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
            subTab === 'realms'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Rifts{state.activeExpedition ? ` ${Math.round(state.activeExpedition.progress)}%` : ''}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('arena')}
          className={`rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
            subTab === 'arena'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Arena
        </button>
        <button
          type="button"
          onClick={() => setSubTab('boss')}
          className={`rounded-lg py-1.5 text-[9.5px] font-bold transition-colors ${
            subTab === 'boss'
              ? 'bg-parchment-50 text-cinnabar-700 shadow-sm border border-cinnabar-500/25'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Boss
        </button>
      </div>

      {subTab === 'journey' ? (
        <WorldJourneyPanel
          state={state}
          stats={stats}
          onTravelToRegion={onTravelToRegion}
          onExploreRegion={onExploreRegion}
          onTriggerOverworldEncounter={onTriggerOverworldEncounter}
          onEnterGymFromMap={onEnterGymFromMap}
          onRestShrine={onRestShrine}
          onChallengeGym={onChallengeGym}
          onBlitzGym={onBlitzGym}
          onSetWorldSeed={onSetWorldSeed}
          onChallengeLeague={onChallengeLeague}
          onBattleAction={onBattleAction}
          onThrowSeal={onThrowSeal}
          onResolveTreasure={onResolveTreasure}
          onBuySeal={onBuySeal}
          onSetActiveMonster={onSetActiveMonster}
          onResolveMonsterSwap={onResolveMonsterSwap}
          onTrainMonster={onTrainMonster}
          onReleaseMonster={onReleaseMonster}
          onDismissEncounter={onDismissEncounter}
          onToast={onToast}
        />
      ) : subTab === 'boss' ? (
        <WorldBossPanel
          state={state}
          stats={stats}
          user={user}
          onApplyWorldBossHit={onApplyWorldBossHit}
          onToast={onToast}
        />
      ) : subTab === 'arena' ? (
        <ArenaPanel
          state={state}
          stats={stats}
          user={user}
          onApplyArenaRewards={onApplyArenaRewards}
          onToast={onToast}
        />
      ) : subTab === 'realms' ? (
        <SecretRealmsSection
          state={state}
          stats={stats}
          onStartExpedition={onStartExpedition}
        />
      ) : (
        <>
      {/* Automated Combat Log Scroll */}
      {lastTrialResult && (
        <section
          className={`rounded-2xl border p-3 ${
            lastTrialResult.won
              ? 'border-jade-500/60 bg-jade-100/40'
              : 'border-cinnabar-500/50 bg-cinnabar-100/45'
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-serif text-sm font-bold text-ink-900">
              <Trophy
                className={`h-4 w-4 ${
                  lastTrialResult.won ? 'text-imperial-600' : 'text-cinnabar-600'
                }`}
              />
              <span>
                {lastTrialResult.won ? 'Trial Victory' : 'Trial Defeat'} vs{' '}
                {lastTrialResult.opponentName}
              </span>
            </div>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1 rounded-xl bg-parchment-50/90 p-2 border border-ink-700/10 text-[10.5px] leading-snug">
            {lastTrialResult.logs.map((entry, idx) => (
              <p
                key={`${entry.round}_${idx}`}
                className={
                  entry.tone === 'victory'
                    ? 'font-bold text-jade-700'
                    : entry.tone === 'defeat'
                      ? 'font-bold text-cinnabar-600'
                      : entry.tone === 'self'
                        ? 'text-jade-700'
                        : entry.tone === 'foe'
                          ? 'text-cinnabar-600'
                          : 'text-ink-600 italic'
                }
              >
                {entry.text}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Sect Trials List */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-ink-800" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Sect Promotion Trials</h3>
          </div>
          <span className="text-[9.5px] font-semibold text-ink-500">
            Active Art: {ELEMENTS[selfElement].label}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {trials.map((trial) => {
            const cleared = state.clearedTrialIds.includes(trial.id);
            const targetRank = SECT_RANKS[trial.targetRank];
            const foeRealm = getRealmByIndex(trial.realmIndex);
            const foeEl = ELEMENTS[trial.element];
            const hasAdv = doesElementOvercome(selfElement, trial.element);
            const hasDis = doesElementOvercome(trial.element, selfElement);

            return (
              <div
                key={trial.id}
                className={`rounded-xl border p-2.5 transition-colors ${
                  cleared
                    ? 'border-jade-500/40 bg-jade-100/25'
                    : 'border-ink-700/15 bg-parchment-50/95'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CultivatorPortrait
                    avatar={trial.avatar}
                    realmIndex={trial.realmIndex}
                    size={50}
                    uid={`trial_${trial.id}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[13px] font-bold text-ink-900">
                        {trial.name}
                      </span>
                      {cleared && (
                        <span className="rounded bg-jade-500 px-1.5 py-px text-[8px] font-bold uppercase text-parchment-50">
                          Cleared
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-ink-500">
                      {trial.title} • {foeRealm.shortTag}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[9.5px]">
                      <span
                        className={`rounded-full border px-1.5 py-px font-bold ${foeEl.bgClass} ${foeEl.textClass} ${foeEl.borderClass}`}
                      >
                        {foeEl.label}
                      </span>
                      <span className="rounded-full bg-parchment-200 px-1.5 py-px font-bold text-ink-700">
                        Pwr {trial.power.toLocaleString()}
                      </span>
                      {hasAdv && (
                        <span className="rounded-full bg-emerald-100 px-1.5 py-px font-bold text-emerald-700">
                          +20% Adv
                        </span>
                      )}
                      {hasDis && (
                        <span className="rounded-full bg-cinnabar-100 px-1.5 py-px font-bold text-cinnabar-600">
                          Countered
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-2">
                  <div className="text-[9.5px] font-semibold text-ink-600">
                    Rank: <strong>{targetRank.name}</strong> • +{trial.rewardStones} Stones
                  </div>
                  <button
                    type="button"
                    onClick={() => onChallengeTrial(trial)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1.5 text-[10.5px] font-bold text-parchment-100 hover:bg-ink-700 active:scale-95"
                  >
                    <Swords className="h-3 w-3" />
                    <span>{cleared ? 'Spar Again' : 'Challenge'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
        </>
      )}
    </div>
  );
}
