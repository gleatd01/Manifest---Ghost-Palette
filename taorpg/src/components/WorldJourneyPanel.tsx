import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  FlaskConical,
  Gem,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Zap
} from 'lucide-react';
import {
  DerivedCultivationStats,
  GameState,
  MonsterOrigin,
  SpiritSealTier
} from '../types/game';
import { ELEMENTS, doesElementOvercome } from '../data/realms';
import {
  CHAPTER_SIZE,
  MONSTER_ORIGIN_META,
  NATURAL_TREASURES,
  NATURAL_TREASURE_MAP,
  SPIRIT_SEALS,
  WILD_MONSTERS,
  WILD_MONSTER_MAP,
  WORLD_CAMPAIGN_REGIONS,
  WORLD_REGIONS,
  computeCaptureChance,
  formatCompactNumber,
  getChapterRegions,
  getMonsterEvalBonuses,
  getMonsterXpRequired,
  getRegionDefById,
  getRegionEpochName,
  getRegionIdForIndex,
  getTreasureScaleForRegion
} from '../data/worldJourney';
import { CultivatorPortrait } from './CultivatorPortrait';
import { MonsterEmblemSvg, WorldMapSvg } from './WorldMapSvg';
import { OverworldTileMap } from './OverworldTileMap';

type JourneySubTab = 'map' | 'bestiary' | 'treasures';

interface WorldJourneyPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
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
}

export function WorldJourneyPanel({
  state,
  stats,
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
  onResolveMonsterSwap,
  onTrainMonster,
  onReleaseMonster,
  onDismissEncounter,
  onToast
}: WorldJourneyPanelProps) {
  const [subTab, setSubTab] = useState<JourneySubTab>('map');
  const [mapMode, setMapMode] = useState<'walk' | 'atlas'>('walk');
  const [originFilter, setOriginFilter] = useState<'all' | MonsterOrigin>('all');
  const [useMonsterElement, setUseMonsterElement] = useState(false);

  const region = getRegionDefById(state.activeRegionId, state.worldSeed);
  const currentChapter = Math.floor(region.index / CHAPTER_SIZE);
  const [browsedChapter, setBrowsedChapter] = useState(currentChapter);
  const [jumpInput, setJumpInput] = useState('');
  const [seedInput, setSeedInput] = useState(String(state.worldSeed));

  useEffect(() => {
    setBrowsedChapter(currentChapter);
  }, [currentChapter]);

  useEffect(() => {
    setSeedInput(String(state.worldSeed));
  }, [state.worldSeed]);

  const chapterRegions = getChapterRegions(browsedChapter, state.worldSeed);
  const maxUnlockedChapter = Math.floor(state.unlockedRegionIndex / CHAPTER_SIZE);
  const totalCampaignChapters = Math.ceil(WORLD_CAMPAIGN_REGIONS / CHAPTER_SIZE);
  const progress = state.regionProgress?.[region.id] || 0;
  const hasRegionBadge = state.earnedBadgeIds.includes(region.badgeId);
  const gymReady = progress >= 100 || hasRegionBadge;
  const blitzThreshold = Math.round(region.gymStages[2].power * 2.5);
  const canBlitz = stats.combatPower >= blitzThreshold;
  const leagueUnlocked = state.earnedBadgeIds.length >= WORLD_REGIONS.length;
  const enc = state.activeWorldEncounter;
  const activeMon = state.capturedMonsters[0] || null;
  const activeMonEval = activeMon ? getMonsterEvalBonuses(activeMon) : null;
  const selfEl = stats.self.roots[0] || 'wood';
  const effectiveAtkEl = useMonsterElement && activeMonEval ? activeMonEval.species.element : selfEl;
  const elixirsLeft = Math.max(0, 3 - (enc?.elixirsUsed || 0));
  const endlessExtra = Math.max(0, state.earnedBadgeIds.length - WORLD_CAMPAIGN_REGIONS);

  return (
    <div className="flex flex-col gap-3">
      {/* Internal Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1">
        <button
          type="button"
          onClick={() => setSubTab('map')}
          className={`rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
            subTab === 'map'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Map ({state.earnedBadgeIds.length}/{WORLD_CAMPAIGN_REGIONS}{endlessExtra > 0 ? `+${endlessExtra}` : ''})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bestiary')}
          className={`rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
            subTab === 'bestiary'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Bestiary ({state.bestiarySpeciesIds.length}/{WILD_MONSTERS.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('treasures')}
          className={`rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
            subTab === 'treasures'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Treasures ({state.discoveredTreasureIds.length}/24)
        </button>
      </div>

      {/* Active Encounter Card (pinned at top when engaged) */}
      {enc && enc.kind === 'treasure' && (() => {
        const treasure = enc.treasureId ? NATURAL_TREASURE_MAP[enc.treasureId] : null;
        if (!treasure) return null;
        const isNew = !state.discoveredTreasureIds.includes(treasure.id);
        const encRegion = getRegionDefById(enc.regionId, state.worldSeed);
        const mult = (enc.usedEnergy ? 1.5 : 1.0) * getTreasureScaleForRegion(encRegion);
        return (
          <section className="rounded-2xl border-2 border-imperial-500/70 bg-gradient-to-b from-imperial-100/80 to-parchment-50 p-3.5 shadow-glow-gold">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-imperial-700">
                  <Gem className="h-3.5 w-3.5" />
                  <span>{treasure.rarity} Natural Treasure</span>
                  {isNew && (
                    <span className="rounded bg-jade-600 px-1.5 py-px text-[8px] text-parchment-50">
                      NEW
                    </span>
                  )}
                </div>
                <h3 className="mt-0.5 font-serif text-base font-bold text-ink-900">
                  {treasure.name}
                </h3>
                <p className="mt-1 text-[10.5px] text-ink-700">{treasure.description}</p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold ${ELEMENTS[treasure.element].bgClass} ${ELEMENTS[treasure.element].textClass} ${ELEMENTS[treasure.element].borderClass}`}
              >
                {ELEMENTS[treasure.element].label}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolveTreasure('absorb')}
                className="rounded-xl bg-gradient-to-r from-jade-600 to-jade-500 p-2 text-left text-parchment-50 shadow hover:brightness-105"
              >
                <div className="text-[11px] font-bold">Absorb &amp; Refine</div>
                <div className="text-[9px] opacity-90">
                  +{formatCompactNumber(treasure.absorbPower * mult)} Pwr • +{treasure.absorbLifespan}y Life • +{formatCompactNumber(treasure.absorbEssence * mult)} Ess
                </div>
              </button>
              <button
                type="button"
                onClick={() => onResolveTreasure('harvest')}
                className="rounded-xl bg-gradient-to-r from-imperial-600 to-amber-600 p-2 text-left text-parchment-50 shadow hover:brightness-105"
              >
                <div className="text-[11px] font-bold">Harvest &amp; Sell</div>
                <div className="text-[9px] opacity-90">
                  +{formatCompactNumber(treasure.harvestStones * mult)} Stn • +{formatCompactNumber(treasure.harvestHerbs * mult)} Herbs • 40% Jade Seal
                </div>
              </button>
            </div>
          </section>
        );
      })()}

      {enc && enc.kind !== 'treasure' && (() => {
        const foeEl = ELEMENTS[enc.enemyElement];
        const enemyHpPct = Math.max(0, Math.min(100, (enc.enemyHp / Math.max(1, enc.enemyMaxHp)) * 100));
        const playerHpPct = Math.max(0, Math.min(100, (enc.playerHp / Math.max(1, enc.playerMaxHp)) * 100));
        const isSuper = doesElementOvercome(effectiveAtkEl, enc.enemyElement);
        const isResisted = doesElementOvercome(enc.enemyElement, effectiveAtkEl);
        const monsterDef = enc.monsterSpeciesId ? WILD_MONSTER_MAP[enc.monsterSpeciesId] : null;

        return (
          <section className="rounded-2xl border-2 border-ink-700/35 bg-parchment-50 p-3 shadow-md space-y-2.5">
            {/* Encounter Title & Stage */}
            <div className="flex items-center justify-between gap-2 border-b border-ink-700/10 pb-1.5">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-cinnabar-600">
                {enc.kind === 'gym'
                  ? `Sect Gym • Stage ${(enc.gymStageIndex ?? 0) + 1}/3`
                  : enc.kind === 'league'
                    ? `Grand Dao League • ${(enc.leagueStageIndex ?? 0) + 1}/5`
                    : enc.kind === 'monster'
                      ? 'Wild Magical Monster'
                      : enc.kind === 'rogue'
                        ? 'Rogue Cultivator Duel'
                        : 'Trail Bandit Ambush'}
              </div>
              <span className="text-[9px] font-bold text-ink-500">Turn {enc.turn}</span>
            </div>

            {/* Enemy Row */}
            <div className="flex items-center gap-2.5">
              {monsterDef ? (
                <MonsterEmblemSvg
                  archetype={monsterDef.archetype}
                  accentHex={monsterDef.accentHex}
                  isRadiant={enc.monsterIsRadiant}
                  size={54}
                />
              ) : enc.enemyAvatar ? (
                <CultivatorPortrait avatar={enc.enemyAvatar} realmIndex={Math.max(0, region.minRealmIndex)} size={54} uid={`world_${enc.id}`} />
              ) : (
                <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full border-2 border-cinnabar-500/60 bg-cinnabar-100 text-cinnabar-700">
                  <Swords className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-serif text-[13.5px] font-bold text-ink-900 truncate">
                    {enc.enemyName}
                  </span>
                  <span className={`rounded-full border px-1.5 py-px text-[8.5px] font-bold ${foeEl.bgClass} ${foeEl.textClass} ${foeEl.borderClass}`}>
                    {foeEl.label}
                  </span>
                  {monsterDef && (
                    <span className={`rounded-full border px-1.5 py-px text-[8.5px] font-bold ${MONSTER_ORIGIN_META[monsterDef.origin].pillClass}`}>
                      {MONSTER_ORIGIN_META[monsterDef.origin].label}
                    </span>
                  )}
                </div>
                <div className="text-[9.5px] text-ink-500">
                  {enc.enemyTitle} • Pwr {formatCompactNumber(enc.enemyPower)}
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cinnabar-600 to-orange-500 transition-all duration-300"
                    style={{ width: `${enemyHpPct}%` }}
                  />
                </div>
                <div className="mt-0.5 flex justify-between text-[8.5px] font-bold text-ink-600">
                  <span>HP {formatCompactNumber(enc.enemyHp)} / {formatCompactNumber(enc.enemyMaxHp)}</span>
                  {isSuper ? (
                    <span className="text-emerald-700">Super Effective (+32%)</span>
                  ) : isResisted ? (
                    <span className="text-cinnabar-600">Resisted (-20%)</span>
                  ) : (
                    <span>Neutral</span>
                  )}
                </div>
              </div>
            </div>

            {enc.enemyCharging && !enc.resolved && (
              <div className="flex items-center gap-1.5 rounded-xl border border-cinnabar-500/60 bg-cinnabar-100/90 px-2.5 py-1.5 text-[10px] font-bold text-cinnabar-700 animate-pulse">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>CHARGING ULTIMATE ({enc.enemySigMove}) — Tap GUARD to block 75% &amp; counter!</span>
              </div>
            )}

            {/* Player HP & Art Element Switcher */}
            <div className="rounded-xl bg-parchment-200/70 p-2 border border-ink-700/10">
              <div className="flex items-center justify-between text-[9.5px] font-bold text-ink-800 mb-0.5">
                <span>
                  {stats.self.name}
                  {activeMonEval ? ` + ${activeMon?.nickname || activeMonEval.stageName}` : ''}
                </span>
                <span>HP {formatCompactNumber(enc.playerHp)} / {formatCompactNumber(enc.playerMaxHp)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-jade-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
              {activeMonEval && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[9px] font-bold">
                  <span className="text-ink-500">Art Element:</span>
                  <button
                    type="button"
                    onClick={() => setUseMonsterElement(false)}
                    className={`rounded-full border px-2 py-px ${
                      !useMonsterElement
                        ? 'bg-ink-900 text-parchment-50 border-ink-900'
                        : 'bg-parchment-50 text-ink-600 border-ink-700/20'
                    }`}
                  >
                    Self ({ELEMENTS[selfEl].label})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseMonsterElement(true)}
                    className={`rounded-full border px-2 py-px ${
                      useMonsterElement
                        ? 'bg-jade-700 text-parchment-50 border-jade-700'
                        : 'bg-parchment-50 text-ink-600 border-ink-700/20'
                    }`}
                  >
                    Monster ({ELEMENTS[activeMonEval.species.element].label})
                  </button>
                </div>
              )}
            </div>

            {/* Battle Log */}
            <div className="max-h-24 overflow-y-auto rounded-lg bg-parchment-100/90 border border-ink-700/10 p-2 space-y-0.5 text-[10px]">
              {enc.logs.slice(-5).map((entry, idx) => (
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

            {/* Resolved Banner OR Pending Swap Decision OR Action Controls */}
            {enc.resolved === 'pending_swap' && enc.pendingCaughtMonster ? (() => {
              const incoming = enc.pendingCaughtMonster;
              const incEval = getMonsterEvalBonuses(incoming);
              const curEval = activeMon ? getMonsterEvalBonuses(activeMon) : null;
              return (
                <div className="rounded-xl border-2 border-imperial-500/60 bg-imperial-100/65 p-2.5 space-y-2">
                  <div className="text-[10.5px] font-bold text-amber-950">
                    1 Spirit Beast Limit — Choose Your Bonded Companion
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
                    <div className="rounded-lg border border-ink-700/15 bg-parchment-50 p-2">
                      <div className="text-[8px] font-bold uppercase text-ink-500">Current Beast</div>
                      {activeMon && curEval ? (
                        <>
                          <div className="font-bold text-ink-900 truncate">
                            {activeMon.isRadiant ? 'Radiant ' : ''}{curEval.stageName}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            <span className={`rounded-full border px-1 py-px text-[7.5px] font-bold ${MONSTER_ORIGIN_META[curEval.species.origin].pillClass}`}>
                              {MONSTER_ORIGIN_META[curEval.species.origin].shortLabel}
                            </span>
                            <span className="text-[8px] font-bold text-ink-600">Lv.{activeMon.level} • {ELEMENTS[curEval.species.element].label}</span>
                          </div>
                          <div className="mt-0.5 font-semibold text-jade-700">
                            +{curEval.powerBonusPct}% Pwr • +{curEval.qiBonusPct}% Qi
                          </div>
                        </>
                      ) : (
                        <div className="italic text-ink-500">None</div>
                      )}
                    </div>
                    <div className="rounded-lg border border-jade-500/45 bg-parchment-50 p-2">
                      <div className="text-[8px] font-bold uppercase text-jade-700">New Catch (Saved)</div>
                      <div className="font-bold text-ink-900 truncate">
                        {incoming.isRadiant ? 'Radiant ' : ''}{incEval.stageName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        <span className={`rounded-full border px-1 py-px text-[7.5px] font-bold ${MONSTER_ORIGIN_META[incEval.species.origin].pillClass}`}>
                          {MONSTER_ORIGIN_META[incEval.species.origin].shortLabel}
                        </span>
                        <span className="text-[8px] font-bold text-ink-600">Lv.{incoming.level} • {ELEMENTS[incEval.species.element].label}</span>
                      </div>
                      <div className="mt-0.5 font-semibold text-jade-700">
                        +{incEval.powerBonusPct}% Pwr • +{incEval.qiBonusPct}% Qi
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onResolveMonsterSwap('replace')}
                      className="rounded-lg bg-jade-600 py-1.5 text-[10px] font-bold text-parchment-50 hover:bg-jade-500"
                    >
                      Bond New (Replace)
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveMonsterSwap('keep')}
                      className="rounded-lg border border-ink-700/20 bg-parchment-50 py-1.5 text-[10px] font-bold text-ink-800 hover:bg-parchment-200"
                    >
                      Keep Current
                    </button>
                  </div>
                </div>
              );
            })() : enc.resolved ? (
              <button
                type="button"
                onClick={onDismissEncounter}
                className="w-full rounded-xl bg-ink-900 py-2 text-xs font-bold text-parchment-100 hover:bg-ink-700"
              >
                {enc.resolved === 'caught'
                  ? 'Awesome! Continue Journey'
                  : enc.resolved === 'won'
                    ? 'Victory! Continue Exploring'
                    : 'Retreat & Recover'}
              </button>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onBattleAction('strike', { useMonsterElement })}
                    className="rounded-xl bg-ink-900 py-2 text-[11px] font-bold text-parchment-100 hover:bg-ink-700 active:scale-[0.98]"
                  >
                    Strike (Physical)
                  </button>
                  <button
                    type="button"
                    onClick={() => onBattleAction('art', { useMonsterElement })}
                    className={`rounded-xl py-2 text-[11px] font-bold text-parchment-50 active:scale-[0.98] ${
                      isSuper ? 'bg-emerald-700' : 'bg-jade-600'
                    }`}
                  >
                    {ELEMENTS[effectiveAtkEl].label} Art {isSuper ? '★' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => onBattleAction('guard', { useMonsterElement })}
                    className={`rounded-xl border py-1.5 text-[10.5px] font-bold transition-colors ${
                      enc.enemyCharging
                        ? 'border-imperial-600 bg-imperial-200 text-amber-950 ring-2 ring-imperial-500/50'
                        : 'border-jade-500/45 bg-jade-100/80 text-jade-800 hover:bg-jade-100'
                    }`}
                  >
                    Guard (+20% HP • Counter)
                  </button>
                  <button
                    type="button"
                    disabled={elixirsLeft <= 0 || state.spiritHerbs < 1}
                    onClick={() => onBattleAction('elixir', { useMonsterElement })}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[10px] font-bold ${
                      elixirsLeft > 0 && state.spiritHerbs >= 1
                        ? 'border-emerald-500/50 bg-emerald-100/85 text-emerald-900 hover:bg-emerald-100'
                        : 'border-ink-700/10 bg-parchment-200 text-ink-400 cursor-not-allowed'
                    }`}
                  >
                    <FlaskConical className="h-3 w-3" />
                    <span>Elixir +35% ({elixirsLeft}/3)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBattleAction('flee')}
                    className="col-span-2 rounded-xl border border-ink-700/20 bg-parchment-200 py-1.5 text-[10.5px] font-bold text-ink-700 hover:bg-parchment-300"
                  >
                    Flee Encounter
                  </button>
                </div>

                {/* Wild Monster Spirit Seal Capture Bar */}
                {enc.kind === 'monster' && (
                  <div className="border-t border-ink-700/10 pt-2">
                    <div className="mb-1 text-[9.5px] font-bold text-ink-600">
                      Throw Spirit Seal (lower HP = higher capture odds!):
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SPIRIT_SEALS.map((seal) => {
                        const count = state.spiritSeals?.[seal.tier] || 0;
                        const pct = Math.round(
                          computeCaptureChance(enc, seal.tier, stats.worldBonuses.captureRateBonusPct) * 100
                        );
                        return (
                          <button
                            key={seal.tier}
                            type="button"
                            disabled={count <= 0}
                            onClick={() => onThrowSeal(seal.tier)}
                            className={`rounded-lg border px-1.5 py-1.5 text-center text-[9px] font-bold transition-all ${
                              count > 0
                                ? `${seal.colorClass} hover:brightness-95 active:scale-95`
                                : 'border-ink-700/10 bg-parchment-200 text-ink-400 cursor-not-allowed'
                            }`}
                          >
                            <div className="truncate">{seal.tier === 'basic' ? 'Spirit' : seal.tier === 'jade' ? 'Jade' : 'Imperial'} ({count})</div>
                            <div className="text-[8.5px] opacity-90">{pct}% odds</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        );
      })()}

      {/* MAP VIEW */}
      {subTab === 'map' && (
        <>
          <section className="parchment-panel rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
              <div className="inline-flex rounded-lg border border-ink-700/15 bg-parchment-200/85 p-0.5">
                <button
                  type="button"
                  onClick={() => setMapMode('walk')}
                  className={`rounded-md px-2 py-0.5 text-[9.5px] font-bold transition-colors ${
                    mapMode === 'walk'
                      ? 'bg-jade-600 text-parchment-50 shadow-sm'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  Walk Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('atlas')}
                  className={`rounded-md px-2 py-0.5 text-[9.5px] font-bold transition-colors ${
                    mapMode === 'atlas'
                      ? 'bg-ink-900 text-parchment-50 shadow-sm'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  Chapter Atlas
                </button>
              </div>
              <span className="truncate text-imperial-700">
                ×{stats.worldBonuses.badgePowerMult >= 100 ? formatCompactNumber(stats.worldBonuses.badgePowerMult) : stats.worldBonuses.badgePowerMult.toFixed(2)} Badges
              </span>
            </div>

            {/* Chapter Navigator & Frontier Jump */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-ink-700/15 bg-parchment-50/90 px-2 py-1.5 text-[9.5px]">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  disabled={browsedChapter <= 0}
                  onClick={() => setBrowsedChapter((c) => Math.max(0, c - 1))}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-ink-700/20 bg-parchment-200 text-ink-800 disabled:opacity-35"
                  aria-label="Previous Chapter"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <div className="min-w-0 leading-tight">
                  <div className="font-bold text-ink-900 truncate">
                    {browsedChapter < totalCampaignChapters
                      ? `Ch. ${browsedChapter + 1}/${totalCampaignChapters}`
                      : `Endless Ch. ${browsedChapter + 1}`}{' '}
                    • {getRegionEpochName(browsedChapter * CHAPTER_SIZE)}
                  </div>
                  <div className="text-[8px] text-ink-500">
                    Regions #{browsedChapter * CHAPTER_SIZE + 1}–#{browsedChapter * CHAPTER_SIZE + CHAPTER_SIZE} • Seed #{state.worldSeed}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={browsedChapter >= maxUnlockedChapter}
                  onClick={() => setBrowsedChapter((c) => Math.min(maxUnlockedChapter, c + 1))}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-ink-700/20 bg-parchment-200 text-ink-800 disabled:opacity-35"
                  aria-label="Next Chapter"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onTravelToRegion(getRegionIdForIndex(state.unlockedRegionIndex))}
                  className="rounded-md bg-jade-600 px-2 py-1 text-[8.5px] font-bold text-parchment-50 hover:bg-jade-500"
                >
                  Frontier #{state.unlockedRegionIndex + 1}
                </button>
                <form
                  className="flex items-center gap-0.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = parseInt(jumpInput, 10);
                    if (!Number.isFinite(n) || n < 1) return;
                    onTravelToRegion(getRegionIdForIndex(n - 1));
                    setJumpInput('');
                  }}
                >
                  <input
                    type="number"
                    min={1}
                    max={state.unlockedRegionIndex + 1}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder="#"
                    className="w-11 rounded-md border border-ink-700/20 bg-parchment-100 px-1 py-0.5 text-[9px] font-bold text-ink-900"
                  />
                  <button
                    type="submit"
                    className="rounded-md border border-ink-700/20 bg-parchment-200 px-1.5 py-0.5 text-[8.5px] font-bold text-ink-800"
                  >
                    Go
                  </button>
                </form>
              </div>
            </div>

            {mapMode === 'walk' ? (
              <>
                {/* Chapter 8-Region Quick Jumper */}
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {chapterRegions.map((r) => {
                    const unlocked = r.index <= state.unlockedRegionIndex;
                    const active = r.id === region.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelToRegion(r.id)}
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[8.5px] font-bold transition-colors ${
                          active
                            ? 'border-jade-600 bg-jade-600 text-parchment-50'
                            : unlocked
                              ? 'border-ink-700/15 bg-parchment-50 text-ink-700 hover:bg-parchment-200'
                              : 'border-ink-700/10 bg-parchment-200/70 text-ink-400 cursor-not-allowed'
                        }`}
                      >
                        #{r.index + 1} {r.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                <OverworldTileMap
                  region={region}
                  worldSeed={state.worldSeed}
                  unlockedRegionIndex={state.unlockedRegionIndex}
                  earnedBadgeIds={state.earnedBadgeIds}
                  hasActiveEncounter={Boolean(enc)}
                  energy={state.energy}
                  activeMonster={
                    activeMon && activeMonEval
                      ? {
                          archetype: activeMonEval.species.archetype,
                          accentHex: activeMonEval.species.accentHex,
                          isRadiant: activeMon.isRadiant,
                          stageName: activeMonEval.stageName
                        }
                      : null
                  }
                  onTriggerEncounter={onTriggerOverworldEncounter}
                  onEnterGym={onEnterGymFromMap}
                  onEnterLeague={onChallengeLeague}
                  onTravelRegion={onTravelToRegion}
                  onRestShrine={onRestShrine}
                  onLockedGateToast={(msg) => onToast(msg, 'crimson')}
                />
              </>
            ) : (
              <div className="space-y-2">
                <WorldMapSvg
                  regions={chapterRegions}
                  unlockedRegionIndex={state.unlockedRegionIndex}
                  activeRegionId={state.activeRegionId}
                  earnedBadgeIds={state.earnedBadgeIds}
                  leagueClearedStage={state.leagueClearedStage}
                  onSelectRegion={(id) => {
                    onTravelToRegion(id);
                    setMapMode('walk');
                  }}
                  onSelectLeague={onChallengeLeague}
                />
                <form
                  className="flex items-center gap-1.5 rounded-lg border border-ink-700/15 bg-parchment-50 px-2 py-1.5 text-[9.5px]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = parseInt(seedInput, 10);
                    if (Number.isFinite(parsed) && parsed > 0) onSetWorldSeed(parsed);
                  }}
                >
                  <span className="font-bold text-ink-600 shrink-0">World Seed:</span>
                  <input
                    type="number"
                    min={1}
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                    className="flex-1 min-w-0 rounded border border-ink-700/20 bg-parchment-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-ink-900"
                  />
                  <button
                    type="submit"
                    className="rounded bg-ink-900 px-2 py-0.5 text-[9px] font-bold text-parchment-50"
                  >
                    Apply
                  </button>
                </form>
              </div>
            )}

            {/* Compact Chapter 8-Badge Case + Total Progress */}
            <div className="rounded-xl border border-ink-700/15 bg-parchment-50/90 p-2">
              <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-ink-600">
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3 w-3 text-imperial-600" />
                  Ch. {browsedChapter + 1} Badges
                </span>
                <span>{state.earnedBadgeIds.length} / {WORLD_CAMPAIGN_REGIONS}{endlessExtra > 0 ? ` (+${endlessExtra} Endless)` : ''}</span>
              </div>
              <div className="grid grid-cols-8 gap-1">
                {chapterRegions.map((r) => {
                  const earned = state.earnedBadgeIds.includes(r.badgeId);
                  return (
                    <div
                      key={r.badgeId}
                      title={`${r.badgeName}: ${r.badgeSummary}`}
                      className={`flex h-7 items-center justify-center rounded-lg border text-[7.5px] font-black ${
                        earned
                          ? 'border-imperial-500/70 bg-imperial-100 text-amber-900 shadow-sm'
                          : 'border-ink-700/15 bg-parchment-200/70 text-ink-400'
                      }`}
                    >
                      {earned ? '★' : r.index + 1}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Current Region Explorer & Gym Card */}
          <section className="parchment-panel rounded-2xl p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-serif text-base font-bold text-ink-900">
                    {region.index + 1}. {region.name}
                  </h3>
                  <span
                    className={`rounded-full border px-1.5 py-px text-[8.5px] font-bold ${ELEMENTS[region.element].bgClass} ${ELEMENTS[region.element].textClass} ${ELEMENTS[region.element].borderClass}`}
                  >
                    {ELEMENTS[region.element].label}
                  </span>
                </div>
                <p className="text-[10px] text-ink-600">{region.biome} — {region.description}</p>
              </div>
              <span className="shrink-0 rounded-lg bg-parchment-200 px-2 py-0.5 text-[9px] font-bold text-ink-700">
                Rec {formatCompactNumber(region.recommendedPower)}
              </span>
            </div>

            {/* Route Exploration Bar */}
            <div>
              <div className="flex justify-between text-[9.5px] font-bold text-ink-700 mb-0.5">
                <span>Route Exploration</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-jade-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(enc && !enc.resolved) || state.energy < 5}
                onClick={() => onExploreRegion(true)}
                className={`inline-flex flex-col items-center justify-center rounded-xl py-2 px-2 text-parchment-50 transition-all ${
                  !enc || enc.resolved
                    ? state.energy >= 5
                      ? 'bg-gradient-to-r from-jade-600 to-jade-500 hover:brightness-105'
                      : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                    : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                  <Zap className="h-3.5 w-3.5" /> Explore (5 E)
                </span>
                <span className="text-[8.5px] opacity-90">+20% • 2× Loot • High Rare</span>
              </button>
              <button
                type="button"
                disabled={Boolean(enc && !enc.resolved)}
                onClick={() => onExploreRegion(false)}
                className={`inline-flex flex-col items-center justify-center rounded-xl border py-2 px-2 transition-all ${
                  !enc || enc.resolved
                    ? 'border-ink-700/20 bg-parchment-50 text-ink-800 hover:bg-parchment-200'
                    : 'border-ink-700/10 bg-parchment-200 text-ink-400 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                  <Compass className="h-3.5 w-3.5" /> Free Wander
                </span>
                <span className="text-[8.5px] text-ink-500">+10% • Zero Energy</span>
              </button>
            </div>

            {/* Region Sect Gym */}
            <div className={`rounded-xl border p-2.5 ${hasRegionBadge ? 'border-imperial-500/50 bg-imperial-100/45' : 'border-ink-700/15 bg-parchment-50/90'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-900">
                    <Shield className="h-3.5 w-3.5 text-cinnabar-600 shrink-0" />
                    <span className="truncate">{region.gymName}</span>
                    {hasRegionBadge && (
                      <span className="rounded bg-imperial-500 px-1.5 py-px text-[8px] font-bold text-parchment-50">
                        CLEARED
                      </span>
                    )}
                  </div>
                  <div className="text-[9.5px] text-ink-600">
                    Leader: {region.gymStages[2].name} ({formatCompactNumber(region.gymStages[2].power)}) • <strong>{region.badgeName}</strong>
                  </div>
                  <div className="text-[8.5px] font-semibold text-jade-700">{region.badgeSummary}</div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    disabled={!gymReady || Boolean(enc && !enc.resolved)}
                    onClick={() => onChallengeGym(region.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                      gymReady && (!enc || enc.resolved)
                        ? 'bg-cinnabar-600 text-parchment-50 hover:bg-cinnabar-500'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                    }`}
                  >
                    {gymReady ? (hasRegionBadge ? 'Rematch' : 'Challenge') : `${progress}%`}
                  </button>
                  {canBlitz && (!enc || enc.resolved) && (
                    <button
                      type="button"
                      onClick={() => onBlitzGym(region.id)}
                      className="rounded-lg bg-imperial-600 px-2 py-1 text-[9px] font-bold text-parchment-50 hover:bg-imperial-500"
                      title={`Overpowered (>= ${formatCompactNumber(blitzThreshold)}) — skip straight to Badge + next region!`}
                    >
                      Blitz Gym
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Grand Dao League Card */}
          <section className={`rounded-2xl border p-3 ${leagueUnlocked ? 'border-purple-500/50 bg-purple-50/80' : 'border-ink-700/15 bg-parchment-200/70'}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-serif text-sm font-bold text-ink-900">
                  {leagueUnlocked ? (
                    <Crown className="h-4 w-4 text-imperial-600" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-ink-500" />
                  )}
                  <span>Grand Dao League</span>
                </div>
                <p className="text-[9.5px] text-ink-600">
                  {stats.worldBonuses.leagueChampion
                    ? 'Champion Crown Active: +40% Pwr, +35% Qi/s, +5% Crit, +25 Max E!'
                    : `Defeat the Elite Four & Champion (${state.leagueClearedStage}/5).`}
                </p>
              </div>
              <button
                type="button"
                disabled={!leagueUnlocked || Boolean(enc && !enc.resolved)}
                onClick={onChallengeLeague}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[10px] font-bold ${
                  leagueUnlocked && (!enc || enc.resolved)
                    ? 'bg-purple-700 text-parchment-50 hover:bg-purple-600'
                    : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                {leagueUnlocked
                  ? stats.worldBonuses.leagueChampion
                    ? 'Defend Crown'
                    : `Stage ${state.leagueClearedStage + 1}`
                  : `${state.earnedBadgeIds.length}/8`}
              </button>
            </div>
          </section>
        </>
      )}

      {/* BESTIARY & SPIRIT SEALS VIEW */}
      {subTab === 'bestiary' && (
        <div className="flex flex-col gap-3">
          {/* Spirit Seal Shop */}
          <section className="parchment-panel rounded-2xl p-3">
            <h3 className="font-serif text-sm font-bold text-ink-900 mb-2">Spirit Seal Shop</h3>
            <div className="grid grid-cols-3 gap-1.5">
              {SPIRIT_SEALS.map((seal) => {
                const count = state.spiritSeals?.[seal.tier] || 0;
                const afford = state.spiritStones >= seal.costStones;
                return (
                  <div key={seal.tier} className="rounded-xl border border-ink-700/15 bg-parchment-50 p-2 text-center">
                    <div className="text-[10px] font-bold text-ink-900">{seal.tier === 'basic' ? 'Spirit' : seal.tier === 'jade' ? 'Jade' : 'Imperial'}</div>
                    <div className="text-[8.5px] text-ink-500">{seal.catchMult}× • Own {count}</div>
                    <button
                      type="button"
                      disabled={!afford}
                      onClick={() => onBuySeal(seal.tier, 1)}
                      className={`mt-1.5 w-full rounded-lg py-1 text-[9px] font-bold ${
                        afford ? 'bg-jade-600 text-parchment-50' : 'bg-parchment-300 text-ink-400'
                      }`}
                    >
                      Buy ({seal.costStones})
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bonded Spirit Beast (Max 1) Spotlight */}
          <section className="parchment-panel rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-sm font-bold text-ink-900">
                Bonded Spirit Beast (Max 1)
              </h3>
              <span className="text-[9px] font-bold text-jade-700">Evolves at Lv.10 &amp; Lv.25</span>
            </div>
            {!activeMon ? (
              <p className="text-[10.5px] italic text-ink-500">
                Explore the Map, weaken a wild legend, and seal it to bond your single Spirit Beast partner!
              </p>
            ) : (() => {
              const ev = getMonsterEvalBonuses(activeMon);
              const originMeta = MONSTER_ORIGIN_META[ev.species.origin];
              const reqXp = getMonsterXpRequired(activeMon.level);
              const trainCost = 30 + activeMon.level * 15;
              const nextEvo = activeMon.level < 10 ? 10 : activeMon.level < 25 ? 25 : null;
              return (
                <div className="rounded-xl border border-jade-500/60 bg-jade-100/35 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <MonsterEmblemSvg
                      archetype={ev.species.archetype}
                      accentHex={ev.species.accentHex}
                      isRadiant={activeMon.isRadiant}
                      size={52}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 flex-wrap text-[12px] font-bold text-ink-900">
                        <span className="truncate">{activeMon.isRadiant ? 'Radiant ' : ''}{ev.stageName}</span>
                        <span className="rounded bg-parchment-200 px-1.5 py-px text-[8.5px]">Lv.{activeMon.level}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 flex-wrap">
                        <span className={`rounded-full border px-1.5 py-px text-[8px] font-bold ${originMeta.pillClass}`}>
                          {originMeta.label}
                        </span>
                        <span className={`rounded-full border px-1.5 py-px text-[8px] font-bold ${ELEMENTS[ev.species.element].bgClass} ${ELEMENTS[ev.species.element].textClass} ${ELEMENTS[ev.species.element].borderClass}`}>
                          {ELEMENTS[ev.species.element].label}
                        </span>
                      </div>
                      <div className="mt-1 text-[9.5px] text-jade-800 font-semibold">
                        +{ev.powerBonusPct}% Pwr • +{ev.qiBonusPct}% Qi{nextEvo ? ` • Next Evo: Lv.${nextEvo}` : ' • Final Form!'}
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-parchment-300">
                        <div
                          className="h-full rounded-full bg-imperial-500"
                          style={{ width: `${Math.min(100, (activeMon.xp / reqXp) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[9.5px] text-ink-600">{ev.species.description}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTrainMonster(activeMon.uid)}
                      className="flex-1 rounded-lg bg-imperial-600 py-1.5 text-[10px] font-bold text-parchment-50 hover:brightness-105"
                    >
                      Train ({trainCost}S / 2H)
                    </button>
                    <button
                      type="button"
                      onClick={() => onReleaseMonster(activeMon.uid)}
                      className="rounded-lg border border-ink-700/20 bg-parchment-200 px-3 py-1.5 text-[10px] font-bold text-ink-700 hover:bg-parchment-300"
                    >
                      Release
                    </button>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* 64-Species Myth & Legend Bestiary Grid */}
          <section className="parchment-panel rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-sm font-bold text-ink-900">Mythic Bestiary</h3>
              <span className="text-[9px] font-bold text-ink-500">+1% Pwr &amp; Qi / species</span>
            </div>

            {/* Origin Filter Pills */}
            <div className="flex flex-wrap gap-1">
              {(['all', 'china', 'europe', 'america', 'dnd'] as const).map((key) => {
                const pool = key === 'all' ? WILD_MONSTERS : WILD_MONSTERS.filter((m) => m.origin === key);
                const caughtInPool = pool.filter((m) => state.bestiarySpeciesIds.includes(m.id)).length;
                const active = originFilter === key;
                const label = key === 'all' ? 'All' : MONSTER_ORIGIN_META[key].shortLabel;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOriginFilter(key)}
                    className={`rounded-full border px-2 py-0.5 text-[8.5px] font-bold transition-colors ${
                      active
                        ? 'border-ink-900 bg-ink-900 text-parchment-50'
                        : 'border-ink-700/15 bg-parchment-50 text-ink-600 hover:text-ink-900'
                    }`}
                  >
                    {label} ({caughtInPool}/{pool.length})
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(originFilter === 'all'
                ? WILD_MONSTERS
                : WILD_MONSTERS.filter((m) => m.origin === originFilter)
              ).map((sp) => {
                const caught = state.bestiarySpeciesIds.includes(sp.id);
                const originMeta = MONSTER_ORIGIN_META[sp.origin];
                return (
                  <div
                    key={sp.id}
                    className={`flex flex-col items-center rounded-xl border p-1.5 text-center ${
                      caught ? 'border-jade-500/40 bg-parchment-50' : 'border-ink-700/10 bg-parchment-200/70 opacity-80'
                    }`}
                    title={caught ? `${sp.name} (${originMeta.label}) — ${sp.description}` : `${originMeta.label} • ${sp.rarity}`}
                  >
                    <MonsterEmblemSvg
                      archetype={sp.archetype}
                      accentHex={sp.accentHex}
                      silhouette={!caught}
                      size={40}
                    />
                    <div className="mt-1 text-[8.5px] font-bold text-ink-900 leading-tight truncate w-full">
                      {caught ? sp.name : '???'}
                    </div>
                    <span className={`mt-0.5 rounded-full border px-1 py-px text-[7px] font-bold ${originMeta.pillClass}`}>
                      {originMeta.shortLabel}
                    </span>
                    <div className="text-[7.5px] text-ink-500 uppercase">{sp.rarity}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* NATURAL TREASURES ATLAS VIEW */}
      {subTab === 'treasures' && (
        <div className="flex flex-col gap-2.5">
          {WORLD_REGIONS.map((r) => {
            const items = NATURAL_TREASURES.filter((t) => t.regionId === r.id);
            const foundCount = items.filter((t) => state.discoveredTreasureIds.includes(t.id)).length;
            const complete = foundCount === items.length;
            return (
              <section key={r.id} className={`parchment-panel rounded-2xl p-3 ${complete ? 'border-imperial-500/50' : ''}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-serif text-[12.5px] font-bold text-ink-900">
                    {r.name} Treasures
                  </span>
                  <span className={`text-[9px] font-bold ${complete ? 'text-imperial-700' : 'text-ink-500'}`}>
                    {foundCount}/{items.length} {complete ? '(+6% Set!)' : ''}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {items.map((t) => {
                    const found = state.discoveredTreasureIds.includes(t.id);
                    const times = state.treasureCounts?.[t.id] || 0;
                    return (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[10px] ${
                          found ? 'border-jade-500/35 bg-parchment-50' : 'border-ink-700/10 bg-parchment-200/60 opacity-75'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 font-bold text-ink-900">
                            <Sparkles className={`h-3 w-3 shrink-0 ${found ? 'text-imperial-600' : 'text-ink-400'}`} />
                            <span className="truncate">{found ? t.name : `Undiscovered (${t.rarity})`}</span>
                          </div>
                          {found && (
                            <div className="text-[8.5px] text-ink-600">
                              Absorb: +{t.absorbPower} Pwr, +{t.absorbLifespan}y • Found {times}×
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 text-[8.5px] font-bold uppercase text-ink-500">{t.rarity}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
