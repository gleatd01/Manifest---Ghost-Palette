import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Flame,
  Keyboard,
  Lightbulb,
  MessageSquareHeart,
  ScanText,
  Sparkles,
  Star,
  Zap
} from 'lucide-react';
import {
  BigramDrill,
  ComicSeriesCategory,
  ComicStripDef,
  OcrComicItem,
  StoryDef,
  TypingConfig,
  TypingProgress
} from './types/typing';
import { STORIES } from './data/stories';
import { COMIC_STRIPS } from './data/comics';
import { BIGRAM_DRILLS, TYPING_TIPS, buildWeakKeyDrill } from './data/typingTips';
import { sfx, speakText, stopSpeaking } from './utils/sfx';
import {
  computeStars,
  deleteOcrComic,
  listOcrComics,
  loadProgress,
  saveOcrComic,
  saveProgress
} from './utils/storage';
import { MascotAvatar } from './components/MascotAvatar';
import { KeyboardConfigModal } from './components/KeyboardConfigModal';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { TypingCanvas } from './components/TypingCanvas';
import { ComicStage } from './components/ComicStage';
import { ComicOcrStudio } from './components/ComicOcrStudio';
import { OcrComicPlayer } from './components/OcrComicPlayer';
import { TipsAndStatsModal } from './components/TipsAndStatsModal';

type TabId = 'stories' | 'comics' | 'ocr' | 'drills';

type ActiveSession =
  | { kind: 'story'; story: StoryDef; pageIdx: number }
  | { kind: 'comic'; comic: ComicStripDef; panelIdx: number }
  | { kind: 'ocr'; item: OcrComicItem }
  | { kind: 'drill'; id: string; title: string; focus: string; text: string; targetWpm: number };

interface CompletionBanner {
  title: string;
  stars: 1 | 2 | 3;
  wpm: number;
  accuracy: number;
  tip: string;
  nextActionLabel?: string;
  onNext?: () => void;
}

const CONFETTI_COLORS = ['#fbbf24', '#34d399', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c'];

export const App: React.FC = () => {
  const [progress, setProgress] = useState<TypingProgress>(() => loadProgress());
  const [savedOcr, setSavedOcr] = useState<OcrComicItem[]>([]);
  const [tab, setTab] = useState<TabId>('stories');
  const [comicFilter, setComicFilter] = useState<'all' | ComicSeriesCategory>('all');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [showSetup, setShowSetup] = useState<boolean>(() => !loadProgress().config.configured);
  const [showTips, setShowTips] = useState(false);

  // Typing runtime state
  const [cursor, setCursor] = useState(0);
  const [mistakes, setMistakes] = useState<Record<number, string>>({});
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [lastPressed, setLastPressed] = useState<{ char: string; ok: boolean; seq: number } | null>(null);
  const [startTimeMs, setStartTimeMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [consecMisses, setConsecMisses] = useState(0);
  const [completion, setCompletion] = useState<CompletionBanner | null>(null);
  const [showStretchReminder, setShowStretchReminder] = useState(false);

  const lastKeyMsRef = useRef<number>(Date.now());
  const pressSeqRef = useRef<number>(1);
  const wrongTimerRef = useRef<number | null>(null);
  const sessionTotalsRef = useRef<{ attempts: number; correct: number; startMs: number }>({
    attempts: 0,
    correct: 0,
    startMs: Date.now()
  });

  const cfg = progress.config;

  useEffect(() => {
    sfx.enabled = cfg.sfx;
  }, [cfg.sfx]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    listOcrComics().then((items) => setSavedOcr(items)).catch(() => {});
  }, []);

  // Live WPM ticker while actively typing
  useEffect(() => {
    if (!session || completion || startTimeMs === null) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [session, completion, startTimeMs]);

  // Optional steady rhythm metronome
  useEffect(() => {
    if (!session || completion || cfg.metronomeBpm <= 0 || showSetup || showTips) return;
    const ms = Math.max(400, Math.round(60_000 / cfg.metronomeBpm));
    const t = window.setInterval(() => sfx.tick(), ms);
    return () => window.clearInterval(t);
  }, [session, completion, cfg.metronomeBpm, showSetup, showTips]);

  // Gentle 10-minute finger-stretch break reminder
  useEffect(() => {
    const t = window.setTimeout(() => setShowStretchReminder(true), 10 * 60 * 1000);
    return () => window.clearTimeout(t);
  }, []);

  const currentText = useMemo(() => {
    if (!session) return '';
    if (session.kind === 'story') return session.story.pages[session.pageIdx] || '';
    if (session.kind === 'comic') return session.comic.panels[session.panelIdx]?.bubbleText || '';
    if (session.kind === 'ocr') return session.item.text;
    return session.text;
  }, [session]);

  const currentTargetWpm = useMemo(() => {
    if (!session) return cfg.targetWpm;
    if (session.kind === 'story') return Math.min(session.story.targetWpm, cfg.targetWpm + 4);
    if (session.kind === 'comic') return Math.min(session.comic.targetWpm, cfg.targetWpm + 4);
    if (session.kind === 'drill') return session.targetWpm;
    return cfg.targetWpm;
  }, [session, cfg.targetWpm]);

  const resetPageRuntime = useCallback((resetMultiPage = false) => {
    setCursor(0);
    setMistakes({});
    setTotalAttempts(0);
    setCorrectAttempts(0);
    setCombo(0);
    setWrongFlash(false);
    setConsecMisses(0);
    setStartTimeMs(null);
    setCompletion(null);
    lastKeyMsRef.current = Date.now();
    if (resetMultiPage) {
      sessionTotalsRef.current = { attempts: 0, correct: 0, startMs: Date.now() };
    }
  }, []);

  const startStory = useCallback((story: StoryDef, pageIdx = 0) => {
    stopSpeaking();
    setSession({ kind: 'story', story, pageIdx });
    resetPageRuntime(pageIdx === 0);
    if (cfg.readAloud) speakText(story.pages[pageIdx] || '');
  }, [cfg.readAloud, resetPageRuntime]);

  const startComic = useCallback((comic: ComicStripDef, panelIdx = 0) => {
    stopSpeaking();
    setSession({ kind: 'comic', comic, panelIdx });
    resetPageRuntime(panelIdx === 0);
    if (cfg.readAloud) speakText(comic.panels[panelIdx]?.bubbleText || '');
  }, [cfg.readAloud, resetPageRuntime]);

  const startOcrComic = useCallback((item: OcrComicItem) => {
    stopSpeaking();
    setSession({ kind: 'ocr', item });
    resetPageRuntime(true);
    if (cfg.readAloud) speakText(item.text);
  }, [cfg.readAloud, resetPageRuntime]);

  const startDrill = useCallback((drill: { id: string; title: string; focus: string; text: string; targetWpm: number }) => {
    stopSpeaking();
    setSession({ kind: 'drill', ...drill });
    resetPageRuntime(true);
  }, [resetPageRuntime]);

  const totalStars = useMemo(
    () => Object.values(progress.results).reduce((sum, r) => sum + (r.stars || 0), 0),
    [progress.results]
  );

  const wpm = useMemo(() => {
    if (startTimeMs === null || cursor === 0) return 0;
    const elapsedMin = Math.max(1 / 60, (nowMs - startTimeMs) / 60_000);
    return Math.round(cursor / 5 / elapsedMin);
  }, [startTimeMs, cursor, nowMs]);

  const accuracy = useMemo(() => {
    if (totalAttempts === 0) return 100;
    return Math.max(0, Math.min(100, Math.round((correctAttempts / totalAttempts) * 100)));
  }, [totalAttempts, correctAttempts]);

  const recordKeyStat = useCallback((ch: string, ok: boolean, deltaMs: number) => {
    const key = ch.toLowerCase();
    if (!key || key === '\n') return;
    setProgress((prev) => {
      const old = prev.keyStats[key] || { hits: 0, misses: 0, totalMs: 0 };
      const cappedMs = Math.min(3000, Math.max(40, deltaMs));
      return {
        ...prev,
        totalCharsTyped: prev.totalCharsTyped + (ok ? 1 : 0),
        keyStats: {
          ...prev.keyStats,
          [key]: {
            hits: old.hits + (ok ? 1 : 0),
            misses: old.misses + (ok ? 0 : 1),
            totalMs: old.totalMs + (ok ? cappedMs : 0)
          }
        }
      };
    });
  }, []);

  const finishItemResult = useCallback(
    (resultKey: string, title: string, tip: string, nextActionLabel?: string, onNext?: () => void) => {
      const totAtt = Math.max(1, sessionTotalsRef.current.attempts);
      const totCor = sessionTotalsRef.current.correct;
      const finalAcc = Math.round((totCor / totAtt) * 100);
      const elapsedMin = Math.max(1 / 60, (Date.now() - sessionTotalsRef.current.startMs) / 60_000);
      const finalWpm = Math.max(1, Math.round(totCor / 5 / elapsedMin));
      const stars = computeStars(finalAcc, finalWpm, currentTargetWpm);

      sfx.fanfare();
      setProgress((prev) => {
        const old = prev.results[resultKey];
        return {
          ...prev,
          totalMinutes: Math.round((prev.totalMinutes + elapsedMin) * 10) / 10,
          results: {
            ...prev.results,
            [resultKey]: {
              stars: Math.max(old?.stars || 0, stars) as 0 | 1 | 2 | 3,
              bestWpm: Math.max(old?.bestWpm || 0, finalWpm),
              bestAccuracy: Math.max(old?.bestAccuracy || 0, finalAcc),
              completions: (old?.completions || 0) + 1,
              lastPlayedAt: new Date().toISOString()
            }
          }
        };
      });

      setCompletion({
        title,
        stars,
        wpm: finalWpm,
        accuracy: finalAcc,
        tip,
        nextActionLabel,
        onNext
      });
    },
    [currentTargetWpm]
  );

  const handleSegmentDone = useCallback(() => {
    if (!session) return;
    if (session.kind === 'story') {
      if (session.pageIdx + 1 < session.story.pages.length) {
        sfx.panelDone();
        const nextPage = session.pageIdx + 1;
        setSession({ ...session, pageIdx: nextPage });
        resetPageRuntime(false);
        if (cfg.readAloud) speakText(session.story.pages[nextPage] || '');
      } else {
        const storyIdx = STORIES.findIndex((s) => s.id === session.story.id);
        const nextStory = storyIdx >= 0 ? STORIES[storyIdx + 1] : undefined;
        finishItemResult(
          session.story.id,
          `Finished "${session.story.title}"!`,
          session.story.tip,
          nextStory ? `Next Story: ${nextStory.title} ->` : undefined,
          nextStory ? () => startStory(nextStory, 0) : undefined
        );
      }
      return;
    }

    if (session.kind === 'comic') {
      if (session.panelIdx + 1 < session.comic.panels.length) {
        sfx.panelDone();
        const nextPanel = session.panelIdx + 1;
        setSession({ ...session, panelIdx: nextPanel });
        resetPageRuntime(false);
        if (cfg.readAloud) speakText(session.comic.panels[nextPanel]?.bubbleText || '');
      } else {
        const cIdx = COMIC_STRIPS.findIndex((c) => c.id === session.comic.id);
        const nextComic = cIdx >= 0 ? COMIC_STRIPS[cIdx + 1] : undefined;
        finishItemResult(
          session.comic.id,
          `Finished "${session.comic.title}"!`,
          'Comic reading builds super look-ahead speed—try scanning the next bubble!',
          nextComic ? `Next Comic: ${nextComic.title} ->` : undefined,
          nextComic ? () => startComic(nextComic, 0) : undefined
        );
      }
      return;
    }

    if (session.kind === 'ocr') {
      finishItemResult(
        `ocr_${session.item.id}`,
        `Finished "${session.item.title}"!`,
        'Awesome reading and typing straight off your own comic scan!'
      );
      return;
    }

    finishItemResult(
      session.id,
      `Cleared "${session.title}"!`,
      'Great job training those smooth letter teams!'
    );
  }, [session, cfg.readAloud, resetPageRuntime, finishItemResult, startStory, startComic]);

  const processInputChar = useCallback(
    (inputChar: string) => {
      if (!session || completion || showSetup || showTips) return;
      if (inputChar === 'Backspace') {
        if (cursor > 0 && cfg.mistakeMode === 'keep_flowing') {
          setCursor((c) => c - 1);
          setMistakes((prev) => {
            const copy = { ...prev };
            delete copy[cursor - 1];
            return copy;
          });
        }
        return;
      }

      if (cursor >= currentText.length) return;
      const expected = currentText[cursor];
      const matches = cfg.requireShift
        ? inputChar === expected
        : inputChar.toLowerCase() === expected.toLowerCase();

      const now = Date.now();
      if (startTimeMs === null) {
        setStartTimeMs(now);
        setNowMs(now);
      }
      const deltaMs = now - lastKeyMsRef.current;
      lastKeyMsRef.current = now;

      setTotalAttempts((n) => n + 1);
      sessionTotalsRef.current.attempts += 1;
      setLastPressed({ char: inputChar, ok: matches, seq: pressSeqRef.current++ });

      if (matches) {
        if (expected === ' ') sfx.wordPop();
        else sfx.click();
        setCorrectAttempts((n) => n + 1);
        sessionTotalsRef.current.correct += 1;
        setCombo((c) => c + 1);
        setConsecMisses(0);
        setWrongFlash(false);
        recordKeyStat(expected, true, deltaMs);

        const nextCursor = cursor + 1;
        setCursor(nextCursor);
        if (nextCursor >= currentText.length) {
          handleSegmentDone();
        }
      } else {
        sfx.wrong();
        setCombo(0);
        setConsecMisses((m) => m + 1);
        setWrongFlash(true);
        recordKeyStat(expected, false, deltaMs);
        if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = window.setTimeout(() => setWrongFlash(false), 320);

        if (cfg.mistakeMode === 'keep_flowing') {
          setMistakes((prev) => ({ ...prev, [cursor]: inputChar }));
          const nextCursor = cursor + 1;
          setCursor(nextCursor);
          if (nextCursor >= currentText.length) {
            handleSegmentDone();
          }
        }
      }
    },
    [
      session,
      completion,
      showSetup,
      showTips,
      cursor,
      currentText,
      cfg.mistakeMode,
      cfg.requireShift,
      startTimeMs,
      recordKeyStat,
      handleSegmentDone
    ]
  );

  // Global physical keyboard capture during active session
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (typeof e.getModifierState === 'function') {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
      if (!session || completion || showSetup || showTips) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Shift' || e.key === 'CapsLock' || e.key === 'Tab') return;

      if (e.key === ' ' || e.key === 'Backspace') {
        e.preventDefault();
      }
      if (e.key === 'Backspace') {
        processInputChar('Backspace');
      } else if (e.key.length === 1) {
        processInputChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, completion, showSetup, showTips, processInputChar]);

  const activeTip = useMemo(() => {
    if (capsLockOn) return 'Caps Lock is ON—tap Caps Lock so your letters stay green!';
    if (consecMisses >= 2) return 'Take a calm breath, slow down slightly, and feel the bumps on F & J.';
    const target = currentText[cursor] || '';
    if (cfg.requireShift && /^[A-Z!?":]$/.test(target)) {
      return 'Opposite-Hand Shift Tip: Hold Shift with the pinky on the OTHER hand!';
    }
    if (session?.kind === 'story') return session.story.tip;
    if (session?.kind === 'comic') return 'Watch the speech bubble turn green letter-by-letter as you read ahead!';
    return TYPING_TIPS[cursor % TYPING_TIPS.length].shortCoach;
  }, [capsLockOn, consecMisses, currentText, cursor, cfg.requireShift, session]);

  const handleSaveConfig = (nextConfig: TypingConfig) => {
    setProgress((prev) => ({ ...prev, config: nextConfig }));
    setShowSetup(false);
    sfx.panelDone();
  };

  const handleSaveOcr = async (item: OcrComicItem) => {
    await saveOcrComic(item);
    const updated = await listOcrComics();
    setSavedOcr(updated);
    startOcrComic(item);
  };

  const handleDeleteOcr = async (id: string) => {
    await deleteOcrComic(id);
    const updated = await listOcrComics();
    setSavedOcr(updated);
  };

  const handleLaunchWeakDrill = (drill: { title: string; focusKeys: string[]; text: string }) => {
    setTab('drills');
    startDrill({
      id: 'drill_weak_smart',
      title: drill.title,
      focus: drill.focusKeys.map((k) => k.toUpperCase()).join(' • '),
      text: drill.text,
      targetWpm: Math.max(12, cfg.targetWpm - 2)
    });
  };

  const targetChar = currentText[cursor] || '';

  return (
    <div className="safe-top safe-bottom flex min-h-[100dvh] flex-col">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b-2 border-slate-800 bg-[#fffdf7]/95 px-3 py-2 backdrop-blur-sm sm:px-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <a
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-800 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-800 hover:bg-amber-100"
              title="Back to Manifest"
            >
              <ArrowLeft size={14} /> <span className="hidden sm:inline">Manifest</span>
            </a>
            <MascotAvatar mascot={cfg.mascot} mood="happy" size={40} hasCrown={totalStars >= 12} />
            <div>
              <h1 className="text-base font-black leading-tight text-slate-900 sm:text-lg">
                Typing Quest Studio
              </h1>
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
                <span>{cfg.childName || 'Friend'}</span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-200 px-2 py-0 text-amber-950">
                  <Star size={11} className="fill-amber-500 text-amber-700" /> {totalStars} Stars
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowTips(true)}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-800 bg-indigo-100 px-2.5 py-1.5 text-xs font-extrabold text-indigo-950 hover:bg-indigo-200"
            >
              <Lightbulb size={14} /> Tips &amp; Keys
            </button>
            <button
              type="button"
              onClick={() => setShowSetup(true)}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-800 bg-amber-200 px-2.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Keyboard size={14} /> Key Setup
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="mx-auto mt-2 flex max-w-6xl flex-wrap gap-1.5">
          {([
            { id: 'stories' as TabId, label: `Stories (${STORIES.length})`, icon: BookOpen, activeBg: 'bg-emerald-400' },
            { id: 'comics' as TabId, label: `Comics (${COMIC_STRIPS.length})`, icon: MessageSquareHeart, activeBg: 'bg-sky-400' },
            { id: 'ocr' as TabId, label: 'Comic OCR', icon: ScanText, activeBg: 'bg-violet-300' },
            { id: 'drills' as TabId, label: 'Speed Drills', icon: Zap, activeBg: 'bg-amber-300' }
          ]).map((t) => {
            const Icon = t.icon;
            const active = !session && tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setSession(null);
                  setCompletion(null);
                  setTab(t.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-slate-800 px-3 py-1 text-xs font-black transition ${
                  active ? `${t.activeBg} text-slate-950 shadow-sm` : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
          {session && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setSession(null);
                setCompletion(null);
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-full border-2 border-slate-800 bg-rose-100 px-3 py-1 text-xs font-black text-rose-900 hover:bg-rose-200"
            >
              ← Back to Library
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 sm:px-5 sm:py-4">
        {/* 10-minute gentle stretch coach */}
        {showStretchReminder && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-emerald-700 bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-950">
            <span>
              <Sparkles size={14} className="mr-1 inline" />
              10-minute Finger Break! Open your hands wide, wiggle your fingers like raindrops, and roll your shoulders.
            </span>
            <button
              type="button"
              onClick={() => setShowStretchReminder(false)}
              className="rounded-lg border border-emerald-800 bg-white px-2.5 py-0.5 text-[11px] font-black"
            >
              All Stretched!
            </button>
          </div>
        )}

        {/* Active Typing Session */}
        {session ? (
          <div className="space-y-3">
            {session.kind === 'story' && (
              <div className="comic-card-soft flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{session.story.emoji}</span>
                  <div>
                    <h2 className="text-base font-black text-slate-900 sm:text-lg">{session.story.title}</h2>
                    <div className="text-[11px] font-semibold text-slate-600">
                      {session.story.source} • Page {session.pageIdx + 1} of {session.story.pages.length}
                    </div>
                  </div>
                </div>
                <span className="rounded-full border-2 border-slate-800 bg-emerald-100 px-3 py-0.5 text-[11px] font-black text-emerald-900">
                  Focus: {session.story.focusKeys}
                </span>
              </div>
            )}

            {session.kind === 'comic' && (
              <ComicStage
                comic={session.comic}
                activePanelIdx={session.panelIdx}
                cursor={cursor}
                mistakes={mistakes}
                wrongFlash={wrongFlash}
                requireShift={cfg.requireShift}
              />
            )}

            {session.kind === 'ocr' && (
              <OcrComicPlayer comic={session.item} cursor={cursor} />
            )}

            {session.kind === 'drill' && (
              <div className="comic-card-soft flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-2.5">
                <div>
                  <h2 className="text-base font-black text-slate-900">{session.title}</h2>
                  <div className="text-xs font-semibold text-slate-600">Focus: {session.focus}</div>
                </div>
                <span className="rounded-full border-2 border-slate-800 bg-amber-300 px-3 py-0.5 text-[11px] font-black text-slate-900">
                  Goal: {session.targetWpm} WPM
                </span>
              </div>
            )}

            <TypingCanvas
              text={currentText}
              cursor={cursor}
              mistakes={mistakes}
              wrongFlash={wrongFlash}
              capsLockOn={capsLockOn}
              wpm={wpm}
              accuracy={accuracy}
              combo={combo}
              targetWpm={currentTargetWpm}
              mascot={cfg.mascot}
              activeTip={activeTip}
              requireShift={cfg.requireShift}
              onRestart={() => resetPageRuntime(false)}
            />

            {/* Virtual Keyboard & Dual Hands (activates after configuration wizard!) */}
            {cfg.configured && (
              <VirtualKeyboard
                layoutId={cfg.layout}
                targetChar={targetChar}
                showFingerColors={cfg.showFingerColors}
                showHandsGuide={cfg.showHandsGuide}
                showNextKeyGlow={cfg.showNextKeyGlow}
                requireShift={cfg.requireShift}
                lastPressed={lastPressed}
                interactive={cfg.inputMode !== 'physical'}
                onVirtualKey={processInputChar}
              />
            )}
          </div>
        ) : (
          /* Library Views */
          <>
            {tab === 'stories' && (
              <div className="space-y-3">
                <div className="comic-card-soft flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50 px-4 py-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      16 Public-Domain Short Stories (Ages 7–8)
                    </h2>
                    <p className="text-xs font-semibold text-slate-700">
                      Step gently from Home Row bumps to Aesop's Fables, Peter Rabbit, Thornton Burgess &amp; Speed Mastery!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunchWeakDrill(buildWeakKeyDrill(progress.keyStats))}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-amber-300 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-200"
                  >
                    <Flame size={14} /> Smart Tricky-Key Drill
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {STORIES.map((story) => {
                    const res = progress.results[story.id];
                    return (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => startStory(story, 0)}
                        className="comic-card flex flex-col justify-between rounded-2xl bg-white p-4 text-left transition hover:-translate-y-0.5 hover:bg-amber-50/40"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-slate-800 text-2xl"
                              style={{ backgroundColor: story.coverColor }}
                            >
                              {story.emoji}
                            </span>
                            <span className="rounded-full border border-slate-800 bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-800">
                              Stage {story.stage}
                            </span>
                          </div>
                          <h3 className="mt-2.5 text-base font-black text-slate-900">{story.title}</h3>
                          <div className="text-[11px] font-semibold text-slate-500">{story.source}</div>
                          <div className="mt-1.5 inline-block rounded-lg bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800">
                            Keys: {story.focusKeys} • Goal {story.targetWpm} WPM
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-black">
                          <span className="text-amber-500">
                            {'★'.repeat(res?.stars || 0)}{'☆'.repeat(3 - (res?.stars || 0))}
                          </span>
                          <span className="text-indigo-700">
                            {res ? `Best ${res.bestWpm} WPM • Play ->` : 'Start Story ->'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'comics' && (
              <div className="space-y-3">
                <div className="comic-card-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sky-50 px-4 py-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      {COMIC_STRIPS.length} Illustrated Comic Issues (Ages 7–8)
                    </h2>
                    <p className="text-xs font-semibold text-slate-700">
                      Epic superhero arcs, cosmic rescues, and classic tales—watch speech bubbles turn green as you type!
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      { id: 'all' as const, label: `All (${COMIC_STRIPS.length})` },
                      { id: 'superhero' as const, label: '⚡ Superhero Squad' },
                      { id: 'cosmic' as const, label: '🚀 Cosmic & Tech' },
                      { id: 'classic' as const, label: '📖 Classic Tales' }
                    ]).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setComicFilter(f.id)}
                        className={`rounded-full border-2 border-slate-800 px-3 py-1 text-[11px] font-black transition ${
                          comicFilter === f.id
                            ? 'bg-amber-300 text-slate-950 shadow-sm'
                            : 'bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {COMIC_STRIPS.filter((c) => comicFilter === 'all' || c.category === comicFilter).map((c) => {
                    const res = progress.results[c.id];
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => startComic(c, 0)}
                        className="comic-card flex flex-col justify-between overflow-hidden rounded-2xl bg-white text-left transition hover:-translate-y-0.5"
                      >
                        <div
                          className="border-b-2 border-slate-800 px-4 py-3"
                          style={{ backgroundColor: c.accentColor }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded border-2 border-slate-900 bg-yellow-300 px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wide text-slate-950 shadow-[1px_1px_0_#0f172a]">
                              Issue #{c.issueNumber} • {c.panels.length} Panels
                            </span>
                            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-black text-slate-900">
                              Stage {c.stage}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-2xl">{c.heroEmoji}</span>
                            <div>
                              <div className="text-[10px] font-black uppercase tracking-wider text-slate-900/75">
                                {c.series}
                              </div>
                              <h3 className="text-base font-black leading-tight text-slate-950">{c.title}</h3>
                            </div>
                          </div>
                          <div className="mt-1 text-xs font-bold text-slate-900/85">{c.subtitle}</div>
                        </div>
                        <div className="space-y-2 p-3.5">
                          <div className="text-[11px] font-semibold text-slate-600">{c.source}</div>
                          <div className="flex items-center justify-between text-xs font-black">
                            <span className="text-amber-500">
                              {'★'.repeat(res?.stars || 0)}{'☆'.repeat(3 - (res?.stars || 0))}
                            </span>
                            <span className="text-sky-700">
                              {res ? `Best ${res.bestWpm} WPM • Read →` : 'Type Issue →'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'ocr' && (
              <ComicOcrStudio
                savedComics={savedOcr}
                results={progress.results}
                autoSentenceCaseDefault={cfg.autoSentenceCaseOcr}
                onSaveAndPlay={handleSaveOcr}
                onPlayExisting={startOcrComic}
                onDelete={handleDeleteOcr}
              />
            )}

            {tab === 'drills' && (
              <div className="space-y-3">
                <div className="comic-card-soft flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900">Speed &amp; Letter-Team Drills</h2>
                    <p className="text-xs font-semibold text-slate-700">
                      Build muscle memory on the most common English letter pairs and your personal tricky keys!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunchWeakDrill(buildWeakKeyDrill(progress.keyStats))}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-rose-400 px-4 py-2 text-xs font-black text-white shadow hover:bg-rose-500"
                  >
                    <Flame size={15} /> Launch My Smart Weak-Key Drill
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {BIGRAM_DRILLS.map((d: BigramDrill) => {
                    const res = progress.results[d.id];
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => startDrill(d)}
                        className="comic-card flex flex-col justify-between rounded-2xl bg-white p-4 text-left transition hover:-translate-y-0.5 hover:bg-amber-50/40"
                      >
                        <div>
                          <div className="inline-block rounded-full border border-slate-800 bg-amber-200 px-2.5 py-0.5 text-[10px] font-black text-slate-900">
                            {d.focus}
                          </div>
                          <h3 className="mt-2 text-base font-black text-slate-900">{d.title}</h3>
                          <p className="mt-1 text-xs font-semibold text-slate-600">{d.description}</p>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-black">
                          <span className="text-amber-500">
                            {'★'.repeat(res?.stars || 0)}{'☆'.repeat(3 - (res?.stars || 0))}
                          </span>
                          <span className="text-indigo-700">Goal {d.targetWpm} WPM →</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Completion Celebration Modal + Confetti */}
      {completion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {Array.from({ length: 24 }).map((_, i) => (
              <span
                key={i}
                className="animate-confetti absolute top-0 h-3 w-2 rounded-sm"
                style={{
                  left: `${(i * 4.3) % 100}%`,
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 6) * 0.14}s`
                }}
              />
            ))}
          </div>

          <div className="comic-card relative w-full max-w-md rounded-3xl bg-[#fffdf7] p-6 text-center space-y-3">
            <div className="flex justify-center animate-float">
              <MascotAvatar mascot={cfg.mascot} mood="cheer" size={82} hasCrown />
            </div>
            <h2 className="text-2xl font-black text-slate-900">{completion.title}</h2>
            <div className="text-3xl tracking-widest text-amber-400">
              {'★'.repeat(completion.stars)}{'☆'.repeat(3 - completion.stars)}
            </div>
            <div className="flex justify-center gap-3 text-sm font-black">
              <span className="rounded-xl border-2 border-emerald-600 bg-emerald-50 px-3 py-1 text-emerald-800">
                {completion.accuracy}% Accuracy
              </span>
              <span className="rounded-xl border-2 border-sky-600 bg-sky-50 px-3 py-1 text-sky-800">
                {completion.wpm} WPM
              </span>
            </div>
            <div className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-900">
              Tip: {completion.tip}
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => resetPageRuntime(true)}
                className="rounded-xl border-2 border-slate-800 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
              >
                Play Again
              </button>
              {completion.onNext && completion.nextActionLabel ? (
                <button
                  type="button"
                  onClick={completion.onNext}
                  className="rounded-xl border-2 border-slate-900 bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
                >
                  {completion.nextActionLabel}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCompletion(null);
                    setSession(null);
                  }}
                  className="rounded-xl border-2 border-slate-900 bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
                >
                  Back to Library
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Setup Wizard (first run + anytime via Key Setup) */}
      {showSetup && (
        <KeyboardConfigModal
          initialConfig={cfg}
          canClose={cfg.configured}
          onSave={handleSaveConfig}
          onClose={() => setShowSetup(false)}
        />
      )}

      {/* 10 Pro Tips & Key Mastery Heatmap Modal */}
      {showTips && (
        <TipsAndStatsModal
          layoutId={cfg.layout}
          keyStats={progress.keyStats}
          totalCharsTyped={progress.totalCharsTyped}
          onLaunchWeakDrill={handleLaunchWeakDrill}
          onClose={() => setShowTips(false)}
        />
      )}
    </div>
  );
};

export default App;
