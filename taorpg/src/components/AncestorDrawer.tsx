import { Flame, Sparkles, X, Zap } from 'lucide-react';
import { Cultivator, DerivedCultivationStats, ResonanceBonus } from '../types/game';
import { ELEMENTS, SECT_RANKS, getRealmByIndex } from '../data/realms';
import { PHYSIQUE_MAP, RARITY_STYLES } from '../data/physiques';
import { CultivatorPortrait } from './CultivatorPortrait';

interface AncestorDrawerProps {
  cultivator: Cultivator | null;
  activeResonances: ResonanceBonus[];
  stats?: DerivedCultivationStats;
  qi?: number;
  onGoCultivate?: () => void;
  onOpenBreakthrough?: () => void;
  onClose: () => void;
}

export function AncestorDrawer({
  cultivator,
  activeResonances,
  stats,
  qi,
  onGoCultivate,
  onOpenBreakthrough,
  onClose
}: AncestorDrawerProps) {
  if (!cultivator) return null;

  const realm = getRealmByIndex(cultivator.realmIndex);
  const sect = SECT_RANKS[cultivator.sectRank] || SECT_RANKS.outer;
  const linkedResonances = activeResonances.filter(
    (r) => r.fromId === cultivator.id || r.toId === cultivator.id
  );
  const qiPassDownPct = Math.round(
    (cultivator.inheritedContribution || cultivator.cultivationPower * 0.22) * 0.35
  );
  const btPassDownPct =
    (cultivator.physiqueIds.includes('dual_pupils') ? 4 : 0) +
    (cultivator.physiqueIds.includes('chaos_dao_embryo') ? 5 : 0) +
    (cultivator.realmIndex >= 5 ? 1.5 : 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink-900/45 backdrop-blur-[2px] p-2 sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-slide-up parchment-panel ink-brush-border w-full max-w-[440px] rounded-2xl p-4 text-ink-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-700/15 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <CultivatorPortrait
              avatar={cultivator.avatar}
              realmIndex={cultivator.realmIndex}
              physiqueIds={cultivator.physiqueIds}
              size={68}
              isDeceased={cultivator.isDeceased}
              uid={`drawer_${cultivator.id}`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-serif text-lg font-bold leading-tight">{cultivator.name}</h2>
                {cultivator.isSelf && (
                  <span className="rounded bg-jade-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-parchment-50">
                    Self
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-ink-500">
                {cultivator.title || `Generation ${cultivator.generation}`} • Gen {cultivator.generation}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span
                  className="rounded-full px-2 py-0.5 text-[9.5px] font-bold text-parchment-50"
                  style={{ backgroundColor: realm.robeAccentHex }}
                >
                  {realm.name}
                </span>
                <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[9.5px] font-semibold text-parchment-100">
                  {sect.name}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-ink-700/20 bg-parchment-200 p-1 text-ink-700 hover:bg-parchment-300"
            aria-label="Close detail drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 rounded-xl bg-parchment-200/75 p-2.5 text-[12px] italic leading-relaxed text-ink-700 border border-ink-700/10">
          “{cultivator.bio}”
        </p>

        {/* Core metrics */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-ink-700/15 bg-parchment-50 p-2">
            <div className="text-[9.5px] font-semibold text-ink-500">Cultivation</div>
            <div className="text-sm font-bold text-jade-600">
              {cultivator.cultivationPower.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-ink-700/15 bg-parchment-50 p-2">
            <div className="text-[9.5px] font-semibold text-ink-500">Age / Span</div>
            <div className="text-sm font-bold text-ink-900">
              {Math.floor(cultivator.age)}/{cultivator.maxLifespan}
            </div>
          </div>
          <div className="rounded-xl border border-ink-700/15 bg-parchment-50 p-2">
            <div className="text-[9.5px] font-semibold text-ink-500">
              {cultivator.isSelf ? 'Status' : 'Qi Legacy'}
            </div>
            <div className="text-sm font-bold text-imperial-600">
              {cultivator.isSelf ? 'Active' : `+${qiPassDownPct}%`}
            </div>
          </div>
        </div>

        {/* Spirit Roots */}
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-500">
            Elemental Spirit Roots
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cultivator.roots.map((root) => {
              const el = ELEMENTS[root];
              return (
                <span
                  key={root}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${el.bgClass} ${el.textClass} ${el.borderClass}`}
                >
                  {el.cn} {el.label} Root
                </span>
              );
            })}
          </div>
        </div>

        {/* Physiques */}
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-500">
            Physiques &amp; Bloodline Traits
          </div>
          <div className="flex flex-col gap-1.5">
            {cultivator.physiqueIds.map((pid) => {
              const trait = PHYSIQUE_MAP[pid];
              if (!trait) return null;
              const style = RARITY_STYLES[trait.rarity];
              return (
                <div
                  key={pid}
                  className={`rounded-xl border p-2 ${style.borderClass} bg-parchment-50/95`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${style.pillClass}`}>
                      {trait.name}
                    </span>
                    <span className="text-[9.5px] font-bold text-jade-600">
                      +{trait.qiBonusPct}% Qi • +{Math.round(trait.breakthroughBonus * 100)}% BT
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-ink-600">{trait.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Self advancement shortcut */}
        {cultivator.isSelf && stats && (
          <div className="mt-3 rounded-xl border border-jade-500/40 bg-jade-100/50 p-2.5">
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-jade-800">
              <span>Advance Your Main Character</span>
              <span>
                {Math.floor(qi || 0).toLocaleString()} / {stats.realm.qiRequired.toLocaleString()} Qi
              </span>
            </div>
            {stats.nextRealm ? (
              stats.canBreakthrough ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBreakthrough?.();
                  }}
                  className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-imperial-500 to-cinnabar-500 py-2 text-xs font-bold text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.98]"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Open Breakthrough Ritual → {stats.nextRealm.shortTag}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoCultivate?.();
                  }}
                  className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-jade-500 to-jade-600 py-2 text-xs font-bold text-parchment-50 shadow-sm hover:brightness-105 active:scale-[0.98]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Go to Cultivate Tab (Meditate &amp; Advance)</span>
                </button>
              )
            ) : (
              <p className="mt-1 text-[10.5px] font-semibold text-imperial-600">
                Apex Celestial Sovereignty reached!
              </p>
            )}
          </div>
        )}

        {/* Passed-down blessing summary */}
        {!cultivator.isSelf && (
          <div className="mt-3 rounded-xl border border-imperial-500/35 bg-imperial-100/70 p-2.5">
            <div className="flex items-center gap-1 text-[10.5px] font-bold text-imperial-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Inherited Ancestral Blessing</span>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-800">
              Grants <strong>+{qiPassDownPct}%</strong> passive Qi multiplier
              {btPassDownPct > 0 && (
                <>
                  {' '}and <strong>+{btPassDownPct.toFixed(1)}%</strong> breakthrough blessing
                </>
              )}
              .
            </p>
          </div>
        )}

        {linkedResonances.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {linkedResonances.map((r) => (
              <span
                key={r.id}
                className="rounded-full bg-jade-100 border border-jade-500/30 px-2 py-0.5 text-[9.5px] font-semibold text-jade-700"
              >
                {r.fromName} → {r.toName}: {r.label} (+{r.bonusPct}%)
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
