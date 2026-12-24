import React, { useState } from 'react';
import { Award, Flame, Lightbulb, X } from 'lucide-react';
import { KeyStat, KeyboardLayoutId } from '../types/typing';
import { KEYBOARD_LAYOUTS } from '../data/keyboardLayouts';
import { TYPING_TIPS, buildWeakKeyDrill } from '../data/typingTips';

interface TipsAndStatsModalProps {
  layoutId: KeyboardLayoutId;
  keyStats: Record<string, KeyStat>;
  totalCharsTyped: number;
  onLaunchWeakDrill: (drill: { title: string; focusKeys: string[]; text: string }) => void;
  onClose: () => void;
}

export const TipsAndStatsModal: React.FC<TipsAndStatsModalProps> = ({
  layoutId,
  keyStats,
  totalCharsTyped,
  onLaunchWeakDrill,
  onClose
}) => {
  const [tab, setTab] = useState<'tips' | 'heatmap'>('tips');
  const layout = KEYBOARD_LAYOUTS[layoutId] || KEYBOARD_LAYOUTS.qwerty_us;
  const weakPreview = buildWeakKeyDrill(keyStats);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs">
      <div className="comic-card flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-[#fffdf7]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 bg-amber-100 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-black text-slate-900">Typing Tips &amp; Key Mastery</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab('tips')}
                className={`inline-flex items-center gap-1 rounded-full border-2 border-slate-800 px-3 py-1 text-xs font-extrabold ${
                  tab === 'tips' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-800'
                }`}
              >
                <Lightbulb size={13} /> 10 Pro Tips
              </button>
              <button
                type="button"
                onClick={() => setTab('heatmap')}
                className={`inline-flex items-center gap-1 rounded-full border-2 border-slate-800 px-3 py-1 text-xs font-extrabold ${
                  tab === 'heatmap' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-800'
                }`}
              >
                <Award size={13} /> My Key Heatmap
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-slate-800 bg-white p-1.5 text-slate-800 hover:bg-rose-100"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'tips' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TYPING_TIPS.map((t, idx) => (
                <div key={t.id} className="comic-card-soft rounded-2xl bg-white p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-slate-800 bg-amber-200 px-2 py-0.5 text-[10px] font-black uppercase text-slate-900">
                      Tip #{idx + 1} • {t.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-slate-900">{t.title}</h3>
                  <p className="text-xs font-bold text-indigo-700">{t.shortCoach}</p>
                  <p className="text-xs leading-relaxed text-slate-600">{t.details}</p>
                  <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900">
                    Try it: {t.drillHint}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-800 bg-sky-50 p-3.5">
                <div>
                  <div className="text-sm font-black text-slate-900">
                    Total Letters Typed: {totalCharsTyped.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    Green = 95%+ accuracy • Yellow = 85–94% • Coral = tricky key to practice!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLaunchWeakDrill(weakPreview);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-800 bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
                >
                  <Flame size={15} /> Practice My Tricky Keys ({weakPreview.focusKeys.map((k) => k.toUpperCase()).join(', ')})
                </button>
              </div>

              <div className="comic-card-soft space-y-1.5 rounded-2xl bg-slate-100 p-3">
                {layout.rows.slice(0, 4).map((row, ri) => (
                  <div key={ri} className="flex justify-center gap-1">
                    {row
                      .filter((k) => !k.isSpecial && !k.isShift)
                      .map((k) => {
                        const st = keyStats[k.label.toLowerCase()];
                        const total = st ? st.hits + st.misses : 0;
                        const acc = total > 0 ? Math.round((st.hits / total) * 100) : null;
                        let bg = '#e2e8f0';
                        let fg = '#475569';
                        if (acc !== null) {
                          if (acc >= 95) {
                            bg = '#4ade80';
                            fg = '#052e16';
                          } else if (acc >= 85) {
                            bg = '#fde047';
                            fg = '#422006';
                          } else {
                            bg = '#fb7185';
                            fg = '#fff1f2';
                          }
                        }
                        return (
                          <div
                            key={k.code}
                            style={{ backgroundColor: bg, color: fg }}
                            className="flex h-12 w-10 flex-col items-center justify-center rounded-lg border-2 border-slate-800 text-xs font-black sm:w-12"
                            title={acc !== null ? `${k.label.toUpperCase()}: ${acc}% (${total} taps)` : 'Not practiced yet'}
                          >
                            <span>{k.label.toUpperCase()}</span>
                            <span className="text-[9px] font-bold opacity-85">
                              {acc !== null ? `${acc}%` : '-'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
