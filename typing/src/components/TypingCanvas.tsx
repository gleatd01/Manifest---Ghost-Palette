import React, { useEffect, useRef } from 'react';
import { Volume2, RotateCcw, AlertTriangle, Sparkles } from 'lucide-react';
import { MascotId } from '../types/typing';
import { MascotAvatar } from './MascotAvatar';
import { speakText } from '../utils/sfx';

interface TypingCanvasProps {
  text: string;
  cursor: number;
  mistakes: Record<number, string>;
  wrongFlash: boolean;
  capsLockOn: boolean;
  wpm: number;
  accuracy: number;
  combo: number;
  targetWpm: number;
  mascot: MascotId;
  activeTip: string;
  requireShift: boolean;
  onRestart: () => void;
}

export const TypingCanvas: React.FC<TypingCanvasProps> = ({
  text,
  cursor,
  mistakes,
  wrongFlash,
  capsLockOn,
  wpm,
  accuracy,
  combo,
  targetWpm,
  mascot,
  activeTip,
  requireShift,
  onRestart
}) => {
  const activeRef = useRef<HTMLSpanElement | null>(null);
  const progressPct = text.length > 0 ? Math.min(100, Math.round((cursor / text.length) * 100)) : 0;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [cursor]);

  const chars = text.split('');
  const mood: 'idle' | 'happy' | 'oops' =
    wrongFlash ? 'oops' : combo >= 8 ? 'happy' : 'idle';

  return (
    <div className="space-y-2.5">
      {/* Live Stats Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-slate-800 bg-white/95 px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs font-black sm:text-sm">
          <span className="rounded-lg border border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
            Accuracy: {accuracy}%
          </span>
          <span className="rounded-lg border border-sky-500 bg-sky-50 px-2.5 py-0.5 text-sky-800">
            Speed: {wpm} WPM <span className="font-semibold opacity-70">(Goal {targetWpm})</span>
          </span>
          {combo >= 3 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500 bg-amber-100 px-2 py-0.5 text-amber-900">
              <Sparkles size={13} /> {combo} Streak!
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => speakText(text)}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-800 bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-slate-800 hover:bg-sky-200"
            title="Read this page aloud"
          >
            <Volume2 size={14} /> Read Aloud
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-800 bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-slate-800 hover:bg-amber-200"
            title="Restart this page"
          >
            <RotateCcw size={14} /> Restart
          </button>
        </div>
      </div>

      {/* Caps Lock Warning */}
      {capsLockOn && (
        <div className="flex items-center justify-center gap-2 rounded-xl border-2 border-rose-600 bg-rose-100 px-3 py-1.5 text-xs font-black text-rose-800">
          <AlertTriangle size={15} /> Caps Lock is ON! Tap Caps Lock to turn it off so lowercase letters turn green.
        </div>
      )}

      {/* Racing Mascot Progress Bar */}
      <div className="relative flex items-center gap-2 px-1">
        <div className="relative h-4 flex-1 overflow-visible rounded-full border-2 border-slate-800 bg-amber-50">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
          <div
            className="absolute -top-3.5 transition-all duration-150"
            style={{ left: `calc(${progressPct}% - 18px)` }}
          >
            <MascotAvatar mascot={mascot} mood={mood} size={36} />
          </div>
        </div>
        <span className="w-10 text-right text-xs font-black text-slate-700">{progressPct}%</span>
      </div>

      {/* Color-Changing Text Window */}
      <div className="comic-card relative max-h-40 overflow-y-auto rounded-2xl bg-[#fffdf7] px-4 py-4 sm:px-6 sm:py-5">
        <p className="font-typing text-xl font-bold leading-relaxed tracking-wide sm:text-2xl md:text-[26px]">
          {chars.map((rawCh, idx) => {
            const dispCh = requireShift ? rawCh : rawCh.toLowerCase();
            const isSpace = rawCh === ' ';
            const isTyped = idx < cursor;
            const isActive = idx === cursor;
            const hadMistake = Object.prototype.hasOwnProperty.call(mistakes, idx);

            if (isTyped) {
              return (
                <span
                  key={idx}
                  className={
                    hadMistake
                      ? 'rounded bg-rose-100 px-[1px] text-rose-600 underline decoration-rose-500 decoration-2'
                      : 'rounded bg-emerald-50/90 px-[1px] text-emerald-600 transition-colors'
                  }
                >
                  {isSpace ? '\u00A0' : dispCh}
                </span>
              );
            }

            if (isActive) {
              return (
                <span
                  key={idx}
                  ref={activeRef}
                  className={`inline-block rounded-md px-1 font-black transition-all ${
                    wrongFlash
                      ? 'animate-wobble bg-rose-500 text-white ring-2 ring-rose-700'
                      : 'bg-amber-300 text-slate-950 ring-2 ring-amber-600'
                  }`}
                >
                  {isSpace ? '␣' : dispCh}
                </span>
              );
            }

            return (
              <span key={idx} className="text-slate-600">
                {isSpace ? ' ' : dispCh}
              </span>
            );
          })}
        </p>
      </div>

      {/* Friendly Live Coach Tip */}
      <div className="flex items-center gap-2 rounded-xl border-2 border-indigo-300 bg-indigo-50/90 px-3 py-1.5 text-xs font-bold text-indigo-900">
        <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">
          Tip
        </span>
        <span>{activeTip}</span>
      </div>
    </div>
  );
};
