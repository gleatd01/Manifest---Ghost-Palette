import { Coins, Gem, Leaf, Lock, Shield, Sparkles } from 'lucide-react';
import { DerivedCultivationStats, GameState } from '../types/game';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { METHOD_RARITY_STYLES } from '../data/methods';
import {
  SPIRIT_ARTIFACTS,
  SPIRIT_BEASTS,
  evaluateArtifactStats,
  evaluateBeastStats,
  getArtifactRefineCost,
  getBeastFeedCost
} from '../data/xianxia';

interface ArtifactsBeastsPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onForgeOrEquipArtifact: (artifactId: string) => void;
  onRefineArtifact: (artifactId: string) => void;
  onTameOrBondBeast: (beastId: string) => void;
  onFeedBeast: (beastId: string) => void;
}

function ArtifactIcon({ id }: { id: string }) {
  if (id === 'bamboo_sword' || id === 'void_halberd') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#e8f3ee" stroke="#1f7a5c" strokeWidth="1.4" />
        <path d="M12 28 L27 11 L29 13 L14 30 Z" fill={id === 'void_halberd' ? '#6366f1' : '#1f7a5c'} />
        <path d="M11 24 L17 30" stroke="#b8862d" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'spirit_pagoda' || id === 'soul_bell') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#f7f0df" stroke="#b8862d" strokeWidth="1.4" />
        <path
          d={
            id === 'spirit_pagoda'
              ? 'M12 29 H28 L25 22 H15 Z M14 22 H26 L23 15 H17 Z M17 15 H23 L20 9 Z'
              : 'M13 27 H27 L25 17 Q20 11 15 17 Z'
          }
          fill="#b8862d"
        />
      </svg>
    );
  }
  if (id === 'crimson_gourd' || id === 'mountain_cauldron') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#f8eae7" stroke="#b53a2d" strokeWidth="1.4" />
        {id === 'crimson_gourd' ? (
          <>
            <circle cx="20" cy="24" r="7" fill="#b53a2d" />
            <circle cx="20" cy="14" r="4.5" fill="#c2410c" />
          </>
        ) : (
          <path d="M12 18 H28 L26 27 H14 Z M15 27 L14 31 M25 27 L26 31 M11 18 Q20 12 29 18" fill="#7c2d23" stroke="#d6a442" strokeWidth="1.2" />
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#f0ecf8" stroke="#7c3aed" strokeWidth="1.4" />
      {id === 'chaos_lotus' ? (
        <path d="M20 10 Q26 16 20 27 Q14 16 20 10 Z M12 22 Q18 20 20 28 Q14 27 12 22 Z M28 22 Q22 20 20 28 Q26 27 28 22 Z" fill="#1f7a5c" />
      ) : (
        <rect x="13" y="10" width="14" height="20" rx="2" fill="#0f766e" stroke="#d6a442" strokeWidth="1.4" />
      )}
    </svg>
  );
}

function BeastMedallion({ id, strokeHex }: { id: string; strokeHex: string }) {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#f4f1ea" stroke={strokeHex} strokeWidth="2" />
      <circle cx="20" cy="20" r="14" fill="none" stroke="#d6a442" strokeWidth="0.9" strokeDasharray="3 2" />
      {id === 'azure_crane' && (
        <path d="M11 23 Q17 15 24 18 L29 14 L25 20 Q21 26 11 23 Z" fill={strokeHex} />
      )}
      {id === 'vermilion_fox' && (
        <path d="M13 24 L15 13 L20 18 L25 13 L27 24 Q20 29 13 24 Z" fill={strokeHex} />
      )}
      {id === 'black_tortoise' && (
        <path d="M11 24 Q20 12 29 24 Z M14 24 L13 28 M26 24 L27 28" fill={strokeHex} stroke={strokeHex} strokeWidth="1.6" />
      )}
      {id === 'jade_qilin' && (
        <path d="M14 26 L16 14 L21 16 L24 11 L26 20 L25 26 Z" fill={strokeHex} />
      )}
      {id === 'golden_dragon' && (
        <path d="M12 25 Q16 12 24 16 Q29 18 27 25 Q22 21 19 25 Q15 28 12 25 Z" fill={strokeHex} />
      )}
    </svg>
  );
}

export function ArtifactsBeastsPanel({
  state,
  stats,
  onForgeOrEquipArtifact,
  onRefineArtifact,
  onTameOrBondBeast,
  onFeedBeast
}: ArtifactsBeastsPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Shared material bar */}
      <div className="grid grid-cols-3 gap-1.5 text-[9.5px] font-bold">
        <div className="flex items-center justify-center gap-1 rounded-xl border border-imperial-500/35 bg-imperial-100/60 py-1.5 text-ink-900">
          <Coins className="h-3 w-3 text-imperial-600" />
          <span>{Math.floor(state.spiritStones).toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-center gap-1 rounded-xl border border-purple-400/50 bg-purple-100/60 py-1.5 text-purple-900">
          <Gem className="h-3 w-3 text-mythic-600" />
          <span>{state.refiningEssence} Essence</span>
        </div>
        <div className="flex items-center justify-center gap-1 rounded-xl border border-jade-500/40 bg-jade-100/60 py-1.5 text-jade-800">
          <Leaf className="h-3 w-3 text-jade-600" />
          <span>{state.spiritHerbs} Herbs</span>
        </div>
      </div>

      {/* Natal Spirit Artifacts */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-cinnabar-500" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Soulbound Relics</h3>
          </div>
          <span className="text-[9.5px] font-bold text-ink-500">
            Heirlooms kept across gens
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {SPIRIT_ARTIFACTS.map((art) => {
            const owned = state.unlockedArtifactIds.includes(art.id);
            const equipped = state.equippedArtifactId === art.id;
            const lv = state.artifactLevels[art.id] || 1;
            const evalStats = evaluateArtifactStats(art, lv);
            const rarity = METHOD_RARITY_STYLES[art.rarity];
            const refineCost = getArtifactRefineCost(art, lv);
            const canForge =
              stats.self.realmIndex >= art.minRealmIndex &&
              state.spiritStones >= art.forgeStoneCost &&
              state.refiningEssence >= art.forgeEssenceCost;
            const canRefine =
              owned &&
              lv < art.maxLevel &&
              state.spiritStones >= refineCost.stones &&
              state.refiningEssence >= refineCost.essence;

            return (
              <div
                key={art.id}
                className={`rounded-xl border-2 p-2.5 ${
                  equipped
                    ? 'border-imperial-500 bg-imperial-100/45'
                    : owned
                      ? `${rarity.borderClass} bg-parchment-50/95`
                      : 'border-ink-700/15 bg-parchment-200/55 opacity-85'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <ArtifactIcon id={art.id} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[12px] font-bold text-ink-900">{art.name}</span>
                      <span className="text-[9.5px] font-semibold text-ink-500">{art.cnName}</span>
                      <span className={`rounded-full border px-1.5 py-px text-[8px] font-bold ${rarity.pillClass}`}>
                        {rarity.label}
                      </span>
                      {owned && (
                        <span className="text-[9px] font-bold text-ink-700">Lv.{lv}/{art.maxLevel}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">{art.description}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-bold">
                      <span className="text-cinnabar-600">+{evalStats.powerBonusPct}% Pwr</span>
                      <span className="text-jade-700">+{evalStats.qiBonusPct}% Qi</span>
                      <span className="text-mythic-600">+{Math.round(evalStats.breakthroughBonus * 100)}% BT</span>
                      <span className="text-indigo-700">+{evalStats.tribulationResist}% Trib Def</span>
                      {evalStats.discipleTributePct > 0 && (
                        <span className="text-imperial-600">+{evalStats.discipleTributePct}% Disc↑</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-2">
                  {!owned ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ink-500">
                        <Lock className="h-3 w-3" />
                        {getRealmByIndex(art.minRealmIndex).shortTag} • {art.forgeStoneCost} Stn • {art.forgeEssenceCost} Ess
                      </span>
                      <button
                        type="button"
                        disabled={!canForge}
                        onClick={() => onForgeOrEquipArtifact(art.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          canForge
                            ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        Forge
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onForgeOrEquipArtifact(art.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          equipped
                            ? 'bg-imperial-600 text-parchment-50'
                            : 'border border-imperial-500/45 bg-parchment-50 text-imperial-700 hover:bg-imperial-100'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                      <button
                        type="button"
                        disabled={!canRefine}
                        onClick={() => onRefineArtifact(art.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          lv >= art.maxLevel
                            ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                            : canRefine
                              ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                              : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        {lv >= art.maxLevel ? 'Maxed' : `Refine (${refineCost.stones} Stn / ${refineCost.essence} Ess)`}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Guardian Spirit Beasts */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-jade-600" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Bonded Familiars</h3>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {SPIRIT_BEASTS.map((beast) => {
            const owned = state.unlockedBeastIds.includes(beast.id);
            const active = state.activeBeastId === beast.id;
            const stage = state.beastStages[beast.id] || 1;
            const evalStats = evaluateBeastStats(beast, stage);
            const el = ELEMENTS[beast.element];
            const rarity = METHOD_RARITY_STYLES[beast.rarity];
            const feedCost = getBeastFeedCost(beast, stage);
            const canTame =
              stats.self.realmIndex >= beast.minRealmIndex &&
              state.spiritStones >= beast.tameStoneCost &&
              state.spiritHerbs >= beast.tameHerbCost;
            const canFeed =
              owned &&
              stage < beast.maxStage &&
              state.spiritStones >= feedCost.stones &&
              state.spiritHerbs >= feedCost.herbs;

            return (
              <div
                key={beast.id}
                className={`rounded-xl border-2 p-2.5 ${
                  active
                    ? 'border-jade-500 bg-jade-100/40'
                    : owned
                      ? `${rarity.borderClass} bg-parchment-50/95`
                      : 'border-ink-700/15 bg-parchment-200/55 opacity-85'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <BeastMedallion id={beast.id} strokeHex={el.strokeHex} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[12px] font-bold text-ink-900">{beast.name}</span>
                      <span className="text-[9.5px] font-semibold text-ink-500">{beast.cnName}</span>
                      {owned && (
                        <span className="rounded-full bg-jade-100 border border-jade-500/40 px-1.5 py-px text-[8px] font-bold text-jade-800">
                          {evalStats.stageName} (S{stage}/{beast.maxStage})
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">{beast.description}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-bold">
                      <span className="text-cinnabar-600">+{evalStats.powerBonusPct}% Pwr</span>
                      <span className="text-jade-700">+{evalStats.qiBonusPct}% Qi</span>
                      <span className="text-emerald-700">+{evalStats.herbYieldPct}% Herbs</span>
                      <span className="text-indigo-700">+{evalStats.tribulationResist}% Trib Def</span>
                      <span className="text-ink-700">+{evalStats.lifespanBonus}y Span</span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-2">
                  {!owned ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ink-500">
                        <Lock className="h-3 w-3" />
                        {getRealmByIndex(beast.minRealmIndex).shortTag} • {beast.tameStoneCost} Stn • {beast.tameHerbCost} Herbs
                      </span>
                      <button
                        type="button"
                        disabled={!canTame}
                        onClick={() => onTameOrBondBeast(beast.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          canTame
                            ? 'bg-jade-600 text-parchment-50 hover:bg-jade-500'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        Tame
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={active}
                        onClick={() => onTameOrBondBeast(beast.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          active
                            ? 'bg-jade-600 text-parchment-50'
                            : 'border border-jade-500/45 bg-parchment-50 text-jade-700 hover:bg-jade-100'
                        }`}
                      >
                        {active ? 'Bonded' : 'Summon'}
                      </button>
                      <button
                        type="button"
                        disabled={!canFeed}
                        onClick={() => onFeedBeast(beast.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          stage >= beast.maxStage
                            ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                            : canFeed
                              ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                              : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        {stage >= beast.maxStage ? 'Ancient' : `Feed (${feedCost.stones} Stn / ${feedCost.herbs} Herbs)`}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
