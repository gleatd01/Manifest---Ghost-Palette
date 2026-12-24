import React, { useRef } from 'react';

interface TouchThrusterProps {
  onThrustChange: (x: number, y: number) => void;
}

/**
 * Zero-re-render touch thruster pad for mobile & tablet piloting.
 * Uses direct DOM transforms on the knob so React never re-renders during drag.
 */
export const TouchThruster: React.FC<TouchThrusterProps> = ({ onThrustChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });
  const maxRadius = 42;

  const updateKnob = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 1 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 1 ? Math.sin(angle) * clamped : 0;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }
    const mag = clamped / maxRadius;
    if (mag < 0.08) {
      onThrustChange(0, 0);
    } else {
      onThrustChange(Math.cos(angle) * mag, Math.sin(angle) * mag);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerRef.current !== null) return;
    activePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = baseRef.current?.getBoundingClientRect();
    if (rect) {
      centerRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    updateKnob(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateKnob(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerRef.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    onThrustChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Planet Thruster Control"
      className="relative w-28 h-28 rounded-full border border-cyan-400/35 bg-slate-950/75 flex items-center justify-center touch-none select-none shadow-[0_0_24px_rgba(34,211,238,0.16)]"
    >
      <div className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-cyan-300/20" />
      <span className="pointer-events-none absolute top-1.5 text-[9px] font-bold tracking-widest uppercase text-cyan-300/60">
        THRUST
      </span>
      <div
        ref={knobRef}
        className="pointer-events-none w-11 h-11 rounded-full bg-gradient-to-br from-cyan-300 via-sky-500 to-indigo-600 border-2 border-white/70 shadow-[0_0_18px_rgba(56,189,248,0.6)]"
      />
    </div>
  );
};
