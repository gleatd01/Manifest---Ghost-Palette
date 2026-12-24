import { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Coins,
  HelpCircle,
  Plus,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { ElementType, MonsterOrigin, SpiritSealTier } from '../types/game';
import { V7DerivedStats, V7GameState } from '../types/v7';
import {
  getBeastTrainCost,
  getDisciplePromoteCost,
  getDiscipleRecruitCost
} from '../hooks/useSimpleGameState';
import { getPlaneDef, getPlaneRecPower, makeNodeStarKey, PLANES } from '../data/planes';
import { ELEMENT_LIST, ELEMENTS } from '../data/realms';
import {
  formatCompactNumber,
  getMonsterEvalBonuses,
  getMonsterXpRequired,
  MONSTER_ORIGIN_META,
  SPIRIT_SEALS,
  WILD_MONSTER_MAP,
  WILD_MONSTERS
} from '../data/worldJourney';
import { CultivatorPortrait } from './CultivatorPortrait';
import { MonsterEmblemSvg } from './WorldMapSvg';

export type DrawerKind = 'cultivate' | 'disciples' | 'team' | 'help' | null;

interface DrawerFrameProps {
  title: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}

function DrawerFrame({ title, icon, onClose, children }: DrawerFrameProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-ink-900/55 sm:p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="parchment-panel ink-brush-border animate-slide-up flex max-h-[82dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink-700/15 bg-parchment-50/95 px-4 py-3">
          <div className="flex items-center gap-2">
            {icon}
            <h2 className="font-serif text-base font-bold text-ink-900">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200 text-ink-700 hover:bg-parchment-300"
            aria-label={`Close ${title}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scroll-paper flex-1 space-y-3 overflow-y-auto p-3.5">{children}</div>
      </div>
    </div>
  );
}

interface CultivateDrawerProps {
  state: V7GameState;
  stats: V7DerivedStats;
  onClose: () => void;
  onMeditateTap: () => void;
  onCompositeSpoils: () => void;
  onBreakthrough: () => void;
  onSetElement: (el: ElementType) => void;
  onTriggerAscension: () => void;
}

export function CultivateDrawer({
  state,
  stats,
  onClose,
  onMeditateTap,
  onCompositeSpoils,
  onBreakthrough,
  onSetElement,
  onTriggerAscension
}: CultivateDrawerProps) {
  const qiPct = Math.min(100, (state.qi / Math.max(1, stats.stageQiRequired)) * 100);
  const [floatSeq, setFloatSeq] = useState(0);

  return (
    <DrawerFrame
      title="Cultivate & Ascend"
      icon={<Sparkles className="h-4 w-4 text-jade-600" />}
      onClose={onClose}
    >
      {/* Active Stage Progress */}
      <section className="rounded-xl border border-jade-500/35 bg-parchment-50 p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
              {stats.plane.name} ({stats.plane.curveLabel})
            </div>
            <div className="font-serif text-sm font-bold text-ink-900">
              Stage {state.stageIndex + 1}/10 • {stats.stageName}
            </div>
          </div>
          <span className="rounded-full border border-imperial-500/45 bg-imperial-100 px-2 py-0.5 text-[10px] font-bold text-imperial-600">
            ×{stats.ascensionMult.toFixed(1)} Asc.
          </span>
        </div>

        <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-ink-900/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-jade-600 to-jade-400 transition-all duration-200"
            style={{ width: `${qiPct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-bold text-ink-600">
          <span>Qi: {formatCompactNumber(state.qi)} / {formatCompactNumber(stats.stageQiRequired)}</span>
          <span className="text-jade-700">
            Passive: +{stats.passiveQiPerSec.toFixed(1)}/s
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setFloatSeq((s) => s + 1);
              onMeditateTap();
            }}
            className="relative rounded-xl bg-gradient-to-b from-jade-500 to-jade-600 py-2.5 text-xs font-extrabold text-parchment-50 shadow active:scale-95"
          >
            Gather Qi (+{formatCompactNumber(stats.tapQiGain)})
            {state.preferences.showFloatingText && floatSeq > 0 && (
              <span
                key={floatSeq}
                className="animate-float-up pointer-events-none absolute left-1/2 top-0 text-[11px] font-black text-amber-300"
              >
                +{formatCompactNumber(stats.tapQiGain)}
              </span>
            )}
          </button>
          <button
            type="button"
            disabled={!stats.canBreakthrough}
            onClick={onBreakthrough}
            className={`rounded-xl py-2.5 text-xs font-extrabold shadow transition-transform active:scale-95 ${
              stats.canBreakthrough
                ? 'bg-gradient-to-b from-amber-500 to-imperial-600 text-parchment-50 animate-qi-pulse'
                : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
            }`}
          >
            {stats.nextStageName ? 'Breakthrough' : 'Stage Peak (10)'}
          </button>
        </div>
        <p className="mt-1.5 text-[9.5px] text-ink-500">
          Passive meditation is intentionally steady. Defeating foes and compositing Spoils progresses <strong>6×–12× faster</strong>!
        </p>
      </section>

      {/* Spoils Compositor */}
      <section className="rounded-xl border border-imperial-500/45 bg-imperial-100/45 p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-extrabold text-ink-900">Spoils Crucible</div>
            <div className="text-[10px] text-ink-600">
              Banked from victories • Active Power: <strong>{formatCompactNumber(stats.effectiveCompositedPower)}</strong>
            </div>
            {state.compositedPower > stats.vesselPowerCap && (
              <div className="mt-0.5 text-[9.5px] font-semibold text-amber-800">
                Vessel soft-cap ({formatCompactNumber(stats.vesselPowerCap)}) reached — Break Through to unleash full stored power ({formatCompactNumber(state.compositedPower)})!
              </div>
            )}
          </div>
          <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[9.5px] font-bold text-amber-900">
            Streak {state.winStreak}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center text-[10.5px] font-bold">
          <div className="rounded-lg bg-parchment-50 p-1.5 border border-ink-700/10">
            <div className="text-ink-500">Banked Qi</div>
            <div className="text-jade-700">+{formatCompactNumber(state.spoilsQiBank)}</div>
          </div>
          <div className="rounded-lg bg-parchment-50 p-1.5 border border-ink-700/10">
            <div className="text-ink-500">Banked Power</div>
            <div className="text-amber-700">+{formatCompactNumber(state.spoilsPowerBank)}</div>
          </div>
        </div>
        <button
          type="button"
          disabled={state.spoilsQiBank <= 0 && state.spoilsPowerBank <= 0}
          onClick={onCompositeSpoils}
          className={`mt-2 w-full rounded-xl py-2 text-xs font-extrabold shadow ${
            state.spoilsQiBank > 0 || state.spoilsPowerBank > 0
              ? 'bg-gradient-to-r from-amber-500 to-imperial-600 text-parchment-50 hover:brightness-105'
              : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
          }`}
        >
          Composite Spoils Now
        </button>
      </section>

      {/* Element Attunement */}
      <section className="rounded-xl border border-ink-700/15 bg-parchment-50 p-3">
        <div className="text-xs font-bold text-ink-900">Element Attunement</div>
        <p className="text-[9.5px] text-ink-500">
          Wood → Earth → Water → Fire → Metal → Wood (+45% Elemental Slash)
        </p>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {ELEMENT_LIST.map((el) => {
            const meta = ELEMENTS[el];
            const active = state.playerElement === el;
            return (
              <button
                key={el}
                type="button"
                onClick={() => onSetElement(el)}
                className={`rounded-lg border py-1.5 text-[10px] font-bold transition-transform active:scale-95 ${
                  active
                    ? `${meta.bgClass} ${meta.textClass} ${meta.borderClass} ring-2 ring-amber-400`
                    : 'border-ink-700/15 bg-parchment-100 text-ink-600'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ascension Roadmap */}
      <section className="rounded-xl border border-mythic-500/35 bg-mythic-100/30 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs font-extrabold text-mythic-600">Ascension Planes (^1 → ^6)</div>
          {stats.canAscend && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerAscension();
              }}
              className="rounded-lg bg-mythic-600 px-2.5 py-1 text-[10px] font-extrabold text-parchment-50"
            >
              Challenge Gate!
            </button>
          )}
        </div>
        <div className="space-y-1">
          {PLANES.map((p) => {
            const reached = p.index <= state.highestPlaneIndex;
            const current = p.index === state.planeIndex;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-lg border px-2 py-1 text-[10px] ${
                  current
                    ? 'border-mythic-500 bg-parchment-50 font-bold text-ink-900'
                    : reached
                      ? 'border-jade-500/30 bg-jade-100/40 text-ink-800'
                      : 'border-ink-700/10 bg-parchment-200/60 text-ink-500'
                }`}
              >
                <span>
                  {p.index + 1}. {p.name} ({p.campaignZones} zones)
                </span>
                <span className="font-mono font-bold">{p.curveLabel}</span>
              </div>
            );
          })}
        </div>
      </section>
    </DrawerFrame>
  );
}

interface DisciplesDrawerProps {
  state: V7GameState;
  stats: V7DerivedStats;
  onClose: () => void;
  onRecruit: () => void;
  onAssignZone: (discipleId: string, zoneKey: string | null) => void;
  onAutoAssign: () => void;
  onPromote: (discipleId: string) => void;
}

export function DisciplesDrawer({
  state,
  stats,
  onClose,
  onRecruit,
  onAssignZone,
  onAutoAssign,
  onPromote
}: DisciplesDrawerProps) {
  const recruitCost = getDiscipleRecruitCost(state.disciples.length);
  const canRecruit =
    state.disciples.length < stats.discipleCap && state.spiritStones >= recruitCost;

  const clearedZones = useMemo(() => {
    const out: { zoneKey: string; label: string; stars: number }[] = [];
    for (const [k, stars] of Object.entries(state.zoneStars)) {
      if (stars >= 1 && k.endsWith(':G')) {
        const zKey = k.slice(0, -2);
        const [pStr, zStr] = zKey.split(':');
        const pIdx = Number(pStr);
        const zNum = Number(zStr);
        const p = getPlaneDef(pIdx);
        out.push({
          zoneKey: zKey,
          label: `${p.name} Z${zNum} (${stars === 3 ? '3★ +50%' : `${stars}★`})`,
          stars
        });
      }
    }
    if (out.length === 0) {
      out.push({
        zoneKey: `${state.planeIndex}:1`,
        label: `${stats.plane.name} Z1 (Patrol)`,
        stars: 0
      });
    }
    return out;
  }, [state.zoneStars, state.planeIndex, stats.plane.name]);

  return (
    <DrawerFrame
      title={`Disciples (${state.disciples.length}/${stats.discipleCap})`}
      icon={<Users className="h-4 w-4 text-jade-600" />}
      onClose={onClose}
    >
      <section className="rounded-xl border border-jade-500/35 bg-jade-100/35 p-3">
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
          <div className="rounded-lg bg-parchment-50 p-1.5">
            <div className="text-ink-500">Qi / sec</div>
            <div className="text-jade-700">+{stats.discipleQiPerSec.toFixed(1)}</div>
          </div>
          <div className="rounded-lg bg-parchment-50 p-1.5">
            <div className="text-ink-500">Stones / min</div>
            <div className="text-amber-700">+{formatCompactNumber(stats.discipleStonePerMin)}</div>
          </div>
          <div className="rounded-lg bg-parchment-50 p-1.5">
            <div className="text-ink-500">Power Tribute</div>
            <div className="text-ink-900">+{formatCompactNumber(stats.disciplePowerBonus)}</div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canRecruit}
            onClick={onRecruit}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold shadow ${
              canRecruit
                ? 'bg-jade-600 text-parchment-50 hover:bg-jade-500'
                : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Recruit ({formatCompactNumber(recruitCost)})</span>
          </button>
          <button
            type="button"
            disabled={state.disciples.length === 0}
            onClick={onAutoAssign}
            className="rounded-xl border border-ink-700/20 bg-parchment-50 py-2 text-[11px] font-bold text-ink-800 hover:bg-parchment-200 disabled:opacity-50"
          >
            Auto-Assign Best
          </button>
        </div>
        <p className="mt-1.5 text-[9.5px] text-ink-600">
          Assign disciples to cleared zones — <strong>3★ Boss zones</strong> grant <strong>+50% yield</strong> and show disciples working right on your map!
        </p>
      </section>

      {state.disciples.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-700/20 bg-parchment-50 p-6 text-center text-xs text-ink-500">
          No disciples yet. Recruit your first disciple to start farming cleared zones while you explore!
        </div>
      ) : (
        <div className="space-y-2">
          {state.disciples.map((d) => {
            const promoteCost = getDisciplePromoteCost(d.level);
            const canPromote = state.spiritStones >= promoteCost;
            const parsed = d.assignedZoneKey ? d.assignedZoneKey.split(':') : null;
            const rec = parsed ? getPlaneRecPower(Number(parsed[0]), Number(parsed[1])) : 100;
            const bossStar = parsed
              ? state.zoneStars[makeNodeStarKey(Number(parsed[0]), Number(parsed[1]), 'G')] || 0
              : 0;
            return (
              <div
                key={d.id}
                className="rounded-xl border border-ink-700/15 bg-parchment-50 p-2.5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <CultivatorPortrait avatar={d.avatar} realmIndex={Math.min(10, d.level)} size={42} uid={d.id} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-serif text-xs font-bold text-ink-900">
                        {d.name}
                      </span>
                      <span className={`rounded-full border px-1.5 text-[8.5px] font-bold ${ELEMENTS[d.element].bgClass} ${ELEMENTS[d.element].textClass} ${ELEMENTS[d.element].borderClass}`}>
                        Lv.{d.level}
                      </span>
                    </div>
                    <div className="text-[9.5px] text-ink-500">
                      Rec {formatCompactNumber(rec)} {bossStar >= 3 ? '• 3★ Bonus!' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canPromote}
                    onClick={() => onPromote(d.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                      canPromote
                        ? 'bg-imperial-500 text-parchment-50 hover:bg-imperial-600'
                        : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="h-3 w-3" />
                    <span>{formatCompactNumber(promoteCost)}</span>
                  </button>
                </div>

                <select
                  value={d.assignedZoneKey || ''}
                  onChange={(e) => onAssignZone(d.id, e.target.value || null)}
                  className="w-full rounded-lg border border-ink-700/20 bg-parchment-100 px-2 py-1 text-[10.5px] font-semibold text-ink-800"
                >
                  <option value="">Meditation Hall (idle)</option>
                  {clearedZones.map((cz) => (
                    <option key={cz.zoneKey} value={cz.zoneKey}>
                      {cz.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      )}
    </DrawerFrame>
  );
}

interface TeamDrawerProps {
  state: V7GameState;
  stats: V7DerivedStats;
  onClose: () => void;
  onBuySeal: (tier: SpiritSealTier, qty?: number) => void;
  onTrainBeast: () => void;
  onReleaseBeast: () => void;
}

export function TeamDrawer({
  state,
  stats,
  onClose,
  onBuySeal,
  onTrainBeast,
  onReleaseBeast
}: TeamDrawerProps) {
  const [originFilter, setOriginFilter] = useState<MonsterOrigin | 'all'>('all');
  const beastEval = state.bondedBeast ? getMonsterEvalBonuses(state.bondedBeast) : null;
  const beastTrainCost = state.bondedBeast ? getBeastTrainCost(state.bondedBeast.level) : 0;
  const bestiarySet = new Set(state.bestiarySpeciesIds);

  const filteredSpecies = useMemo(
    () =>
      originFilter === 'all'
        ? WILD_MONSTERS
        : WILD_MONSTERS.filter((m) => m.origin === originFilter),
    [originFilter]
  );

  return (
    <DrawerFrame
      title="Spirit Beast, Seals & Bestiary"
      icon={<BookOpen className="h-4 w-4 text-mythic-600" />}
      onClose={onClose}
    >
      {/* Bonded Spirit Beast (Strict max 1!) */}
      <section className="rounded-xl border border-mythic-500/40 bg-mythic-100/35 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-mythic-600">
            Bonded Spirit Beast (Max 1)
          </span>
          <span className="text-[10px] font-bold text-ink-600">
            Stones: <Coins className="inline h-3 w-3 text-amber-600" /> {formatCompactNumber(state.spiritStones)}
          </span>
        </div>

        {state.bondedBeast && beastEval ? (
          <div className="mt-2 flex items-center gap-3">
            <MonsterEmblemSvg
              archetype={beastEval.species.archetype}
              accentHex={beastEval.species.accentHex}
              isRadiant={state.bondedBeast.isRadiant}
              size={62}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="truncate font-serif text-xs font-bold text-ink-900">
                  {state.bondedBeast.isRadiant ? 'Radiant ' : ''}
                  {beastEval.stageName}
                </span>
                <span className={`rounded-full border px-1.5 text-[8.5px] font-bold ${MONSTER_ORIGIN_META[beastEval.species.origin].pillClass}`}>
                  {MONSTER_ORIGIN_META[beastEval.species.origin].shortLabel}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-jade-700">
                Lv.{state.bondedBeast.level} • +{beastEval.powerBonusPct}% Power • +{beastEval.qiBonusPct}% Qi/s
              </div>
              <div className="text-[9.5px] text-ink-500">
                XP {state.bondedBeast.xp} / {getMonsterXpRequired(state.bondedBeast.level)}
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <button
                  type="button"
                  disabled={state.spiritStones < beastTrainCost}
                  onClick={onTrainBeast}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                    state.spiritStones >= beastTrainCost
                      ? 'bg-mythic-600 text-parchment-50'
                      : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                  }`}
                >
                  Train ({formatCompactNumber(beastTrainCost)})
                </button>
                <button
                  type="button"
                  onClick={onReleaseBeast}
                  className="rounded-lg border border-ink-700/20 bg-parchment-50 px-2 py-1 text-[10px] font-bold text-ink-600"
                >
                  Release
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-1.5 text-[11px] text-ink-600">
            No Spirit Beast bonded yet. Walk into tall grass on the map, weaken a wild monster, and throw a Spirit Seal!
          </p>
        )}
      </section>

      {/* Spirit Seal Shop */}
      <section className="rounded-xl border border-ink-700/15 bg-parchment-50 p-3">
        <div className="text-xs font-bold text-ink-900">Spirit Seals &amp; Herbs</div>
        <div className="mt-1 text-[10px] text-ink-500">
          Spirit Herbs owned: <strong>{state.spiritHerbs}</strong> (heals +45% HP in battle)
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {SPIRIT_SEALS.map((seal) => {
            const count = state.spiritSeals[seal.tier] || 0;
            const canBuy = state.spiritStones >= seal.costStones;
            return (
              <div key={seal.tier} className="rounded-xl border border-ink-700/15 bg-parchment-100 p-2 text-center">
                <div className="text-[10px] font-extrabold text-ink-900">
                  {seal.name.split(' ')[0]}
                </div>
                <div className="text-[9px] text-ink-500">
                  {seal.catchMult}× • ×{count}
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuySeal(seal.tier, 1)}
                  className={`mt-1 w-full rounded-lg py-1 text-[9.5px] font-bold ${
                    canBuy
                      ? 'bg-jade-600 text-parchment-50'
                      : 'bg-parchment-200 text-ink-400 cursor-not-allowed'
                  }`}
                >
                  Buy ({seal.costStones})
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 64-Species Mythic Bestiary */}
      <section className="rounded-xl border border-ink-700/15 bg-parchment-50 p-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-ink-900">
            Mythic Bestiary ({stats.bestiaryBonusPct}/64)
          </div>
          <span className="text-[10px] font-bold text-jade-700">+{stats.bestiaryBonusPct}% Power</span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {(['all', 'china', 'europe', 'america', 'dnd'] as const).map((orig) => (
            <button
              key={orig}
              type="button"
              onClick={() => setOriginFilter(orig)}
              className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${
                originFilter === orig
                  ? 'border-ink-900 bg-ink-900 text-parchment-50'
                  : 'border-ink-700/20 bg-parchment-100 text-ink-600'
              }`}
            >
              {orig === 'all' ? 'All (64)' : MONSTER_ORIGIN_META[orig].shortLabel}
            </button>
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {filteredSpecies.map((sp) => {
            const caught = bestiarySet.has(sp.id);
            const isActive = state.bondedBeast?.speciesId === sp.id;
            return (
              <div
                key={sp.id}
                title={caught ? `${sp.name} (${MONSTER_ORIGIN_META[sp.origin].label})` : 'Undiscovered'}
                className={`flex flex-col items-center rounded-lg border p-1 text-center ${
                  isActive
                    ? 'border-mythic-500 bg-mythic-100/60'
                    : caught
                      ? 'border-jade-500/35 bg-jade-100/25'
                      : 'border-ink-700/10 bg-parchment-200/50 opacity-65'
                }`}
              >
                <MonsterEmblemSvg
                  archetype={sp.archetype}
                  accentHex={sp.accentHex}
                  silhouette={!caught}
                  size={34}
                />
                <div className="mt-0.5 w-full truncate text-[8px] font-bold text-ink-800">
                  {caught ? WILD_MONSTER_MAP[sp.id]?.name.split(' ').slice(-1)[0] : '???'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </DrawerFrame>
  );
}

export function SimpleHelpModal({ onClose }: { onClose: () => void }) {
  return (
    <DrawerFrame
      title="Quick Guide"
      icon={<HelpCircle className="h-4 w-4 text-jade-600" />}
      onClose={onClose}
    >
      <div className="space-y-2.5 text-xs leading-relaxed text-ink-700">
        <div className="rounded-xl border border-jade-500/30 bg-jade-100/35 p-2.5">
          <strong className="text-ink-900">1. Walk &amp; Conquer Zones:</strong> Tap any tile, pedestal, or chest (or use the D-pad / Arrow keys) to walk. Clear Spots <strong>1, 2, and 3</strong> to unseal the Boss Pagoda <strong>G</strong>. Earn <strong>1–3 Stars</strong> for speed &amp; remaining HP!
        </div>
        <div className="rounded-xl border border-imperial-500/35 bg-imperial-100/40 p-2.5">
          <strong className="text-ink-900">2. Composite Spoils (Fastest Growth):</strong> Passive meditation is slow by design. Defeating foes banks <strong>Spoils Qi &amp; Power</strong> multiplied by your <strong>Win Streak (up to ×2.5)</strong>. Composite them right after victory or inside <em>Cultivate</em> for <strong>6×–12× faster growth</strong>!
        </div>
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-50 p-2.5">
          <strong className="text-ink-900">3. Turn-Based JRPG Battles:</strong> Use <strong>Strike</strong> to build Spirit MP, spend MP on <strong>Elemental Slash</strong>, <strong>Armor Shatter</strong>, <strong>Dual Tech</strong>, or <strong>Lotus Mend</strong>, and <strong>Guard</strong> when you see a Charged Ultimate warning to block <strong>80%</strong> and counter +60%!
        </div>
        <div className="rounded-xl border border-mythic-500/30 bg-mythic-100/30 p-2.5">
          <strong className="text-ink-900">4. 1 Spirit Beast + Disciples:</strong> Walk into tall grass to encounter <strong>64 mythic legends</strong> (Chinese, European, American, D&amp;D). Weaken &amp; catch with Spirit Seals (1 bonded beast max; catching a new one lets you swap or keep for your Bestiary). Assign <strong>Disciples</strong> to cleared 3★ zones for +50% passive yield!
        </div>
        <div className="rounded-xl border border-cinnabar-500/30 bg-cinnabar-100/35 p-2.5">
          <strong className="text-ink-900">5. Six Ascension Planes (^1 → ^6):</strong> Reach Stage 10 and clear Zone 100 on Earth Plane to open the <strong>Ascension Gate</strong>. Defeat the 3-phase Guardian to enter <em>Verdant Mirror (^2)</em> and beyond — each plane resets your cultivation stage with a permanent Ascension Multiplier!
        </div>
      </div>
    </DrawerFrame>
  );
}
