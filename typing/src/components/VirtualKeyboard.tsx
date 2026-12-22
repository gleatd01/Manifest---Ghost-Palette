import React from 'react';
import { FingerId, KeyDef, KeyboardLayoutId } from '../types/typing';
import { FINGER_META, KEYBOARD_LAYOUTS, findKeyForChar } from '../data/keyboardLayouts';

interface VirtualKeyboardProps {
  layoutId: KeyboardLayoutId;
  targetChar: string;
  showFingerColors: boolean;
  showHandsGuide: boolean;
  showNextKeyGlow: boolean;
  requireShift: boolean;
  lastPressed: { char: string; ok: boolean; seq: number } | null;
  interactive?: boolean;
  onVirtualKey?: (char: string) => void;
}

const FINGER_X_POS: Record<FingerId, number> = {
  L_PINKY: 42,
  L_RING: 76,
  L_MIDDLE: 112,
  L_INDEX: 148,
  THUMB: 215,
  R_INDEX: 292,
  R_MIDDLE: 328,
  R_RING: 364,
  R_PINKY: 398
};

const DualHandsSvg: React.FC<{
  activeFinger: FingerId | null;
  shiftSide: 'left' | 'right' | null;
  showColors: boolean;
}> = ({ activeFinger, shiftSide, showColors }) => {
  const isGlowing = (fid: FingerId) => {
    if (activeFinger === fid) return true;
    if (shiftSide === 'left' && fid === 'L_PINKY') return true;
    if (shiftSide === 'right' && fid === 'R_PINKY') return true;
    return false;
  };

  const fingers: { id: FingerId; x: number; y: number; h: number; w?: number; rot?: number }[] = [
    { id: 'L_PINKY',  x: 34,  y: 30, h: 42 },
    { id: 'L_RING',   x: 68,  y: 14, h: 58 },
    { id: 'L_MIDDLE', x: 104, y: 6,  h: 66 },
    { id: 'L_INDEX',  x: 140, y: 14, h: 58 },
    { id: 'THUMB',    x: 178, y: 50, h: 36, w: 22, rot: 26 },
    { id: 'THUMB',    x: 240, y: 50, h: 36, w: 22, rot: -26 },
    { id: 'R_INDEX',  x: 284, y: 14, h: 58 },
    { id: 'R_MIDDLE', x: 320, y: 6,  h: 66 },
    { id: 'R_RING',   x: 356, y: 14, h: 58 },
    { id: 'R_PINKY',  x: 390, y: 30, h: 42 }
  ];

  return (
    <svg viewBox="0 0 440 104" className="mx-auto h-20 w-full max-w-[440px] sm:h-24" aria-hidden="true">
      {/* Left palm */}
      <rect x="34" y="60" width="136" height="36" rx="18" fill="#fde6c4" stroke="#1e293b" strokeWidth="2.5" />
      {/* Right palm */}
      <rect x="270" y="60" width="136" height="36" rx="18" fill="#fde6c4" stroke="#1e293b" strokeWidth="2.5" />

      {fingers.map((f, idx) => {
        const meta = FINGER_META[f.id];
        const active = isGlowing(f.id);
        const fill = active
          ? meta.border
          : showColors
            ? meta.bg
            : '#fde6c4';
        const w = f.w || 22;
        const transform = f.rot ? `rotate(${f.rot} ${f.x + w / 2} ${f.y + f.h / 2})` : undefined;
        return (
          <g key={`${f.id}_${idx}`} transform={transform}>
            <rect
              x={f.x}
              y={f.y}
              width={w}
              height={f.h}
              rx={w / 2}
              fill={fill}
              stroke="#1e293b"
              strokeWidth={active ? 3 : 2.2}
            />
            {active && (
              <circle
                cx={f.x + w / 2}
                cy={f.y + 11}
                r={5.5}
                fill="#fef08a"
                stroke="#1e293b"
                strokeWidth="1.5"
              />
            )}
          </g>
        );
      })}

      {/* Floating cue label above active hand finger */}
      {activeFinger && (
        <text
          x={FINGER_X_POS[activeFinger]}
          y={100}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="800"
          fill="#0f172a"
        >
          {FINGER_META[activeFinger].shortName}
        </text>
      )}
    </svg>
  );
};

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  layoutId,
  targetChar,
  showFingerColors,
  showHandsGuide,
  showNextKeyGlow,
  requireShift,
  lastPressed,
  interactive = true,
  onVirtualKey
}) => {
  const layout = KEYBOARD_LAYOUTS[layoutId] || KEYBOARD_LAYOUTS.qwerty_us;
  const effectiveChar = requireShift ? targetChar : targetChar.toLowerCase();
  const lookup = effectiveChar ? findKeyForChar(effectiveChar, layoutId) : null;
  const activeShiftSide = requireShift && lookup?.needsShift ? lookup.shiftSide : null;

  const isKeyPressedMatch = (k: KeyDef): 'ok' | 'bad' | null => {
    if (!lastPressed) return null;
    const ch = lastPressed.char.toLowerCase();
    if (k.isSpecial === 'space' && ch === ' ') return lastPressed.ok ? 'ok' : 'bad';
    if (k.isSpecial === 'enter' && ch === '\n') return lastPressed.ok ? 'ok' : 'bad';
    if (k.label === ch || (k.shiftLabel && k.shiftLabel.toLowerCase() === ch)) {
      return lastPressed.ok ? 'ok' : 'bad';
    }
    return null;
  };

  const handleKeyTap = (k: KeyDef) => {
    if (!interactive || !onVirtualKey) return;
    if (k.isSpecial === 'space') {
      onVirtualKey(' ');
      return;
    }
    if (k.isSpecial === 'enter') {
      onVirtualKey('\n');
      return;
    }
    if (k.isSpecial === 'backspace') {
      onVirtualKey('Backspace');
      return;
    }
    if (k.isSpecial || k.isShift) return;
    // Smartly emit uppercase/shifted symbol when virtual Shift is highlighted!
    if (lookup && lookup.key.code === k.code && lookup.needsShift && requireShift) {
      onVirtualKey(effectiveChar);
      return;
    }
    onVirtualKey(k.label);
  };

  return (
    <div className="space-y-2">
      {/* Live Finger Coach Pill */}
      {lookup && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-full border-2 border-slate-800 bg-white px-3.5 py-1 text-xs font-extrabold text-slate-800 shadow-sm sm:text-sm"
          >
            <span
              className="h-3.5 w-3.5 rounded-full border border-slate-800"
              style={{ background: FINGER_META[lookup.finger].dot }}
            />
            <span>{requireShift ? lookup.instruction : `${FINGER_META[lookup.finger].name} -> ${lookup.key.label.toUpperCase()}`}</span>
          </div>
          {activeShiftSide && (
            <span className="animate-pulse rounded-full border-2 border-slate-800 bg-amber-300 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-slate-900">
              Hold {activeShiftSide === 'left' ? 'Left' : 'Right'} Shift!
            </span>
          )}
        </div>
      )}

      {/* Full Color-Coded Virtual Keyboard */}
      <div className="comic-card-soft mx-auto w-full max-w-[820px] rounded-2xl bg-slate-100/95 p-1.5 sm:p-2.5">
        <div className="flex flex-col gap-1 sm:gap-1.5">
          {layout.rows.map((row, rowIdx) => (
            <div key={rowIdx} className="flex w-full justify-center gap-1 sm:gap-1.5">
              {row.map((k) => {
                const meta = FINGER_META[k.finger];
                const isTargetKey = Boolean(showNextKeyGlow && lookup && lookup.key.code === k.code);
                const isTargetShift = Boolean(showNextKeyGlow && activeShiftSide && k.isShift === activeShiftSide);
                const flash = isKeyPressedMatch(k);

                let bg = showFingerColors ? meta.bg : '#ffffff';
                let border = showFingerColors ? meta.border : '#94a3b8';
                let text = showFingerColors ? meta.text : '#1e293b';

                if (k.isSpecial || k.isShift) {
                  bg = showFingerColors ? '#e2e8f0' : '#f1f5f9';
                  border = '#64748b';
                  text = '#334155';
                }
                if (isTargetKey || isTargetShift) {
                  bg = '#fde047';
                  border = '#b45309';
                  text = '#0f172a';
                }
                if (flash === 'ok') {
                  bg = '#4ade80';
                  border = '#15803d';
                  text = '#052e16';
                } else if (flash === 'bad') {
                  bg = '#fb7185';
                  border = '#be123c';
                  text = '#fff1f2';
                }

                const flexGrow = k.width || 1;
                const displayMain =
                  k.isSpecial === 'space'
                    ? 'SPACE'
                    : k.label.length === 1
                      ? k.label.toUpperCase()
                      : k.label;

                return (
                  <button
                    key={k.code}
                    type="button"
                    disabled={!interactive || k.isSpecial === 'caps' || k.isSpecial === 'tab' || Boolean(k.isShift)}
                    onClick={() => handleKeyTap(k)}
                    style={{
                      flex: `${flexGrow} 1 0%`,
                      backgroundColor: bg,
                      borderColor: border,
                      color: text
                    }}
                    className={`key-cap relative flex h-9 min-w-0 flex-col items-center justify-center rounded-lg border-2 px-0.5 font-extrabold select-none sm:h-11 ${
                      isTargetKey || isTargetShift ? 'z-10 ring-2 ring-amber-500 scale-[1.04]' : ''
                    } ${flash ? 'animate-pop' : ''} ${
                      interactive && !k.isShift && k.isSpecial !== 'caps' && k.isSpecial !== 'tab'
                        ? 'cursor-pointer hover:brightness-95'
                        : 'cursor-default'
                    }`}
                    title={k.isSpecial ? k.label : `${meta.name}: ${displayMain}`}
                  >
                    {k.shiftLabel && (
                      <span className="text-[8px] leading-none opacity-65 sm:text-[9px]">
                        {k.shiftLabel}
                      </span>
                    )}
                    <span className="text-[10px] leading-tight sm:text-xs md:text-sm">
                      {displayMain}
                    </span>
                    {/* Tactile Homing Bump bar for F & J */}
                    {k.isHomeBump && (
                      <span
                        className="absolute bottom-1 h-0.5 w-3.5 rounded-full bg-slate-800 sm:h-1 sm:w-4"
                        aria-hidden="true"
                      />
                    )}
                    {isTargetShift && (
                      <span className="absolute -top-2.5 whitespace-nowrap rounded bg-slate-900 px-1 text-[7.5px] font-black text-amber-300">
                        HOLD
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Dual Illustrated Hands Finger Guide */}
      {showHandsGuide && (
        <div className="pt-0.5">
          <DualHandsSvg
            activeFinger={lookup ? lookup.finger : null}
            shiftSide={activeShiftSide}
            showColors={showFingerColors}
          />
        </div>
      )}
    </div>
  );
};
