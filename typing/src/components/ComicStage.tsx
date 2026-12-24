import React from 'react';
import { ComicStripDef } from '../types/typing';
import { ComicSceneArt } from './ComicSceneArt';

interface ComicStageProps {
  comic: ComicStripDef;
  activePanelIdx: number;
  cursor: number;
  mistakes: Record<number, string>;
  wrongFlash: boolean;
  requireShift: boolean;
}

export const ComicStage: React.FC<ComicStageProps> = ({
  comic,
  activePanelIdx,
  cursor,
  mistakes,
  wrongFlash,
  requireShift
}) => {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-2 border-slate-900 bg-yellow-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-950 shadow-[2px_2px_0_#0f172a]">
              {comic.series} • Issue #{comic.issueNumber}
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {comic.panels.length} Panels • Panel {activePanelIdx + 1} of {comic.panels.length}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-black text-slate-900 sm:text-xl">
            {comic.heroEmoji} {comic.title}
          </h2>
          <p className="text-xs font-semibold text-slate-600">{comic.source}</p>
        </div>
        <span
          className="rounded-full border-2 border-slate-800 px-3 py-0.5 text-xs font-black text-slate-900"
          style={{ backgroundColor: comic.accentColor }}
        >
          {comic.subtitle}
        </span>
      </div>

      <div className={`grid grid-cols-1 gap-3 ${comic.panels.length >= 6 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {comic.panels.map((panel, pIdx) => {
          const isDone = pIdx < activePanelIdx;
          const isActive = pIdx === activePanelIdx;
          const isFuture = pIdx > activePanelIdx;
          const chars = panel.bubbleText.split('');

          return (
            <div
              key={panel.id}
              className={`comic-card relative flex flex-col overflow-hidden rounded-2xl bg-white transition-all ${
                isActive
                  ? 'ring-4 ring-amber-400 scale-[1.01]'
                  : isDone
                    ? 'border-emerald-600'
                    : 'opacity-70 grayscale-[30%]'
              }`}
            >
              {/* Speech bubble header area with live color-changing letters */}
              <div className="relative z-10 px-2.5 pt-2.5">
                {panel.caption && (
                  <div className="mb-1 inline-block rounded border-2 border-slate-900 bg-yellow-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-950 shadow-[2px_2px_0_#0f172a]">
                    {panel.caption}
                  </div>
                )}
                <div className="speech-bubble rounded-2xl bg-[#fffdf7] px-3 py-2 text-xs font-extrabold leading-snug sm:text-[13.5px]">
                  <span className="mr-1.5 text-[10px] font-black uppercase tracking-wide text-indigo-700">
                    {panel.speaker}:
                  </span>
                  {chars.map((rawCh, cIdx) => {
                    const ch = requireShift ? rawCh : rawCh.toLowerCase();
                    if (isDone) {
                      return <span key={cIdx} className="text-emerald-600">{ch}</span>;
                    }
                    if (isFuture) {
                      return <span key={cIdx} className="text-slate-500">{ch}</span>;
                    }
                    // Active panel live letter coloring inside bubble!
                    if (cIdx < cursor) {
                      const bad = Object.prototype.hasOwnProperty.call(mistakes, cIdx);
                      return (
                        <span key={cIdx} className={bad ? 'text-rose-600 underline' : 'text-emerald-600'}>
                          {ch}
                        </span>
                      );
                    }
                    if (cIdx === cursor) {
                      return (
                        <span
                          key={cIdx}
                          className={`rounded px-0.5 font-black ${
                            wrongFlash ? 'bg-rose-500 text-white' : 'bg-amber-300 text-slate-950'
                          }`}
                        >
                          {rawCh === ' ' ? '␣' : ch}
                        </span>
                      );
                    }
                    return <span key={cIdx} className="text-slate-600">{ch}</span>;
                  })}
                </div>
              </div>

              {/* Scene artwork */}
              <div className="relative mt-2 h-24 w-full sm:h-28">
                <ComicSceneArt sceneKey={panel.sceneKey} bgFrom={panel.bgFrom} bgTo={panel.bgTo} />
                {panel.sfxText && (
                  <span className="absolute bottom-1.5 right-2 rotate-[-6deg] rounded border-2 border-slate-900 bg-yellow-300 px-1.5 py-0.5 text-[10px] font-black italic text-slate-900 shadow">
                    {panel.sfxText}
                  </span>
                )}
                {isDone && (
                  <span className="absolute bottom-1.5 left-2 rounded-full border-2 border-slate-900 bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                    ★ Done!
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
