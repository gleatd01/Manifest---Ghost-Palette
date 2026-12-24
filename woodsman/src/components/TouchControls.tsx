import React, { useEffect, useRef, useState } from 'react';
import { CharacterSave, SkillDef } from '../types/game';
import { SkillIcon } from './ItemIcons';

interface TouchControlsProps {
  skills: SkillDef[];
  cooldowns: Record<string, number>;
  qi: number;
  consumables: CharacterSave['consumables'];
  compact: boolean;
  onTouchMove: (dir: number) => void;
  onTouchClimb: (dir: number) => void;
  onTouchJump: () => void;
  onTouchAttack: (active: boolean) => void;
  onSkillTrigger: (slotIndex: number) => void;
  onConsumable: (kind: 'jerky' | 'spiritDew' | 'salve') => void;
}

const CONSUMABLES: { k: 'jerky' | 'spiritDew' | 'salve'; label: string; color: string; emoji: string }[] = [
  { k: 'jerky', label: 'Jerky', color: '#f87171', emoji: '🥩' },
  { k: 'spiritDew', label: 'Dew', color: '#38bdf8', emoji: '💧' },
  { k: 'salve', label: 'Salve', color: '#34d399', emoji: '🌿' }
];

const VirtualThumbstick: React.FC<{
  size: number;
  onMove: (dir: number) => void;
  onClimb: (dir: number) => void;
}> = ({ size, onMove, onClimb }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const maxR = size * 0.34;
  const knobSize = Math.round(size * 0.42);

  useEffect(() => {
    return () => {
      onMove(0);
      onClimb(0);
    };
  }, [onMove, onClimb]);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const kx = rawDx * scale;
    const ky = rawDy * scale;
    const nx = maxR > 0 ? kx / maxR : 0;
    const ny = maxR > 0 ? ky / maxR : 0;

    setKnob({ x: kx, y: ky, active: true });
    onMove(Math.abs(nx) < 0.18 ? 0 : nx);
    onClimb(ny < -0.42 ? -1 : ny > 0.48 ? 1 : 0);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0);
    onClimb(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported capture environments
    }
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Movement thumbstick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      className="touch-ctrl relative flex items-center justify-center rounded-full border-2 border-amber-500/75 bg-stone-950/60 shadow-xl backdrop-blur-[2px]"
      style={{ width: size, height: size }}
    >
      {/* Directional guide ticks */}
      <span className="pointer-events-none absolute top-1.5 text-[9px] font-black text-amber-200/60">▲</span>
      <span className="pointer-events-none absolute bottom-1.5 text-[9px] font-black text-amber-200/60">▼</span>
      <span className="pointer-events-none absolute left-1.5 text-[9px] font-black text-amber-200/60">◀</span>
      <span className="pointer-events-none absolute right-1.5 text-[9px] font-black text-amber-200/60">▶</span>

      <div
        className={`pointer-events-none rounded-full border-2 shadow-lg transition-colors ${
          knob.active
            ? 'border-amber-200 bg-gradient-to-br from-amber-400/90 to-amber-700/90'
            : 'border-amber-400/80 bg-gradient-to-br from-stone-700/90 to-stone-900/90'
        }`}
        style={{
          width: knobSize,
          height: knobSize,
          transform: `translate(${knob.x}px, ${knob.y}px)`
        }}
      />
    </div>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  skills,
  cooldowns,
  qi,
  consumables,
  compact,
  onTouchMove,
  onTouchClimb,
  onTouchJump,
  onTouchAttack,
  onSkillTrigger,
  onConsumable
}) => {
  const atkPointerRef = useRef<number | null>(null);
  const [atkHeld, setAtkHeld] = useState(false);

  useEffect(() => {
    return () => {
      onTouchAttack(false);
    };
  }, [onTouchAttack]);

  const stickSize = compact ? 98 : 108;
  const topSkillSize = compact ? 38 : 42;
  const atkSize = compact ? 54 : 60;
  const jumpSize = compact ? 48 : 52;
  const sk1 = skills[0];
  const sk2 = skills[1];
  const upperSkills = skills.slice(2, 6);

  const handleAtkDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    atkPointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported capture environments
    }
    setAtkHeld(true);
    onTouchAttack(true);
  };

  const handleAtkEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (atkPointerRef.current !== null && atkPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    atkPointerRef.current = null;
    setAtkHeld(false);
    onTouchAttack(false);
  };

  const renderSkillBtn = (sk: SkillDef, idx: number, btnSize: number) => {
    const cd = cooldowns[sk.id] || 0;
    const onCd = cd > 0;
    const lowQi = qi < sk.qiCost;
    return (
      <button
        key={sk.id}
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onSkillTrigger(idx);
        }}
        aria-label={sk.name}
        className={`touch-ctrl relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-stone-950/85 shadow-lg active:scale-95 ${
          onCd || lowQi ? 'border-stone-600 opacity-75' : 'border-amber-400/90'
        }`}
        style={{ width: btnSize, height: btnSize }}
      >
        <SkillIcon iconKey={sk.iconKey} color={sk.color} size={Math.round(btnSize * 0.8)} />
        <span className="pointer-events-none absolute bottom-0 right-1 text-[8px] font-black text-amber-100 text-shadow-ink">
          {idx + 1}
        </span>
        {onCd && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] font-black text-white">
            {cd.toFixed(1)}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="pointer-events-none flex w-full items-end justify-between gap-2 pb-1">
      {/* LEFT: Consumables strip + Virtual Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-start gap-1.5">
        <div className="flex items-center gap-1">
          {CONSUMABLES.map((c) => (
            <button
              key={c.k}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onConsumable(c.k);
              }}
              aria-label={`Use ${c.label}`}
              className="touch-ctrl hud-frame relative flex h-8 w-8 items-center justify-center rounded-md text-sm active:scale-95"
            >
              <span>{c.emoji}</span>
              <span
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 rounded bg-black/90 px-1 text-[8px] font-black"
                style={{ color: c.color }}
              >
                {consumables[c.k] || 0}
              </span>
            </button>
          ))}
        </div>
        <VirtualThumbstick size={stickSize} onMove={onTouchMove} onClimb={onTouchClimb} />
      </div>

      {/* RIGHT: Skills 3-6 arc above Skill 2 + Attack (hold) + Jump */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center justify-end gap-1">
          {upperSkills.map((sk, i) => renderSkillBtn(sk, i + 2, topSkillSize))}
        </div>

        <div className="flex items-end justify-end gap-1.5">
          {sk2 && renderSkillBtn(sk2, 1, 42)}

          {sk1 && (
            <button
              type="button"
              aria-label={`Hold to attack (${sk1.name})`}
              onPointerDown={handleAtkDown}
              onPointerUp={handleAtkEnd}
              onPointerCancel={handleAtkEnd}
              onLostPointerCapture={handleAtkEnd}
              className={`touch-ctrl relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] shadow-xl transition-transform ${
                atkHeld
                  ? 'scale-95 border-amber-200 ring-2 ring-rose-400/80'
                  : 'border-amber-400 bg-gradient-to-br from-rose-900/90 to-stone-950/90'
              }`}
              style={{ width: atkSize, height: atkSize }}
            >
              <SkillIcon iconKey={sk1.iconKey} color={sk1.color} size={Math.round(atkSize * 0.78)} />
              <span className="pointer-events-none absolute bottom-0.5 rounded bg-black/70 px-1 text-[7.5px] font-black uppercase tracking-tight text-amber-200">
                ATK
              </span>
              {(cooldowns[sk1.id] || 0) > 0 && (
                <div className="pointer-events-none absolute inset-0 rounded-full bg-black/25" />
              )}
            </button>
          )}

          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchJump();
            }}
            className="touch-ctrl flex shrink-0 flex-col items-center justify-center rounded-full border-[3px] border-emerald-400 bg-gradient-to-b from-emerald-800/85 to-stone-950/90 text-emerald-100 shadow-xl active:scale-95 active:bg-emerald-600/80"
            style={{ width: jumpSize, height: jumpSize }}
          >
            <span className="text-xs leading-none font-black">▲</span>
            <span className="text-[9px] font-black tracking-tight text-shadow-ink">JUMP</span>
          </button>
        </div>
      </div>
    </div>
  );
};
