import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Skull, Swords, Trophy, WifiOff, Zap } from 'lucide-react';
import {
  ArenaRewards,
  DerivedCultivationStats,
  GameState,
  ManifestUser,
  WorldBossHitResult,
  WorldBossOverview
} from '../types/game';
import { ELEMENTS, doesElementOvercome } from '../data/realms';

interface WorldBossPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  user: ManifestUser;
  onApplyWorldBossHit: (params: {
    energySpent: number;
    damage: number;
    rewards: ArenaRewards;
    bossName: string;
    killedBoss: boolean;
  }) => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
}

export function WorldBossPanel({
  state,
  stats,
  user,
  onApplyWorldBossHit,
  onToast
}: WorldBossPanelProps) {
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [attacking, setAttacking] = useState(false);
  const [lastHit, setLastHit] = useState<WorldBossHitResult | null>(null);
  const [overview, setOverview] = useState<WorldBossOverview>({
    boss: {
      id: 1,
      tier: 1,
      name: 'Ashen Leviathan',
      element: 'fire',
      maxHp: 25000,
      currentHp: 25000,
      defeated: false,
      spawnedAt: new Date().toISOString()
    },
    topContributors: [],
    myContribution: { totalDamage: 0, hits: 0 },
    totalDefeated: 0
  });

  const selfEl = stats.self.roots[0] || 'wood';

  const loadBoss = useCallback(async () => {
    setLoading(true);
    if (user.isLocalPreview || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setOffline(true);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/taorpg/world-boss', { credentials: 'include' });
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as WorldBossOverview;
      setOverview(data);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, [user.isLocalPreview]);

  useEffect(() => {
    loadBoss();
  }, [loadBoss]);

  const handleStrike = async (energyCost: 10 | 25) => {
    if (attacking) return;
    if (state.energy < energyCost) {
      onToast(`Need ${energyCost} Energy (currently ${Math.floor(state.energy)}).`, 'crimson');
      return;
    }
    setAttacking(true);

    if (offline || user.isLocalPreview) {
      const adv = doesElementOvercome(selfEl, overview.boss.element);
      const isCrit = Math.random() * 100 < stats.critChancePct;
      const dmg = Math.max(
        50,
        Math.round(stats.combatPower * (energyCost / 10) * (0.9 + Math.random() * 0.25) * (adv ? 1.2 : 1) * (isCrit ? 1.55 : 1))
      );
      const nextHp = Math.max(0, overview.boss.currentHp - dmg);
      const killed = nextHp <= 0;
      const mult = (energyCost / 10) * (killed ? 2.5 : 1);
      const rewards: ArenaRewards = {
        stones: Math.round((45 + overview.boss.tier * 35) * mult),
        qi: Math.round(stats.realm.qiRequired * 0.14 * mult),
        xp: Math.round((30 + overview.boss.tier * 14) * mult),
        herbs: Math.round((killed ? 5 : 1) * (energyCost >= 25 ? 2 : 1)),
        essence: Math.round((killed ? 4 : 1) * (energyCost >= 25 ? 2 : 1)),
        power: Math.round((8 + overview.boss.tier * 6) * mult)
      };
      const nextBoss = killed
        ? {
            ...overview.boss,
            tier: overview.boss.tier + 1,
            maxHp: Math.round(25000 * Math.pow(1.85, overview.boss.tier)),
            currentHp: Math.round(25000 * Math.pow(1.85, overview.boss.tier))
          }
        : { ...overview.boss, currentHp: nextHp };
      setOverview((prev) => ({
        ...prev,
        boss: nextBoss,
        myContribution: {
          totalDamage: prev.myContribution.totalDamage + dmg,
          hits: prev.myContribution.hits + 1
        },
        totalDefeated: prev.totalDefeated + (killed ? 1 : 0)
      }));
      setLastHit({ damage: dmg, isCrit, hadElementAdv: adv, killedBoss: killed, boss: nextBoss, rewards });
      onApplyWorldBossHit({ energySpent: energyCost, damage: dmg, rewards, bossName: overview.boss.name, killedBoss: killed });
      setAttacking(false);
      return;
    }

    try {
      const res = await fetch('/api/taorpg/world-boss/attack', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attackerPower: stats.combatPower,
          attackerElement: selfEl,
          attackerCritPct: stats.critChancePct,
          attackerRealmQi: stats.realm.qiRequired,
          energySpent: energyCost
        })
      });
      if (!res.ok) throw new Error('strike failed');
      const data = (await res.json()) as WorldBossHitResult;
      setLastHit(data);
      onApplyWorldBossHit({
        energySpent: energyCost,
        damage: data.damage,
        rewards: data.rewards,
        bossName: overview.boss.name,
        killedBoss: data.killedBoss
      });
      await loadBoss();
    } catch {
      onToast('Could not reach World Boss server — try again.', 'crimson');
    } finally {
      setAttacking(false);
    }
  };

  const boss = overview.boss;
  const bossEl = ELEMENTS[boss.element] || ELEMENTS.fire;
  const hpPct = Math.min(100, (boss.currentHp / Math.max(1, boss.maxHp)) * 100);
  const hasAdv = doesElementOvercome(selfEl, boss.element);

  return (
    <div className="flex flex-col gap-2.5">
      <section className="parchment-panel rounded-2xl p-3 border-2 border-cinnabar-500/45">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Skull className="h-4 w-4 text-cinnabar-600" />
              <h3 className="font-serif text-base font-bold text-ink-900">
                Tier {boss.tier}: {boss.name}
              </h3>
              {offline && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 border border-amber-400 px-1.5 py-px text-[8px] font-bold text-amber-900">
                  <WifiOff className="h-2.5 w-2.5" />
                  Local
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-bold">
              <span className={`rounded-full border px-2 py-0.5 ${bossEl.bgClass} ${bossEl.textClass} ${bossEl.borderClass}`}>
                {bossEl.label} Titan
              </span>
              {hasAdv && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                  +20% Elem Adv
                </span>
              )}
              <span className="rounded-full bg-parchment-200 px-2 py-0.5 text-ink-700">
                Server Slain: {overview.totalDefeated}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={loadBoss}
            className="rounded-lg border border-ink-700/20 bg-parchment-200 p-1.5 text-ink-700 hover:bg-parchment-300"
            aria-label="Refresh World Boss"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* HP Bar */}
        <div className="mt-3">
          <div className="flex justify-between text-[10px] font-mono font-bold text-ink-800 mb-1">
            <span>HP: {boss.currentHp.toLocaleString()} / {boss.maxHp.toLocaleString()}</span>
            <span className="text-cinnabar-600">{hpPct.toFixed(1)}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-parchment-300 border border-cinnabar-500/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cinnabar-600 via-cinnabar-500 to-imperial-500 transition-all duration-300"
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <p className="mt-2 text-[9.5px] text-ink-600">
          Your Energy: <strong>{Math.floor(state.energy)}/{stats.maxEnergy}</strong> • My Total Dmg:{' '}
          <strong>{Math.floor(overview.myContribution.totalDamage).toLocaleString()}</strong> ({overview.myContribution.hits} hits)
        </p>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={attacking || state.energy < 10}
            onClick={() => handleStrike(10)}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-cinnabar-600 py-2 text-[11px] font-bold text-parchment-50 hover:bg-cinnabar-500 disabled:bg-parchment-300 disabled:text-ink-500"
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Strike (10 E)</span>
          </button>
          <button
            type="button"
            disabled={attacking || state.energy < 25}
            onClick={() => handleStrike(25)}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-imperial-500 to-cinnabar-600 py-2 text-[11px] font-bold text-parchment-50 hover:brightness-105 disabled:bg-parchment-300 disabled:text-ink-500"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Heavy (25 E)</span>
          </button>
        </div>

        {lastHit && (
          <div className="mt-2.5 rounded-xl border border-imperial-500/45 bg-imperial-100/50 p-2 text-[10px] font-bold text-ink-900">
            {lastHit.killedBoss ? 'FINISHING BLOW! ' : ''}
            {lastHit.isCrit ? '[CRIT!] ' : ''}Dealt {lastHit.damage.toLocaleString()} damage • +{lastHit.rewards.stones} Stn, +{lastHit.rewards.xp} XP, +{lastHit.rewards.herbs} Herbs, +{lastHit.rewards.essence} Ess
          </div>
        )}
      </section>

      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <Trophy className="h-4 w-4 text-imperial-500" />
          <h3 className="font-serif text-sm font-bold text-ink-900">Top Damage Contributors</h3>
        </div>
        {overview.topContributors.length === 0 ? (
          <p className="text-center text-[10px] italic text-ink-500 py-2">
            Be the first Manifest player to strike this World Boss!
          </p>
        ) : (
          <div className="space-y-1.5">
            {overview.topContributors.map((c, idx) => (
              <div
                key={`${c.userId}_${idx}`}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[10.5px] ${
                  c.isMe ? 'border-jade-500 bg-jade-100/50' : 'border-ink-700/10 bg-parchment-50/90'
                }`}
              >
                <span className="font-bold text-ink-900 truncate">
                  #{idx + 1} {c.username} {c.isMe ? '(You)' : ''}
                </span>
                <span className="font-mono font-bold text-cinnabar-600">
                  {c.totalDamage.toLocaleString()} ({c.hits})
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
