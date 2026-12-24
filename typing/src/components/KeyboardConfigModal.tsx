import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Keyboard, Settings, Sparkles, X } from 'lucide-react';
import { InputMode, KeyboardLayoutId, MascotId, MistakeMode, TypingConfig } from '../types/typing';
import { KEYBOARD_LAYOUTS, LAYOUT_LIST } from '../data/keyboardLayouts';
import { MASCOT_LABELS, MascotAvatar } from './MascotAvatar';

interface KeyboardConfigModalProps {
  initialConfig: TypingConfig;
  canClose: boolean;
  onSave: (config: TypingConfig) => void;
  onClose: () => void;
}

const PRESETS = [
  { id: 'sprout', label: 'Sprout (Age 6–7)', wpm: 10, requireShift: false, desc: 'Lowercase friendly, gentle pace!' },
  { id: 'explorer', label: 'Explorer (Age 7–8)', wpm: 14, requireShift: true, desc: 'Recommended! Capitals + Shift coach.' },
  { id: 'rocket', label: 'Rocket (Age 8+)', wpm: 20, requireShift: true, desc: 'Faster star goals & full punctuation.' }
] as const;

export const KeyboardConfigModal: React.FC<KeyboardConfigModalProps> = ({
  initialConfig,
  canClose,
  onSave,
  onClose
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cfg, setCfg] = useState<TypingConfig>({ ...initialConfig });
  const [calib, setCalib] = useState({ left: false, right: false, space: false });
  const [capsWarning, setCapsWarning] = useState(false);

  const layout = KEYBOARD_LAYOUTS[cfg.layout] || KEYBOARD_LAYOUTS.qwerty_us;
  const leftKey = layout.homeLeftChar;
  const rightKey = layout.homeRightChar;

  useEffect(() => {
    if (step !== 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (typeof e.getModifierState === 'function') {
        setCapsWarning(e.getModifierState('CapsLock'));
      }
      const ch = e.key.toLowerCase();
      if (ch === leftKey) {
        setCalib((prev) => ({ ...prev, left: true }));
      } else if (ch === rightKey) {
        setCalib((prev) => ({ ...prev, right: true }));
      } else if (e.key === ' ') {
        e.preventDefault();
        setCalib((prev) => ({ ...prev, space: true }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, leftKey, rightKey]);

  const applyPreset = (wpm: number, requireShift: boolean) => {
    setCfg((prev) => ({ ...prev, targetWpm: wpm, requireShift }));
  };

  const handleFinish = () => {
    onSave({ ...cfg, configured: true });
  };

  const calibDone = calib.left && calib.right && calib.space;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs">
      <div className="comic-card safe-bottom flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#fffdf7]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-gradient-to-r from-amber-200 via-sky-100 to-violet-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-800 bg-white">
              <Keyboard size={22} className="text-indigo-700" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 sm:text-lg">
                Keyboard Setup Wizard
              </h2>
              <p className="text-[11px] font-bold text-slate-700">
                Step {step} of 3 • Configure keys before launching your virtual keyboard
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border-2 border-slate-800 bg-white p-1.5 hover:bg-rose-100"
              aria-label="Close setup"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs font-extrabold">
          {[
            { n: 1 as const, label: '1. Player & Layout' },
            { n: 2 as const, label: '2. Home-Row Bumps' },
            { n: 3 as const, label: '3. Coaching Tips' }
          ].map((item) => (
            <button
              key={item.n}
              type="button"
              onClick={() => setStep(item.n)}
              className={`rounded-full px-3 py-1 transition ${
                step === item.n
                  ? 'border-2 border-slate-800 bg-amber-300 text-slate-950'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Your Typist Name
                </label>
                <input
                  value={cfg.childName}
                  onChange={(e) => setCfg((prev) => ({ ...prev, childName: e.target.value }))}
                  maxLength={20}
                  placeholder="Type your name..."
                  className="w-full rounded-xl border-2 border-slate-800 bg-white px-3.5 py-2 text-sm font-extrabold text-slate-900 outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Pick Your Reading Buddy
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(['owlet', 'fox', 'turtle', 'bunny'] as MascotId[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCfg((prev) => ({ ...prev, mascot: m }))}
                      className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition ${
                        cfg.mascot === m
                          ? 'border-slate-900 bg-amber-200 shadow'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                      }`}
                    >
                      <MascotAvatar mascot={m} mood={cfg.mascot === m ? 'happy' : 'idle'} size={48} />
                      <div className="mt-1 text-[11px] font-black text-slate-900">{MASCOT_LABELS[m].name}</div>
                      <div className="text-[9.5px] font-semibold text-slate-600">{MASCOT_LABELS[m].tagline}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-600">
                    Keyboard Layout
                  </div>
                  <div className="space-y-1.5">
                    {LAYOUT_LIST.map((lay) => (
                      <button
                        key={lay.id}
                        type="button"
                        onClick={() => {
                          setCfg((prev) => ({ ...prev, layout: lay.id as KeyboardLayoutId }));
                          setCalib({ left: false, right: false, space: false });
                        }}
                        className={`w-full rounded-xl border-2 px-3 py-2 text-left transition ${
                          cfg.layout === lay.id
                            ? 'border-slate-900 bg-sky-100'
                            : 'border-slate-200 bg-white hover:border-slate-400'
                        }`}
                      >
                        <div className="text-xs font-black text-slate-900">{lay.name}</div>
                        <div className="text-[10.5px] text-slate-600">{lay.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-black uppercase tracking-wider text-slate-600">
                      How Will You Type?
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'both' as InputMode, label: 'Both' },
                        { id: 'physical' as InputMode, label: 'Keyboard' },
                        { id: 'touch' as InputMode, label: 'On-Screen' }
                      ]).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setCfg((prev) => ({ ...prev, inputMode: mode.id }))}
                          className={`rounded-xl border-2 py-2 text-xs font-extrabold ${
                            cfg.inputMode === mode.id
                              ? 'border-slate-900 bg-violet-200 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-black uppercase tracking-wider text-slate-600">
                      Age 7–8 Speed Preset
                    </div>
                    {PRESETS.map((p) => {
                      const active = cfg.targetWpm === p.wpm && cfg.requireShift === p.requireShift;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyPreset(p.wpm, p.requireShift)}
                          className={`w-full rounded-xl border-2 px-3 py-1.5 text-left ${
                            active
                              ? 'border-slate-900 bg-emerald-100'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <div className="flex justify-between text-xs font-black text-slate-900">
                            <span>{p.label}</span>
                            <span>{p.wpm} WPM</span>
                          </div>
                          <div className="text-[10px] text-slate-600">{p.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-4 text-center">
              <div className="rounded-2xl border-2 border-slate-800 bg-amber-50 p-4">
                <h3 className="text-base font-black text-slate-900">
                  Feel the Magic Bumps on <span className="text-emerald-700">{leftKey.toUpperCase()}</span> &amp;{' '}
                  <span className="text-cyan-700">{rightKey.toUpperCase()}</span>!
                </h3>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Press each key on your keyboard—or tap the big buttons below on an iPad—to wake up your virtual keyboard!
                </p>
              </div>

              {capsWarning && (
                <div className="inline-flex items-center gap-2 rounded-xl border-2 border-rose-600 bg-rose-100 px-3 py-1.5 text-xs font-black text-rose-800">
                  <AlertTriangle size={15} /> Caps Lock is ON — tap Caps Lock to turn it off!
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setCalib((prev) => ({ ...prev, left: true }))}
                  className={`comic-card-soft relative flex h-24 w-24 flex-col items-center justify-center rounded-2xl transition ${
                    calib.left ? 'bg-emerald-300' : 'bg-emerald-100 hover:bg-emerald-200'
                  }`}
                >
                  <span className="text-3xl font-black text-slate-900">{leftKey.toUpperCase()}</span>
                  <span className="text-[10px] font-bold text-slate-700">Left Index</span>
                  <span className="mt-1 h-1.5 w-7 rounded-full bg-slate-800" />
                  {calib.left && <CheckCircle2 size={18} className="absolute right-1.5 top-1.5 text-emerald-900" />}
                </button>

                <button
                  type="button"
                  onClick={() => setCalib((prev) => ({ ...prev, space: true }))}
                  className={`comic-card-soft relative flex h-20 w-40 flex-col items-center justify-center rounded-2xl transition ${
                    calib.space ? 'bg-amber-300' : 'bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  <span className="text-lg font-black text-slate-900">SPACE</span>
                  <span className="text-[10px] font-bold text-slate-700">Thumbs</span>
                  {calib.space && <CheckCircle2 size={18} className="absolute right-1.5 top-1.5 text-amber-900" />}
                </button>

                <button
                  type="button"
                  onClick={() => setCalib((prev) => ({ ...prev, right: true }))}
                  className={`comic-card-soft relative flex h-24 w-24 flex-col items-center justify-center rounded-2xl transition ${
                    calib.right ? 'bg-cyan-300' : 'bg-cyan-100 hover:bg-cyan-200'
                  }`}
                >
                  <span className="text-3xl font-black text-slate-900">{rightKey.toUpperCase()}</span>
                  <span className="text-[10px] font-bold text-slate-700">Right Index</span>
                  <span className="mt-1 h-1.5 w-7 rounded-full bg-slate-800" />
                  {calib.right && <CheckCircle2 size={18} className="absolute right-1.5 top-1.5 text-cyan-900" />}
                </button>
              </div>

              {calibDone ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-emerald-700 bg-emerald-100 px-4 py-1.5 text-xs font-black text-emerald-900">
                  <Sparkles size={15} /> Awesome! Your fingers found Home Row!
                </div>
              ) : (
                <div className="text-[11px] font-bold text-slate-500">
                  Tip: You can also click Next anytime if you want to skip calibration.
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {([
                  { key: 'showFingerColors' as const, label: 'Finger Color Zones', desc: 'Color-code each key by finger.' },
                  { key: 'showHandsGuide' as const, label: 'Dual-Hands Finger Coach', desc: 'Show illustrated glowing hands below keys.' },
                  { key: 'showNextKeyGlow' as const, label: 'Glow Next Key + Shift', desc: 'Highlight next key & opposite Shift pinky.' },
                  { key: 'requireShift' as const, label: 'Require Shift for Capitals', desc: 'Off = easier lowercase start for beginners.' },
                  { key: 'sfx' as const, label: 'Playful Typing Sounds', desc: 'Gentle clicks, pops & star fanfare.' },
                  { key: 'readAloud' as const, label: 'Auto Read-Aloud Stories', desc: 'Speak new pages aloud automatically.' },
                  { key: 'autoSentenceCaseOcr' as const, label: 'Smart Comic Case (OCR)', desc: 'Turn ALL-CAPS comic scans into Sentence case.' }
                ]).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCfg((prev) => ({ ...prev, [opt.key]: !prev[opt.key] }))}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left ${
                      cfg[opt.key] ? 'border-slate-800 bg-emerald-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="font-black text-slate-900">{opt.label}</div>
                      <div className="text-[10px] text-slate-600">{opt.desc}</div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        cfg[opt.key] ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cfg[opt.key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border-2 border-slate-200 bg-white p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-black text-slate-900">
                    <Settings size={14} /> Mistake Mode
                  </div>
                  <div className="flex gap-1.5">
                    {([
                      { id: 'stop_and_fix' as MistakeMode, label: 'Stop & Fix (Best)' },
                      { id: 'keep_flowing' as MistakeMode, label: 'Keep Flowing' }
                    ]).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCfg((prev) => ({ ...prev, mistakeMode: m.id }))}
                        className={`flex-1 rounded-lg border-2 py-1.5 text-[11px] font-extrabold ${
                          cfg.mistakeMode === m.id
                            ? 'border-slate-900 bg-amber-300 text-slate-950'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-slate-200 bg-white p-3 space-y-1.5">
                  <div className="flex justify-between font-black text-slate-900">
                    <span>Rhythm Metronome</span>
                    <span>{cfg.metronomeBpm === 0 ? 'OFF' : `${cfg.metronomeBpm} BPM`}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={110}
                    step={10}
                    value={cfg.metronomeBpm}
                    onChange={(e) => setCfg((prev) => ({ ...prev, metronomeBpm: Number(e.target.value) }))}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[10px] text-slate-500">
                    Gentle beat trains smooth, even typing rhythm!
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t-2 border-slate-800 bg-slate-50 px-5 py-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="rounded-xl border-2 border-slate-800 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
            >
              ← Back
            </button>
          ) : (
            <span className="text-[11px] font-bold text-slate-500">
              All progress saves privately on this device.
            </span>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="rounded-xl border-2 border-slate-900 bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="rounded-xl border-2 border-slate-900 bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
            >
              Start Typing Quest! ★
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
