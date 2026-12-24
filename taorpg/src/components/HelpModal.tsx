import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Coins,
  Flame,
  HelpCircle,
  Pickaxe,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap
} from 'lucide-react';
import { NavTab } from '../types/game';
import { DISCIPLE_ASSIGNMENTS } from '../data/disciples';

interface HelpModalProps {
  open: boolean;
  initialTopic: NavTab;
  currentTab: NavTab;
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

const TOPICS: { id: NavTab; label: string }[] = [
  { id: 'lineage', label: 'Lineage' },
  { id: 'cultivate', label: 'Cultivate' },
  { id: 'city', label: 'City' },
  { id: 'disciples', label: 'Disciples' },
  { id: 'sect', label: 'World' },
  { id: 'codex', label: 'Codex' }
];

export function HelpModal({
  open,
  initialTopic,
  currentTab,
  onClose,
  onNavigateTab
}: HelpModalProps) {
  const [topic, setTopic] = useState<NavTab>(initialTopic);

  useEffect(() => {
    if (open) {
      setTopic(initialTopic);
    }
  }, [open, initialTopic]);

  if (!open) return null;

  const activeTopicLabel = TOPICS.find((t) => t.id === topic)?.label || topic;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 backdrop-blur-[2px] p-2 sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-slide-up parchment-panel ink-brush-border flex max-h-[88dvh] w-full max-w-[440px] flex-col rounded-2xl p-4 text-ink-900"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Dao Guide & Help"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-ink-700/15 pb-2.5 shrink-0">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-jade-600">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>System Guide &amp; Help</span>
            </div>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              {activeTopicLabel} Scroll
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-ink-700/20 bg-parchment-200 p-1 text-ink-700 hover:bg-parchment-300"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Topic Switcher */}
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1 shrink-0">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`rounded-lg py-1 text-[9.5px] font-bold transition-colors ${
                topic === t.id
                  ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                  : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="scroll-paper mt-3 flex-1 space-y-2.5 overflow-y-auto pr-0.5 text-[11px] leading-relaxed text-ink-700">
          {topic === 'cultivate' && (
            <>
              <section className="rounded-xl border border-jade-500/35 bg-jade-100/40 p-2.5">
                <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-jade-800">
                  <Flame className="h-3.5 w-3.5 text-cinnabar-500" />
                  <span>How to Advance Your Main Character (“Self”)</span>
                </h3>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-ink-800">
                  <li>
                    <strong>Gather Qi:</strong> Qi fills automatically every second (and offline!). Tap{' '}
                    <strong>Meditate / Gather Qi</strong> on the Cultivate tab for active Qi bursts and extra Cultivation Power.
                  </li>
                  <li>
                    <strong>Reach 100% Qi &amp; Break Through:</strong> Once the Qi bar is full, tap the glowing{' '}
                    <strong>Break Through Ready!</strong> bar at the top of <em>any</em> screen or open{' '}
                    <strong>Breakthrough Ritual</strong> on the Cultivate tab.
                  </li>
                  <li>
                    <strong>Pick a Tribulation Stance:</strong> Choose <strong>Guarded</strong> (+10% odds, costs Stones),{' '}
                    <strong>Balanced</strong> (free), or <strong>Heaven-Defying</strong> (-10% odds, +25% bonus Power &amp; 2× Stones).
                    Failed attempts still keep <strong>45–75% Qi</strong> and grant permanent <strong>+6–10% Insight</strong>.
                  </li>
                  <li>
                    <strong>Upgrade Methods &amp; Pills:</strong> Unlock/advance <strong>Cultivation Methods</strong> and drink{' '}
                    <strong>Alchemy Pills</strong> below to multiply Qi speed, Power, and breakthrough odds.
                  </li>
                </ol>
              </section>

              <section className="rounded-xl border border-cinnabar-500/30 bg-parchment-50/95 p-2.5">
                <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                  <Swords className="h-3.5 w-3.5 text-cinnabar-500" />
                  <span>Combat Power Formula &amp; Why Power Changes</span>
                </h3>
                <p className="mt-1 text-ink-700">
                  <strong>Total Power</strong> = (<em>Realm Base + Cultivation Power</em>) × (<em>Manual + Physiques + Rank + Strongholds + Channels + Relic + Familiar + Alignment + Attributes + Class + Titles + Resonance</em>) + <strong>Upward Disciple Tribute</strong>.
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-700">
                  <li>
                    <strong>Fixed bug:</strong> Background ticks never drop your Cultivation Power.
                  </li>
                  <li>
                    <strong>Switching a disciple off Tribute:</strong> Disciples on <strong>Tribute</strong> channel <strong>55%</strong> of their Power upward; other tasks feed <strong>25%</strong>.
                  </li>
                  <li>
                    <strong>Switching Manuals / Artifacts / Beasts / Paths:</strong> Changes only that slot&apos;s multiplier immediately (shown in live toast).
                  </li>
                </ul>
              </section>

              <section className="rounded-xl border border-indigo-400/45 bg-indigo-50/70 p-2.5">
                <h3 className="font-serif text-[12.5px] font-bold text-indigo-950">
                  Western LitRPG System &amp; Progression Paths
                </h3>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-ink-700">
                  <li><strong>System Status Sheet (Status tab):</strong> Level up with XP from Meditating, Rifts, Trials, Alchemy &amp; Breakthroughs to earn <strong>+3 Stat Points/Lv</strong> (STR/SPI/CON/AGI/WIL), unlock an evolving <strong>Ascension Class</strong> at Lv.2/10/20, and earn permanent <strong>System Titles</strong>.</li>
                  <li><strong>Astral Channels (Channels tab):</strong> Use Stones + Refining Essence to unblock 8 conduits (Lv.0–5) for permanent Essence, Power, Tribute, Lifespan, Alchemy &amp; Trial Defense.</li>
                  <li><strong>Focus &amp; Alignment:</strong> High Focus (85+) grants +12% Essence/s, +6% BT &amp; +15% Alchemy. Alignment tilts between <em>Paragon (Order)</em>, <em>Wayfarer (Neutral)</em>, and <em>Reaver (Chaos)</em>.</li>
                  <li><strong>Gear (Relics &amp; Familiars):</strong> Forge Soulbound Relics &amp; tame Bonded Familiars — both persist across generations as clan heirlooms!</li>
                  <li><strong>Cauldron Alchemy:</strong> Brew Spirit Herbs into elixirs rolling <em>Common / Uncommon / Rare / Legendary (2×)</em> grades.</li>
                  <li><strong>Lightning Trials:</strong> Major realm breakthroughs unleash multi-strike storm trials mitigated by Trial Defense (from Channels, Relics, Familiars, CON &amp; Warden class).</li>
                </ul>
              </section>
            </>
          )}

          {topic === 'disciples' && (
            <>
              <section className="rounded-xl border border-imperial-500/35 bg-imperial-100/45 p-2.5">
                <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                  <ArrowUpRight className="h-3.5 w-3.5 text-imperial-600" />
                  <span>What Every Disciple Action Does</span>
                </h3>
                <p className="mt-0.5 text-[10.5px] text-ink-600">
                  Every disciple always feeds at least <strong>25%</strong> of their Power upward into their master. Choose an action per disciple:
                </p>
                <div className="mt-2 space-y-1.5">
                  <div className="rounded-lg border border-imperial-500/50 bg-imperial-100/75 p-2">
                    <div className="flex items-center gap-1.5 font-bold text-imperial-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Tribute — Max Power &amp; Qi Channel</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-800">{DISCIPLE_ASSIGNMENTS.tribute.summary}.</p>
                    <p className="text-[9.5px] text-ink-600">Best for: {DISCIPLE_ASSIGNMENTS.tribute.bestFor}.</p>
                  </div>

                  <div className="rounded-lg border border-jade-500/45 bg-jade-100/65 p-2">
                    <div className="flex items-center gap-1.5 font-bold text-jade-700">
                      <Zap className="h-3.5 w-3.5" />
                      <span>Cultivate — Fast Personal Growth</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-800">{DISCIPLE_ASSIGNMENTS.cultivate.summary}.</p>
                    <p className="text-[9.5px] text-ink-600">Best for: {DISCIPLE_ASSIGNMENTS.cultivate.bestFor}.</p>
                  </div>

                  <div className="rounded-lg border border-amber-500/45 bg-amber-100/70 p-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <Coins className="h-3.5 w-3.5" />
                      <span>Mine — Spirit Stone Income</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-800">{DISCIPLE_ASSIGNMENTS.mine.summary}.</p>
                    <p className="text-[9.5px] text-ink-600">Best for: {DISCIPLE_ASSIGNMENTS.mine.bestFor}.</p>
                  </div>

                  <div className="rounded-lg border border-cinnabar-500/45 bg-cinnabar-100/65 p-2">
                    <div className="flex items-center gap-1.5 font-bold text-cinnabar-700">
                      <Pickaxe className="h-3.5 w-3.5" />
                      <span>Raid — Conquer RTS Spirit Peaks</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-800">{DISCIPLE_ASSIGNMENTS.raid.summary}.</p>
                    <p className="text-[9.5px] text-ink-600">
                      Best for: {DISCIPLE_ASSIGNMENTS.raid.bestFor}. Raiders auto-return to Tribute once a peak is conquered!
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5">
                <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                  <Users className="h-3.5 w-3.5 text-jade-600" />
                  <span>Upward Pyramid &amp; Master Realm Cap</span>
                </h3>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-ink-700">
                  <li>
                    <strong>Two-Tier Pyramid:</strong> Once a Direct Disciple reaches <strong>Qi Refining I</strong>, they can recruit up to 2 <strong>Grand-Disciples</strong> who feed Power &amp; Qi upward into them — multiplying what flows into <em>you</em>.
                  </li>
                  <li>
                    <strong>Master Cap ↑:</strong> Disciples cannot surpass your Main Character&apos;s realm. When you see <strong>Master Cap ↑</strong>, break through on Self first to unlock their next realm.
                  </li>
                  <li>
                    <strong>Auto-Advance:</strong> Toggle automatic disciple breakthroughs in <strong>⚙️ Settings</strong>.
                  </li>
                </ul>
              </section>
            </>
          )}

          {topic === 'lineage' && (
            <>
              <section className="rounded-xl border border-jade-500/30 bg-parchment-50/95 p-2.5">
                <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                  <Sparkles className="h-3.5 w-3.5 text-imperial-500" />
                  <span>Reading Your Lineage Tree</span>
                </h3>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-ink-700">
                  <li>
                    <strong>Flow ↓ (Ancestors → Self):</strong> Ancestors above you pass down permanent Qi multipliers and breakthrough blessings.
                  </li>
                  <li>
                    <strong>Flow ↑ (Disciples → Self):</strong> Direct disciples beneath you channel golden Tribute Power &amp; Qi upward into you.
                  </li>
                  <li>
                    <strong>Elemental Links:</strong> Matching generating elements across generations (<strong>Water → Wood → Fire → Earth → Metal</strong>) spark glowing +14–18% Resonance bonuses.
                  </li>
                  <li>
                    <strong>Tap any Cultivator:</strong> Open their detail drawer to inspect roots, physiques, and legacy bonuses. Tap <strong>Self</strong> (or the <strong>Cultivate</strong> / <strong>Break Through</strong> button above the tree) to advance!
                  </li>
                </ul>
              </section>

              <section className="rounded-xl border border-imperial-500/35 bg-imperial-100/45 p-2.5">
                <h3 className="font-serif text-[12.5px] font-bold text-ink-900">
                  Founding Next Generation (Prestige)
                </h3>
                <p className="mt-1 text-ink-700">
                  Unlocks at <strong>Foundation Establishment I</strong> or when nearing your lifespan limit. Choose a Dao Companion to bear an heir with mixed Spirit Roots, possible mutated Physiques, and permanent ancestral Qi. Your <strong>Disciples, Cultivation Methods, and RTS Peaks stay loyal</strong> to the new heir.
                </p>
              </section>
            </>
          )}

          {topic === 'city' && (
            <section className="rounded-xl border border-amber-500/35 bg-parchment-50/95 p-2.5">
              <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                <Building2 className="h-3.5 w-3.5 text-amber-700" />
                <span>Spirit City &amp; Year-Long Progression</span>
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-700">
                <li>
                  <strong>Energy &amp; Nerve Bars:</strong> Energy regenerates <strong>+1/60s</strong> (offline too!) for the Gym and World Bosses; Nerve regenerates <strong>+1/90s</strong> for Shadow Ops.
                </li>
                <li>
                  <strong>Training Halls (Gym):</strong> Spend Energy across <strong>10 tiered halls</strong> unlocked by cumulative Energy spent. Gains scale permanently with your Estate&apos;s <strong>Comfort</strong>.
                </li>
                <li>
                  <strong>Spirit Academy:</strong> Enroll in <strong>30 real-time courses</strong> (6 disciplines × 5 tiers, 10m to 24h) that finish offline and unlock permanent discipline <strong>Capstones</strong>.
                </li>
                <li>
                  <strong>Career Ladders:</strong> Advance across <strong>5 tracks (25 ranks)</strong> to collect accruing paychecks and spend <strong>Job Points</strong> on 6 instant Specials (Energy refills, Nerve, herbs, essence, boosts).
                </li>
                <li>
                  <strong>Shadow Ops (Contracts):</strong> Spend Nerve on <strong>12 operations</strong> that raise your persistent <strong>Contract Skill (0–100)</strong> for higher odds and larger Stone/XP payouts.
                </li>
                <li>
                  <strong>Estates &amp; Spirit Market:</strong> Upgrade across <strong>10 Estates + 6 permanent upgrades</strong> (Comfort, Max E/N, Disciple Cap, Course Speed) and trade <strong>8 stocks</strong> with UTC wave prices and 12h Dividends.
                </li>
              </ul>
            </section>
          )}

          {topic === 'sect' && (
            <section className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5">
              <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                <Shield className="h-3.5 w-3.5 text-ink-800" />
                <span>World Map, Sect Gyms, Monsters &amp; Treasures</span>
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-700">
                <li>
                  <strong>Walkable 13×9 Overworld Map (World → Walk Map):</strong> Move your cultivator (with your bonded Spirit Beast trailing behind!) via <strong>Tap-to-Walk</strong>, the <strong>D-Pad</strong>, or <strong>Arrow / WASD keys</strong>. Step through <em>Tall Grass</em> for wild monsters, bump into visible <em>Bandits</em> &amp; <em>Rogue Cultivators</em>, grab glowing <em>Natural Treasures</em>, rest at <em>Spirit Shrines (+2E)</em>, walk up to the <em>Sect Gym Pagoda</em> door to challenge the Gym directly, or cross border gates into unlocked regions! Toggle <strong>Free Roam</strong> vs <strong>5E 2× Loot</strong> anytime.
                </li>
                <li>
                  <strong>800-Region Seeded World (+ Endless #801+):</strong> Regions #1–#8 are handcrafted, and <strong>#9–#800+</strong> generate deterministically from your <strong>World Seed</strong> (customize in <em>Chapter Atlas</em>). Every Sect Badge multiplies your Power &amp; Qi/s by <strong>×1.0138</strong> (compounding!) plus milestone Max Energy, Capture Rate, and Disciple Cap bonuses. Outlevel an early gym by <strong>2.5×</strong> to unlock <strong>Blitz Gym</strong>.
                </li>
                <li>
                  <strong>Tactical Combat (Ultimates &amp; Elixirs):</strong> Tough foes telegraph <strong>CHARGED ULTIMATES</strong> — tap <strong>Guard</strong> next turn to block <strong>75%</strong> damage, heal +20%, and trigger a <strong>+55% Counter-Surge</strong>! Sip up to <strong>3 Herb Elixirs</strong> (+35% HP) per battle.
                </li>
                <li>
                  <strong>Spirit Seals &amp; Bestiary (64 Mythic Species):</strong> Weaken wild legends from <strong>Chinese Myth, European Legends, American Lore &amp; D&amp;D Fantasy</strong>, then throw <em>Spirit / Jade / Imperial Seals</em>. You can bond only <strong>1 Spirit Beast at a time</strong> — catching another logs it in the Bestiary and prompts you to replace or keep your current partner (evolves at <strong>Lv.10 &amp; Lv.25</strong>, 3% <em>Radiant</em> variants).
                </li>
                <li>
                  <strong>24 Natural Treasures:</strong> Choose <strong>Absorb &amp; Refine</strong> (permanent Power, Qi, Essence &amp; Lifespan) or <strong>Harvest &amp; Sell</strong> (Stones, Herbs &amp; 40% Jade Seal). Complete all 3 treasures in a region for a +6% Set Bonus.
                </li>
                <li>
                  <strong>800+ Sect Gyms &amp; Grand Dao League:</strong> Reach 100% route exploration (or walk up to the Gym Pagoda) to enter each region&apos;s 3-stage Gym Gauntlet, earn its <strong>Sect Badge</strong>, and unlock the next region infinitely past #800! Collect 8+ badges to challenge the Elite Four &amp; Champion!
                </li>
                <li>
                  <strong>Promotion Trials:</strong> Defeat sect guardians to rise from <em>Outer → Inner → Core → Top → Elder → Sect Patriarch</em>. Each rank boosts Qi speed, Spirit Stones/min, and your <strong>Direct Disciple Cap</strong>.
                </li>
                <li>
                  <strong>Multiplayer Arena (PvP &amp; NPCs):</strong> Challenge other <strong>Manifest player accounts</strong> asynchronously, climb the global Leaderboard, check your defense logs, or reroll and battle 4 power-scaled randomized NPC rivals (works offline too!).
                </li>
                <li>
                  <strong>Co-op World Boss:</strong> Spend Energy with the whole Manifest server to defeat scaling raid bosses for elemental bonus hits, Stones, Essence, XP, and contributor rankings.
                </li>
                <li>
                  <strong>Mystic Rifts:</strong> Send yourself into timed expeditions (accelerated by AGI and Spellblade speed, progressing offline too!) to gather <strong>Spirit Herbs</strong>, <strong>Refining Essence</strong>, Stones, and System XP.
                </li>
                <li>
                  <strong>Elemental Advantage (+20%):</strong> Wood overcomes Earth, Earth overcomes Water, Water overcomes Fire, Fire overcomes Metal, Metal overcomes Wood.
                </li>
                <li>
                  <strong>Need more Power?</strong> Temporarily set your disciples to <strong>Tribute</strong> (55% Power ↑), equip your strongest Cultivation Method, or advance Self&apos;s realm!
                </li>
                <li>
                  <strong>Roam Mountain Peaks:</strong> Triggers an instant cultivation event with choices for Qi, Stones, lifespan, or rare Physiques.
                </li>
              </ul>
            </section>
          )}

          {topic === 'codex' && (
            <section className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5">
              <h3 className="flex items-center gap-1.5 font-serif text-[12.5px] font-bold text-ink-900">
                <BookOpen className="h-3.5 w-3.5 text-jade-600" />
                <span>Physiques, Realms &amp; Save Scrolls</span>
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-700">
                <li>
                  <strong>Daily &amp; Weekly Quests:</strong> Complete rotating UTC contracts for Stones, XP, Energy refills, and Merit Points while building your 365-day login streak.
                </li>
                <li>
                  <strong>40 Honors &amp; 120 Merit Upgrades:</strong> Earn Merit Points from long-term milestones and invest them across 12 permanent tracks (Lv.0–10, respec anytime).
                </li>
                <li>
                  <strong>Physiques:</strong> Discover and mutate rare bloodlines across generations or through random events for massive Qi, Power, Breakthrough, and Lifespan boosts.
                </li>
                <li>
                  <strong>Realms &amp; Cycle:</strong> View all <strong>16 Cultivation Realms</strong> (up to Celestial Sovereign) and the Wu Xing generating/overcoming star chart.
                </li>
                <li>
                  <strong>Legacy &amp; Clan Heirlooms:</strong> Track your System Level, Titles, Astral Channels, Soulbound Relics, Bonded Familiars, Mystic Rifts cleared, and Alignment inside the <strong>Legacy</strong> sub-tab — all preserved across generations!
                </li>
                <li>
                  <strong>Cloud Sync &amp; Offline App:</strong> All stats auto-sync to your <strong>Manifest database account</strong> across devices (with offline <code>localStorage</code> caching when away from Wi-Fi). Export/import JSON backups here or check sync / install the offline PWA inside <strong>Settings</strong>.
                </li>
              </ul>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-ink-700/15 pt-2.5 shrink-0">
          {topic !== currentTab && (
            <button
              type="button"
              onClick={() => onNavigateTab(topic)}
              className="rounded-xl border border-jade-500/45 bg-jade-100/80 px-3 py-1.5 text-[11px] font-bold text-jade-700 hover:bg-jade-100"
            >
              Jump to {activeTopicLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-ink-900 px-4 py-1.5 text-[11px] font-bold text-parchment-100 hover:bg-ink-700"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
