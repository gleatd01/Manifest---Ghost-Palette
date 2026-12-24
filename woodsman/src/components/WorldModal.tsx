import React, { useEffect, useState } from 'react';
import { Map as MapIcon, ScrollText, Swords, BookOpen, Eye, Users, X, ShieldAlert } from 'lucide-react';
import { CharacterSave, EquipSlot, GearItem, PlayerInspect, PlayerSummary } from '../types/game';
import { ZONES } from '../data/zones';
import { FRONTIER_QUESTS, getCultivationStage } from '../data/cultivation';
import { RARITY_META } from '../data/items';
import { CLASSES } from '../data/classes';
import { ItemIcon, PortraitSvg } from './ItemIcons';
import { ItemTooltip } from './ItemTooltip';

interface WorldModalProps {
  save: CharacterSave;
  zoneCounts: Record<string, number>;
  myUserId: number | string | null;
  onTravel: (zoneId: string) => void;
  onClaimQuest: (questId: string) => void;
  onStartDuel: (opponent: PlayerInspect) => void;
  onClose: () => void;
}

interface RecentDuel {
  id: number;
  challenger_name: string;
  opponent_name: string;
  challenger_won: boolean;
  enhancement_reward: number;
  rating_delta: number;
  created_at: string;
}

export const WorldModal: React.FC<WorldModalProps> = ({
  save,
  zoneCounts,
  myUserId,
  onTravel,
  onClaimQuest,
  onStartDuel,
  onClose
}) => {
  const [tab, setTab] = useState<'zones' | 'quests' | 'duels' | 'bestiary'>('zones');
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [duels, setDuels] = useState<RecentDuel[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [inspect, setInspect] = useState<PlayerInspect | null>(null);
  const [inspectItem, setInspectItem] = useState<GearItem | null>(null);

  useEffect(() => {
    if (tab !== 'duels') return;
    let alive = true;
    setLoadingPlayers(true);
    Promise.all([
      fetch('/api/woodsman/players', { credentials: 'include' }).then((r) => (r.ok ? r.json() : { players: [] })).catch(() => ({ players: [] })),
      fetch('/api/woodsman/duels/recent', { credentials: 'include' }).then((r) => (r.ok ? r.json() : { duels: [] })).catch(() => ({ duels: [] }))
    ]).then(([pData, dData]) => {
      if (!alive) return;
      setPlayers(Array.isArray(pData.players) ? pData.players : []);
      setDuels(Array.isArray(dData.duels) ? dData.duels : []);
      setLoadingPlayers(false);
    });
    return () => {
      alive = false;
    };
  }, [tab]);

  const handleInspect = async (userId: number) => {
    try {
      const res = await fetch(`/api/woodsman/players/${userId}`, { credentials: 'include' });
      if (!res.ok) return;
      const data: PlayerInspect = await res.json();
      setInspect(data);
      const firstEq = Object.values(data.equipped || {})[0] || null;
      setInspectItem(firstEq);
    } catch {
      // Ignore offline error
    }
  };

  const handleChallengeGhost = async (userId: number) => {
    try {
      const res = await fetch(`/api/woodsman/players/${userId}`, { credentials: 'include' });
      if (!res.ok) return;
      const data: PlayerInspect = await res.json();
      onStartDuel(data);
      onClose();
    } catch {
      // Ignore
    }
  };

  const makeTrainingRival = (): PlayerInspect => ({
    userId: -1,
    charName: 'Appalachian Rival Ranger',
    classId: save.classId === 'woodsman' ? 'hunter' : 'woodsman',
    level: Math.max(1, save.level),
    realmIndex: save.realmIndex,
    combatPower: Math.max(180, Math.round(save.combatPower * 0.92)),
    zoneId: save.zoneId,
    pvpWins: 2,
    pvpLosses: 1,
    pvpRating: 1000,
    online: false,
    equipped: {},
    baseStats: { might: 12, agility: 12, grit: 12, spirit: 10, luck: 10 }
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-xs">
      <div className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/60 bg-black/40 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="mr-2 text-base font-black text-amber-200 sm:text-lg">Gameplay &amp; World</h2>
            <button
              type="button"
              onClick={() => setTab('zones')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'zones' ? 'bg-amber-600 text-white' : 'bg-stone-900/70 text-stone-300'}`}
            >
              <MapIcon size={12} /> Zones
            </button>
            <button
              type="button"
              onClick={() => setTab('quests')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'quests' ? 'bg-emerald-700 text-white' : 'bg-stone-900/70 text-stone-300'}`}
            >
              <ScrollText size={12} /> Quests
            </button>
            <button
              type="button"
              onClick={() => setTab('duels')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'duels' ? 'bg-rose-700 text-white' : 'bg-stone-900/70 text-stone-300'}`}
            >
              <Swords size={12} /> Multiplayer &amp; Duels
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'bestiary' ? 'bg-sky-700 text-white' : 'bg-stone-900/70 text-stone-300'}`}
            >
              <BookOpen size={12} /> Bestiary
            </button>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === 'zones' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ZONES.map((z) => {
                const isHere = z.id === save.zoneId;
                const online = zoneCounts[z.id] || 0;
                const underLvl = save.level < z.levelMin;
                return (
                  <div
                    key={z.id}
                    className={`flex flex-col justify-between rounded-lg border p-3 ${
                      isHere ? 'border-emerald-400 bg-emerald-950/30' : 'border-amber-800/50 bg-black/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-black text-amber-100">{z.name}</div>
                          <div className="text-[11px] font-semibold text-amber-300/90">{z.regionLabel}</div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-sky-300 border border-sky-500/30">
                          <Users size={10} /> {online}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-stone-300">{z.lore}</p>
                      {z.boss && (
                        <div className="mt-1.5 text-[10.5px] font-bold text-rose-300">
                          Boss: {z.boss.name} (HP {z.boss.hp.toLocaleString()})
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isHere}
                      onClick={() => {
                        onTravel(z.id);
                        onClose();
                      }}
                      className={`mt-2.5 w-full rounded py-1.5 text-xs font-black ${
                        isHere
                          ? 'bg-emerald-900/50 text-emerald-300 cursor-default'
                          : underLvl
                            ? 'border border-amber-500/60 bg-amber-950/60 text-amber-200 hover:bg-amber-900'
                            : 'bg-amber-600 text-black hover:brightness-110'
                      }`}
                    >
                      {isHere ? 'Current Zone' : underLvl ? `Fast Travel (Danger Lv.${z.levelMin}+)` : 'Fast Travel ▶'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-2">
              {FRONTIER_QUESTS.map((q) => {
                const st = save.quests[q.id] || { progress: 0, claimed: false };
                const prog = q.kind === 'reach_level' ? Math.max(st.progress, save.level) : st.progress;
                const done = prog >= q.targetCount;
                return (
                  <div
                    key={q.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 ${
                      st.claimed
                        ? 'border-stone-800 bg-black/25 opacity-60'
                        : done
                          ? 'border-emerald-400 bg-emerald-950/30'
                          : 'border-amber-800/50 bg-black/45'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-amber-100">{q.title}</div>
                      <div className="text-[11px] text-stone-300">{q.description}</div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[10px] font-bold">
                        <span className="text-amber-300">+{q.rewardGold}g</span>
                        <span className="text-sky-300">+{q.rewardJade} Jade</span>
                        <span className="text-lime-300">+{q.rewardXp} XP</span>
                        <span className="text-purple-300">+{q.rewardEp} EP</span>
                        {q.rewardChest && <span style={{ color: RARITY_META[q.rewardChest].color }}>+{q.rewardChest} Chest</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-bold text-stone-200">{Math.min(prog, q.targetCount)} / {q.targetCount}</span>
                      {st.claimed ? (
                        <span className="text-[10.5px] font-bold text-stone-500">Claimed</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!done}
                          onClick={() => onClaimQuest(q.id)}
                          className={`rounded px-3 py-1 text-xs font-black ${
                            done ? 'bg-emerald-500 text-black hover:brightness-110' : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          Claim
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'duels' && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_290px]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/60 bg-rose-950/30 p-3 text-xs">
                  <div>
                    <div className="font-black text-rose-200">Defeat another player to gain +100 Enhancement Points!</div>
                    <div className="text-[11px] text-stone-300">
                      Your Record: <b className="text-emerald-300">{save.pvpWins}W</b> / <b className="text-rose-300">{save.pvpLosses}L</b> • Rating <b className="text-amber-300">{save.pvpRating}</b>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartDuel(makeTrainingRival());
                      onClose();
                    }}
                    className="rounded-md border border-rose-300 bg-rose-600 px-3 py-1.5 font-black text-white hover:bg-rose-500"
                  >
                    ⚔ Spar Rival Ghost
                  </button>
                </div>

                {loadingPlayers ? (
                  <div className="py-8 text-center text-xs text-stone-400">Loading Manifest frontier roster...</div>
                ) : players.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-stone-700 py-8 text-center text-xs text-stone-400">
                    No other players saved yet — invite a friend on Manifest or spar the Rival Ghost above!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {players.map((p) => {
                      const isMe = myUserId !== null && String(p.userId) === String(myUserId);
                      const cls = CLASSES[p.classId] || CLASSES.woodsman;
                      return (
                        <div key={p.userId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-800/50 bg-black/45 px-3 py-2 text-xs">
                          <div className="flex items-center gap-2.5">
                            <div className="overflow-hidden rounded border border-amber-500/50">
                              <PortraitSvg classId={p.classId} size={36} />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 font-black text-amber-100">
                                <span>{p.charName}</span>
                                <span className={`h-2 w-2 rounded-full ${p.online ? 'bg-emerald-400' : 'bg-stone-600'}`} />
                                {isMe && <span className="text-[10px] font-bold text-sky-300">(You)</span>}
                              </div>
                              <div className="text-[10.5px] text-stone-400">
                                Lv.{p.level} {cls.name} • ⚔ {p.combatPower.toLocaleString()} • {p.pvpWins}W/{p.pvpLosses}L ({p.pvpRating})
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleInspect(p.userId)}
                              className="inline-flex items-center gap-1 rounded border border-sky-500/60 bg-sky-950/50 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-900"
                            >
                              <Eye size={12} /> Inspect
                            </button>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={() => handleChallengeGhost(p.userId)}
                                className="inline-flex items-center gap-1 rounded border border-rose-400 bg-rose-700 px-2.5 py-1 text-[11px] font-black text-white hover:bg-rose-600"
                              >
                                <Swords size={12} /> Duel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {duels.length > 0 && (
                  <div className="rounded-lg border border-stone-800 bg-black/35 p-2.5 text-[11px]">
                    <div className="mb-1 font-bold text-amber-200">Recent Duels</div>
                    <div className="space-y-1">
                      {duels.slice(0, 8).map((d) => (
                        <div key={d.id} className="flex justify-between text-stone-300">
                          <span>{d.challenger_name} vs {d.opponent_name}</span>
                          <span className={d.challenger_won ? 'font-bold text-emerald-400' : 'font-bold text-rose-400'}>
                            {d.challenger_won ? `WIN (+${d.enhancement_reward} EP)` : `LOSS (+${d.enhancement_reward} EP)`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Inspect player panel */}
              <div className="space-y-2 rounded-lg border border-amber-800/50 bg-black/45 p-3">
                {inspect ? (
                  <>
                    <div className="flex items-center gap-2.5">
                      <div className="overflow-hidden rounded-lg border border-amber-400">
                        <PortraitSvg classId={inspect.classId} size={46} />
                      </div>
                      <div>
                        <div className="text-sm font-black text-amber-200">{inspect.charName}</div>
                        <div className="text-[10.5px] text-emerald-300">
                          Lv.{inspect.level} • {getCultivationStage(inspect.realmIndex).realmName}
                        </div>
                        <div className="text-[10.5px] font-bold text-amber-300">⚔ {inspect.combatPower.toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1 pt-1">
                      {(Object.entries(inspect.equipped || {}) as [EquipSlot, GearItem][]).map(([slot, eq]) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setInspectItem(eq)}
                          className="flex aspect-square items-center justify-center rounded border-2 bg-black/60"
                          style={{ borderColor: RARITY_META[eq.rarity].color }}
                        >
                          <ItemIcon iconKey={eq.iconKey} size={28} />
                        </button>
                      ))}
                    </div>
                    {inspectItem && <ItemTooltip item={inspectItem} playerLevel={save.level} compact />}
                  </>
                ) : (
                  <div className="flex h-44 items-center justify-center text-center text-xs text-stone-400">
                    Click <b>Inspect</b> on any Manifest player to view their equipped gear and stats.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'bestiary' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ZONES.filter((z) => z.boss).map((z) => {
                const discovered = save.discoveredBosses.includes(z.boss!.id);
                return (
                  <div key={z.id} className="rounded-lg border border-amber-800/50 bg-black/45 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-100">{z.boss!.name}</span>
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${discovered ? 'bg-emerald-900/50 text-emerald-300' : 'bg-stone-900 text-stone-400'}`}>
                        <ShieldAlert size={11} /> {discovered ? 'Defeated' : 'Undefeated'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-amber-300">{z.name} ({z.regionLabel})</div>
                    <div className="mt-1 text-[11px] text-stone-300">
                      HP {z.boss!.hp.toLocaleString()} • DMG {z.boss!.damage} • Rewards: {z.boss!.xp} XP, {z.boss!.gold}g
                    </div>
                    <div className="mt-1 text-[10.5px] italic text-stone-400">{z.lore}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
