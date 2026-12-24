import { useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Shield,
  Sparkles,
  Star,
  Swords,
  Zap
} from 'lucide-react';
import { SpiritSealTier } from '../types/game';
import { JrpgBattleCommand, JrpgBattleState, V7GameState } from '../types/v7';
import { ELEMENTS } from '../data/realms';
import {
  computeV7CaptureOdds,
  getDualTechName,
  MAX_ELIXIRS_PER_BATTLE,
  TECH_MP_COSTS
} from '../data/jrpgCombat';
import {
  formatCompactNumber,
  getMonsterEvalBonuses,
  MONSTER_ORIGIN_META,
  SPIRIT_SEALS,
  WILD_MONSTER_MAP
} from '../data/worldJourney';
import { getPlaneDef } from '../data/planes';
import { CultivatorPortrait } from './CultivatorPortrait';
import { MonsterEmblemSvg } from './WorldMapSvg';

interface JrpgBattleModalProps {
  state: V7GameState;
  battle: JrpgBattleState;
  onCommand: (cmd: JrpgBattleCommand) => void;
  onThrowSeal: (tier: SpiritSealTier) => void;
  onResolveSwap: (swap: boolean) => void;
  onDismiss: (alsoComposite?: boolean) => void;
  onFlee: () => void;
}

type MenuMode = 'root' | 'techs' | 'bag';

export function JrpgBattleModal({
  state,
  battle,
  onCommand,
  onThrowSeal,
  onResolveSwap,
  onDismiss,
  onFlee
}: JrpgBattleModalProps) {
  const [menu, setMenu] = useState<MenuMode>('root');

  const plane = getPlaneDef(battle.planeIndex);
  const foeEl = ELEMENTS[battle.enemyElement];
  const enemySpecies = battle.monsterSpeciesId ? WILD_MONSTER_MAP[battle.monsterSpeciesId] : null;
  const bondedSpecies = state.bondedBeast ? WILD_MONSTER_MAP[state.bondedBeast.speciesId] : null;
  const dualName = getDualTechName(state.playerElement, bondedSpecies?.element);

  const enemyPct = Math.max(0, Math.min(100, (battle.enemyHp / Math.max(1, battle.enemyMaxHp)) * 100));
  const playerPct = Math.max(0, Math.min(100, (battle.playerHp / Math.max(1, battle.playerMaxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (battle.playerMp / Math.max(1, battle.playerMaxMp)) * 100));

  const hitFxEnemy = battle.lastHitFx?.target === 'enemy' ? battle.lastHitFx : null;
  const hitFxPlayer = battle.lastHitFx?.target === 'player' ? battle.lastHitFx : null;

  const canElixir = state.spiritHerbs > 0 && battle.elixirsUsed < MAX_ELIXIRS_PER_BATTLE;
  const isBossOrAsc = battle.kind === 'zone_boss' || battle.kind === 'ascension_boss';

  const latestLogs = battle.logs.slice(-2);

  const renderCommandPanel = () => {
    if (menu === 'techs') {
      const techs: { id: JrpgBattleCommand; label: string; cost: number; desc: string }[] = [
        {
          id: 'elem_slash',
          label: `${ELEMENTS[state.playerElement].label} Slash`,
          cost: TECH_MP_COSTS.elem_slash,
          desc: '1.55× elem hit'
        },
        {
          id: 'armor_shatter',
          label: 'Armor Shatter',
          cost: TECH_MP_COSTS.armor_shatter,
          desc: '1.25×, -30% ATK & +20% Dmg 3T'
        },
        {
          id: 'dual_tech',
          label: dualName,
          cost: TECH_MP_COSTS.dual_tech,
          desc: '2.65× dual-elem'
        },
        {
          id: 'lotus_mend',
          label: 'Lotus Mend',
          cost: TECH_MP_COSTS.lotus_mend,
          desc: 'Heal +35% HP'
        }
      ];
      return (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            {techs.map((t) => {
              const enough = battle.playerMp >= t.cost;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!enough}
                  onClick={() => {
                    onCommand(t.id);
                    setMenu('root');
                  }}
                  className={`rounded-xl border px-2.5 py-2 text-left transition-transform active:scale-95 ${
                    enough
                      ? 'border-cyan-500/45 bg-cyan-50 text-ink-900 hover:bg-cyan-100'
                      : 'border-ink-700/15 bg-parchment-200 text-ink-400 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-extrabold">{t.label}</span>
                    <span className="shrink-0 text-[9.5px] font-bold text-cyan-700">
                      {t.cost}MP
                    </span>
                  </div>
                  <div className="text-[9.5px] text-ink-500">{t.desc}</div>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setMenu('root')}
            className="w-full rounded-lg border border-ink-700/20 bg-parchment-200 py-1 text-[10.5px] font-bold text-ink-700"
          >
            ← Back
          </button>
        </div>
      );
    }

    if (menu === 'bag') {
      return (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled={!canElixir}
            onClick={() => {
              onCommand('elixir');
              setMenu('root');
            }}
            className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-left ${
              canElixir
                ? 'border-jade-500/45 bg-jade-100/75 text-jade-800 hover:bg-jade-100'
                : 'border-ink-700/15 bg-parchment-200 text-ink-400 opacity-60 cursor-not-allowed'
            }`}
          >
            <span className="text-[11px] font-extrabold">Spirit Elixir (+45% HP)</span>
            <span className="text-[10px] font-bold">
              Herbs: {state.spiritHerbs} ({MAX_ELIXIRS_PER_BATTLE - battle.elixirsUsed} left)
            </span>
          </button>

          {battle.kind === 'wild_monster' && (
            <div className="grid grid-cols-3 gap-1.5">
              {SPIRIT_SEALS.map((seal) => {
                const count = state.spiritSeals[seal.tier] || 0;
                const oddsPct = Math.round(computeV7CaptureOdds(battle, seal.tier) * 100);
                return (
                  <button
                    key={seal.tier}
                    type="button"
                    disabled={count <= 0}
                    onClick={() => {
                      onThrowSeal(seal.tier);
                      setMenu('root');
                    }}
                    className={`rounded-xl border px-1.5 py-2 text-center ${
                      count > 0
                        ? seal.colorClass
                        : 'border-ink-700/15 bg-parchment-200 text-ink-400 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[10px] font-extrabold leading-tight">
                      {seal.name.split(' ')[0]}
                    </div>
                    <div className="text-[9.5px] font-bold">{oddsPct}% • ×{count}</div>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenu('root')}
            className="w-full rounded-lg border border-ink-700/20 bg-parchment-200 py-1 text-[10.5px] font-bold text-ink-700"
          >
            ← Back
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onCommand('strike')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 px-3 py-3 text-xs font-extrabold text-parchment-50 shadow active:scale-95"
        >
          <Swords className="h-4 w-4" />
          <span>Strike (+24 MP)</span>
        </button>
        <button
          type="button"
          onClick={() => setMenu('techs')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-cyan-600 to-cyan-700 px-3 py-3 text-xs font-extrabold text-parchment-50 shadow active:scale-95"
        >
          <Zap className="h-4 w-4" />
          <span>Techs ({battle.playerMp} MP)</span>
        </button>
        <button
          type="button"
          onClick={() => setMenu('bag')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-jade-500 to-jade-600 px-3 py-3 text-xs font-extrabold text-parchment-50 shadow active:scale-95"
        >
          <Backpack className="h-4 w-4" />
          <span>{battle.kind === 'wild_monster' ? 'Bag & Seal' : 'Bag / Elixir'}</span>
        </button>
        <button
          type="button"
          onClick={() => onCommand('guard')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 px-3 py-3 text-xs font-extrabold text-parchment-50 shadow active:scale-95"
        >
          <Shield className="h-4 w-4" />
          <span>{battle.enemyCharging ? 'GUARD! (82%)' : 'Guard (+24 MP)'}</span>
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/70 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Turn-based battle"
    >
      <div className="parchment-panel ink-brush-border flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Top Stage Header */}
        <div className="flex items-center justify-between border-b border-ink-700/15 bg-ink-900 px-3 py-2 text-parchment-50">
          <div className="min-w-0">
            <div className="truncate font-serif text-xs font-bold">
              {battle.kind === 'ascension_boss'
                ? `Ascension Gate • Phase ${battle.ascensionPhase}/3`
                : `Zone ${battle.zoneNumber} • Turn ${battle.turn}`}
            </div>
            <div className="truncate text-[9.5px] text-parchment-300">{battle.enemyTitle}</div>
          </div>
          {!battle.resolved && !isBossOrAsc && (
            <button
              type="button"
              onClick={onFlee}
              className="rounded-lg border border-parchment-400/40 px-2 py-0.5 text-[10px] font-bold text-parchment-200 hover:bg-parchment-50/15"
            >
              Run
            </button>
          )}
        </div>

        {/* JRPG Arena Stage */}
        <div
          className="relative flex flex-col gap-3 p-3"
          style={{
            background: `linear-gradient(180deg, ${plane.skyTopHex} 0%, ${plane.skyBottomHex} 62%, #d8d0be 100%)`
          }}
        >
          {/* Enemy Row */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 rounded-xl border border-ink-700/20 bg-parchment-50/95 p-2 shadow-sm">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate font-serif text-xs font-bold text-ink-900">
                  {battle.enemyName}
                </span>
                <span className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${foeEl.bgClass} ${foeEl.textClass} ${foeEl.borderClass}`}>
                  {foeEl.label}
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink-900/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cinnabar-600 to-rose-500 transition-all duration-200"
                  style={{ width: `${enemyPct}%` }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-1 text-[9.5px] font-bold text-ink-600">
                <span>
                  HP {formatCompactNumber(battle.enemyHp)} / {formatCompactNumber(battle.enemyMaxHp)}
                </span>
                <div className="flex items-center gap-1">
                  {(battle.kind === 'zone_boss' || battle.kind === 'ascension_boss') &&
                    battle.enemyHp > 0 &&
                    battle.enemyHp / Math.max(1, battle.enemyMaxHp) < 0.45 && (
                      <span className="rounded bg-cinnabar-600 px-1 text-[8.5px] font-extrabold text-parchment-50">
                        ENRAGED +18%
                      </span>
                    )}
                  {battle.enemyWeakenedTurns > 0 && (
                    <span className="text-amber-700">-30% ATK ({battle.enemyWeakenedTurns}T)</span>
                  )}
                </div>
              </div>
            </div>

            <div
              key={hitFxEnemy?.seq || 'enemy_idle'}
              className={`relative shrink-0 ${hitFxEnemy ? 'animate-hit-shake' : ''}`}
            >
              {enemySpecies ? (
                <MonsterEmblemSvg
                  archetype={enemySpecies.archetype}
                  accentHex={enemySpecies.accentHex}
                  isRadiant={battle.monsterIsRadiant}
                  size={74}
                />
              ) : battle.enemyAvatar ? (
                <CultivatorPortrait
                  avatar={battle.enemyAvatar}
                  realmIndex={Math.min(15, battle.planeIndex * 2 + 2)}
                  size={74}
                  uid="jrpg_foe"
                />
              ) : null}
              {hitFxEnemy && (
                <div className="animate-float-up pointer-events-none absolute -top-1 left-1/2 whitespace-nowrap rounded-full bg-ink-900/90 px-2 py-0.5 text-[11px] font-black text-amber-300 shadow">
                  {hitFxEnemy.text}
                </div>
              )}
            </div>
          </div>

          {battle.enemyCharging && !battle.resolved && (
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-cinnabar-500 bg-cinnabar-600 px-2.5 py-1 text-[10.5px] font-extrabold text-parchment-50 shadow animate-pulse">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>CHARGING {battle.enemySigMove}! Guard to block 82%!</span>
            </div>
          )}

          {/* Player Row */}
          <div className="flex items-end justify-between gap-2">
            <div
              key={hitFxPlayer?.seq || 'player_idle'}
              className={`relative shrink-0 flex items-end gap-1 ${hitFxPlayer && hitFxPlayer.color === 'crimson' ? 'animate-hit-shake' : ''}`}
            >
              <CultivatorPortrait
                avatar={state.playerAvatar}
                realmIndex={state.stageIndex}
                size={68}
                uid="jrpg_self"
              />
              {bondedSpecies && (
                <div className="-ml-4 mb-0.5">
                  <MonsterEmblemSvg
                    archetype={bondedSpecies.archetype}
                    accentHex={bondedSpecies.accentHex}
                    isRadiant={state.bondedBeast?.isRadiant}
                    size={36}
                  />
                </div>
              )}
              {hitFxPlayer && (
                <div
                  className={`animate-float-up pointer-events-none absolute -top-2 left-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black shadow ${
                    hitFxPlayer.color === 'jade'
                      ? 'bg-jade-600 text-parchment-50'
                      : 'bg-cinnabar-600 text-parchment-50'
                  }`}
                >
                  {hitFxPlayer.text}
                </div>
              )}
            </div>

            <div className="flex-1 rounded-xl border border-ink-700/20 bg-parchment-50/95 p-2 shadow-sm">
              <div className="flex items-center justify-between gap-1">
                <span className="font-serif text-xs font-bold text-ink-900">Self</span>
                {battle.guardCounterReady && (
                  <span className="rounded-full bg-amber-100 border border-amber-400 px-1.5 py-0.2 text-[9px] font-extrabold text-amber-800">
                    COUNTER +70%
                  </span>
                )}
              </div>
              {/* HP Bar */}
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink-900/15">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    playerPct > 45 ? 'bg-gradient-to-r from-jade-600 to-jade-400' : 'bg-gradient-to-r from-amber-600 to-amber-400'
                  }`}
                  style={{ width: `${playerPct}%` }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-bold text-ink-600">
                <span>HP {formatCompactNumber(battle.playerHp)} / {formatCompactNumber(battle.playerMaxHp)}</span>
                <span className="text-cyan-700">MP {battle.playerMp}/{battle.playerMaxMp}</span>
              </div>
              {/* MP Bar */}
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink-900/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-sky-400 transition-all duration-200"
                  style={{ width: `${mpPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2-line JRPG log */}
        <div className="border-y border-ink-700/15 bg-ink-900/95 px-3 py-1.5 space-y-0.5">
          {latestLogs.map((l) => (
            <div
              key={l.id}
              className={`text-[10.5px] leading-snug ${
                l.tone === 'victory' || l.tone === 'catch'
                  ? 'font-bold text-amber-300'
                  : l.tone === 'warn'
                    ? 'font-bold text-rose-300'
                    : l.tone === 'foe'
                      ? 'text-rose-200'
                      : 'text-parchment-100'
              }`}
            >
              {l.text}
            </div>
          ))}
        </div>

        {/* Footer: Command Menu OR Swap Prompt OR 1-3 Star Victory Pop */}
        <div className="bg-parchment-100 p-3">
          {battle.resolved === 'pending_swap' && battle.pendingCaughtMonster && state.bondedBeast ? (
            (() => {
              const curEval = getMonsterEvalBonuses(state.bondedBeast);
              const newEval = getMonsterEvalBonuses(battle.pendingCaughtMonster);
              const curOrig = MONSTER_ORIGIN_META[curEval.species.origin];
              const newOrig = MONSTER_ORIGIN_META[newEval.species.origin];
              return (
                <div className="space-y-2.5">
                  <div className="text-center text-xs font-extrabold text-mythic-600">
                    Only 1 Bonded Spirit Beast allowed!
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-ink-700/20 bg-parchment-50 p-2 text-center">
                      <div className="text-[9px] font-bold uppercase text-ink-500">Current</div>
                      <div className="mt-1 flex justify-center">
                        <MonsterEmblemSvg
                          archetype={curEval.species.archetype}
                          accentHex={curEval.species.accentHex}
                          isRadiant={state.bondedBeast.isRadiant}
                          size={44}
                        />
                      </div>
                      <div className="mt-1 truncate text-[10.5px] font-bold text-ink-900">
                        {curEval.species.name}
                      </div>
                      <span className={`mt-0.5 inline-block rounded-full border px-1.5 text-[8.5px] font-bold ${curOrig.pillClass}`}>
                        {curOrig.shortLabel}
                      </span>
                      <div className="mt-0.5 text-[9.5px] font-semibold text-jade-700">
                        +{curEval.powerBonusPct}% Pwr • +{curEval.qiBonusPct}% Qi
                      </div>
                    </div>

                    <div className="rounded-xl border-2 border-mythic-500 bg-mythic-100/45 p-2 text-center">
                      <div className="text-[9px] font-bold uppercase text-mythic-600">New Catch</div>
                      <div className="mt-1 flex justify-center">
                        <MonsterEmblemSvg
                          archetype={newEval.species.archetype}
                          accentHex={newEval.species.accentHex}
                          isRadiant={battle.pendingCaughtMonster.isRadiant}
                          size={44}
                        />
                      </div>
                      <div className="mt-1 truncate text-[10.5px] font-bold text-ink-900">
                        {newEval.species.name}
                      </div>
                      <span className={`mt-0.5 inline-block rounded-full border px-1.5 text-[8.5px] font-bold ${newOrig.pillClass}`}>
                        {newOrig.shortLabel}
                      </span>
                      <div className="mt-0.5 text-[9.5px] font-semibold text-jade-700">
                        +{newEval.powerBonusPct}% Pwr • +{newEval.qiBonusPct}% Qi
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveSwap(true)}
                      className="rounded-xl bg-mythic-600 py-2 text-[11px] font-extrabold text-parchment-50 shadow"
                    >
                      Swap to New
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveSwap(false)}
                      className="rounded-xl border border-ink-700/20 bg-parchment-50 py-2 text-[11px] font-extrabold text-ink-800"
                    >
                      Keep Current
                    </button>
                  </div>
                </div>
              );
            })()
          ) : battle.resolved === 'won' && battle.spoilsSummary ? (
            <div className="space-y-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((i) => {
                  const earned = i <= (battle.starsEarned || 1);
                  return (
                    <Star
                      key={i}
                      className={`h-8 w-8 transition-transform ${
                        earned
                          ? 'fill-amber-400 text-amber-700 scale-110 drop-shadow'
                          : 'fill-parchment-300 text-ink-400/50'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="rounded-full bg-jade-600 px-2.5 py-0.5 text-[10px] font-extrabold text-parchment-50">
                  VICTORY
                </span>
                {battle.spoilsSummary.streakMult > 1 && (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-ink-900">
                    STREAK ×{battle.spoilsSummary.streakMult}
                  </span>
                )}
                {battle.spoilsSummary.firstClearBonus && (
                  <span className="rounded-full bg-mythic-600 px-2 py-0.5 text-[10px] font-extrabold text-parchment-50">
                    FIRST CLEAR!
                  </span>
                )}
                {battle.spoilsSummary.starUpgradeBonus && (
                  <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[10px] font-extrabold text-parchment-50">
                    3★ MASTERY!
                  </span>
                )}
              </div>

              {typeof battle.spoilsSummary.ascendedToPlaneIndex === 'number' && (
                <div className="rounded-xl border border-mythic-500/45 bg-mythic-100/75 px-3 py-1.5 text-[11px] font-extrabold text-mythic-600">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                  ASCENDED TO {getPlaneDef(battle.spoilsSummary.ascendedToPlaneIndex).name.toUpperCase()}!
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                <div className="rounded-lg bg-parchment-50 p-1.5 border border-ink-700/10">
                  <div className="text-ink-500">Spoils Qi</div>
                  <div className="text-jade-700">+{formatCompactNumber(battle.spoilsSummary.spoilsQi + battle.spoilsSummary.directQi)}</div>
                </div>
                <div className="rounded-lg bg-parchment-50 p-1.5 border border-ink-700/10">
                  <div className="text-ink-500">Spoils Power</div>
                  <div className="text-amber-700">+{formatCompactNumber(battle.spoilsSummary.spoilsPower)}</div>
                </div>
                <div className="rounded-lg bg-parchment-50 p-1.5 border border-ink-700/10">
                  <div className="text-ink-500">Stones</div>
                  <div className="text-ink-900">+{formatCompactNumber(battle.spoilsSummary.stones)}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => onDismiss(true)}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-imperial-600 py-2.5 text-xs font-extrabold text-parchment-50 shadow-md hover:brightness-105"
                >
                  Composite Spoils &amp; Continue
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss(false)}
                  className="w-full rounded-lg border border-ink-700/20 bg-parchment-50 py-1.5 text-[10.5px] font-bold text-ink-700"
                >
                  Continue (Bank for Later)
                </button>
              </div>
            </div>
          ) : battle.resolved === 'caught' ? (
            <div className="space-y-2 text-center">
              <div className="text-sm font-extrabold text-mythic-600">Spirit Beast Bound!</div>
              <p className="text-[11px] text-ink-600">Logged inside your 64-species mythic Bestiary (+1% Power each!).</p>
              <button
                type="button"
                onClick={() => onDismiss(false)}
                className="w-full rounded-xl bg-jade-600 py-2.5 text-xs font-extrabold text-parchment-50"
              >
                Return to Zone Map
              </button>
            </div>
          ) : battle.resolved === 'lost' ? (
            <div className="space-y-2 text-center">
              <div className="text-sm font-extrabold text-cinnabar-600">Retreated to Recover</div>
              <p className="text-[11px] text-ink-600">
                Composite spoils, meditate, or train your Spirit Beast &amp; Disciples before retrying!
              </p>
              <button
                type="button"
                onClick={() => onDismiss(false)}
                className="w-full rounded-xl bg-ink-900 py-2.5 text-xs font-extrabold text-parchment-50"
              >
                Return to Zone Map
              </button>
            </div>
          ) : (
            renderCommandPanel()
          )}
        </div>
      </div>
    </div>
  );
}
