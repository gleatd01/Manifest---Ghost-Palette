import { forwardRef } from 'react';
import { Cultivator } from '../types/game';
import { ELEMENTS, SECT_RANKS, getRealmByIndex } from '../data/realms';
import { PHYSIQUE_MAP, RARITY_STYLES } from '../data/physiques';
import { CultivatorPortrait } from './CultivatorPortrait';

interface CultivatorNodeProps {
  cultivator: Cultivator;
  onSelect: (cultivator: Cultivator) => void;
  compact?: boolean;
  displayPower?: number;
}

export const CultivatorNode = forwardRef<HTMLButtonElement, CultivatorNodeProps>(
  function CultivatorNode({ cultivator, onSelect, compact = false, displayPower }, ref) {
    const realm = getRealmByIndex(cultivator.realmIndex);
    const sect = SECT_RANKS[cultivator.sectRank] || SECT_RANKS.outer;
    const isSelf = cultivator.isSelf;
    const shownPower = displayPower !== undefined ? displayPower : cultivator.cultivationPower;

    const topRarity = cultivator.physiqueIds.reduce<'common' | 'rare' | 'epic' | 'immortal'>(
      (best, pid) => {
        const rarity = PHYSIQUE_MAP[pid]?.rarity || 'common';
        const rank = { common: 0, rare: 1, epic: 2, immortal: 3 };
        return rank[rarity] > rank[best] ? rarity : best;
      },
      'common'
    );

    const cardBorder = isSelf
      ? 'border-jade-500 ring-2 ring-jade-500/25 animate-qi-pulse'
      : topRarity === 'immortal'
        ? 'border-imperial-400 rare-glow-gold'
        : topRarity === 'epic'
          ? 'border-mythic-500/80 rare-glow-purple'
          : 'border-ink-700/25 hover:border-jade-500/60';

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => onSelect(cultivator)}
        className={`group relative flex flex-col items-stretch rounded-2xl bg-parchment-50/95 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] border-2 shadow-node ${cardBorder} ${
          compact ? 'w-[186px] p-1.5' : 'w-[228px] p-2'
        }`}
      >
        {/* Header: Cultivation Power */}
        <div className="mb-1.5 flex items-center justify-between gap-1 rounded-lg bg-parchment-200/90 px-2 py-0.5 border border-ink-700/10">
          <span className="text-[10px] font-bold tracking-wide text-ink-700 truncate">
            Power: <span className="text-cinnabar-600">{shownPower.toLocaleString()}</span>
          </span>
          {isSelf && (
            <span className="rounded bg-jade-500 px-1 py-px text-[8px] font-bold uppercase tracking-wider text-parchment-50">
              Now
            </span>
          )}
        </div>

        {/* Main body: Left vertical realm tag + Center portrait + Right pill badges */}
        <div className="flex items-center gap-1.5">
          {/* Left Vertical Realm Tag */}
          <div
            className="vertical-realm-tag flex items-center justify-center rounded-md px-0.5 py-1 text-[8.5px] font-bold leading-none text-parchment-50 shrink-0 min-h-[60px] max-h-[82px]"
            style={{ backgroundColor: realm.robeAccentHex }}
            title={realm.name}
          >
            {realm.shortTag}
          </div>

          {/* Center Circular Portrait */}
          <div className="relative flex flex-col items-center shrink-0">
            <CultivatorPortrait
              avatar={cultivator.avatar}
              realmIndex={cultivator.realmIndex}
              physiqueIds={cultivator.physiqueIds}
              size={compact ? 54 : 62}
              isDeceased={cultivator.isDeceased}
              uid={cultivator.id}
            />
          </div>

          {/* Right-Side Pill Badges */}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {/* Elemental Spirit Roots */}
            <div className="flex flex-wrap gap-0.5">
              {cultivator.roots.slice(0, 3).map((root) => {
                const el = ELEMENTS[root];
                return (
                  <span
                    key={root}
                    className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-px text-[8.5px] font-bold leading-tight ${el.bgClass} ${el.textClass} ${el.borderClass}`}
                  >
                    <span>{el.cn}</span>
                    {!compact && <span>{el.label}</span>}
                  </span>
                );
              })}
            </div>

            {/* Sect Status Pill (Dark Charcoal) */}
            <span className="inline-flex w-fit max-w-full truncate rounded-full bg-ink-900 px-1.5 py-px text-[8.5px] font-semibold tracking-wide text-parchment-100">
              {sect.name}
            </span>

            {/* Rare Physiques / Bloodline Traits */}
            <div className="flex flex-col gap-0.5">
              {cultivator.physiqueIds.slice(0, compact ? 1 : 2).map((pid) => {
                const trait = PHYSIQUE_MAP[pid];
                if (!trait) return null;
                const style = RARITY_STYLES[trait.rarity];
                return (
                  <span
                    key={pid}
                    className={`inline-flex w-fit max-w-full truncate rounded-full border px-1.5 py-px text-[8px] font-bold ${style.pillClass}`}
                    title={trait.name}
                  >
                    {trait.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Nameplate */}
        <div className="mt-1.5 flex items-center justify-between border-t border-ink-700/15 pt-1 px-1">
          <span className="font-serif text-[12px] font-bold text-ink-900 truncate">
            {cultivator.name}
          </span>
          <span className="text-[9px] font-semibold text-ink-500">
            Gen {cultivator.generation}
          </span>
        </div>
      </button>
    );
  }
);
