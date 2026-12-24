import React from 'react';
import { OcrComicItem } from '../types/typing';

interface OcrComicPlayerProps {
  comic: OcrComicItem;
  cursor: number;
}

export const OcrComicPlayer: React.FC<OcrComicPlayerProps> = ({ comic, cursor }) => {
  return (
    <div className="comic-card rounded-2xl bg-white p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="text-base font-black text-slate-900 sm:text-lg">{comic.title}</h2>
          <p className="text-[11px] font-semibold text-slate-600">
            Watch the words on your comic glow gold and turn green as you type!
          </p>
        </div>
        <span className="rounded-full border-2 border-slate-800 bg-violet-100 px-2.5 py-0.5 text-[10.5px] font-black text-violet-900">
          {comic.words.length > 0 ? `${comic.words.length} OCR word highlights` : 'Custom scanned text'}
        </span>
      </div>

      {comic.imageDataUrl && (
        <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-xl border-2 border-slate-800 bg-slate-100">
          <img
            src={comic.imageDataUrl}
            alt={comic.title}
            className="block max-h-[280px] w-auto max-w-full"
          />
          {comic.words.map((w, idx) => {
            const isDone = cursor >= w.endIdx;
            const isCurrent = cursor >= w.startIdx && cursor < w.endIdx;
            if (!isDone && !isCurrent) return null;
            return (
              <div
                key={`${idx}_${w.startIdx}`}
                className={`pointer-events-none absolute rounded-sm transition-all ${
                  isDone
                    ? 'border border-emerald-600 bg-emerald-400/35'
                    : 'border-2 border-amber-500 bg-amber-300/45 ring-2 ring-amber-400/70'
                }`}
                style={{
                  left: `${w.x * 100}%`,
                  top: `${w.y * 100}%`,
                  width: `${w.w * 100}%`,
                  height: `${w.h * 100}%`
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
