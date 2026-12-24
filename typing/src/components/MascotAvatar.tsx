import React from 'react';
import { MascotId } from '../types/typing';

interface MascotAvatarProps {
  mascot: MascotId;
  mood?: 'idle' | 'happy' | 'oops' | 'cheer';
  size?: number;
  hasCrown?: boolean;
}

export const MASCOT_LABELS: Record<MascotId, { name: string; tagline: string }> = {
  owlet:  { name: 'Pip the Owlet',   tagline: 'Wise & quick eyes' },
  fox:    { name: 'Mina the Fox',    tagline: 'Swift & curious' },
  turtle: { name: 'Toby the Turtle', tagline: 'Steady & accurate' },
  bunny:  { name: 'Hoppy the Bunny', tagline: 'Springy fingers' }
};

export const MascotAvatar: React.FC<MascotAvatarProps> = ({
  mascot,
  mood = 'idle',
  size = 56,
  hasCrown = false
}) => {
  const bg =
    mascot === 'owlet' ? '#ede9fe' :
    mascot === 'fox' ? '#ffedd5' :
    mascot === 'turtle' ? '#dcfce7' : '#fce7f3';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <circle cx="32" cy="34" r="27" fill={bg} stroke="#1e293b" strokeWidth="2.8" />

      {hasCrown && (
        <path
          d="M21 12L25 4L32 10L39 4L43 12Z"
          fill="#fbbf24"
          stroke="#1e293b"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {mascot === 'owlet' && (
        <>
          <polygon points="16,22 21,10 28,20" fill="#7c3aed" stroke="#1e293b" strokeWidth="2" />
          <polygon points="48,22 43,10 36,20" fill="#7c3aed" stroke="#1e293b" strokeWidth="2" />
          <ellipse cx="32" cy="36" rx="18" ry="17" fill="#8b5cf6" stroke="#1e293b" strokeWidth="2.4" />
          <ellipse cx="32" cy="43" rx="10" ry="8" fill="#ddd6fe" />
          <circle cx="25" cy="32" r="6.5" fill="#fff" stroke="#1e293b" strokeWidth="2" />
          <circle cx="39" cy="32" r="6.5" fill="#fff" stroke="#1e293b" strokeWidth="2" />
          <circle cx="25" cy="32" r="2.8" fill="#0f172a" />
          <circle cx="39" cy="32" r="2.8" fill="#0f172a" />
          <polygon points="32,36 27,42 37,42" fill="#f59e0b" stroke="#1e293b" strokeWidth="1.6" />
        </>
      )}

      {mascot === 'fox' && (
        <>
          <polygon points="15,29 19,10 30,22" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
          <polygon points="49,29 45,10 34,22" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
          <path d="M16 32C16 20 48 20 48 32C48 44 38 51 32 51C26 51 16 44 16 32Z" fill="#fb923c" stroke="#1e293b" strokeWidth="2.4" />
          <path d="M17 36C24 41 40 41 47 36C44 46 37 51 32 51C27 51 20 46 17 36Z" fill="#fff7ed" />
          <circle cx="25" cy="32" r="3" fill="#0f172a" />
          <circle cx="39" cy="32" r="3" fill="#0f172a" />
          <circle cx="32" cy="40" r="3.2" fill="#1e293b" />
        </>
      )}

      {mascot === 'turtle' && (
        <>
          <ellipse cx="32" cy="43" rx="19" ry="12" fill="#15803d" stroke="#1e293b" strokeWidth="2.4" />
          <path d="M19 42Q32 34 45 42" stroke="#86efac" strokeWidth="2.2" fill="none" />
          <circle cx="32" cy="28" r="13" fill="#4ade80" stroke="#1e293b" strokeWidth="2.4" />
          <circle cx="27" cy="26" r="2.7" fill="#0f172a" />
          <circle cx="37" cy="26" r="2.7" fill="#0f172a" />
          <path d="M27 33Q32 37 37 33" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}

      {mascot === 'bunny' && (
        <>
          <ellipse cx="24" cy="18" rx="5.5" ry="13" fill="#f9a8d4" stroke="#1e293b" strokeWidth="2.2" />
          <ellipse cx="40" cy="18" rx="5.5" ry="13" fill="#f9a8d4" stroke="#1e293b" strokeWidth="2.2" />
          <ellipse cx="24" cy="18" rx="2.5" ry="8" fill="#fce7f3" />
          <ellipse cx="40" cy="18" rx="2.5" ry="8" fill="#fce7f3" />
          <circle cx="32" cy="37" r="16" fill="#fbcfe8" stroke="#1e293b" strokeWidth="2.4" />
          <circle cx="26" cy="35" r="2.8" fill="#0f172a" />
          <circle cx="38" cy="35" r="2.8" fill="#0f172a" />
          <polygon points="32,39 28,43 36,43" fill="#f43f5e" />
        </>
      )}

      {/* Mood indicator */}
      {mood === 'oops' && (
        <text x="48" y="20" fontSize="14" fontWeight="900" fill="#e11d48">!</text>
      )}
      {(mood === 'happy' || mood === 'cheer') && (
        <text x="46" y="20" fontSize="14" fill="#eab308">★</text>
      )}
    </svg>
  );
};
