import React from 'react';
import { BagItem, GearItem, StatBlock } from '../types/game';
import {
  ITEM_SETS,
  RARITY_META,
  getGearDps,
  getGearEffectiveStats,
  isChestItem,
  isGearItem,
  isGemItem
} from '../data/items';
import { GoldCoinIcon, ItemIcon } from './ItemIcons';

interface TooltipProps {
  item: BagItem;
  playerLevel: number;
  compareItem?: GearItem | null;
  equippedSetCounts?: Record<string, number>;
  compact?: boolean;
}

const STAT_LABELS: Record<keyof StatBlock, string> = {
  might: 'Might',
  agility: 'Agility',
  grit: 'Grit',
  spirit: 'Spirit',
  luck: 'Luck',
  fireRes: 'Fire Resistance',
  natureRes: 'Nature Resistance',
  frostRes: 'Frost Resistance',
  lightningRes: 'Lightning Resistance'
};

const ELEM_COLORS: Record<string, string> = {
  nature: '#4ade80',
  fire: '#fb923c',
  frost: '#67e8f9',
  lightning: '#fde047',
  qi: '#c084fc',
  physical: '#f3f4f6'
};

const SLOT_LABELS: Record<string, string> = {
  mainHand: 'Main Hand',
  offHand: 'Off-Hand',
  head: 'Head',
  shoulders: 'Shoulders',
  chest: 'Chest',
  hands: 'Hands',
  waist: 'Waist',
  legs: 'Legs',
  feet: 'Feet',
  amulet: 'Amulet',
  ring1: 'Ring',
  ring2: 'Ring'
};

export const ItemTooltip: React.FC<TooltipProps> = ({
  item,
  playerLevel,
  compareItem,
  equippedSetCounts = {},
  compact = false
}) => {
  const rarityMeta = RARITY_META[item.rarity];

  if (isChestItem(item)) {
    return (
      <div
        className={`wood-panel rounded-lg p-3 text-xs leading-relaxed ${compact ? 'w-64' : 'w-full max-w-[300px]'}`}
        style={{ borderColor: rarityMeta.color, boxShadow: `0 0 18px ${rarityMeta.color}33` }}
      >
        <div className="flex items-start gap-2.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border-2 bg-black/50" style={{ borderColor: rarityMeta.color }}>
            <ItemIcon iconKey={item.iconKey} size={38} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug" style={{ color: rarityMeta.color }}>
              {item.name}
            </div>
            <div className="text-[11px] text-amber-200/80">Item Level {item.itemLevel}</div>
          </div>
        </div>
        <div className="mt-2.5 border-t border-amber-700/40 pt-2 text-[11px] text-stone-200">
          {item.description}
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-amber-300/90">
          <span>Treasure Chest</span>
          <span className="inline-flex items-center gap-1"><GoldCoinIcon size={13} />{item.sellValue}</span>
        </div>
      </div>
    );
  }

  if (isGemItem(item)) {
    return (
      <div
        className={`wood-panel rounded-lg p-3 text-xs leading-relaxed ${compact ? 'w-64' : 'w-full max-w-[300px]'}`}
        style={{ borderColor: rarityMeta.color, boxShadow: `0 0 18px ${rarityMeta.color}33` }}
      >
        <div className="flex items-start gap-2.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border-2 bg-black/50" style={{ borderColor: rarityMeta.color }}>
            <ItemIcon iconKey={item.iconKey} size={38} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug" style={{ color: rarityMeta.color }}>
              {item.gem.name}
            </div>
            <div className="text-[11px] text-amber-200/80">Spirit Stone • Tier {item.gem.tier}</div>
          </div>
        </div>
        <div className="mt-2 border-t border-amber-700/40 pt-2 space-y-0.5 text-[11px]">
          {Object.entries(item.gem.stats).map(([k, v]) => (
            <div key={k} className="text-emerald-300">+{v} {STAT_LABELS[k as keyof StatBlock] || k}</div>
          ))}
          {item.gem.elemBonus && (
            <div style={{ color: ELEM_COLORS[item.gem.elemBonus.type] }}>
              +{item.gem.elemBonus.min}-{item.gem.elemBonus.max} {item.gem.elemBonus.type.toUpperCase()} Damage
            </div>
          )}
          {item.gem.critPct && <div className="text-yellow-300">+{Math.round(item.gem.critPct * 100)}% Crit Chance</div>}
          {item.gem.lifestealPct && <div className="text-fuchsia-300">+{Math.round(item.gem.lifestealPct * 100)}% Lifesteal</div>}
        </div>
        <div className="mt-2 text-[10px] text-stone-400">Socket into any gear with open sockets via Bag.</div>
      </div>
    );
  }

  if (!isGearItem(item)) return null;

  const dps = getGearDps(item);
  const compareDps = compareItem ? getGearDps(compareItem) : 0;
  const dpsDiff = compareItem && item.slot === 'mainHand' ? Number((dps - compareDps).toFixed(1)) : 0;
  const effectiveStats = getGearEffectiveStats(item);
  const enhMultDmg = 1 + item.enhanceLevel * 0.1;
  const dispMin = item.minDmg ? Math.round(item.minDmg * enhMultDmg) : undefined;
  const dispMax = item.maxDmg ? Math.round(item.maxDmg * enhMultDmg) : undefined;
  const setDef = item.setId ? ITEM_SETS[item.setId] : null;
  const setCount = item.setId ? equippedSetCounts[item.setId] || 0 : 0;
  const reqOk = playerLevel >= item.requiredLevel;

  return (
    <div
      className={`wood-panel rounded-lg p-3 text-[11.5px] leading-snug ${compact ? 'w-64' : 'w-full max-w-[300px]'}`}
      style={{
        borderColor: rarityMeta.color,
        boxShadow: `0 8px 28px rgba(0,0,0,0.8), 0 0 18px ${rarityMeta.color}40`
      }}
    >
      {/* Top framed icon + name */}
      <div className="flex items-start gap-2.5">
        <div
          className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded border-2 bg-gradient-to-br from-stone-800 to-black"
          style={{ borderColor: rarityMeta.color }}
        >
          <ItemIcon iconKey={item.iconKey} size={38} />
          {item.enhanceLevel > 0 && (
            <span className="absolute -right-1.5 -top-1.5 rounded bg-amber-500 px-1 text-[9px] font-black text-black">
              +{item.enhanceLevel}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-bold leading-tight text-shadow-ink" style={{ color: rarityMeta.color }}>
            {item.name}
            {item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : ''}
          </div>
          <div className="mt-0.5 text-[11px] text-amber-200/90">Item Level {item.itemLevel}</div>
        </div>
      </div>

      {/* Base Stats divider matching screenshot */}
      <div className="mt-2.5 flex items-center gap-1 border-t border-amber-700/40 pt-1.5 text-[11px] font-semibold text-amber-300">
        <span>◆</span>
        <span>Base Stats</span>
      </div>

      <div className="mt-1 flex justify-between text-stone-100">
        <span>{item.bindType || 'Bind on Equip'}</span>
        <span className="text-amber-100">{item.subType}</span>
      </div>
      <div className="flex justify-between text-stone-200">
        <span>{item.handed || SLOT_LABELS[item.slot] || item.slot}</span>
        {item.speed ? <span>Speed: {item.speed.toFixed(2)}</span> : <span className="text-stone-400">{rarityMeta.label}</span>}
      </div>

      {/* Weapon Damage & DPS */}
      {dispMin !== undefined && dispMax !== undefined && (
        <div className="mt-1.5 space-y-0.5">
          <div className="font-semibold text-white">
            {dispMin} - {dispMax} Damage
          </div>
          {item.elemType && item.elemMin !== undefined && item.elemMax !== undefined && (
            <div style={{ color: ELEM_COLORS[item.elemType] }}>
              +{item.elemMin}-{item.elemMax} {item.elemType.charAt(0).toUpperCase() + item.elemType.slice(1)} Damage
            </div>
          )}
          <div className="flex items-center gap-2 text-stone-100">
            <span>({dps.toFixed(1)} Damage per second)</span>
            {compareItem && dpsDiff !== 0 && (
              <span className={`font-bold ${dpsDiff > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {dpsDiff > 0 ? `▲ +${dpsDiff}` : `▼ ${dpsDiff}`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Armor */}
      {item.armor && (
        <div className="mt-1 font-semibold text-stone-100">
          {Math.round(item.armor * (1 + item.enhanceLevel * 0.08))} Armor
          {compareItem?.armor !== undefined && compareItem.armor !== item.armor && (
            <span className={`ml-1.5 text-[10.5px] ${item.armor > compareItem.armor ? 'text-emerald-400' : 'text-rose-400'}`}>
              ({item.armor > compareItem.armor ? '+' : ''}{Math.round(item.armor - compareItem.armor)})
            </span>
          )}
        </div>
      )}

      {/* Stats & resistances */}
      <div className="mt-1.5 space-y-0.5 text-stone-100">
        {(Object.entries(effectiveStats) as [keyof StatBlock, number][]).map(([k, v]) => {
          if (!v) return null;
          const isRes = k.endsWith('Res');
          return (
            <div key={k} className={isRes ? 'text-emerald-200' : 'text-stone-100'}>
              +{v} {STAT_LABELS[k] || k}
            </div>
          );
        })}
      </div>

      {/* Sockets */}
      {item.socketsMax > 0 && (
        <div className="mt-2 space-y-0.5 border-t border-amber-900/50 pt-1.5">
          {Array.from({ length: item.socketsMax }).map((_, i) => {
            const g = item.sockets[i];
            return (
              <div key={i} className="flex items-center gap-1.5 text-[10.5px]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-stone-500"
                  style={{ background: g ? g.color : 'rgba(0,0,0,0.6)' }}
                />
                <span className={g ? 'text-amber-100' : 'text-stone-500'}>
                  {g ? g.name : 'Empty Spirit Socket'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Durability & Req Level */}
      <div className="mt-2 text-stone-300">
        <div>Durability {item.durability} / {item.maxDurability}</div>
        <div className={reqOk ? 'text-stone-200' : 'font-semibold text-rose-400'}>
          Requires Level {item.requiredLevel}
        </div>
      </div>

      {/* Green proc text matching Screenshot 1 */}
      {item.proc && (
        <div className="mt-2 text-[11px] font-medium leading-snug text-lime-400">
          {item.proc.description}
        </div>
      )}

      {/* Set Bonus */}
      {setDef && (
        <div className="mt-2 border-t border-amber-900/40 pt-1.5 text-[10.5px]">
          <div className="font-bold text-amber-300">{setDef.name} ({setCount}/4)</div>
          <div className={setCount >= 2 ? 'text-emerald-400' : 'text-stone-500'}>(2) Set: {setDef.twoText}</div>
          <div className={setCount >= 4 ? 'text-emerald-400' : 'text-stone-500'}>(4) Set: {setDef.fourText}</div>
        </div>
      )}

      {/* Flavor quote */}
      {item.flavor && (
        <div className="mt-1.5 text-[10.5px] italic text-amber-200/75">{item.flavor}</div>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-amber-900/40 pt-1 text-[10.5px] text-amber-300/90">
        <span>Sell Price</span>
        <span className="inline-flex items-center gap-1"><GoldCoinIcon size={12} />{item.sellValue}</span>
      </div>
    </div>
  );
};
