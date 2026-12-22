import React, { useState } from 'react';
import { Flame, Hammer, ShoppingBag, Wrench, X } from 'lucide-react';
import { CharacterSave, EquipSlot, GearItem, MaterialCounts, Rarity } from '../types/game';
import { RARITY_META } from '../data/items';
import { EnhancementSparkIcon, GoldCoinIcon, ItemIcon, SpiritJadeIcon } from './ItemIcons';

interface ShopModalProps {
  save: CharacterSave;
  onBuyChest: (rarity: Rarity, goldCost: number, jadeCost: number) => void;
  onBuyGear: (slot: EquipSlot | undefined, rarity: Rarity, goldCost: number) => void;
  onBuyGem: (jadeCost: number) => void;
  onRepairAll: () => void;
  onCraft: (kind: keyof CharacterSave['consumables'], cost: Partial<MaterialCounts>, goldCost: number) => void;
  onEnhance: (slot: EquipSlot) => void;
  onReforge: (slot: EquipSlot) => void;
  onClose: () => void;
}

const RECIPES: {
  id: keyof CharacterSave['consumables'];
  name: string;
  emoji: string;
  desc: string;
  mats: Partial<MaterialCounts>;
  gold: number;
}[] = [
  { id: 'jerky', name: 'Smoked Venison Jerky (×2)', emoji: '🥩', desc: 'Restores 45% HP instantly (Key 7).', mats: { pelt: 1, timber: 1 }, gold: 25 },
  { id: 'spiritDew', name: 'Pine Spirit Dew (×2)', emoji: '💧', desc: 'Restores 55% Qi instantly (Key 8).', mats: { spiritHerb: 1, timber: 1 }, gold: 25 },
  { id: 'salve', name: 'Wildflower Salve (×2)', emoji: '🌿', desc: 'Restores 35% HP & Qi + 10s armor ward (Key 9).', mats: { spiritHerb: 1, ginseng: 1 }, gold: 40 },
  { id: 'steakBuff', name: 'Cast-Iron Ribeye Steak', emoji: '🍖', desc: '+20% Armor ward for 60s.', mats: { pelt: 2, timber: 2 }, gold: 65 },
  { id: 'ginsengTea', name: 'Mountain Ginseng Tea', emoji: '🍵', desc: '+15% Crit & +35% Qi regen for 60s.', mats: { ginseng: 2, spiritHerb: 1 }, gold: 75 }
];

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyChest,
  onBuyGear,
  onBuyGem,
  onRepairAll,
  onCraft,
  onEnhance,
  onReforge,
  onClose
}) => {
  const [tab, setTab] = useState<'outfitter' | 'cook' | 'forge'>('outfitter');
  const equippedList = Object.entries(save.equipped).filter((pair): pair is [EquipSlot, GearItem] => Boolean(pair[1]));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-xs">
      <div className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/60 bg-black/40 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-black text-amber-200 sm:text-lg">Frontier Outpost</h2>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setTab('outfitter')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'outfitter' ? 'bg-amber-600 text-white' : 'bg-stone-900/70 text-stone-300'}`}
              >
                <ShoppingBag size={12} /> Outfitter
              </button>
              <button
                type="button"
                onClick={() => setTab('cook')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'cook' ? 'bg-emerald-700 text-white' : 'bg-stone-900/70 text-stone-300'}`}
              >
                <Flame size={12} /> Campfire Alchemy
              </button>
              <button
                type="button"
                onClick={() => setTab('forge')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${tab === 'forge' ? 'bg-purple-700 text-white' : 'bg-stone-900/70 text-stone-300'}`}
              >
                <Hammer size={12} /> Dao Forge
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-amber-200"><GoldCoinIcon size={13} />{save.gold.toLocaleString()}</span>
            <span className="inline-flex items-center gap-1 text-sky-200"><SpiritJadeIcon size={13} />{save.jade.toLocaleString()}</span>
            <span className="inline-flex items-center gap-1 text-purple-200"><EnhancementSparkIcon size={13} />{save.enhancementPoints} EP</span>
            <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-white/10 hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === 'outfitter' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-amber-800/50 bg-black/40 p-3 text-xs">
                <div>
                  <div className="font-bold text-amber-200">Homestead Anvil Repair</div>
                  <div className="text-[11px] text-stone-400">Restore durability across every equipped item to 100%.</div>
                </div>
                <button
                  type="button"
                  onClick={onRepairAll}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber-400 bg-amber-600 px-3 py-1.5 font-black text-black hover:brightness-110"
                >
                  <Wrench size={13} /> Repair All (40g)
                </button>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-amber-300">Supply Chests &amp; Spirit Stones</h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg border border-sky-500/60 bg-black/45 p-3 text-center space-y-2">
                    <div className="flex justify-center"><ItemIcon iconKey="chest_box" size={44} /></div>
                    <div className="text-xs font-black text-sky-300">Rare Supply Chest</div>
                    <button
                      type="button"
                      onClick={() => onBuyChest('rare', 260, 0)}
                      className="w-full rounded bg-amber-600 py-1.5 text-xs font-black text-black hover:brightness-110"
                    >
                      260 Gold
                    </button>
                  </div>
                  <div className="rounded-lg border border-purple-500/70 bg-black/45 p-3 text-center space-y-2">
                    <div className="flex justify-center"><ItemIcon iconKey="chest_box" size={44} /></div>
                    <div className="text-xs font-black text-purple-300">Epic Supply Chest</div>
                    <button
                      type="button"
                      onClick={() => onBuyChest('epic', 0, 55)}
                      className="w-full rounded bg-sky-500 py-1.5 text-xs font-black text-black hover:brightness-110"
                    >
                      55 Spirit Jade
                    </button>
                  </div>
                  <div className="rounded-lg border border-amber-400/80 bg-black/45 p-3 text-center space-y-2">
                    <div className="flex justify-center"><ItemIcon iconKey="chest_box" size={44} /></div>
                    <div className="text-xs font-black text-amber-300">Legendary Relic Chest</div>
                    <button
                      type="button"
                      onClick={() => onBuyChest('legendary', 0, 140)}
                      className="w-full rounded bg-amber-400 py-1.5 text-xs font-black text-black hover:brightness-110"
                    >
                      140 Spirit Jade
                    </button>
                  </div>
                  <div className="rounded-lg border border-emerald-500/60 bg-black/45 p-3 text-center space-y-2">
                    <div className="flex justify-center"><ItemIcon iconKey="gem_jade" size={44} /></div>
                    <div className="text-xs font-black text-emerald-300">Random Spirit Stone</div>
                    <button
                      type="button"
                      onClick={() => onBuyGem(40)}
                      className="w-full rounded bg-emerald-500 py-1.5 text-xs font-black text-black hover:brightness-110"
                    >
                      40 Spirit Jade
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-amber-300">Level-Matched Outfitter Gear (Lv.{save.level})</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {([
                    { label: 'Class Weapon Roll', slot: 'mainHand' as EquipSlot, rarity: 'rare' as Rarity, cost: 340, icon: 'axe' },
                    { label: 'Sturdy Field Armor', slot: 'chest' as EquipSlot, rarity: 'uncommon' as Rarity, cost: 200, icon: 'chest' },
                    { label: 'Mystery Trail Relic', slot: undefined, rarity: 'rare' as Rarity, cost: 290, icon: 'amulet' }
                  ]).map((o) => (
                    <div key={o.label} className="flex items-center gap-2.5 rounded-lg border border-stone-700 bg-black/45 p-2.5">
                      <ItemIcon iconKey={o.icon} size={38} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold" style={{ color: RARITY_META[o.rarity].color }}>{o.label}</div>
                        <button
                          type="button"
                          onClick={() => onBuyGear(o.slot, o.rarity, o.cost)}
                          className="mt-1 rounded bg-amber-600 px-3 py-1 text-[11px] font-black text-black hover:brightness-110"
                        >
                          Buy {o.cost}g
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'cook' && (
            <div className="space-y-3">
              <div className="rounded-md border border-emerald-800/60 bg-black/40 p-2.5 text-[11px] text-stone-200 flex flex-wrap gap-3">
                <span>Timber: <b className="text-amber-200">{save.materials.timber}</b></span>
                <span>Iron Ore: <b className="text-sky-200">{save.materials.ironOre}</b></span>
                <span>Ginseng: <b className="text-emerald-300">{save.materials.ginseng}</b></span>
                <span>Spirit Herb: <b className="text-lime-300">{save.materials.spiritHerb}</b></span>
                <span>Pelt: <b className="text-orange-200">{save.materials.pelt}</b></span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {RECIPES.map((r) => {
                  const hasMats = Object.entries(r.mats).every(([k, req]) => (save.materials[k as keyof MaterialCounts] || 0) >= (req || 0));
                  const canCraft = hasMats && save.gold >= r.gold;
                  return (
                    <div key={r.id} className="flex items-start gap-3 rounded-lg border border-amber-800/50 bg-black/45 p-3">
                      <span className="text-2xl">{r.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-black text-amber-100">{r.name}</div>
                        <div className="text-[11px] text-stone-400">{r.desc}</div>
                        <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-stone-300">
                          {Object.entries(r.mats).map(([k, req]) => (
                            <span key={k} className={(save.materials[k as keyof MaterialCounts] || 0) >= (req || 0) ? 'text-emerald-300' : 'text-rose-400'}>
                              {k}: {req}
                            </span>
                          ))}
                          <span className={save.gold >= r.gold ? 'text-amber-300' : 'text-rose-400'}>{r.gold}g</span>
                        </div>
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() => onCraft(r.id, r.mats, r.gold)}
                          className={`mt-2 rounded px-3 py-1 text-xs font-black ${
                            canCraft ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          Craft over Fire
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'forge' && (
            <div className="space-y-3">
              <div className="rounded-md border border-purple-700/50 bg-purple-950/25 p-2.5 text-xs text-purple-100">
                Win Player Duels (<b className="text-amber-300">+100 EP</b>) or salvage spare gear to temper equipped relics up to <b>+15</b>!
                Each level adds +10% weapon damage / +8% stats.
              </div>
              {equippedList.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-400">Equip some gear first to temper it here.</div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {equippedList.map(([slot, item]) => {
                    const epCost = 20 + item.enhanceLevel * 18;
                    const goldCost = 100 + item.enhanceLevel * 85;
                    const maxed = item.enhanceLevel >= 15;
                    const canEnh = !maxed && save.enhancementPoints >= epCost && save.gold >= goldCost;
                    return (
                      <div key={slot} className="flex items-center gap-3 rounded-lg border-2 bg-black/50 p-2.5" style={{ borderColor: RARITY_META[item.rarity].color }}>
                        <ItemIcon iconKey={item.iconKey} size={40} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-black" style={{ color: RARITY_META[item.rarity].color }}>
                            {item.name} {item.enhanceLevel > 0 ? `+${item.enhanceLevel}` : ''}
                          </div>
                          <div className="text-[10.5px] text-stone-400">
                            {maxed ? 'Maximum Tempering!' : `Next: ${epCost} EP + ${goldCost}g`}
                          </div>
                          <div className="mt-1.5 flex gap-1.5">
                            <button
                              type="button"
                              disabled={!canEnh}
                              onClick={() => onEnhance(slot)}
                              className={`rounded px-2.5 py-1 text-[10.5px] font-black ${
                                canEnh ? 'bg-purple-500 text-white hover:bg-purple-400' : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                              }`}
                            >
                              {maxed ? 'MAX' : `Enhance +${item.enhanceLevel + 1}`}
                            </button>
                            <button
                              type="button"
                              disabled={save.gold < 180}
                              onClick={() => onReforge(slot)}
                              className={`rounded px-2.5 py-1 text-[10.5px] font-bold ${
                                save.gold >= 180 ? 'border border-amber-500/70 bg-amber-950/60 text-amber-200 hover:bg-amber-900' : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                              }`}
                            >
                              Reforge (180g)
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
