import { useEffect, useState } from 'react';
import { ArrowUpRight, ScrollText, Sparkles, Swords } from 'lucide-react';
import { Cultivator, ManifestUser, NavTab } from './types/game';
import { ELEMENTS } from './data/realms';
import { getDiscipleQiRequired, getDiscipleRecruitCost } from './data/disciples';
import { ESTATE_MAP } from './data/tornWorld';
import { WILD_MONSTERS, WORLD_CAMPAIGN_REGIONS, WORLD_REGIONS, formatCompactNumber } from './data/worldJourney';
import { useManifestAuth } from './hooks/useManifestAuth';
import { useGameState } from './hooks/useGameState';
import { TopHud } from './components/TopHud';
import { BottomNav } from './components/BottomNav';
import { LineageTree } from './components/LineageTree';
import { AncestorDrawer } from './components/AncestorDrawer';
import { CultivatePanel, CultivateSubTab } from './components/CultivatePanel';
import { CityHubPanel } from './components/CityHubPanel';
import { DisciplesPanel } from './components/DisciplesPanel';
import { SectPanel } from './components/SectPanel';
import { CodexPanel } from './components/CodexPanel';
import { GenerationModal } from './components/GenerationModal';
import { BreakthroughModal } from './components/BreakthroughModal';
import { HelpModal } from './components/HelpModal';
import { SettingsModal } from './components/SettingsModal';
import { EventModal } from './components/EventModal';
import { ToastContainer } from './components/ToastContainer';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function TaoGameShell({ user }: { user: ManifestUser }) {
  const game = useGameState(user.id);
  const [activeTab, setActiveTab] = useState<NavTab>('lineage');
  const [cultivateSubTab, setCultivateSubTab] = useState<CultivateSubTab>('altar');
  const [selectedCultivator, setSelectedCultivator] = useState<Cultivator | null>(null);
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [btModalOpen, setBtModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpTopic, setHelpTopic] = useState<NavTab | null>(null);

  // PWA Service Worker & Install Prompt state
  const [swReg, setSwReg] = useState<ServiceWorkerRegistration | null>(null);
  const [swCachedReady, setSwCachedReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          setSwReg(reg);
          setSwCachedReady(Boolean(navigator.serviceWorker.controller || reg.active));
          if (reg.installing) {
            reg.installing.addEventListener('statechange', () => {
              if (reg.installing?.state === 'activated') setSwCachedReady(true);
            });
          }
          reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
              if (next.state === 'activated') setSwCachedReady(true);
            });
          });
        })
        .catch(() => {
          // Dev server or unsupported browser — ignore gracefully
        });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleInstallNative = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      game.pushToast('TaoRPG installed on your device!', 'gold');
    }
    setInstallPrompt(null);
  };

  const handleCheckUpdate = async () => {
    if (!isOnline) {
      game.pushToast('Offline — connect to Wi-Fi to update.', 'crimson');
      return;
    }
    if (!swReg) {
      game.pushToast('Offline cache will initialize on live build.', 'gold');
      return;
    }
    try {
      const prevActive = swReg.active;
      await swReg.update();
      const pending = swReg.waiting || swReg.installing;
      if (pending) {
        if (pending === swReg.waiting) {
          pending.postMessage({ type: 'SKIP_WAITING' });
        }
        game.pushToast('Updating TaoRPG offline cache…', 'jade');
        pending.addEventListener('statechange', () => {
          if (pending.state === 'activated' && prevActive !== pending) {
            window.location.reload();
          }
        });
      } else {
        game.pushToast('TaoRPG is up to date!', 'jade');
      }
    } catch {
      game.pushToast('Could not check for update right now.', 'crimson');
    }
  };

  const hasGymReady = WORLD_REGIONS.some(
    (r) =>
      r.index <= game.state.unlockedRegionIndex &&
      !game.state.earnedBadgeIds.includes(r.badgeId) &&
      (game.state.regionProgress?.[r.id] || 0) >= 100
  );
  const hasAvailableTrial =
    hasGymReady ||
    game.availableTrials.some(
      (t) => !game.state.clearedTrialIds.includes(t.id) && game.stats.combatPower >= t.power * 0.85
    );

  const directCount = game.state.disciples.filter((d) => d.tier === 1).length;
  const canRecruitDirect =
    directCount < game.stats.discipleCap &&
    game.state.spiritStones >= getDiscipleRecruitCost(directCount, 1);
  const hasDiscipleReady = game.state.disciples.some(
    (d) =>
      d.qi >= getDiscipleQiRequired(d.realmIndex) && d.realmIndex < game.stats.self.realmIndex
  );
  const nowMs = Date.now();
  const hasCityAction =
    game.state.energy >= game.stats.maxEnergy * 0.9 ||
    Boolean(game.state.activeCourse && nowMs >= game.state.activeCourse.endsAt) ||
    Boolean(game.state.careerTrackId && nowMs - game.state.lastSalaryClaimAt >= 3600_000);
  const activeEstateName = ESTATE_MAP[game.state.activeEstateId]?.name || 'Bamboo Shack';

  return (
    <div className="min-h-screen w-full flex items-stretch justify-center lg:gap-5 lg:py-4 lg:px-6">
      {/* Main Mobile-First Vertical Viewport */}
      <div className="relative flex h-[100dvh] w-full max-w-[460px] flex-col overflow-hidden bg-parchment-100 lg:h-[calc(100dvh-2rem)] lg:rounded-3xl lg:border-2 lg:border-ink-700/25 lg:shadow-scroll">
        {/* Breakthrough Flash Overlay */}
        {game.breakthroughFlash && (
          <div className="animate-breakthrough-flash pointer-events-none absolute inset-0 z-50 bg-gradient-to-b from-imperial-400/55 via-jade-400/35 to-transparent" />
        )}

        <TopHud
          state={game.state}
          stats={game.stats}
          user={user}
          cloudSync={game.cloudSync}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHelp={() => setHelpTopic(activeTab)}
          onOpenBreakthrough={() => setBtModalOpen(true)}
          onGoCultivate={() => setActiveTab('cultivate')}
          onOpenStatusSheet={() => {
            setActiveTab('cultivate');
            setCultivateSubTab('status');
          }}
          onOpenNextGeneration={() => setGenModalOpen(true)}
        />

        <main className="relative flex flex-1 flex-col overflow-hidden">
          {activeTab === 'lineage' && (
            <LineageTree
              cultivators={game.state.cultivators}
              disciples={game.state.disciples}
              stats={game.stats}
              onSelectCultivator={setSelectedCultivator}
              onOpenNextGeneration={() => setGenModalOpen(true)}
              onOpenDisciplesTab={() => setActiveTab('disciples')}
              onOpenHelp={() => setHelpTopic('lineage')}
              onGoCultivate={() => setActiveTab('cultivate')}
              onOpenBreakthrough={() => setBtModalOpen(true)}
            />
          )}

          {activeTab === 'cultivate' && (
            <CultivatePanel
              state={game.state}
              stats={game.stats}
              subTab={cultivateSubTab}
              onChangeSubTab={setCultivateSubTab}
              onMeditate={game.meditate}
              onOpenBreakthrough={() => setBtModalOpen(true)}
              onUnlockOrEquipMethod={game.unlockOrEquipMethod}
              onUpgradeMethod={game.upgradeMethod}
              onBuyPill={game.buyPill}
              onOpenNextGeneration={() => setGenModalOpen(true)}
              onCultivateMeridian={game.cultivateMeridian}
              onForgeOrEquipArtifact={game.forgeOrEquipArtifact}
              onRefineArtifact={game.refineArtifact}
              onTameOrBondBeast={game.tameOrBondBeast}
              onFeedBeast={game.feedBeast}
              onBrewCauldronPill={game.brewCauldronPill}
              onAttuneDaoHeart={game.attuneDaoHeart}
              onAllocateAttribute={game.allocateAttribute}
              onRespecAttributes={game.respecAttributes}
              onSelectClass={game.selectClass}
              onOpenHelp={() => setHelpTopic('cultivate')}
            />
          )}

          {activeTab === 'city' && (
            <CityHubPanel
              state={game.state}
              stats={game.stats}
              onTrainInGym={game.trainInGym}
              onEnrollCourse={game.enrollCourse}
              onJoinOrPromoteCareer={game.joinOrPromoteCareer}
              onClaimJobSalary={game.claimJobSalary}
              onUseJobSpecial={game.useJobSpecial}
              onRunShadowOp={game.runShadowOp}
              onBuyOrEquipEstate={game.buyOrEquipEstate}
              onBuyEstateUpgrade={game.buyEstateUpgrade}
              onTradeStock={game.tradeStock}
              onClaimStockDividend={game.claimStockDividend}
              onOpenHelp={() => setHelpTopic('city')}
            />
          )}

          {activeTab === 'disciples' && (
            <DisciplesPanel
              state={game.state}
              stats={game.stats}
              onRecruitDisciple={game.recruitDisciple}
              onSetAssignment={game.setDiscipleAssignment}
              onPromoteDisciple={game.promoteDisciple}
              onDismissDisciple={game.dismissDisciple}
              onOpenHelp={() => setHelpTopic('disciples')}
              onGoCultivate={() => setActiveTab('cultivate')}
            />
          )}

          {activeTab === 'sect' && (
            <SectPanel
              state={game.state}
              stats={game.stats}
              user={user}
              trials={game.availableTrials}
              lastTrialResult={game.lastTrialResult}
              onChallengeTrial={game.challengeSectTrial}
              onSeekEncounter={game.triggerManualEncounter}
              onStartExpedition={game.startExpedition}
              onApplyArenaRewards={game.applyArenaRewards}
              onApplyWorldBossHit={game.applyWorldBossHit}
              onTravelToRegion={game.travelToRegion}
              onExploreRegion={game.exploreCurrentRegion}
              onTriggerOverworldEncounter={game.triggerOverworldEncounter}
              onEnterGymFromMap={(id) => game.challengeRegionGym(id, true)}
              onRestShrine={game.restAtOverworldShrine}
              onChallengeGym={game.challengeRegionGym}
              onBlitzGym={game.blitzRegionGym}
              onSetWorldSeed={game.setWorldSeed}
              onChallengeLeague={game.challengeDaoLeague}
              onBattleAction={game.performWorldBattleAction}
              onThrowSeal={game.throwSpiritSeal}
              onResolveTreasure={game.resolveWorldTreasure}
              onBuySeal={game.buySpiritSeal}
              onSetActiveMonster={game.setActiveBattleMonster}
              onResolveMonsterSwap={game.resolveMonsterSwap}
              onTrainMonster={game.trainBattleMonster}
              onReleaseMonster={game.releaseCapturedMonster}
              onDismissEncounter={game.dismissWorldEncounter}
              onToast={game.pushToast}
              onOpenHelp={() => setHelpTopic('sect')}
            />
          )}

          {activeTab === 'codex' && (
            <CodexPanel
              state={game.state}
              onClaimQuest={game.claimQuest}
              onUpgradeMerit={game.upgradeMerit}
              onRespecMerits={game.respecMerits}
              onExportSave={game.exportSave}
              onImportSave={game.importSave}
              onResetSave={game.resetSave}
              onToast={game.pushToast}
              onOpenHelp={() => setHelpTopic('codex')}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onChange={setActiveTab}
          canBreakthrough={game.stats.canBreakthrough}
          canFoundGeneration={game.stats.canFoundNextGeneration}
          hasAvailableTrial={hasAvailableTrial}
          hasDiscipleAction={canRecruitDirect || hasDiscipleReady}
          hasCityAction={hasCityAction}
        />

        <AncestorDrawer
          cultivator={selectedCultivator}
          activeResonances={game.stats.activeResonances}
          stats={game.stats}
          qi={game.state.qi}
          onGoCultivate={() => setActiveTab('cultivate')}
          onOpenBreakthrough={() => setBtModalOpen(true)}
          onClose={() => setSelectedCultivator(null)}
        />

        <GenerationModal
          open={genModalOpen}
          stats={game.stats}
          generation={game.state.generation}
          getCandidates={game.getCompanionCandidates}
          onConfirm={(companion, heirName) => {
            game.foundNextGeneration(companion, heirName);
            setActiveTab('lineage');
          }}
          onClose={() => setGenModalOpen(false)}
        />

        <BreakthroughModal
          open={btModalOpen}
          state={game.state}
          stats={game.stats}
          onAttempt={game.attemptBreakthrough}
          onClose={() => setBtModalOpen(false)}
        />

        <SettingsModal
          open={settingsOpen}
          state={game.state}
          cloudSync={game.cloudSync}
          swCachedReady={swCachedReady}
          isOnline={isOnline}
          canInstallNative={Boolean(installPrompt)}
          onClose={() => setSettingsOpen(false)}
          onSyncNow={game.syncNow}
          onInstallNative={handleInstallNative}
          onCheckUpdate={handleCheckUpdate}
          onTogglePreference={game.setPreference}
          onExportSave={game.exportSave}
          onImportSave={game.importSave}
          onResetSave={game.resetSave}
          onToast={game.pushToast}
        />

        <HelpModal
          open={helpTopic !== null}
          initialTopic={helpTopic || activeTab}
          currentTab={activeTab}
          onClose={() => setHelpTopic(null)}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            setHelpTopic(null);
          }}
        />

        <EventModal
          event={game.activeEvent}
          onChoose={game.resolveEvent}
          onDismiss={game.dismissEvent}
        />
      </div>

      {/* Responsive Desktop Companion Side Panel */}
      <aside className="hidden lg:flex w-80 flex-col gap-3 h-[calc(100dvh-2rem)]">
        {/* Live Power & Disciple Pyramid Summary */}
        <section className="parchment-panel rounded-2xl p-4">
          <div className="flex items-center justify-between border-b border-ink-700/15 pb-2">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-cinnabar-500" />
              <h2 className="font-serif text-base font-bold text-ink-900">Power &amp; Peak</h2>
            </div>
            <span className="font-serif text-lg font-black text-cinnabar-600">
              {formatCompactNumber(game.stats.combatPower)}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10.5px]">
            <div className="rounded-lg bg-parchment-200/75 px-2.5 py-1.5">
              <div className="text-[9px] font-semibold text-ink-500">Tier Title</div>
              <div className="font-bold text-ink-900 truncate">
                {game.stats.powerBreakdown.tierTitle}
              </div>
            </div>
            <div className="rounded-lg bg-imperial-100/75 px-2.5 py-1.5 border border-imperial-500/30">
              <div className="flex items-center gap-0.5 text-[9px] font-semibold text-imperial-600">
                <ArrowUpRight className="h-2.5 w-2.5" />
                <span>Disciple Tribute</span>
              </div>
              <div className="font-bold text-imperial-600 truncate">
                +{formatCompactNumber(game.stats.discipleTributePower)}
              </div>
            </div>
          </div>
          <div className="mt-2 space-y-0.5 text-[10px] text-ink-600">
            <div>
              System: <strong className="text-ink-900">Lv.{game.state.level} {game.stats.rankBadge}</strong> • {game.stats.classEval.tierName}
            </div>
            <div>
              Titles: <strong className="text-imperial-700">{game.state.unlockedTitleIds.length}</strong> • Crit: <strong>{game.stats.critChancePct}%</strong>
            </div>
            <div>
              Manual: <strong className="text-jade-700">{game.stats.activeMethod.name}</strong> Lv.
              {game.stats.activeMethodLevel}
            </div>
            <div>
              Alignment: <strong className="text-ink-800">{game.stats.daoAlignment.name}</strong> • Focus {game.stats.daoHeartState.value}
            </div>
            <div>
              Relic: <strong className="text-imperial-700">{game.stats.equippedArtifact ? game.stats.equippedArtifact.name : 'None'}</strong>
            </div>
            <div>
              Familiar: <strong className="text-jade-700">{game.stats.activeBeast ? `${game.stats.activeBeast.name} (S${game.stats.activeBeastEval.stage})` : 'None'}</strong>
            </div>
            <div>
              Energy/Nerve: <strong className="text-amber-800">{Math.floor(game.state.energy)}/{game.stats.maxEnergy} • {Math.floor(game.state.nerve)}/{game.stats.maxNerve}</strong>
            </div>
            <div>
              Estate: <strong className="text-ink-900">{activeEstateName}</strong> • Streak <strong>{game.state.loginStreak}d</strong>
            </div>
            <div>
              Honors: <strong className="text-imperial-700">{game.state.unlockedHonorIds.length}/40</strong> • Merits <strong>{game.state.meritPoints}</strong>
            </div>
            <div>
              Badges: <strong className="text-imperial-700">{game.state.earnedBadgeIds.length}/{WORLD_CAMPAIGN_REGIONS}</strong> • Bestiary <strong>{game.state.bestiarySpeciesIds.length}/{WILD_MONSTERS.length}</strong>
            </div>
            {game.state.activeExpedition && (
              <div className="font-bold text-cinnabar-600">
                Mystic Rift Expedition: {Math.round(game.state.activeExpedition.progress)}%
              </div>
            )}
          </div>
        </section>

        <section className="parchment-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 border-b border-ink-700/15 pb-2">
            <Sparkles className="h-4 w-4 text-imperial-500" />
            <h2 className="font-serif text-base font-bold text-ink-900">Lineage Resonance</h2>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-xs font-semibold text-ink-500">Ancestral Multiplier</span>
            <span className="font-serif text-xl font-bold text-jade-600">
              ×{game.stats.ancestralMultiplier.toFixed(2)}
            </span>
          </div>
          <div className="mt-2 flex flex-col gap-1.5 max-h-32 overflow-y-auto scroll-paper">
            {game.stats.activeResonances.length === 0 ? (
              <p className="text-[11px] italic text-ink-500">
                Bond matching Wu Xing elements across generations to spark synergy.
              </p>
            ) : (
              game.stats.activeResonances.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-parchment-200/75 px-2.5 py-1.5 text-[10.5px]"
                >
                  <span className="truncate font-medium text-ink-800">
                    <strong style={{ color: ELEMENTS[r.fromElement].strokeHex }}>
                      {ELEMENTS[r.fromElement].cn}
                    </strong>{' '}
                    →{' '}
                    <strong style={{ color: ELEMENTS[r.toElement].strokeHex }}>
                      {ELEMENTS[r.toElement].cn}
                    </strong>{' '}
                    {r.label}
                  </span>
                  <span className="shrink-0 font-bold text-jade-600">+{r.bonusPct}%</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="parchment-panel flex flex-1 flex-col rounded-2xl p-4 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-ink-700/15 pb-2 shrink-0">
            <ScrollText className="h-4 w-4 text-cinnabar-500" />
            <h2 className="font-serif text-base font-bold text-ink-900">Dao Chronicle</h2>
          </div>
          <div className="scroll-paper mt-2.5 flex-1 space-y-2 overflow-y-auto pr-1">
            {game.state.chronicle.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-ink-700/10 bg-parchment-50/85 p-2 text-[11px] leading-snug"
              >
                <span className="mr-1.5 font-mono text-[9.5px] font-bold text-imperial-600">
                  Yr.{entry.year}
                </span>
                <span
                  className={
                    entry.tone === 'breakthrough'
                      ? 'font-bold text-jade-700'
                      : entry.tone === 'lineage'
                        ? 'font-bold text-imperial-600'
                        : entry.tone === 'sect'
                          ? 'font-semibold text-cinnabar-600'
                          : 'text-ink-700'
                  }
                >
                  {entry.text}
                </span>
              </div>
            ))}
          </div>
        </section>
      </aside>

      <ToastContainer toasts={game.toasts} />
    </div>
  );
}

export default function App() {
  const auth = useManifestAuth();

  if (auth.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="parchment-panel ink-brush-border rounded-2xl px-8 py-6 text-center">
          <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-jade-500 border-t-transparent animate-spin" />
          <p className="font-serif text-sm font-bold text-ink-800">Unsealing the Mountain Gate…</p>
        </div>
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <main className="parchment-panel ink-brush-border w-full max-w-[420px] rounded-2xl p-8 text-center">
          <svg
            width="72"
            height="72"
            viewBox="0 0 80 80"
            className="mx-auto mb-4"
            aria-hidden="true"
          >
            <circle cx="40" cy="40" r="36" fill="#ebe6da" stroke="#1f7a5c" strokeWidth="2" />
            <circle cx="40" cy="40" r="29" stroke="#b8862d" strokeWidth="1.2" strokeDasharray="4 3" />
            <path
              d="M40 16C52 16 62 27 62 40C62 53 52 64 40 64C46 64 51 58.6 51 52C51 45.4 46 40 40 40C34 40 29 34.6 29 28C29 21.4 34 16 40 16Z"
              fill="#1f2421"
              opacity="0.88"
            />
            <circle cx="40" cy="28" r="3.5" fill="#f4f1ea" />
            <circle cx="40" cy="52" r="3.5" fill="#1f7a5c" />
          </svg>
          <span className="inline-block rounded-full border border-cinnabar-500/45 bg-cinnabar-100/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cinnabar-600">
            Manifest Login Required
          </span>
          <h1 className="mt-3 font-serif text-xl font-bold text-ink-900">
            Ascendant Lineage • Cultivation LitRPG
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-600">
            Sign in with your Manifest account to enter the sect, preserve your bloodline, and cultivate across generations.
          </p>
          {auth.error && (
            <p className="mt-2 rounded-lg bg-cinnabar-100 px-3 py-1.5 text-[11px] font-semibold text-cinnabar-600">
              {auth.error}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2">
            <a
              href="/auth/google?returnTo=/taorpg/"
              className="rounded-xl bg-gradient-to-r from-jade-500 to-jade-600 py-2.5 text-sm font-bold text-parchment-50 shadow-md hover:brightness-105"
            >
              Login with Manifest (Google)
            </a>
            <a
              href="/"
              className="rounded-xl border border-ink-700/20 bg-parchment-200/80 py-2 text-xs font-bold text-ink-800 hover:bg-parchment-300"
            >
              Return to Manifest
            </a>
            {auth.allowLocalPreview && (
              <button
                type="button"
                onClick={auth.enterLocalPreview}
                className="mt-1 rounded-xl border border-dashed border-imperial-500/60 bg-imperial-100/70 py-2 text-xs font-bold text-imperial-600 hover:bg-imperial-100"
              >
                Preview in Local Dev Mode
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  return <TaoGameShell user={auth.user} />;
}
