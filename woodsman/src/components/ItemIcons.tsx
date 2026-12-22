import React from 'react';
import { ClassId } from '../types/game';
import { CLASSES } from '../data/classes';

interface IconProps {
  className?: string;
  size?: number;
}

export const GoldCoinIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#d99416" stroke="#2c1905" strokeWidth="2" />
    <circle cx="12" cy="12" r="7" fill="#fcd34d" stroke="#b45309" strokeWidth="1.2" />
    <path d="M12 6.5L13.6 10.4L17.5 12L13.6 13.6L12 17.5L10.4 13.6L6.5 12L10.4 10.4Z" fill="#b45309" opacity="0.85" />
    <circle cx="9.2" cy="8.5" r="1.4" fill="#fef9c3" opacity="0.85" />
  </svg>
);

export const SpiritJadeIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon points="12,2 21,9 17.5,21 6.5,21 3,9" fill="#38bdf8" stroke="#0c2638" strokeWidth="2" />
    <polygon points="12,2 21,9 12,11 3,9" fill="#bae6fd" opacity="0.8" />
    <polygon points="12,11 17.5,21 6.5,21" fill="#0284c7" opacity="0.7" />
    <line x1="12" y1="2" x2="12" y2="21" stroke="#e0f2fe" strokeWidth="1" opacity="0.65" />
  </svg>
);

export const EnhancementSparkIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2Z" fill="#c084fc" stroke="#220a38" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2.8" fill="#fdf4ff" />
  </svg>
);

export const PortraitSvg: React.FC<{ classId: ClassId; size?: number }> = ({ classId, size = 56 }) => {
  const cls = CLASSES[classId] || CLASSES.woodsman;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id={`bg_${classId}`} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor={cls.accentColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1b140d" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="64" height="64" rx="8" fill={`url(#bg_${classId})`} />
      {/* Shoulders / Coat */}
      <path d="M10 64C12 48 20 42 32 42C44 42 52 48 54 64Z" fill={cls.coatColor} stroke="#140f0a" strokeWidth="2.5" />
      <path d="M24 42L32 56L40 42" fill="none" stroke={cls.trimColor} strokeWidth="3" />
      {/* Head */}
      <circle cx="32" cy="30" r="14" fill="#f3d4b4" stroke="#140f0a" strokeWidth="2.4" />
      {/* Hair / Beard cues */}
      {classId === 'woodsman' && (
        <path d="M19 32C20 41 25 46 32 46C39 46 44 41 45 32C42 37 37 39 32 39C27 39 22 37 19 32Z" fill="#4b2c1a" stroke="#140f0a" strokeWidth="1.5" />
      )}
      {/* Eyes */}
      <circle cx="27" cy="29" r="2.2" fill="#1b140d" />
      <circle cx="37" cy="29" r="2.2" fill="#1b140d" />
      <circle cx="27.8" cy="28.3" r="0.8" fill="#ffffff" />
      <circle cx="37.8" cy="28.3" r="0.8" fill="#ffffff" />
      {/* Headgear per class */}
      {classId === 'woodsman' && (
        <>
          <path d="M15 24C16 12 24 9 32 9C40 9 48 12 49 24Z" fill={cls.hatColor} stroke="#140f0a" strokeWidth="2.4" />
          <rect x="14" y="21" width="36" height="6" rx="3" fill="#5c1a1a" stroke="#140f0a" strokeWidth="2" />
        </>
      )}
      {classId === 'hunter' && (
        <>
          <path d="M12 24L52 24L45 14C39 11 25 11 19 14Z" fill={cls.hatColor} stroke="#140f0a" strokeWidth="2.2" />
          <path d="M40 16L49 8L46 19Z" fill={cls.trimColor} stroke="#140f0a" strokeWidth="1.5" />
        </>
      )}
      {classId === 'hiker' && (
        <>
          <path d="M17 24C18 14 25 10 32 10C39 10 46 14 47 24Z" fill={cls.hatColor} stroke="#140f0a" strokeWidth="2.2" />
          <path d="M18 22H49L53 26H18Z" fill={cls.trimColor} stroke="#140f0a" strokeWidth="1.8" />
        </>
      )}
      {classId === 'offgrid' && (
        <>
          <ellipse cx="32" cy="22" rx="22" ry="5" fill={cls.hatColor} stroke="#140f0a" strokeWidth="2.2" />
          <path d="M20 22C20 13 25 9 32 9C39 9 44 13 44 22Z" fill={cls.coatColor} stroke="#140f0a" strokeWidth="2" />
          <circle cx="27" cy="18" r="3" fill="#38bdf8" stroke="#140f0a" strokeWidth="1.3" />
          <circle cx="37" cy="18" r="3" fill="#38bdf8" stroke="#140f0a" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
};

export const DockButtonIcon: React.FC<{ kind: 'character' | 'bag' | 'gameplay' | 'shop'; size?: number }> = ({ kind, size = 34 }) => {
  if (kind === 'character') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M9 19C9 10 14 6 20 6C26 6 31 10 31 19L34 29L20 34L6 29Z" fill="#b91c1c" stroke="#1b120b" strokeWidth="2.5" />
        <path d="M8 17C5 13 6 8 11 7C10 11 11 14 14 16Z" fill="#f5e7c6" stroke="#1b120b" strokeWidth="2" />
        <path d="M32 17C35 13 34 8 29 7C30 11 29 14 26 16Z" fill="#f5e7c6" stroke="#1b120b" strokeWidth="2" />
        <path d="M13 18H27L25 27H15Z" fill="#fbbf24" stroke="#1b120b" strokeWidth="2" />
        <path d="M17 21H23" stroke="#1b120b" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'bag') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M15 9C15 5 25 5 25 9" fill="none" stroke="#92400e" strokeWidth="3" />
        <rect x="8" y="10" width="24" height="24" rx="7" fill="#c25e22" stroke="#1b120b" strokeWidth="2.5" />
        <path d="M8 16H32V20C32 23 27 24 20 24C13 24 8 23 8 20Z" fill="#e07b39" stroke="#1b120b" strokeWidth="2" />
        <rect x="17" y="19" width="6" height="6" rx="1.5" fill="#fbbf24" stroke="#1b120b" strokeWidth="1.8" />
        <rect x="10" y="25" width="5" height="6" rx="2" fill="#9a3412" />
        <rect x="25" y="25" width="5" height="6" rx="2" fill="#9a3412" />
      </svg>
    );
  }
  if (kind === 'gameplay') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M7 11L20 7L33 11V31L20 35L7 31Z" fill="#0ea5e9" stroke="#1b120b" strokeWidth="2.5" />
        <path d="M20 7V35" stroke="#082f49" strokeWidth="2" />
        <path d="M20 14C23 18 25 22 20 27C15 22 17 18 20 14Z" fill="#e0f2fe" />
        <circle cx="20" cy="21" r="2.2" fill="#38bdf8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="6" y="17" width="28" height="17" rx="2" fill="#8b5e34" stroke="#1b120b" strokeWidth="2.5" />
      <path d="M4 18L20 7L36 18Z" fill="#b45309" stroke="#1b120b" strokeWidth="2.5" />
      <rect x="16" y="23" width="8" height="11" fill="#3e2715" stroke="#1b120b" strokeWidth="2" />
      <rect x="9" y="21" width="5" height="5" fill="#fde047" stroke="#1b120b" strokeWidth="1.5" />
      <rect x="26" y="21" width="5" height="5" fill="#fde047" stroke="#1b120b" strokeWidth="1.5" />
      <circle cx="20" cy="14" r="2.2" fill="#fbbf24" />
    </svg>
  );
};

export const ItemIcon: React.FC<{ iconKey: string; size?: number }> = ({ iconKey, size = 36 }) => {
  if (iconKey.startsWith('gem_')) {
    const color =
      iconKey.includes('ruby') ? '#ef4444' :
      iconKey.includes('jade') ? '#22c55e' :
      iconKey.includes('sapphire') ? '#38bdf8' :
      iconKey.includes('amber') ? '#fbbf24' :
      iconKey.includes('amethyst') ? '#c084fc' : '#f5d27a';
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <polygon points="20,4 34,15 28,35 12,35 6,15" fill={color} stroke="#140f0a" strokeWidth="2.4" />
        <polygon points="20,4 34,15 20,18 6,15" fill="#ffffff" opacity="0.45" />
        <polygon points="20,18 28,35 12,35" fill="#000000" opacity="0.22" />
      </svg>
    );
  }
  if (iconKey === 'chest_box') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect x="5" y="13" width="30" height="20" rx="3" fill="#8b4d1d" stroke="#140f0a" strokeWidth="2.4" />
        <path d="M5 18C5 11 10 9 20 9C30 9 35 11 35 18Z" fill="#b4692b" stroke="#140f0a" strokeWidth="2.2" />
        <rect x="11" y="10" width="3.5" height="23" fill="#fbbf24" stroke="#140f0a" strokeWidth="1.2" />
        <rect x="25.5" y="10" width="3.5" height="23" fill="#fbbf24" stroke="#140f0a" strokeWidth="1.2" />
        <rect x="17" y="17" width="6" height="7" rx="1.5" fill="#fde047" stroke="#140f0a" strokeWidth="1.8" />
      </svg>
    );
  }
  if (iconKey.startsWith('axe')) {
    const glow = iconKey === 'axe_mythic' ? '#fb7185' : iconKey === 'axe_legend' ? '#fbbf24' : '#94a3b8';
    const blade = iconKey === 'axe_mythic' ? '#fda4af' : iconKey === 'axe_legend' ? '#7dd3fc' : '#cbd5e1';
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="16" fill={glow} opacity="0.22" />
        <line x1="9" y1="33" x2="29" y2="8" stroke="#7c4724" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M22 9C30 8 35 15 32 23C27 20 22 17 18 14Z" fill={blade} stroke="#140f0a" strokeWidth="2.2" />
        <path d="M25 11L30 19" stroke="#ffffff" strokeWidth="1.6" opacity="0.7" />
      </svg>
    );
  }
  if (iconKey.startsWith('bow')) {
    const stringCol = iconKey === 'bow_legend' ? '#fde047' : '#e5e7eb';
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M13 6C29 11 29 29 13 34" fill="none" stroke="#854d0e" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="13" y1="6" x2="13" y2="34" stroke={stringCol} strokeWidth="1.8" />
        <line x1="8" y1="20" x2="32" y2="20" stroke="#4ade80" strokeWidth="2.4" />
        <polygon points="35,20 29,16 29,24" fill="#e2e8f0" stroke="#140f0a" strokeWidth="1.2" />
      </svg>
    );
  }
  if (iconKey.startsWith('staff')) {
    const gem = iconKey === 'staff_legend' ? '#67e8f9' : '#a78bfa';
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <line x1="10" y1="34" x2="29" y2="8" stroke="#6d4c41" strokeWidth="4" strokeLinecap="round" />
        <circle cx="28" cy="10" r="6" fill={gem} stroke="#140f0a" strokeWidth="2" />
        <circle cx="26.5" cy="8.5" r="2" fill="#ffffff" opacity="0.8" />
      </svg>
    );
  }
  if (iconKey.startsWith('lantern')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M14 10H26" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
        <rect x="12" y="13" width="16" height="18" rx="4" fill="#38bdf8" stroke="#140f0a" strokeWidth="2.4" />
        <rect x="16" y="17" width="8" height="10" rx="2" fill="#e0f2fe" />
        <rect x="11" y="30" width="18" height="4" rx="1.5" fill="#b45309" stroke="#140f0a" strokeWidth="1.8" />
      </svg>
    );
  }
  if (iconKey === 'shield') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 5L33 10V21C33 28 27 33 20 36C13 33 7 28 7 21V10Z" fill="#7c4724" stroke="#140f0a" strokeWidth="2.5" />
        <path d="M20 9L29 12.5V21C29 26 25 29.5 20 32C15 29.5 11 26 11 21V12.5Z" fill="#4f6d40" />
        <circle cx="20" cy="20" r="4" fill="#fbbf24" stroke="#140f0a" strokeWidth="1.8" />
      </svg>
    );
  }
  if (iconKey === 'helm') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M8 24C8 13 13 8 20 8C27 8 32 13 32 24V29H8Z" fill="#8c3b2b" stroke="#140f0a" strokeWidth="2.4" />
        <rect x="7" y="24" width="26" height="6" rx="2.5" fill="#d9a441" stroke="#140f0a" strokeWidth="2" />
        <circle cx="20" cy="17" r="3.5" fill="#fde047" opacity="0.9" />
      </svg>
    );
  }
  if (iconKey === 'shoulders') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M5 24C5 13 12 10 20 10C28 10 35 13 35 24L30 29H10Z" fill="#5c4033" stroke="#140f0a" strokeWidth="2.4" />
        <path d="M12 15C16 13 24 13 28 15" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (iconKey === 'chest') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M13 7L27 7L34 14L29 20L26 17V34H14V17L11 20L6 14Z" fill="#991b1b" stroke="#140f0a" strokeWidth="2.4" />
        <path d="M14 21H26M14 27H26M20 7V34" stroke="#1b120b" strokeWidth="1.8" opacity="0.45" />
      </svg>
    );
  }
  if (iconKey === 'gloves') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M12 20V11A2.5 2.5 0 0 1 17 11V16V8A2.5 2.5 0 0 1 22 8V16V10A2.5 2.5 0 0 1 27 10V26L23 33H14L10 24Z" fill="#8b5a2b" stroke="#140f0a" strokeWidth="2.2" />
      </svg>
    );
  }
  if (iconKey === 'belt') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect x="4" y="15" width="32" height="10" rx="3" fill="#7c4724" stroke="#140f0a" strokeWidth="2.3" />
        <rect x="14" y="13" width="12" height="14" rx="2" fill="#fbbf24" stroke="#140f0a" strokeWidth="2.2" />
        <rect x="17" y="16.5" width="6" height="7" fill="#3d2514" />
      </svg>
    );
  }
  if (iconKey === 'legs') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M10 8H30L32 34H22L20 20L18 34H8Z" fill="#4b5563" stroke="#140f0a" strokeWidth="2.4" />
        <line x1="10" y1="13" x2="30" y2="13" stroke="#d9a441" strokeWidth="2" />
      </svg>
    );
  }
  if (iconKey === 'boots') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M12 8H23V22L32 26V33H10V26L12 22Z" fill="#6b4226" stroke="#140f0a" strokeWidth="2.4" />
        <rect x="10" y="30" width="22" height="4" fill="#1f2937" />
      </svg>
    );
  }
  if (iconKey === 'amulet') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M10 7C10 20 30 20 30 7" fill="none" stroke="#d9a441" strokeWidth="2.6" />
        <circle cx="20" cy="24" r="9" fill="#34d399" stroke="#140f0a" strokeWidth="2.4" />
        <circle cx="20" cy="24" r="3" fill="#ecfdf5" />
      </svg>
    );
  }
  if (iconKey === 'ring') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="22" r="10" fill="none" stroke="#f59e0b" strokeWidth="4.5" />
        <circle cx="20" cy="22" r="10" fill="none" stroke="#140f0a" strokeWidth="1.5" />
        <polygon points="20,6 25,12 20,17 15,12" fill="#38bdf8" stroke="#140f0a" strokeWidth="1.8" />
      </svg>
    );
  }
  // Default generic tool/skill emblem
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="14" fill="#334155" stroke="#fbbf24" strokeWidth="2" />
      <path d="M12 26L26 12M19 11L29 11L29 21" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" fill="none" />
    </svg>
  );
};

export const SkillIcon: React.FC<{ iconKey: string; color: string; size?: number }> = ({ iconKey, color, size = 34 }) => {
  const k = iconKey.replace('skill_', '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="0" y="0" width="40" height="40" rx="5" fill="#18120c" />
      <circle cx="20" cy="20" r="14" fill={color} opacity="0.22" />
      {(k === 'cleave' || k === 'hatchet' || k === 'spark') && (
        <path d="M9 31L27 11C33 13 33 21 27 24L18 16" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
      {(k === 'slam' || k === 'frost' || k === 'overload') && (
        <>
          <circle cx="20" cy="22" r="10" fill="none" stroke={color} strokeWidth="3" />
          <path d="M20 6V22M11 13L20 22L29 13" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
        </>
      )}
      {(k === 'bark' || k === 'breath' || k === 'hearth' || k === 'focus') && (
        <path d="M20 7C29 12 31 20 27 29L20 34L13 29C9 20 11 12 20 7Z" fill={color} opacity="0.85" stroke="#140f0a" strokeWidth="2" />
      )}
      {(k === 'charge' || k === 'dash' || k === 'cloudstep' || k === 'gust') && (
        <path d="M7 20H31M22 10L32 20L22 30" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
      {(k === 'thunder' || k === 'storm_arrow' || k === 'coil') && (
        <polygon points="23,5 10,22 20,22 17,35 30,17 20,17" fill={color} stroke="#140f0a" strokeWidth="1.8" />
      )}
      {(k === 'arrow' || k === 'volley' || k === 'tailwind') && (
        <>
          <line x1="7" y1="26" x2="31" y2="12" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="34,10 25,11 29,18" fill={color} />
          {k !== 'arrow' && <line x1="9" y1="31" x2="29" y2="21" stroke={color} strokeWidth="2.4" opacity="0.75" />}
        </>
      )}
      {(k === 'trap' || k === 'turret' || k === 'flare' || k === 'staff') && (
        <>
          <polygon points="20,8 28,22 20,32 12,22" fill={color} opacity="0.85" stroke="#140f0a" strokeWidth="2" />
          <circle cx="20" cy="20" r="3.5" fill="#fff" />
        </>
      )}
    </svg>
  );
};
