import React, { useMemo, useState } from 'react';
import { Sparkles, X, Plus } from 'lucide-react';
import { CharacterSave, DerivedStats, EquipSlot, GearItem, StatBlock } from '../types/game';
import { CLASSES } from '../data/classes';
import { CULTIVATION_STAGES, getCultivationStage } from '../data/cultivation';
import { EQUIP_SLOTS, RARITY_META } from '../data/items';
import { ItemIcon, PortraitSvg, SkillIcon } from './ItemIcons';
import { ItemTooltip } from './ItemTooltip';

interface CharacterModalProps {
  save: CharacterSave;
  derived: DerivedStats;
  onAllocateStat: (stat: 'might' | 'agility' | 'grit' | 'spirit' | 'luck') => void;
  onRankUpSkill: (skillId: string) => void;
  onBreakthrough: () => void;
  onUnequip: (slot: EquipSlot) => void;
  onClose: () => void;
}

const LEFT_SLOTS: EquipSlot[] = ['head', 'amulet', 'shoulders', 'chest', 'hands', 'waist'];
const RIGHT_SLOTS: EquipSlot[] = ['legs', 'feet', 'ring1', 'ring2', 'mainHand', 'offHand'];

const STAT_META: { key: 'might' | 'agility' | 'grit' | 'spirit' | 'luck'; label: string; desc: string; color: string }[] = [
  { key: 'might', label: 'Might', desc: 'Weapon power & HP scaling', color: '#fb923c' },
  { key: 'agility', label: 'Agility', desc: 'Crit chance & ranged damage', color: '#4ade80' },
  { key: 'grit', label: 'Grit', desc: 'Max HP, armor & regen', color: '#f87171' },
  { key: 'spirit', label: 'Spirit', desc: 'Max Qi, Qi regen & Dao skills', color: '#38bdf8' },
  { key: 'luck', label: 'Luck', desc: 'Magic Find & crit multiplier', color: '#fbbf24' }
];

export const CharacterModal: React.FC<CharacterModalProps> = ({
  save,
  derived,
  onAllocateStat,
  onRankUpSkill,
  onBreakthrough,
  onUnequip,
  onClose
}) => {
  const [tab, setTab] = useState<'gear' | 'dao' | 'skills'>('gear');
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot | null>('mainHand');

  const cls = CLASSES[save.classId] || CLASSES.woodsman;
  const stage = getCultivationStage(save.realmIndex);
  const nextStage = CULTIVATION_STAGES[save.realmIndex + 1] || null;
  const qiProgress = Math.max(0, Math.min(100, Math.round((save.qi / Math.max(1, stage.qiRequired)) * 100)));
  const canBreakthrough = Boolean(nextStage && save.qi >= stage.qiRequired && save.level >= nextStage.minLevel);

  const equippedSetCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(save.equipped).forEach((it) => {
      if (it?.setId) counts[it.setId] = (counts[it.setId] || 0) + 1;
    });
    return counts;
  }, [save.equipped]);

  const selectedItem: GearItem | undefined = selectedSlot ? save.equipped[selectedSlot] : undefined;

  const renderSlot = (slot: EquipSlot) => {
    const item = save.equipped[slot];
    const meta = EQUIP_SLOTS.find((s) => s.slot === slot);
    const isSel = selectedSlot === slot;
    const rarityColor = item ? RARITY_META[item.rarity].color : '#57534e';
    return (
      <button
        key={slot}
        type="button"
        onClick={() => setSelectedSlot(slot)}
        className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-md border-2 bg-black/60 transition ${
          isSel ? 'ring-2 ring-amber-300' : 'hover:brightness-125'
        }`}
        style={{ borderColor: rarityColor }}
        title={item ? item.name : `${meta?.label || slot} (Empty)`}
      >
        {item ? (
          <>
            <ItemIcon iconKey={item.iconKey} size={36} />
            {item.enhanceLevel > 0 && (
              <span className="absolute right-0.5 top-0 rounded bg-amber-500 px-1 text-[8.5px] font-black text-black">
                +{item.enhanceLevel}
              </span>
            )}
          </>
        ) : (
          <span className="px-0.5 text-center text-[9px] font-bold leading-tight text-stone-500">
            {meta?.label || slot}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-xs">
      <div className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/60 bg-black/40 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-black text-amber-200 sm:text-lg">
              {save.charName} <span className="text-xs font-semibold text-emerald-300">Lv.{save.level} {cls.name}</span>
            </h2>
            <div className="flex gap-1">
              {(['gear', 'dao', 'skills'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`rounded px-2.5 py-1 text-xs font-bold capitalize ${
                    tab === t ? 'bg-amber-600 text-white' : 'bg-stone-900/70 text-stone-300 hover:bg-stone-800'
                  }`}
                >
                  {t === 'gear' ? 'Gear & Stats' : t === 'dao' ? 'Dao Realm' : `Skills${save.skillPoints > 0 ? ` (${save.skillPoints})` : ''}`}
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === 'gear' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_290px]">
              {/* Paper doll + stats */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-amber-800/50 bg-black/40 p-3">
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-1">
                    {LEFT_SLOTS.map(renderSlot)}
                  </div>

                  {/* Character Preview */}
                  <div className="flex flex-col items-center px-2">
                    <div
                      className="overflow-hidden rounded-xl border-2 border-amber-400 p-2 shadow-xl"
                      style={{ background: `radial-gradient(circle, ${stage.auraColor} 0%, #140f0a 75%)` }}
                    >
                      <PortraitSvg classId={save.classId} size={118} />
                    </div>
                    <div className="mt-2 text-sm font-black text-amber-300">⚔ Power {derived.combatPower.toLocaleString()}</div>
                    <div className="text-[11px] font-semibold text-emerald-300">{stage.label}</div>
                    <div className="mt-1 flex flex-wrap justify-center gap-2 text-[10.5px] text-stone-300">
                      <span>DPS {derived.dps}</span>
                      <span>HP {derived.maxHp}</span>
                      <span>Qi {derived.maxQi}</span>
                      <span>Armor {derived.armor}</span>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 text-[10.5px] text-stone-400">
                      <span>DR {Math.round(derived.damageReduction * 100)}%</span>
                      <span>Crit {Math.round(derived.critChance * 100)}%</span>
                      <span>MF +{derived.magicFind}%</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-1">
                    {RIGHT_SLOTS.map(renderSlot)}
                  </div>
                </div>

                {/* Stat allocation */}
                <div className="rounded-lg border border-amber-800/50 bg-black/40 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-200">Core Attributes</span>
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      {save.statPoints} Unspent Pts
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {STAT_META.map((s) => (
                      <div key={s.key} className="flex items-center justify-between rounded border border-stone-800 bg-stone-950/70 px-2.5 py-1.5">
                        <div>
                          <div className="text-xs font-bold" style={{ color: s.color }}>
                            {s.label}: <span className="text-white">{derived.totalStats[s.key as keyof StatBlock]}</span>
                          </div>
                          <div className="text-[10px] text-stone-400">{s.desc}</div>
                        </div>
                        <button
                          type="button"
                          disabled={save.statPoints <= 0}
                          onClick={() => onAllocateStat(s.key)}
                          className={`flex h-7 w-7 items-center justify-center rounded border text-xs font-black ${
                            save.statPoints > 0
                              ? 'border-amber-400 bg-amber-600 text-black hover:brightness-110'
                              : 'border-stone-700 bg-stone-900 text-stone-600 cursor-not-allowed'
                          }`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  {derived.activeSetBonuses.length > 0 && (
                    <div className="mt-2.5 space-y-1 border-t border-stone-800 pt-2 text-[11px]">
                      {derived.activeSetBonuses.map((sb) => (
                        <div key={sb.setId} className="text-emerald-300">
                          <span className="font-bold text-amber-300">{sb.name} ({sb.count}/4):</span> {sb.bonusText}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected item inspector */}
              <div className="space-y-2">
                {selectedItem ? (
                  <>
                    <ItemTooltip
                      item={selectedItem}
                      playerLevel={save.level}
                      equippedSetCounts={equippedSetCounts}
                    />
                    <button
                      type="button"
                      onClick={() => onUnequip(selectedItem.slot)}
                      className="w-full rounded-md border border-stone-600 bg-stone-900 py-2 text-xs font-bold text-stone-200 hover:border-amber-400"
                    >
                      Unequip to Bag
                    </button>
                  </>
                ) : (
                  <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-stone-700 bg-black/30 p-4 text-center text-xs text-stone-400">
                    Select an equipped slot to inspect stats, sockets, and procs.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'dao' && (
            <div className="space-y-4">
              <div
                className="rounded-xl border-2 border-amber-500/70 p-4 text-center"
                style={{ background: `radial-gradient(circle at top, ${stage.auraColor}, rgba(15,11,8,0.95) 75%)` }}
              >
                <div className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-emerald-300 border border-emerald-500/40">
                  <Sparkles size={13} /> {cls.daoPath}
                </div>
                <h3 className="mt-2 text-xl font-black text-amber-200">{stage.label}</h3>
                <div className="text-xs text-stone-200">
                  Realm Stat Multiplier: <span className="font-bold text-amber-300">×{stage.statMult.toFixed(2)}</span> • {stage.bonusLabel}
                </div>

                <div className="mx-auto mt-4 max-w-md">
                  <div className="mb-1 flex justify-between text-[11px] font-bold">
                    <span className="text-sky-300">Cultivation Qi</span>
                    <span className="text-amber-100">{Math.round(save.qi).toLocaleString()} / {stage.qiRequired.toLocaleString()} ({qiProgress}%)</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full border border-sky-500/60 bg-black/75">
                    <div className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all" style={{ width: `${qiProgress}%` }} />
                  </div>
                </div>

                {nextStage ? (
                  <div className="mt-4 space-y-2">
                    <div className="text-xs text-stone-300">
                      Next Realm: <span className="font-bold text-amber-200">{nextStage.label}</span> (Requires Lv.{nextStage.minLevel} &amp; {stage.qiRequired.toLocaleString()} Qi)
                    </div>
                    <button
                      type="button"
                      disabled={!canBreakthrough}
                      onClick={onBreakthrough}
                      className={`rounded-lg px-6 py-2.5 text-sm font-black shadow-lg transition ${
                        canBreakthrough
                          ? 'border border-amber-200 bg-gradient-to-r from-emerald-500 via-sky-500 to-amber-500 text-stone-950 hover:brightness-110'
                          : 'border border-stone-700 bg-stone-900 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {canBreakthrough ? '✦ Attempt Realm Breakthrough!' : 'Gather More Qi / Levels'}
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 text-sm font-black text-amber-300">
                    Peak Immortal Frontier Dao Reached!
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {CULTIVATION_STAGES.map((st) => {
                  const unlocked = st.index <= save.realmIndex;
                  const current = st.index === save.realmIndex;
                  return (
                    <div
                      key={st.index}
                      className={`rounded-md border px-2.5 py-2 text-xs ${
                        current
                          ? 'border-amber-300 bg-amber-950/50'
                          : unlocked
                            ? 'border-emerald-700/60 bg-emerald-950/25'
                            : 'border-stone-800 bg-black/40 opacity-60'
                      }`}
                    >
                      <div className="font-bold text-amber-100">{st.label}</div>
                      <div className="text-[10px] text-stone-300">Lv.{st.minLevel}+ • ×{st.statMult} stats</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-200">{cls.name} Technique Ranks</span>
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 font-bold text-sky-300">
                  {save.skillPoints} Skill Pts
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {cls.skills.map((sk, i) => {
                  const rank = save.skillRanks[sk.id] || 1;
                  return (
                    <div key={sk.id} className="flex items-center gap-3 rounded-lg border border-amber-800/50 bg-black/45 p-2.5">
                      <div className="shrink-0 overflow-hidden rounded border border-amber-500/60">
                        <SkillIcon iconKey={sk.iconKey} color={sk.color} size={42} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-amber-100">[{i + 1}] {sk.name}</span>
                          <span className="text-[10.5px] font-bold text-emerald-300">Rank {rank}</span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-stone-300">{sk.description}</p>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-stone-400">
                          <span>Qi {sk.qiCost} • CD {sk.cooldown}s • ×{Math.round(sk.damageMult * (1 + (rank - 1) * 0.16) * 100)}%</span>
                          <button
                            type="button"
                            disabled={save.skillPoints <= 0}
                            onClick={() => onRankUpSkill(sk.id)}
                            className={`rounded px-2 py-0.5 font-bold ${
                              save.skillPoints > 0
                                ? 'bg-amber-500 text-black hover:brightness-110'
                                : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            + Rank
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
