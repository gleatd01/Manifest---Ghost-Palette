import { useEffect, useState } from 'react';
import {
  BookOpen,
  Coins,
  Flame,
  HelpCircle,
  Settings,
  Sparkles,
  Star,
  Swords,
  Users
} from 'lucide-react';
import { ManifestUser } from './types/game';
import { PLANES } from './data/planes';
import { LINEAGE_VIRTUES } from './data/scripture';
import { formatCompactNumber, getMonsterEvalBonuses } from './data/worldJourney';
import { useManifestAuth } from './hooks/useManifestAuth';
import {
  getDiscipleRecruitCost,
  useSimpleGameState
} from './hooks/useSimpleGameState';
import { GameOverworld } from './components/GameOverworld';
import { JrpgBattleModal } from './components/JrpgBattleModal';
import {
  CultivateDrawer,
  DisciplesDrawer,
  DrawerKind,
  SimpleHelpModal,
  TeamDrawer
} from './components/GameDrawers';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastContainer';
import { MonsterEmblemSvg } from './components/WorldMapSvg';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function TaoGameShell({ user }: { user: ManifestUser }) {
  const game = useSimpleGameState(user.id);
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wisdomOpen, setWisdomOpen] = useState(false);
  const [wisdomIdx, setWisdomIdx] = useState(0);

  // PWA Service Worker & Install Prompt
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

  const { state, stats } = game;
  const hasSpoils = state.spoilsQiBank > 0 || state.spoilsPowerBank > 0;
  const canRecruit =
    state.disciples.length < stats.discipleCap &&
    state.spiritStones >= getDiscipleRecruitCost(state.disciples.length);
  const beastEval = state.bondedBeast ? getMonsterEvalBonuses(state.bondedBeast) : null;

  return (
    <div className="min-h-[100dvh] h-[100dvh] w-full flex items-stretch justify-center lg:gap-5 lg:py-3 lg:px-6 overflow-hidden">
      {/* Main Single-Screen Mobile Viewport */}
      <main className="relative flex h-full w-full max-w-[460px] flex-col gap-2 bg-parchment-100/75 px-2.5 py-2 shadow-scroll lg:rounded-3xl lg:border lg:border-ink-700/20">
        {/* Top Compact HUD */}
        <header className="flex items-center justify-between gap-2 rounded-2xl border border-ink-700/15 bg-parchment-50/95 px-2.5 py-1.5 shadow-sm shrink-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-extrabold text-ink-900">
            <span className="inline-flex items-center gap-1 text-cinnabar-600" title="Combat Power">
              <Swords className="h-3.5 w-3.5" />
              {formatCompactNumber(stats.combatPower)}
            </span>
            <span className="inline-flex items-center gap-1 text-jade-700" title="Qi">
              <Sparkles className="h-3.5 w-3.5" />
              {formatCompactNumber(state.qi)}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700" title="Spirit Stones">
              <Coins className="h-3.5 w-3.5" />
              {formatCompactNumber(state.spiritStones)}
            </span>
            <span className="inline-flex items-center gap-0.5 text-amber-600" title="Total Stars">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" />
              {stats.totalStars}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setWisdomIdx((state.planeIndex + state.stageIndex) % LINEAGE_VIRTUES.length);
                setWisdomOpen(true);
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-imperial-500/45 bg-imperial-100/80 text-imperial-700 hover:bg-imperial-200/80"
              title="Proverbs & Virtue Scripture"
              aria-label="Proverbs & Virtue Scripture"
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDrawer('help')}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200/80 text-ink-700 hover:bg-parchment-300"
              aria-label="Quick Guide"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200/80 text-ink-700 hover:bg-parchment-300"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* 1-line Dynamic Goal + Streak / Spoils Strip */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-jade-500/25 bg-parchment-50/90 px-2.5 py-1.5 text-[10px] shrink-0">
          <span className="min-w-0 flex-1 truncate font-semibold text-ink-800">
            {stats.currentGoal}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {state.winStreak > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 border border-amber-400 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-800">
                <Flame className="h-3 w-3 text-cinnabar-500" />
                {state.winStreak}
              </span>
            )}
            {hasSpoils && (
              <button
                type="button"
                onClick={game.compositeSpoils}
                className="rounded-full bg-gradient-to-r from-amber-500 to-imperial-600 px-2 py-0.5 text-[9.5px] font-extrabold text-parchment-50 shadow-sm animate-qi-pulse"
              >
                +{formatCompactNumber(state.spoilsQiBank)} Qi
              </button>
            )}
          </div>
        </div>

        {/* Full-Focus 2.5D Walkable Overworld */}
        <GameOverworld
          state={state}
          stats={stats}
          zone={game.currentZone}
          onMoveTile={game.movePlayerToTile}
          onTriggerNode={game.startZoneNodeBattle}
          onTriggerWild={game.startWildMonsterBattle}
          onTriggerTreasure={game.openZoneTreasure}
          onTriggerAscension={game.startAscensionBattle}
          onTravelZone={game.travelZone}
          onToast={game.pushToast}
        />

        {/* Minimal 3-Button Bottom Dock */}
        <nav
          className="grid grid-cols-3 gap-2 pt-0.5 shrink-0"
          aria-label="Game drawers"
        >
          <button
            type="button"
            onClick={() => setDrawer('cultivate')}
            className="relative flex flex-col items-center justify-center rounded-2xl border border-jade-500/35 bg-parchment-50/95 py-2 text-ink-900 shadow-sm transition-transform active:scale-95 hover:bg-jade-100/40"
          >
            {(stats.canBreakthrough || hasSpoils || stats.canAscend) && (
              <span className="absolute right-3 top-1.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-parchment-50" />
            )}
            <Sparkles className="h-4 w-4 text-jade-600" />
            <span className="mt-0.5 text-[10.5px] font-extrabold">Cultivate</span>
            <span className="text-[9px] font-semibold text-ink-500">
              St.{state.stageIndex + 1}/10
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer('disciples')}
            className="relative flex flex-col items-center justify-center rounded-2xl border border-ink-700/20 bg-parchment-50/95 py-2 text-ink-900 shadow-sm transition-transform active:scale-95 hover:bg-parchment-200/70"
          >
            {canRecruit && (
              <span className="absolute right-3 top-1.5 h-2.5 w-2.5 rounded-full bg-jade-500 ring-2 ring-parchment-50" />
            )}
            <Users className="h-4 w-4 text-imperial-600" />
            <span className="mt-0.5 text-[10.5px] font-extrabold">Disciples</span>
            <span className="text-[9px] font-semibold text-ink-500">
              {state.disciples.length}/{stats.discipleCap}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer('team')}
            className="relative flex flex-col items-center justify-center rounded-2xl border border-mythic-500/35 bg-parchment-50/95 py-2 text-ink-900 shadow-sm transition-transform active:scale-95 hover:bg-mythic-100/40"
          >
            <BookOpen className="h-4 w-4 text-mythic-600" />
            <span className="mt-0.5 text-[10.5px] font-extrabold">Team</span>
            <span className="text-[9px] font-semibold text-ink-500">
              {stats.bestiaryBonusPct}/64 Lore
            </span>
          </button>
        </nav>
      </main>

      {/* Slim Desktop Companion Card */}
      <aside className="hidden lg:flex w-[280px] flex-col gap-3">
        <section className="parchment-panel rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-sm font-bold text-ink-900">{stats.plane.name}</h2>
            <span className="rounded-full bg-parchment-200 px-2 py-0.5 font-mono text-[10px] font-bold text-ink-700">
              {stats.plane.curveLabel}
            </span>
          </div>
          <p className="text-[11px] text-ink-600">{stats.plane.subtitle} • {stats.plane.targetPaceLabel}</p>
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-bold">
            <div className="rounded-xl bg-parchment-50 p-2 border border-ink-700/10">
              <div className="text-ink-500">Best Streak</div>
              <div className="text-amber-700">{state.bestWinStreak} wins</div>
            </div>
            <div className="rounded-xl bg-parchment-50 p-2 border border-ink-700/10">
              <div className="text-ink-500">Bosses</div>
              <div className="text-cinnabar-600">{stats.bossesClearedInPlane}/{stats.plane.campaignZones}</div>
            </div>
          </div>
        </section>

        <section className="parchment-panel rounded-2xl p-4 space-y-2">
          <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-ink-600">
            Bonded Spirit Beast
          </h3>
          {state.bondedBeast && beastEval ? (
            <div className="flex items-center gap-2.5">
              <MonsterEmblemSvg
                archetype={beastEval.species.archetype}
                accentHex={beastEval.species.accentHex}
                isRadiant={state.bondedBeast.isRadiant}
                size={48}
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-ink-900">{beastEval.stageName}</div>
                <div className="text-[10px] font-semibold text-jade-700">
                  Lv.{state.bondedBeast.level} • +{beastEval.powerBonusPct}% Pwr
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-ink-500">Walk into tall grass to tame your companion (max 1 active).</p>
          )}
        </section>

        <section className="parchment-panel rounded-2xl p-4 space-y-1.5 border border-imperial-500/35">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-imperial-700">
              📖 {LINEAGE_VIRTUES[wisdomIdx].virtue}
            </h3>
            <button
              type="button"
              onClick={() => setWisdomIdx((i) => (i + 1) % LINEAGE_VIRTUES.length)}
              className="text-[10px] font-bold text-jade-700 hover:underline"
            >
              Next ›
            </button>
          </div>
          <p className="text-[11px] italic text-ink-800 leading-relaxed">
            “{LINEAGE_VIRTUES[wisdomIdx].verse}”
          </p>
          <p className="text-[10px] font-bold text-imperial-700">
            — {LINEAGE_VIRTUES[wisdomIdx].reference}
          </p>
          <p className="text-[10.5px] text-ink-600 leading-snug">
            {LINEAGE_VIRTUES[wisdomIdx].moral}
          </p>
        </section>

        <section className="parchment-panel flex-1 rounded-2xl p-4 space-y-1.5 overflow-y-auto scroll-paper">
          <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-ink-600">
            Six Ascension Planes
          </h3>
          {PLANES.map((p) => {
            const current = p.index === state.planeIndex;
            const unlocked = p.index <= state.highestPlaneIndex;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[10.5px] ${
                  current
                    ? 'border-jade-500 bg-jade-100/45 font-bold text-ink-900'
                    : unlocked
                      ? 'border-ink-700/15 bg-parchment-50 text-ink-700'
                      : 'border-ink-700/10 bg-parchment-200/50 text-ink-400'
                }`}
              >
                <span>{p.name}</span>
                <span className="font-mono font-bold">^{p.exponent}</span>
              </div>
            );
          })}
        </section>
      </aside>

      {/* Active Turn-Based JRPG Battle Modal */}
      {state.activeBattle && (
        <JrpgBattleModal
          state={state}
          battle={state.activeBattle}
          onCommand={game.executeBattleCommand}
          onThrowSeal={game.throwBattleSeal}
          onResolveSwap={game.resolveBeastSwap}
          onDismiss={game.dismissBattle}
          onFlee={game.fleeBattle}
        />
      )}

      {/* Slide-Up Drawers */}
      {drawer === 'cultivate' && (
        <CultivateDrawer
          state={state}
          stats={stats}
          onClose={() => setDrawer(null)}
          onMeditateTap={game.meditateTap}
          onCompositeSpoils={game.compositeSpoils}
          onBreakthrough={game.attemptStageBreakthrough}
          onSetElement={game.setPlayerElement}
          onTriggerAscension={game.startAscensionBattle}
        />
      )}
      {drawer === 'disciples' && (
        <DisciplesDrawer
          state={state}
          stats={stats}
          onClose={() => setDrawer(null)}
          onRecruit={game.recruitDisciple}
          onAssignZone={game.assignDiscipleZone}
          onAutoAssign={game.autoAssignDisciples}
          onPromote={game.promoteDisciple}
        />
      )}
      {drawer === 'team' && (
        <TeamDrawer
          state={state}
          stats={stats}
          onClose={() => setDrawer(null)}
          onBuySeal={game.buySpiritSeal}
          onTrainBeast={game.trainBondedBeast}
          onReleaseBeast={game.releaseBondedBeast}
        />
      )}
      {drawer === 'help' && <SimpleHelpModal onClose={() => setDrawer(null)} />}

      {wisdomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/65 p-4"
          onClick={() => setWisdomOpen(false)}
        >
          <div
            className="parchment-panel ink-brush-border w-full max-w-md rounded-2xl p-5 text-left space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-imperial-700">
                📖 Scripture &amp; Virtue
              </span>
              <span className="text-[10px] font-bold text-ink-500">
                {LINEAGE_VIRTUES[wisdomIdx].reference}
              </span>
            </div>
            <h3 className="font-serif text-lg font-bold text-ink-900">
              {LINEAGE_VIRTUES[wisdomIdx].virtue}
            </h3>
            <blockquote className="rounded-xl border border-imperial-500/35 bg-parchment-50 p-3 text-xs italic text-ink-800 leading-relaxed">
              “{LINEAGE_VIRTUES[wisdomIdx].verse}”
            </blockquote>
            <p className="text-xs text-ink-700 leading-relaxed">
              {LINEAGE_VIRTUES[wisdomIdx].moral}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setWisdomIdx((i) => (i + 1) % LINEAGE_VIRTUES.length)}
                className="flex-1 rounded-xl border border-ink-700/20 bg-parchment-200 px-3 py-2 text-xs font-bold text-ink-800 hover:bg-parchment-300"
              >
                Next Proverb →
              </button>
              <a
                href="/bible"
                className="rounded-xl border border-jade-500/40 bg-jade-100/60 px-3 py-2 text-xs font-bold text-jade-800"
              >
                Open Bible ↗
              </a>
              <button
                type="button"
                onClick={() => setWisdomOpen(false)}
                className="rounded-xl bg-jade-600 px-4 py-2 text-xs font-bold text-parchment-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        state={state}
        cloudSync={game.cloudSync}
        swCachedReady={swCachedReady}
        isOnline={isOnline}
        canInstallNative={Boolean(installPrompt)}
        onClose={() => setSettingsOpen(false)}
        onSyncNow={game.syncNow}
        onInstallNative={handleInstallNative}
        onCheckUpdate={handleCheckUpdate}
        onTogglePreference={game.setPreference}
        onSetWorldSeed={game.setWorldSeed}
        onExportSave={game.exportSave}
        onImportSave={game.importSave}
        onResetSave={game.resetSave}
        onToast={game.pushToast}
      />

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
          <p className="font-serif text-sm font-bold text-ink-800">Unsealing the Earth Gate…</p>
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
            TaoRPG • Ascendant Planes
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-600">
            Sign in with your Manifest account to walk the Earth Plane, tame mythic beasts, command disciples, and ascend across six worlds.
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
