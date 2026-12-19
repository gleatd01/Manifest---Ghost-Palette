import { useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Coins,
  Flag,
  Pickaxe,
  Plus,
  Swords,
  Trash2,
  Users
} from 'lucide-react';
import {
  DerivedCultivationStats,
  Disciple,
  DiscipleAssignment,
  GameState
} from '../types/game';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import {
  DISCIPLE_ASSIGNMENTS,
  getDiscipleQiRequired,
  getDiscipleRecruitCost
} from '../data/disciples';
import { CultivatorPortrait } from './CultivatorPortrait';

interface DisciplesPanelProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onRecruitDisciple: (masterId: 'self' | string, tier: 1 | 2) => void;
  onSetAssignment: (discipleId: string, assignment: DiscipleAssignment, territoryId?: string) => void;
  onPromoteDisciple: (discipleId: string) => void;
  onDismissDisciple: (discipleId: string) => void;
}

type SubTab = 'pyramid' | 'territories';

const ASSIGN_ORDER: DiscipleAssignment[] = ['tribute', 'cultivate', 'mine', 'raid'];

export function DisciplesPanel({
  state,
  stats,
  onRecruitDisciple,
  onSetAssignment,
  onPromoteDisciple,
  onDismissDisciple
}: DisciplesPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('pyramid');
  const [expandedMasters, setExpandedMasters] = useState<Record<string, boolean>>({});

  const directDisciples = state.disciples.filter((d) => d.tier === 1);
  const grandDisciples = state.disciples.filter((d) => d.tier === 2);
  const recruitCostT1 = getDiscipleRecruitCost(directDisciples.length, 1);
  const canRecruitT1 = directDisciples.length < stats.discipleCap && state.spiritStones >= recruitCostT1;
  const conqueredCount = state.territories.filter((t) => t.conquered).length;

  const toggleExpand = (id: string) => {
    setExpandedMasters((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderAssignmentButtons = (disc: Disciple) => (
    <div className="mt-2 grid grid-cols-4 gap-1">
      {ASSIGN_ORDER.map((asgnId) => {
        const meta = DISCIPLE_ASSIGNMENTS[asgnId];
        const active = disc.assignment === asgnId;
        return (
          <button
            key={asgnId}
            type="button"
            onClick={() => onSetAssignment(disc.id, asgnId)}
            title={meta.hint}
            className={`rounded-lg py-1 text-[9.5px] font-bold border transition-all ${
              active
                ? asgnId === 'tribute'
                  ? 'border-imperial-500 bg-imperial-100 text-imperial-600'
                  : asgnId === 'raid'
                    ? 'border-cinnabar-500 bg-cinnabar-100 text-cinnabar-600'
                    : asgnId === 'mine'
                      ? 'border-amber-500 bg-amber-100 text-amber-900'
                      : 'border-jade-500 bg-jade-100 text-jade-700'
                : 'border-ink-700/15 bg-parchment-200/70 text-ink-600 hover:bg-parchment-300'
            }`}
          >
            {meta.shortLabel}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Master Pyramid Upward Tribute Banner */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-imperial-600">
              <Users className="h-3.5 w-3.5" />
              <span>Peak Master Hierarchy</span>
            </div>
            <h2 className="font-serif text-base font-bold text-ink-900 mt-0.5">
              Disciples Feed Upward
            </h2>
          </div>
          <button
            type="button"
            disabled={!canRecruitT1}
            onClick={() => onRecruitDisciple('self', 1)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-[10.5px] font-bold transition-all ${
              canRecruitT1
                ? 'bg-gradient-to-r from-jade-500 to-jade-600 text-parchment-50 shadow-sm hover:brightness-105 active:scale-95'
                : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {directDisciples.length >= stats.discipleCap
                ? 'Cap Full'
                : `Recruit (${recruitCostT1})`}
            </span>
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[10px]">
          <div className="rounded-lg border border-imperial-500/30 bg-imperial-100/55 px-2 py-1.5">
            <div className="flex items-center gap-0.5 font-semibold text-imperial-600">
              <ArrowUpRight className="h-3 w-3" />
              <span>Power Fed ↑</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">
              +{stats.discipleTributePower.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-jade-500/30 bg-jade-100/55 px-2 py-1.5">
            <div className="flex items-center gap-0.5 font-semibold text-jade-700">
              <ArrowUpRight className="h-3 w-3" />
              <span>Qi Fed ↑</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">
              +{stats.discipleTributeQiPerSec.toFixed(1)}/s
            </div>
          </div>
          <div className="rounded-lg border border-ink-700/15 bg-parchment-200/80 px-2 py-1.5">
            <div className="flex items-center gap-0.5 font-semibold text-ink-600">
              <Coins className="h-3 w-3" />
              <span>Stones/m</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">
              +{(stats.discipleStonePerMin + stats.territoryStonePerMin).toLocaleString()}
            </div>
          </div>
        </div>

        <p className="mt-2 text-[9.5px] text-ink-500">
          Direct: <strong>{directDisciples.length}/{stats.discipleCap}</strong> • Grand-Disciples:{' '}
          <strong>{grandDisciples.length}</strong> • Breakthrough Formation:{' '}
          <strong className="text-jade-700">+{Math.round(stats.discipleBreakthroughBonus * 100)}%</strong>
        </p>
      </section>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1">
        <button
          type="button"
          onClick={() => setSubTab('pyramid')}
          className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
            subTab === 'pyramid'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          Disciples ({directDisciples.length + grandDisciples.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('territories')}
          className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
            subTab === 'territories'
              ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
              : 'text-ink-500 hover:text-ink-900'
          }`}
        >
          RTS Peaks ({conqueredCount}/{state.territories.length})
        </button>
      </div>

      {subTab === 'pyramid' ? (
        directDisciples.length === 0 ? (
          <section className="parchment-panel rounded-2xl p-5 text-center">
            <Users className="mx-auto h-8 w-8 text-ink-400 mb-2" />
            <h3 className="font-serif text-sm font-bold text-ink-900">Empty Courtyard</h3>
            <p className="mt-1 text-[11px] text-ink-600 leading-relaxed">
              Recruit your first disciple above! Every disciple cultivates automatically, mines Spirit Stones,
              raids RTS spirit peaks, and feeds <strong>Power &amp; Qi upward</strong> into you.
            </p>
          </section>
        ) : (
          <div className="flex flex-col gap-2.5">
            {directDisciples.map((disc) => {
              const realm = getRealmByIndex(disc.realmIndex);
              const qiReq = getDiscipleQiRequired(disc.realmIndex);
              const qiPct = Math.min(100, (disc.qi / Math.max(1, qiReq)) * 100);
              const canManualBt = disc.qi >= qiReq && disc.realmIndex < stats.self.realmIndex;
              const effPower = stats.discipleEffectivePowers[disc.id] || disc.power;
              const tribPower = stats.discipleTributePowerById[disc.id] || 0;
              const children = grandDisciples.filter((g) => g.masterId === disc.id);
              const canTakeGrand = disc.realmIndex >= 3;
              const t2Cost = getDiscipleRecruitCost(grandDisciples.length, 2);
              const isExpanded = Boolean(expandedMasters[disc.id]);

              return (
                <section
                  key={disc.id}
                  className="parchment-panel rounded-2xl p-3 border border-ink-700/15"
                >
                  <div className="flex items-start gap-2.5">
                    <CultivatorPortrait
                      avatar={disc.avatar}
                      realmIndex={disc.realmIndex}
                      physiqueIds={disc.physiqueIds}
                      size={48}
                      uid={`disc_${disc.id}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-serif text-[13px] font-bold text-ink-900 truncate">
                          {disc.name}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-imperial-100 border border-imperial-500/40 px-1.5 py-px text-[9px] font-bold text-imperial-600">
                          ↑ +{tribPower.toLocaleString()} Pwr
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-[9.5px] text-ink-500 mt-0.5">
                        <span
                          className="rounded px-1.5 py-px text-[8.5px] font-bold text-parchment-50"
                          style={{ backgroundColor: realm.robeAccentHex }}
                        >
                          {realm.shortTag}
                        </span>
                        <span>Pwr {effPower.toLocaleString()}</span>
                        <span>•</span>
                        <span>Apt ×{disc.potential.toFixed(2)}</span>
                        {disc.roots.slice(0, 2).map((r) => (
                          <span
                            key={r}
                            className="font-bold"
                            style={{ color: ELEMENTS[r].strokeHex }}
                          >
                            {ELEMENTS[r].cn}
                          </span>
                        ))}
                      </div>

                      {/* Qi bar + manual breakthrough button */}
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                          <div
                            className="h-full rounded-full bg-jade-500 transition-all duration-300"
                            style={{ width: `${qiPct}%` }}
                          />
                        </div>
                        {canManualBt ? (
                          <button
                            type="button"
                            onClick={() => onPromoteDisciple(disc.id)}
                            className="shrink-0 rounded bg-imperial-500 px-1.5 py-px text-[8.5px] font-bold text-parchment-50 hover:bg-imperial-600"
                          >
                            Advance!
                          </button>
                        ) : (
                          <span className="shrink-0 text-[8.5px] font-semibold text-ink-500">
                            {Math.round(qiPct)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {renderAssignmentButtons(disc)}

                  {/* Raid target selector when assigned to raid */}
                  {disc.assignment === 'raid' && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Swords className="h-3 w-3 shrink-0 text-cinnabar-500" />
                      <select
                        value={disc.assignedTerritoryId || ''}
                        onChange={(e) => onSetAssignment(disc.id, 'raid', e.target.value)}
                        className="flex-1 rounded-lg border border-ink-700/20 bg-parchment-50 px-2 py-1 text-[10px] font-semibold text-ink-800"
                      >
                        {state.territories.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.conquered ? `✓ ${t.name}` : `${t.name} (${Math.round(t.progress)}%)`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Grand-Disciple sub-tier controls */}
                  <div className="mt-2 flex items-center justify-between border-t border-ink-700/10 pt-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(disc.id)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-ink-600 hover:text-ink-900"
                    >
                      {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      <span>
                        Grand-Disciples: {children.length}/{stats.grandDiscipleCapPerElder}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {canTakeGrand && children.length < stats.grandDiscipleCapPerElder && (
                        <button
                          type="button"
                          disabled={state.spiritStones < t2Cost}
                          onClick={() => onRecruitDisciple(disc.id, 2)}
                          className={`rounded-md px-2 py-0.5 text-[9.5px] font-bold ${
                            state.spiritStones >= t2Cost
                              ? 'bg-jade-600 text-parchment-50 hover:bg-jade-500'
                              : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                          }`}
                        >
                          + Apprentice ({t2Cost})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDismissDisciple(disc.id)}
                        className="rounded-md p-1 text-ink-400 hover:bg-cinnabar-100 hover:text-cinnabar-600"
                        title="Dismiss disciple"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {!canTakeGrand && isExpanded && (
                    <p className="mt-1.5 rounded-lg bg-parchment-200/70 px-2 py-1 text-[9.5px] italic text-ink-500">
                      Reach <strong>Qi Refining I</strong> on {disc.name} to unlock Tier-2 Grand-Disciples feeding upward!
                    </p>
                  )}

                  {isExpanded && children.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-l-2 border-jade-500/40 pl-2.5">
                      {children.map((child) => {
                        const cRealm = getRealmByIndex(child.realmIndex);
                        const cUp = stats.discipleTributePowerById[child.id] || 0;
                        return (
                          <div
                            key={child.id}
                            className="rounded-xl border border-ink-700/10 bg-parchment-50/90 p-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-ink-900 truncate">
                                  {child.name}
                                  <span className="ml-1.5 text-[9px] font-semibold text-ink-500">
                                    {cRealm.shortTag}
                                  </span>
                                </div>
                                <div className="text-[9px] text-jade-700 font-semibold">
                                  Feeds ↑ +{cUp.toLocaleString()} Pwr into {disc.name}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDismissDisciple(child.id)}
                                className="rounded p-1 text-ink-400 hover:text-cinnabar-600"
                                title="Dismiss grand-disciple"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                            {renderAssignmentButtons(child)}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )
      ) : (
        /* RTS Spirit Territories Sub-tab */
        <div className="flex flex-col gap-2.5">
          {state.territories.map((terr) => {
            const assignedRaiders = state.disciples.filter(
              (d) => d.assignment === 'raid' && d.assignedTerritoryId === terr.id
            );
            const squadPower = assignedRaiders.reduce(
              (sum, d) => sum + (stats.discipleEffectivePowers[d.id] || d.power),
              0
            );
            const candidateToSend = state.disciples.find(
              (d) => !(d.assignment === 'raid' && d.assignedTerritoryId === terr.id)
            );

            return (
              <section
                key={terr.id}
                className={`rounded-2xl border p-3 ${
                  terr.conquered
                    ? 'border-imperial-500/60 bg-imperial-100/40'
                    : 'parchment-panel border-ink-700/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Flag
                        className={`h-3.5 w-3.5 ${
                          terr.conquered ? 'text-imperial-600' : 'text-cinnabar-500'
                        }`}
                      />
                      <h3 className="font-serif text-[13px] font-bold text-ink-900">
                        {terr.name}
                      </h3>
                      <span className="text-[10px] text-ink-500">{terr.cnName}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-ink-600">{terr.description}</p>
                  </div>
                  {terr.conquered ? (
                    <span className="shrink-0 rounded-full bg-imperial-500 px-2 py-0.5 text-[9px] font-bold text-parchment-50">
                      Held
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-parchment-200 px-2 py-0.5 text-[9px] font-bold text-ink-700">
                      Req {terr.requiredPower.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                    +{terr.rewardStonesPerMin} Stones/m
                  </span>
                  <span className="rounded-full bg-jade-100 px-2 py-0.5 text-jade-700">
                    +{terr.rewardQiBonusPct}% Qi
                  </span>
                  <span className="rounded-full bg-cinnabar-100 px-2 py-0.5 text-cinnabar-600">
                    +{terr.rewardPowerBonusPct}% Power
                  </span>
                  <span className="rounded-full bg-parchment-200 px-2 py-0.5 text-ink-700">
                    +{terr.rewardDiscipleQiPct}% Disciple Qi
                  </span>
                </div>

                {!terr.conquered && (
                  <>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-ink-600">
                      <span>
                        Squad: <strong className="text-ink-900">{squadPower.toLocaleString()}</strong> (
                        {assignedRaiders.length} raiding)
                      </span>
                      <span>{Math.round(terr.progress)}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cinnabar-500 to-imperial-500 transition-all duration-300"
                        style={{ width: `${terr.progress}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!candidateToSend}
                        onClick={() =>
                          candidateToSend && onSetAssignment(candidateToSend.id, 'raid', terr.id)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          candidateToSend
                            ? 'bg-cinnabar-600 text-parchment-50 hover:bg-cinnabar-500'
                            : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                        }`}
                      >
                        <Pickaxe className="h-3 w-3" />
                        <span>Deploy Disciple</span>
                      </button>
                      {assignedRaiders.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onSetAssignment(assignedRaiders[0].id, 'tribute')}
                          className="rounded-lg border border-ink-700/20 bg-parchment-200 px-2 py-1 text-[10px] font-bold text-ink-700 hover:bg-parchment-300"
                        >
                          Recall 1
                        </button>
                      )}
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
