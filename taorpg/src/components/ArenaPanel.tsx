import { useCallback, useEffect, useState } from 'react';
import {
  History,
  RefreshCw,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
  WifiOff
} from 'lucide-react';
import {
  ArenaBattleResult,
  ArenaOpponent,
  ArenaOverviewData,
  ArenaRewards,
  DerivedCultivationStats,
  GameState,
  ManifestUser
} from '../types/game';
import { ELEMENTS, doesElementOvercome } from '../data/realms';
import { LITRPG_CLASS_MAP } from '../data/litrpg';
import {
  generateLocalNpcOpponents,
  getArenaTier,
  simulateLocalArenaBattle
} from '../data/arena';
import { CultivatorPortrait } from './CultivatorPortrait';

interface ArenaPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  user: ManifestUser;
  onApplyArenaRewards: (params: {
    rewards: ArenaRewards;
    defenderName: string;
    defenderIsNpc: boolean;
    won: boolean;
    ratingDelta: number;
  }) => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
}

type ArenaSubView = 'opponents' | 'leaderboard';
type LeaderboardSort = 'rating' | 'power';

export function ArenaPanel({
  state,
  stats,
  user,
  onApplyArenaRewards,
  onToast
}: ArenaPanelProps) {
  const [subView, setSubView] = useState<ArenaSubView>('opponents');
  const [lbSort, setLbSort] = useState<LeaderboardSort>('rating');
  const [loading, setLoading] = useState(true);
  const [battlingId, setBattlingId] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [overview, setOverview] = useState<ArenaOverviewData>(() => ({
    me: {
      userId: user.id,
      displayName: user.username || stats.self.name,
      rating: 1000,
      wins: 0,
      losses: 0,
      combatPower: stats.combatPower,
      realmIndex: stats.self.realmIndex
    },
    players: [],
    npcs: generateLocalNpcOpponents(stats.combatPower, stats.self.realmIndex, 1000),
    leaderboard: [],
    recentBattles: []
  }));
  const [lastResult, setLastResult] = useState<ArenaBattleResult | null>(null);

  const selfElement = stats.self.roots[0] || 'wood';

  const loadOverview = useCallback(async () => {
    setLoading(true);
    if (user.isLocalPreview || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setIsOfflineMode(true);
      setOverview((prev) => ({
        ...prev,
        me: {
          ...prev.me,
          combatPower: stats.combatPower,
          realmIndex: stats.self.realmIndex
        },
        npcs: generateLocalNpcOpponents(stats.combatPower, stats.self.realmIndex, prev.me.rating)
      }));
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/taorpg/arena/overview?power=${Math.round(stats.combatPower)}&realm=${stats.self.realmIndex}`,
        { credentials: 'include' }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as ArenaOverviewData;
      setOverview(data);
      setIsOfflineMode(false);
    } catch {
      setIsOfflineMode(true);
      setOverview((prev) => ({
        ...prev,
        me: {
          ...prev.me,
          combatPower: stats.combatPower,
          realmIndex: stats.self.realmIndex
        },
        npcs: generateLocalNpcOpponents(stats.combatPower, stats.self.realmIndex, prev.me.rating)
      }));
    } finally {
      setLoading(false);
    }
  }, [stats.combatPower, stats.self.realmIndex, user.isLocalPreview]);

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChallenge = async (opp: ArenaOpponent) => {
    if (battlingId) return;
    setBattlingId(opp.id);

    if (isOfflineMode || user.isLocalPreview || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      if (!opp.isNpc) {
        onToast('Player battles require an online connection to Manifest.', 'gold');
        setBattlingId(null);
        return;
      }
      const res = simulateLocalArenaBattle({
        attackerName: stats.self.name,
        attackerElement: selfElement,
        attackerPower: stats.combatPower,
        attackerCritPct: stats.critChancePct,
        attackerMethodName: stats.activeMethod.name,
        attackerRating: overview.me.rating,
        attackerWins: overview.me.wins,
        attackerLosses: overview.me.losses,
        attackerRealmQi: stats.realm.qiRequired,
        defender: opp
      });
      setLastResult(res);
      onApplyArenaRewards({
        rewards: res.rewards,
        defenderName: opp.displayName,
        defenderIsNpc: true,
        won: res.won,
        ratingDelta: res.ratingDelta
      });
      setOverview((prev) => ({
        ...prev,
        me: {
          ...prev.me,
          rating: res.attackerRating,
          wins: res.attackerWins,
          losses: res.attackerLosses
        },
        npcs: generateLocalNpcOpponents(stats.combatPower, stats.self.realmIndex, res.attackerRating),
        recentBattles: [
          {
            id: res.battleId,
            isDefense: false,
            attackerName: stats.self.name,
            defenderName: opp.displayName,
            defenderIsNpc: true,
            attackerPower: stats.combatPower,
            defenderPower: opp.combatPower,
            attackerWon: res.won,
            ratingDelta: res.ratingDelta,
            summary: `${res.won ? 'Defeated' : 'Fell to'} ${opp.displayName} (Offline Spar)`,
            createdAt: new Date().toISOString()
          },
          ...prev.recentBattles
        ].slice(0, 15)
      }));
      setBattlingId(null);
      return;
    }

    try {
      const res = await fetch('/api/taorpg/arena/battle', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opponentType: opp.isNpc ? 'npc' : 'player',
          targetUserId: opp.isNpc ? undefined : opp.userId,
          npcSnapshot: opp.isNpc
            ? {
                displayName: opp.displayName,
                tier: opp.tier,
                element: opp.element,
                combatPower: opp.combatPower,
                rating: opp.rating
              }
            : undefined,
          attackerPower: stats.combatPower,
          attackerElement: selfElement,
          attackerCritPct: stats.critChancePct,
          attackerMethodName: stats.activeMethod.name,
          attackerName: user.username || stats.self.name,
          attackerRealmQi: stats.realm.qiRequired
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onToast(err?.error || 'Arena battle failed right now.', 'crimson');
        setBattlingId(null);
        return;
      }

      const data = (await res.json()) as ArenaBattleResult;
      setLastResult(data);
      onApplyArenaRewards({
        rewards: data.rewards,
        defenderName: data.defenderName,
        defenderIsNpc: data.defenderIsNpc,
        won: data.won,
        ratingDelta: data.ratingDelta
      });
      await loadOverview();
    } catch {
      onToast('Network error — switched to offline NPC sparring.', 'gold');
      setIsOfflineMode(true);
    } finally {
      setBattlingId(null);
    }
  };

  const tier = getArenaTier(overview.me.rating);
  const sortedLeaderboard = [...overview.leaderboard].sort((a, b) =>
    lbSort === 'power'
      ? b.combatPower - a.combatPower
      : b.rating - a.rating || b.combatPower - a.combatPower
  );

  const renderOpponentCard = (opp: ArenaOpponent) => {
    const el = ELEMENTS[opp.element];
    const hasAdv = doesElementOvercome(selfElement, opp.element);
    const hasDis = doesElementOvercome(opp.element, selfElement);
    const clsName = opp.classId ? LITRPG_CLASS_MAP[opp.classId]?.tierNames[0].split(' ')[0] : 'Adventurer';

    const tierStyle =
      opp.tier === 'Player'
        ? 'bg-cyan-100 text-cyan-900 border-cyan-500/50'
        : opp.tier === 'Bounty Boss'
          ? 'bg-cinnabar-100 text-cinnabar-700 border-cinnabar-500/50'
          : opp.tier === 'Elite'
            ? 'bg-purple-100 text-purple-900 border-purple-400'
            : opp.tier === 'Rival'
              ? 'bg-imperial-100 text-imperial-800 border-imperial-500/45'
              : 'bg-emerald-100 text-emerald-800 border-emerald-400';

    return (
      <div
        key={opp.id}
        className={`rounded-xl border p-2.5 ${
          opp.isNpc ? 'border-ink-700/15 bg-parchment-50/95' : 'border-cyan-500/45 bg-cyan-50/45'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <CultivatorPortrait
            avatar={opp.avatar}
            realmIndex={opp.realmIndex}
            size={46}
            uid={`arena_${opp.id}`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-serif text-[12.5px] font-bold text-ink-900 truncate">
                {opp.displayName}
              </span>
              <span className={`rounded-full border px-1.5 py-px text-[8px] font-bold uppercase ${tierStyle}`}>
                {opp.tier}
              </span>
            </div>
            <p className="text-[9.5px] text-ink-500 truncate">
              Lv.{opp.level} {opp.rankBadge} • {clsName} • {opp.rating} Rating ({opp.wins}W–{opp.losses}L)
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px] font-bold">
              <span className={`rounded-full border px-1.5 py-px ${el.bgClass} ${el.textClass} ${el.borderClass}`}>
                {el.label}
              </span>
              <span className="rounded-full bg-parchment-200 px-1.5 py-px text-ink-800">
                Pwr {opp.combatPower.toLocaleString()}
              </span>
              {hasAdv && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-px text-emerald-800">
                  +20% Adv
                </span>
              )}
              {hasDis && (
                <span className="rounded-full bg-cinnabar-100 px-1.5 py-px text-cinnabar-700">
                  Countered
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={battlingId !== null}
            onClick={() => handleChallenge(opp)}
            className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all ${
              battlingId === opp.id
                ? 'bg-parchment-300 text-ink-500'
                : opp.isNpc
                  ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700 active:scale-95'
                  : 'bg-gradient-to-r from-cyan-700 to-jade-600 text-parchment-50 hover:brightness-105 active:scale-95'
            }`}
          >
            <Swords className="h-3 w-3" />
            <span>{opp.isNpc ? 'Battle' : 'Challenge'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Arena Rank Banner */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${tier.badgeClass}`}>
                {tier.label}
              </span>
              {isOfflineMode && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 border border-amber-400 px-1.5 py-px text-[8.5px] font-bold text-amber-900">
                  <WifiOff className="h-2.5 w-2.5" />
                  Offline NPCs
                </span>
              )}
            </div>
            <h3 className="font-serif text-base font-bold text-ink-900 mt-1">
              {overview.me.rating.toLocaleString()} Rating{' '}
              <span className="text-[11px] font-semibold text-ink-500">
                ({overview.me.wins}W – {overview.me.losses}L)
              </span>
            </h3>
            <p className="text-[9.5px] text-ink-600">
              Your Power: <strong>{stats.combatPower.toLocaleString()}</strong> • Crit:{' '}
              <strong>{stats.critChancePct}%</strong> • Lv.{state.level}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={loadOverview}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-ink-700/20 bg-parchment-200 px-2.5 py-1.5 text-[10px] font-bold text-ink-800 hover:bg-parchment-300"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Reroll</span>
          </button>
        </div>

        {/* Sub-view switcher */}
        <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1">
          <button
            type="button"
            onClick={() => setSubView('opponents')}
            className={`rounded-lg py-1 text-[10.5px] font-bold transition-colors ${
              subView === 'opponents'
                ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            Opponents
          </button>
          <button
            type="button"
            onClick={() => setSubView('leaderboard')}
            className={`rounded-lg py-1 text-[10.5px] font-bold transition-colors ${
              subView === 'leaderboard'
                ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            Leaderboard &amp; Log
          </button>
        </div>
      </section>

      {subView === 'opponents' ? (
        <>
          {/* Last Battle Result Log */}
          {lastResult && (
            <section
              className={`rounded-2xl border p-3 ${
                lastResult.won
                  ? 'border-jade-500/60 bg-jade-100/40'
                  : 'border-cinnabar-500/50 bg-cinnabar-100/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 font-serif text-sm font-bold text-ink-900">
                  <Trophy
                    className={`h-4 w-4 ${lastResult.won ? 'text-imperial-600' : 'text-cinnabar-600'}`}
                  />
                  <span>
                    {lastResult.won ? 'Victory' : 'Defeat'} vs {lastResult.defenderName}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                    lastResult.ratingDelta >= 0
                      ? 'bg-jade-600 text-parchment-50'
                      : 'bg-cinnabar-600 text-parchment-50'
                  }`}
                >
                  {lastResult.ratingDelta >= 0 ? '+' : ''}
                  {lastResult.ratingDelta}
                </span>
              </div>
              <div className="max-h-32 overflow-y-auto space-y-1 rounded-xl bg-parchment-50/90 p-2 border border-ink-700/10 text-[10px] leading-snug">
                {lastResult.logs.map((entry, idx) => (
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

          {/* Real Manifest Players */}
          <section className="parchment-panel rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-cyan-700" />
                <h3 className="font-serif text-sm font-bold text-ink-900">
                  Manifest Players ({overview.players.length})
                </h3>
              </div>
              <span className="text-[9px] font-semibold text-ink-500">Live PvP Snapshots</span>
            </div>

            {overview.players.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ink-700/20 bg-parchment-50/80 p-3 text-center text-[10.5px] text-ink-600">
                {isOfflineMode
                  ? 'Connect online to challenge other Manifest players. Battle randomized NPC rivals below anytime!'
                  : 'No other Manifest players have saved a character yet. Invite another account to compete — or battle randomized NPC rivals below!'}
              </div>
            ) : (
              <div className="space-y-2">{overview.players.map(renderOpponentCard)}</div>
            )}
          </section>

          {/* Randomized NPC Rivals */}
          <section className="parchment-panel rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Swords className="h-4 w-4 text-cinnabar-500" />
                <h3 className="font-serif text-sm font-bold text-ink-900">
                  Randomized NPC Rivals
                </h3>
              </div>
              <span className="text-[9px] font-semibold text-ink-500">Scales to your Power</span>
            </div>
            <div className="space-y-2">{overview.npcs.map(renderOpponentCard)}</div>
          </section>
        </>
      ) : (
        <>
          {/* Manifest Leaderboard */}
          <section className="parchment-panel rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-imperial-500" />
                <h3 className="font-serif text-sm font-bold text-ink-900">Manifest Leaderboard</h3>
              </div>
              <div className="flex rounded-lg border border-ink-700/15 bg-parchment-200 p-0.5 text-[9px] font-bold">
                <button
                  type="button"
                  onClick={() => setLbSort('rating')}
                  className={`rounded px-2 py-0.5 ${lbSort === 'rating' ? 'bg-parchment-50 text-ink-900' : 'text-ink-500'}`}
                >
                  Rating
                </button>
                <button
                  type="button"
                  onClick={() => setLbSort('power')}
                  className={`rounded px-2 py-0.5 ${lbSort === 'power' ? 'bg-parchment-50 text-ink-900' : 'text-ink-500'}`}
                >
                  Power
                </button>
              </div>
            </div>

            {sortedLeaderboard.length === 0 ? (
              <p className="text-center text-[10.5px] italic text-ink-500 py-2">
                Sync online to view the Manifest player leaderboard.
              </p>
            ) : (
              <div className="space-y-1.5">
                {sortedLeaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-[10.5px] ${
                      entry.isMe
                        ? 'border-jade-500 bg-jade-100/50'
                        : 'border-ink-700/10 bg-parchment-50/90'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 text-center font-mono text-[10px] font-black ${
                          idx === 0
                            ? 'text-imperial-600'
                            : idx === 1
                              ? 'text-slate-600'
                              : idx === 2
                                ? 'text-amber-700'
                                : 'text-ink-500'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-ink-900 truncate">
                          {entry.displayName} {entry.isMe ? '(You)' : ''}
                        </div>
                        <div className="text-[9px] text-ink-500">
                          Lv.{entry.level} {entry.rankBadge} • {entry.wins}W–{entry.losses}L
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-ink-900">{entry.rating}</div>
                      <div className="text-[9px] font-semibold text-cinnabar-600">
                        Pwr {entry.combatPower.toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Battles & Defenses */}
          <section className="parchment-panel rounded-2xl p-3">
            <div className="mb-2 flex items-center gap-1.5">
              <History className="h-4 w-4 text-ink-700" />
              <h3 className="font-serif text-sm font-bold text-ink-900">Recent Battles &amp; Defenses</h3>
            </div>
            {overview.recentBattles.length === 0 ? (
              <p className="text-center text-[10.5px] italic text-ink-500 py-2">
                No arena battles yet — challenge a player or NPC rival!
              </p>
            ) : (
              <div className="space-y-1.5">
                {overview.recentBattles.map((b) => {
                  const iWon = b.isDefense ? !b.attackerWon : b.attackerWon;
                  return (
                    <div
                      key={b.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-ink-700/10 bg-parchment-50/90 px-2.5 py-2 text-[10px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 font-bold text-ink-900">
                          {b.isDefense && <ShieldAlert className="h-3 w-3 text-cyan-700 shrink-0" />}
                          <span className={iWon ? 'text-jade-700' : 'text-cinnabar-600'}>
                            {b.isDefense ? (iWon ? 'Defended' : 'Raided') : iWon ? 'Won' : 'Lost'}
                          </span>
                          <span className="truncate">
                            vs {b.isDefense ? b.attackerName : b.defenderName}
                          </span>
                          {!b.defenderIsNpc && (
                            <span className="rounded bg-cyan-100 px-1 py-px text-[8px] font-bold text-cyan-900">
                              PvP
                            </span>
                          )}
                        </div>
                        <div className="text-[9px] text-ink-500 truncate">{b.summary}</div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[9.5px] font-bold ${
                          iWon ? 'text-jade-700' : 'text-cinnabar-600'
                        }`}
                      >
                        {b.isDefense ? (iWon ? '+6' : 'Def') : `${b.ratingDelta >= 0 ? '+' : ''}${b.ratingDelta}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
