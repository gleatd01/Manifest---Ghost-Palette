import React, { useMemo, useState } from 'react';
import { PackageOpen, Hammer, Coins, ShieldCheck, X, Gem } from 'lucide-react';
import { BagItem, CharacterSave, GearItem } from '../types/game';
import { RARITY_META, isChestItem, isGearItem, isGemItem } from '../data/items';
import { GoldCoinIcon, ItemIcon } from './ItemIcons';
import { ItemTooltip } from './ItemTooltip';

interface BagModalProps {
  save: CharacterSave;
  onEquip: (itemId: string) => void;
  onOpenChest: (itemId: string) => void;
  onSocketGem: (gemBagId: string, targetGearId: string) => void;
  onSell: (itemId: string) => void;
  onSalvage: (itemId: string) => void;
  onClose: () => void;
}

const MAX_SLOTS = 36;

export const BagModal: React.FC<BagModalProps> = ({
  save,
  onEquip,
  onOpenChest,
  onSocketGem,
  onSell,
  onSalvage,
  onClose
}) => {
  const [filter, setFilter] = useState<'all' | 'gear' | 'chest' | 'gem'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(save.bag[0]?.id || null);
  const [socketPicking, setSocketPicking] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return save.bag;
    return save.bag.filter((it) => it.category === filter);
  }, [save.bag, filter]);

  const selected: BagItem | null = useMemo(
    () => save.bag.find((b) => b.id === selectedId) || filtered[0] || null,
    [save.bag, selectedId, filtered]
  );

  const equippedSetCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(save.equipped).forEach((it) => {
      if (it?.setId) counts[it.setId] = (counts[it.setId] || 0) + 1;
    });
    return counts;
  }, [save.equipped]);

  const compareItem: GearItem | null = selected && isGearItem(selected) ? save.equipped[selected.slot] || null : null;

  const socketableTargets = useMemo(() => {
    const eq = Object.values(save.equipped).filter((g): g is GearItem => Boolean(g && g.sockets.length < g.socketsMax));
    const bg = save.bag.filter((b): b is GearItem => isGearItem(b) && b.sockets.length < b.socketsMax);
    return [...eq, ...bg];
  }, [save.equipped, save.bag]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-xs">
      <div className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/60 bg-black/40 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-black text-amber-200 sm:text-lg">
              Pack ({save.bag.length}/{MAX_SLOTS})
            </h2>
            <div className="flex gap-1">
              {(['all', 'gear', 'chest', 'gem'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded px-2 py-0.5 text-[11px] font-bold capitalize ${
                    filter === f ? 'bg-amber-600 text-white' : 'bg-stone-900/70 text-stone-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-200">
              <GoldCoinIcon size={14} /> {save.gold.toLocaleString()}
            </span>
            <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-white/10 hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:p-4 lg:grid-cols-[1fr_300px]">
          {/* 36-Slot Inventory Grid */}
          <div className="space-y-3">
            <div className="grid grid-cols-6 gap-1.5 rounded-lg border border-amber-800/50 bg-black/45 p-2.5 sm:grid-cols-6">
              {Array.from({ length: MAX_SLOTS }).map((_, idx) => {
                const it = filtered[idx];
                const isSel = Boolean(it && selected && it.id === selected.id);
                if (!it) {
                  return (
                    <div key={idx} className="aspect-square rounded border border-stone-800/80 bg-stone-950/60" />
                  );
                }
                const col = RARITY_META[it.rarity].color;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(it.id);
                      setSocketPicking(false);
                    }}
                    className={`relative flex aspect-square items-center justify-center rounded border-2 bg-gradient-to-br from-stone-900 to-black transition ${
                      isSel ? 'ring-2 ring-amber-300 scale-105' : 'hover:brightness-125'
                    }`}
                    style={{ borderColor: col }}
                    title={isGemItem(it) ? it.gem.name : it.name}
                  >
                    <ItemIcon iconKey={it.iconKey} size={34} />
                    {isGearItem(it) && it.enhanceLevel > 0 && (
                      <span className="absolute right-0.5 top-0 rounded bg-amber-500 px-1 text-[8px] font-black text-black">
                        +{it.enhanceLevel}
                      </span>
                    )}
                    {isChestItem(it) && (
                      <span className="absolute bottom-0.5 left-0.5 rounded bg-amber-500/90 px-1 text-[7.5px] font-black text-black">
                        OPEN
                      </span>
                    )}
                    {it.isNew && (
                      <span className="absolute left-0.5 top-0.5 h-2 w-2 rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Materials summary strip */}
            <div className="rounded-lg border border-amber-900/50 bg-black/35 px-3 py-2">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">Harvested Materials</div>
              <div className="flex flex-wrap gap-3 text-[11px] text-stone-200">
                <span>Timber: <b className="text-amber-200">{save.materials.timber}</b></span>
                <span>Iron Ore: <b className="text-sky-200">{save.materials.ironOre}</b></span>
                <span>Ginseng: <b className="text-emerald-300">{save.materials.ginseng}</b></span>
                <span>Spirit Herb: <b className="text-lime-300">{save.materials.spiritHerb}</b></span>
                <span>Pelt: <b className="text-orange-200">{save.materials.pelt}</b></span>
                <span>Star Shard: <b className="text-purple-300">{save.materials.starShard}</b></span>
              </div>
            </div>
          </div>

          {/* Right Panel: Tooltip + Actions */}
          <div className="space-y-2.5">
            {selected ? (
              <>
                <ItemTooltip
                  item={selected}
                  playerLevel={save.level}
                  compareItem={compareItem}
                  equippedSetCounts={equippedSetCounts}
                />

                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {isGearItem(selected) && (
                    <button
                      type="button"
                      onClick={() => onEquip(selected.id)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-emerald-400 bg-emerald-700 py-2 font-black text-white hover:bg-emerald-600"
                    >
                      <ShieldCheck size={14} /> Equip {save.level < selected.requiredLevel ? `(Needs Lv.${selected.requiredLevel})` : ''}
                    </button>
                  )}

                  {isChestItem(selected) && (
                    <button
                      type="button"
                      onClick={() => onOpenChest(selected.id)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 font-black text-stone-950 hover:brightness-110"
                    >
                      <PackageOpen size={15} /> Open Supply Chest!
                    </button>
                  )}

                  {isGemItem(selected) && (
                    <button
                      type="button"
                      onClick={() => setSocketPicking((v) => !v)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-sky-400 bg-sky-700 py-2 font-black text-white hover:bg-sky-600"
                    >
                      <Gem size={14} /> Socket into Gear
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSell(selected.id)}
                    className="flex items-center justify-center gap-1 rounded-md border border-amber-600/70 bg-amber-950/60 py-1.5 font-bold text-amber-200 hover:bg-amber-900/70"
                  >
                    <Coins size={13} /> Sell ({selected.sellValue}g)
                  </button>

                  {isGearItem(selected) && (
                    <button
                      type="button"
                      onClick={() => onSalvage(selected.id)}
                      className="flex items-center justify-center gap-1 rounded-md border border-purple-500/60 bg-purple-950/50 py-1.5 font-bold text-purple-200 hover:bg-purple-900/60"
                    >
                      <Hammer size={13} /> Salvage (+EP)
                    </button>
                  )}
                </div>

                {socketPicking && isGemItem(selected) && (
                  <div className="rounded-lg border border-sky-600/60 bg-black/60 p-2 space-y-1 text-[11px]">
                    <div className="font-bold text-sky-300">Pick Gear with Open Socket:</div>
                    {socketableTargets.length === 0 ? (
                      <div className="text-stone-400">No items with empty sockets right now.</div>
                    ) : (
                      socketableTargets.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            onSocketGem(selected.id, g.id);
                            setSocketPicking(false);
                          }}
                          className="flex w-full items-center justify-between rounded border border-stone-700 bg-stone-950 px-2 py-1 text-left hover:border-sky-400"
                        >
                          <span style={{ color: RARITY_META[g.rarity].color }} className="truncate font-bold">{g.name}</span>
                          <span className="shrink-0 pl-2 text-[10px] text-stone-400">{g.sockets.length}/{g.socketsMax}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {compareItem && (
                  <div className="border-t border-stone-800 pt-2">
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">Currently Equipped</div>
                    <ItemTooltip item={compareItem} playerLevel={save.level} compact />
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-stone-700 bg-black/30 p-4 text-center text-xs text-stone-400">
                Your pack is empty in this filter. Hunt beasts, smash crates, or visit the Shop!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
