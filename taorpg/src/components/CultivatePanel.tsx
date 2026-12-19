import { useState, MouseEvent } from 'react';
import {
  BookMarked,
  Flame,
  FlaskConical,
  HelpCircle,
  Leaf,
  Lock,
  Sparkles,
  Swords,
  Users,
  Zap
} from 'lucide-react';
import {
  AlchemyPill,
  AttributeKey,
  DerivedCultivationStats,
  FloatingText,
  GameState,
  LitRpgClassId,
  MeridianId
} from '../types/game';
import { ALCHEMY_PILLS } from '../data/events';
import {
  CULTIVATION_METHODS,
  METHOD_RARITY_STYLES,
  evaluateMethodStats,
  getMethodUpgradeCost
} from '../data/methods';
import { BREW_RECIPES } from '../data/xianxia';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { CultivatorPortrait } from './CultivatorPortrait';
import { MeridianMap } from './MeridianMap';
import { ArtifactsBeastsPanel } from './ArtifactsBeastsPanel';
import { CharacterSheetPanel } from './CharacterSheetPanel';

export type CultivateSubTab = 'altar' | 'status' | 'meridians' | 'manuals' | 'treasures' | 'alchemy';

interface CultivatePanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  subTab: CultivateSubTab;
  onChangeSubTab: (tab: CultivateSubTab) => void;
  onMeditate: () => number;
  onOpenBreakthrough: () => void;
  onUnlockOrEquipMethod: (methodId: string) => void;
  onUpgradeMethod: (methodId: string) => void;
  onBuyPill: (pill: AlchemyPill) => void;
  onOpenNextGeneration: () => void;
  onCultivateMeridian: (meridianId: MeridianId) => void;
  onForgeOrEquipArtifact: (artifactId: string) => void;
  onRefineArtifact: (artifactId: string) => void;
  onTameOrBondBeast: (beastId: string) => void;
  onFeedBeast: (beastId: string) => void;
  onBrewCauldronPill: (recipeId: string) => void;
  onAttuneDaoHeart: (mode: 'calm' | 'righteous' | 'demonic') => void;
  onAllocateAttribute: (key: AttributeKey, amount: number) => void;
  onRespecAttributes: () => void;
  onSelectClass: (classId: LitRpgClassId) => void;
  onOpenHelp: () => void;
}

export function CultivatePanel({
  state,
  stats,
  subTab,
  onChangeSubTab,
  onMeditate,
  onOpenBreakthrough,
  onUnlockOrEquipMethod,
  onUpgradeMethod,
  onBuyPill,
  onOpenNextGeneration,
  onCultivateMeridian,
  onForgeOrEquipArtifact,
  onRefineArtifact,
  onTameOrBondBeast,
  onFeedBeast,
  onBrewCauldronPill,
  onAttuneDaoHeart,
  onAllocateAttribute,
  onRespecAttributes,
  onSelectClass,
  onOpenHelp
}: CultivatePanelProps) {
  const [floats, setFloats] = useState<FloatingText[]>([]);

  const qiPct = Math.min(100, (state.qi / Math.max(1, stats.realm.qiRequired)) * 100);
  const pb = stats.powerBreakdown;
  const dh = stats.daoHeartState;
  const al = stats.daoAlignment;
  const heavenChance = Math.min(
    65,
    Math.max(4, Math.round(stats.alchemyBonusPct * 0.6 + (dh.value >= 85 ? 16 : dh.value >= 60 ? 8 : 0)))
  );

  const handleMeditateClick = (e: MouseEvent<HTMLButtonElement>) => {
    const gain = onMeditate();
    if (gain <= 0 || !state.showFloatingText) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(20, Math.min(80, ((e.clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(15, Math.min(70, ((e.clientY - rect.top) / rect.height) * 100));
    const id = `flt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    setFloats((prev) => [
      ...prev.slice(-8),
      { id, text: `+${gain} Qi`, x: relX, y: relY, color: '#175d46' }
    ]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 950);
  };

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Classic 6-pill LitRPG sub-navigation (2 neat rows of 3) */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1 shrink-0">
        {(
          [
            { id: 'altar', label: 'Altar' },
            {
              id: 'status',
              label: 'Status',
              badge: state.unspentStatPoints > 0 || (state.level >= 2 && !state.classId)
            },
            { id: 'meridians', label: 'Channels' },
            { id: 'manuals', label: 'Manuals' },
            { id: 'treasures', label: 'Gear' },
            { id: 'alchemy', label: 'Alchemy' }
          ] as { id: CultivateSubTab; label: string; badge?: boolean }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeSubTab(tab.id)}
            className={`relative rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
              subTab === tab.id
                ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            {tab.label}
            {tab.badge && (
              <span className="absolute top-1 right-1.5 h-2 w-2 rounded-full bg-imperial-500 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {subTab === 'status' && (
        <CharacterSheetPanel
          state={state}
          stats={stats}
          onAllocateAttribute={onAllocateAttribute}
          onRespecAttributes={onRespecAttributes}
          onSelectClass={onSelectClass}
        />
      )}

      {subTab === 'meridians' && (
        <MeridianMap
          state={state}
          stats={stats}
          onCultivateMeridian={onCultivateMeridian}
        />
      )}

      {subTab === 'treasures' && (
        <ArtifactsBeastsPanel
          state={state}
          stats={stats}
          onForgeOrEquipArtifact={onForgeOrEquipArtifact}
          onRefineArtifact={onRefineArtifact}
          onTameOrBondBeast={onTameOrBondBeast}
          onFeedBeast={onFeedBeast}
        />
      )}

      {subTab === 'altar' && (
        <>
      {/* Meditation Altar */}
      <section className="parchment-panel rounded-2xl p-3.5 text-center relative overflow-hidden">
        <button
          type="button"
          onClick={onOpenHelp}
          className="absolute top-2.5 right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
          title="How to advance & Combat Power guide"
          aria-label="Cultivate Help"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
        <div className="mb-1 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-jade-600">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Dantian Meditation Altar</span>
        </div>
        <h2 className="font-serif text-lg font-bold text-ink-900">{stats.self.name}</h2>
        <p className="text-[11px] font-medium text-ink-500">
          {stats.realm.name} • <span className="font-bold text-cinnabar-600">{pb.tierTitle}</span>
        </p>

        {/* Active clickable meditation circle */}
        <div className="relative mx-auto my-3 flex h-[138px] w-[138px] items-center justify-center">
          <button
            type="button"
            onClick={handleMeditateClick}
            className="group relative flex h-full w-full items-center justify-center rounded-full border-2 border-jade-500/60 bg-gradient-to-b from-parchment-50 to-parchment-200 shadow-node transition-transform duration-100 hover:scale-[1.03] active:scale-95"
            aria-label="Meditate and Gather Qi"
          >
            <div className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-imperial-500/45" />
            <CultivatorPortrait
              avatar={stats.self.avatar}
              realmIndex={stats.self.realmIndex}
              physiqueIds={stats.self.physiqueIds}
              size={94}
              uid="cultivate_altar"
            />
            {floats.map((f) => (
              <span
                key={f.id}
                className="animate-float-up pointer-events-none absolute z-20 whitespace-nowrap font-serif text-sm font-black drop-shadow-sm"
                style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color }}
              >
                {f.text}
              </span>
            ))}
          </button>
        </div>

        {/* Meditate Button */}
        <button
          type="button"
          onClick={handleMeditateClick}
          disabled={stats.lifespanExhausted}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all shadow-md ${
            stats.lifespanExhausted
              ? 'bg-parchment-300 text-ink-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-jade-500 to-jade-600 text-parchment-50 hover:brightness-105 active:scale-[0.98]'
          }`}
        >
          <Zap className="h-4 w-4" />
          <span>Meditate / Gather Qi (+{stats.qiPerClick})</span>
        </button>

        {/* Qi Progress Bar & Breakthrough Ritual */}
        <div className="mt-3 text-left">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
            <span className="text-ink-700">
              {Math.floor(state.qi).toLocaleString()} / {stats.realm.qiRequired.toLocaleString()} Qi
            </span>
            <span className="text-jade-600">{Math.round(qiPct)}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/20">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${qiPct}%`,
                background:
                  qiPct >= 100
                    ? 'linear-gradient(90deg, #1f7a5c, #d6a442)'
                    : 'linear-gradient(90deg, #2da079, #1f7a5c)'
              }}
            />
          </div>
        </div>

        {!stats.canBreakthrough && stats.nextRealm && (
          <p className="mt-2 text-[10px] text-ink-600">
            Gather Qi (passively or tap <strong>Meditate</strong>) to 100% to advance to{' '}
            <strong>{stats.nextRealm.name}</strong>.
          </p>
        )}

        {stats.nextRealm ? (
          <button
            type="button"
            onClick={onOpenBreakthrough}
            className={`mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
              stats.canBreakthrough
                ? 'bg-gradient-to-r from-imperial-500 to-cinnabar-500 text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.98]'
                : 'border border-ink-700/20 bg-parchment-200 text-ink-700 hover:bg-parchment-300'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>
              {stats.canBreakthrough
                ? `Breakthrough Ritual → ${stats.nextRealm.shortTag} (${Math.round(stats.breakthroughChance * 100)}%)`
                : `View Breakthrough Odds (${Math.round(stats.breakthroughChance * 100)}%)`}
            </span>
          </button>
        ) : (
          <div className="mt-2.5 rounded-xl border border-imperial-400 bg-imperial-100 py-2 text-xs font-bold text-imperial-600 rare-glow-gold">
            Celestial Sovereignty Achieved!
          </div>
        )}

        {state.breakthroughPillBuff > 0 && (
          <p className="mt-1.5 text-[10px] font-semibold text-imperial-600">
            Active pill &amp; insight buff: +{Math.round(state.breakthroughPillBuff * 100)}% Breakthrough odds
          </p>
        )}
      </section>

      {/* Dao Heart & Karma Alignment Card */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-imperial-600">
              Focus &amp; Alignment
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className={`font-serif text-sm font-bold ${dh.colorClass}`}>
                {dh.label}
              </span>
              <span className={`rounded-full border px-1.5 py-px text-[9px] font-bold ${al.pillClass}`}>
                {al.cnName} • {al.name}
              </span>
            </div>
          </div>
          <span className="shrink-0 font-serif text-sm font-black text-ink-900">
            {dh.value}/100
          </span>
        </div>

        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${dh.value}%`,
              background:
                dh.value >= 85
                  ? 'linear-gradient(90deg, #1f7a5c, #d6a442)'
                  : dh.value >= 60
                    ? '#1f7a5c'
                    : '#b53a2d'
            }}
          />
        </div>
        <p className="mt-1.5 text-[9.5px] text-ink-600 leading-snug">
          Karma <strong>{Math.round(state.karma)}</strong> — {al.description}
        </p>

        <div className="mt-2 grid grid-cols-3 gap-1.5 text-[9.5px] font-bold">
          <button
            type="button"
            disabled={state.spiritStones < 15}
            onClick={() => onAttuneDaoHeart('calm')}
            className={`rounded-lg py-1.5 border transition-all ${
              state.spiritStones >= 15
                ? 'border-imperial-500/45 bg-imperial-100/70 text-imperial-700 hover:bg-imperial-100'
                : 'border-ink-700/10 bg-parchment-300 text-ink-400 cursor-not-allowed'
            }`}
          >
            Calm Incense (15)
          </button>
          <button
            type="button"
            disabled={state.spiritStones < 15}
            onClick={() => onAttuneDaoHeart('righteous')}
            className={`rounded-lg py-1.5 border transition-all ${
              state.spiritStones >= 15
                ? 'border-jade-500/45 bg-jade-100/70 text-jade-800 hover:bg-jade-100'
                : 'border-ink-700/10 bg-parchment-300 text-ink-400 cursor-not-allowed'
            }`}
          >
            Paragon (15)
          </button>
          <button
            type="button"
            disabled={state.spiritStones < 15}
            onClick={() => onAttuneDaoHeart('demonic')}
            className={`rounded-lg py-1.5 border transition-all ${
              state.spiritStones >= 15
                ? 'border-cinnabar-500/45 bg-cinnabar-100/70 text-cinnabar-700 hover:bg-cinnabar-100'
                : 'border-ink-700/10 bg-parchment-300 text-ink-400 cursor-not-allowed'
            }`}
          >
            Reaver (15)
          </button>
        </div>
      </section>

      {/* Combat Power Breakdown */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Swords className="h-4 w-4 text-cinnabar-500" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Combat Power Breakdown</h3>
            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
              title="Why Combat Power changes"
              aria-label="Combat Power Help"
            >
              <HelpCircle className="h-3 w-3" />
            </button>
          </div>
          <span className="font-serif text-base font-black text-cinnabar-600">
            {pb.totalPower.toLocaleString()}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Realm Base</span>
            <span className="font-bold text-ink-900">{pb.realmBase.toLocaleString()}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Cultivation</span>
            <span className="font-bold text-ink-900">+{pb.cultivationBonus.toLocaleString()}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-imperial-100/70 border border-imperial-500/30 px-2 py-1">
            <span className="text-imperial-600 font-semibold">↑ Disciples Fed</span>
            <span className="font-bold text-imperial-600">
              +{pb.discipleTributePower.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Active Method</span>
            <span className="font-bold text-jade-700">+{pb.methodBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Physiques</span>
            <span className="font-bold text-mythic-600">+{pb.physiqueBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">RTS Peaks</span>
            <span className="font-bold text-cinnabar-600">+{pb.territoryBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Channels</span>
            <span className="font-bold text-jade-700">+{pb.meridianBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Relic</span>
            <span className="font-bold text-imperial-600">+{pb.artifactBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Familiar</span>
            <span className="font-bold text-emerald-700">+{pb.beastBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Alignment</span>
            <span className="font-bold text-cinnabar-600">+{pb.alignmentBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Attributes</span>
            <span className="font-bold text-cyan-800">+{pb.attributeBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Class</span>
            <span className="font-bold text-purple-800">+{pb.classBonusPct}%</span>
          </div>
          <div className="col-span-2 flex justify-between rounded-lg bg-imperial-100/60 px-2 py-1">
            <span className="text-imperial-800 font-semibold">System Titles</span>
            <span className="font-bold text-imperial-700">+{pb.titleBonusPct}%</span>
          </div>
        </div>
      </section>
        </>
      )}

      {subTab === 'manuals' && (
      /* Cultivation Methods Pavilion */
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <BookMarked className="h-4 w-4 text-jade-600" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Cultivation Methods</h3>
          </div>
          <span className="text-[9.5px] font-bold text-jade-700">
            {stats.activeMethod.name} Lv.{stats.activeMethodLevel}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {CULTIVATION_METHODS.map((method) => {
            const unlocked = state.unlockedMethodIds.includes(method.id);
            const active = state.activeMethodId === method.id;
            const lv = state.methodLevels[method.id] || 1;
            const evalStats = evaluateMethodStats(method, lv, stats.self.roots);
            const rarity = METHOD_RARITY_STYLES[method.rarity];
            const upgradeCost = getMethodUpgradeCost(method, lv);
            const canUnlock =
              stats.self.realmIndex >= method.minRealmIndex && state.spiritStones >= method.unlockCost;
            const canUpgrade = unlocked && lv < method.maxLevel && state.spiritStones >= upgradeCost;

            return (
              <div
                key={method.id}
                className={`rounded-xl border-2 p-2.5 transition-all ${
                  active
                    ? 'border-jade-500 bg-jade-100/40'
                    : unlocked
                      ? `${rarity.borderClass} bg-parchment-50/95`
                      : 'border-ink-700/15 bg-parchment-200/55 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-[12.5px] font-bold text-ink-900">
                        {method.name}
                      </span>
                      <span className={`rounded-full border px-1.5 py-px text-[8.5px] font-bold ${rarity.pillClass}`}>
                        {rarity.label}
                      </span>
                      {method.element && (
                        <span
                          className="text-[9.5px] font-bold"
                          style={{ color: ELEMENTS[method.element].strokeHex }}
                          title={evalStats.affinityActive ? '+20% Root Affinity Active!' : undefined}
                        >
                          {ELEMENTS[method.element].cn}
                          {evalStats.affinityActive ? '★' : ''}
                        </span>
                      )}
                      {unlocked && (
                        <span className="text-[9.5px] font-bold text-ink-600">Lv.{lv}/{method.maxLevel}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">{method.description}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-bold">
                      <span className="text-jade-700">+{evalStats.qiBonusPct}% Qi</span>
                      <span className="text-cinnabar-600">+{evalStats.powerBonusPct}% Pwr</span>
                      <span className="text-imperial-600">+{evalStats.discipleTributeBonusPct}% Disciple↑</span>
                      <span className="text-mythic-600">+{Math.round(evalStats.breakthroughBonus * 100)}% BT</span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-2">
                  {!unlocked ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-ink-500">
                        <Lock className="h-3 w-3" />
                        Requires {getRealmByIndex(method.minRealmIndex).shortTag}
                      </span>
                      <button
                        type="button"
                        disabled={!canUnlock}
                        onClick={() => onUnlockOrEquipMethod(method.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          canUnlock
                            ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        Learn ({method.unlockCost} Stn)
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onUnlockOrEquipMethod(method.id)}
                        disabled={active}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          active
                            ? 'bg-jade-600 text-parchment-50'
                            : 'border border-jade-500/45 bg-parchment-50 text-jade-700 hover:bg-jade-100'
                        }`}
                      >
                        {active ? 'Equipped' : 'Equip'}
                      </button>
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => onUpgradeMethod(method.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          lv >= method.maxLevel
                            ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                            : canUpgrade
                              ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                              : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        {lv >= method.maxLevel ? 'Maxed' : `Advance (${upgradeCost} Stn)`}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {subTab === 'altar' && (
      <>
      {/* Next Generation Card */}
      <section
        className={`rounded-2xl border p-3 ${
          stats.canFoundNextGeneration
            ? 'border-imperial-500 bg-imperial-100/80 shadow-glow-gold'
            : 'border-ink-700/20 bg-parchment-50/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-sm font-bold text-ink-900 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-imperial-600" />
              <span>Found Next Generation</span>
            </h3>
            <p className="text-[10.5px] text-ink-600 mt-0.5">
              {stats.lifespanExhausted
                ? 'Your lifespan has ended! Choose a Dao Companion to continue your lineage.'
                : stats.canFoundNextGeneration
                  ? 'Milestone reached! Disciples, territories, and methods stay loyal to your heir.'
                  : 'Unlocks at Foundation Establishment - Early or near lifespan limit.'}
            </p>
          </div>
          <button
            type="button"
            disabled={!stats.canFoundNextGeneration}
            onClick={onOpenNextGeneration}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              stats.canFoundNextGeneration
                ? 'bg-imperial-600 text-parchment-50 hover:bg-imperial-500 active:scale-95'
                : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
            }`}
          >
            Reincarnate
          </button>
        </div>
      </section>

      {/* Qi Multiplier Breakdown */}
      <section className="parchment-panel rounded-2xl p-3">
        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-600">
          Cultivation Speed Breakdown (+{stats.qiPerSec.toFixed(1)} Qi/s)
        </h3>
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Spirit Roots</span>
            <span className="font-bold text-jade-600">+{stats.rootBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Active Method</span>
            <span className="font-bold text-jade-600">+{stats.methodQiBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Physiques</span>
            <span className="font-bold text-mythic-600">+{stats.physiqueBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">Ancestors</span>
            <span className="font-bold text-imperial-600">+{stats.ancestralPowerBonusPct}%</span>
          </div>
          <div className="flex justify-between rounded-lg bg-imperial-100/70 px-2 py-1">
            <span className="text-imperial-600 font-semibold">↑ Disciple Qi</span>
            <span className="font-bold text-imperial-600">+{stats.discipleTributeQiPerSec.toFixed(1)}/s</span>
          </div>
          <div className="flex justify-between rounded-lg bg-parchment-200/70 px-2 py-1">
            <span className="text-ink-600">RTS Peaks</span>
            <span className="font-bold text-cinnabar-600">+{stats.territoryQiBonusPct}%</span>
          </div>
        </div>
      </section>

      {/* Alchemy Pavilion */}
      </>
      )}

      {subTab === 'alchemy' && (
      <>
      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-imperial-600" />
              <h3 className="font-serif text-sm font-bold text-ink-900">Cauldron Alchemy</h3>
            </div>
            <p className="text-[9.5px] text-ink-500 mt-0.5">
              Grades: Common (1×) • Uncommon (1.2×) • Rare (1.5×) • Legendary (2×)
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-jade-500/40 bg-jade-100/80 px-2 py-0.5 text-[10px] font-bold text-jade-800">
            <Leaf className="h-3 w-3" />
            {state.spiritHerbs}
          </span>
        </div>
        <p className="mb-2 text-[9.5px] font-semibold text-imperial-700">
          Current Alchemy Mastery: +{stats.alchemyBonusPct}% • Est. High-Grade Boost: +{heavenChance}
        </p>

        <div className="flex flex-col gap-2">
          {BREW_RECIPES.map((recipe) => {
            const affordable =
              state.spiritHerbs >= recipe.herbCost && state.spiritStones >= recipe.stoneCost;
            const maxed =
              recipe.kind === 'breakthrough_buff' && state.breakthroughPillBuff >= 0.45;
            return (
              <div
                key={recipe.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-imperial-500/35 bg-parchment-50/95 p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold text-ink-900">{recipe.name}</span>
                    <span className="text-[9.5px] font-semibold text-ink-500">{recipe.cnName}</span>
                    <span className="rounded-full bg-imperial-100 px-1.5 py-px text-[8.5px] font-bold text-imperial-700">
                      {recipe.shortEffect}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">{recipe.description}</p>
                  <p className="mt-0.5 text-[9px] font-bold text-ink-500">
                    Cost: {recipe.herbCost} Herbs • {recipe.stoneCost} Stones
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!affordable || maxed}
                  onClick={() => onBrewCauldronPill(recipe.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all ${
                    maxed
                      ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                      : affordable
                        ? 'bg-gradient-to-r from-imperial-500 to-cinnabar-500 text-parchment-50 hover:brightness-105 active:scale-95'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                  }`}
                >
                  {maxed ? 'Max' : 'Brew'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="parchment-panel rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <FlaskConical className="h-4 w-4 text-cinnabar-500" />
          <h3 className="font-serif text-sm font-bold text-ink-900">Alchemy Pavilion</h3>
        </div>
        <div className="flex flex-col gap-2">
          {ALCHEMY_PILLS.map((pill) => {
            const affordable = state.spiritStones >= pill.cost;
            const maxed =
              (pill.kind === 'breakthrough' && state.breakthroughPillBuff >= 0.45) ||
              (pill.kind === 'root_purify' && stats.self.roots.length >= 4);
            return (
              <div
                key={pill.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold text-ink-900">{pill.name}</span>
                    <span className="rounded-full bg-jade-100 px-1.5 py-px text-[9px] font-bold text-jade-700">
                      {pill.shortEffect}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-ink-600 leading-snug">{pill.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!affordable || maxed}
                  onClick={() => onBuyPill(pill)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-all ${
                    maxed
                      ? 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                      : affordable
                        ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600 active:scale-95'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                  }`}
                >
                  {maxed ? 'Max' : `${pill.cost} Stn`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}
    </div>
  );
}
