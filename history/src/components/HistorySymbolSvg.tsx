import React from 'react';
import type { SymbolIconId } from '../types/history';

interface Props {
  symbol: SymbolIconId;
  size?: number;
}

/**
 * Crisp zero-dependency inline SVG historical icons for K-12 lessons & visual matching.
 */
export const HistorySymbolSvg: React.FC<Props> = ({ symbol, size = 56 }) => {
  switch (symbol) {
    case 'flag':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="4" height="46" rx="2" fill="#d97706" />
          <rect x="10" y="12" width="46" height="30" rx="3" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <rect x="10" y="12" width="46" height="4.5" fill="#dc2626" />
          <rect x="10" y="21" width="46" height="4.5" fill="#dc2626" />
          <rect x="10" y="30" width="46" height="4.5" fill="#dc2626" />
          <rect x="10" y="38" width="46" height="4" fill="#dc2626" />
          <rect x="10" y="12" width="21" height="17" fill="#1d4ed8" />
          <circle cx="15" cy="17" r="1.4" fill="#fff" />
          <circle cx="21" cy="17" r="1.4" fill="#fff" />
          <circle cx="27" cy="17" r="1.4" fill="#fff" />
          <circle cx="18" cy="22" r="1.4" fill="#fff" />
          <circle cx="24" cy="22" r="1.4" fill="#fff" />
          <circle cx="15" cy="26" r="1.4" fill="#fff" />
          <circle cx="21" cy="26" r="1.4" fill="#fff" />
          <circle cx="27" cy="26" r="1.4" fill="#fff" />
        </svg>
      );
    case 'eagle':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M8 28C16 20 26 22 32 30C38 22 48 20 56 28C49 36 41 40 32 42C23 40 15 36 8 28Z" fill="#78350f" stroke="#fbbf24" strokeWidth="1.8" />
          <circle cx="32" cy="24" r="9" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M32 25L39 27L32 30Z" fill="#f59e0b" />
          <circle cx="29" cy="22" r="1.6" fill="#0f172a" />
          <path d="M25 41L22 50M39 41L42 50" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'bell':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="16" y="10" width="32" height="7" rx="3" fill="#78350f" />
          <path d="M22 17C20 28 15 38 12 45H52C49 38 44 28 42 17H22Z" fill="#d97706" stroke="#fde047" strokeWidth="2" />
          <path d="M35 28L32 36L36 45" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="49" r="5" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
        </svg>
      );
    case 'statue':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M22 56L26 28H38L42 56H22Z" fill="#2dd4bf" stroke="#0f766e" strokeWidth="2" />
          <circle cx="32" cy="22" r="7" fill="#5eead4" stroke="#0f766e" strokeWidth="1.8" />
          <path d="M24 18L20 12M28 15L27 9M32 14V8M36 15L37 9M40 18L44 12" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" />
          <path d="M38 28L47 14" stroke="#2dd4bf" strokeWidth="4" strokeLinecap="round" />
          <circle cx="48" cy="11" r="4" fill="#fde047" />
        </svg>
      );
    case 'ship':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <line x1="32" y1="10" x2="32" y2="42" stroke="#92400e" strokeWidth="3" />
          <path d="M32 13C44 18 46 28 45 36H32V13Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          <path d="M30 16C20 20 18 28 19 36H30V16Z" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" />
          <path d="M12 40H52L46 52H18L12 40Z" fill="#78350f" stroke="#f59e0b" strokeWidth="1.8" />
          <path d="M8 54C16 51 24 57 32 54C40 51 48 57 56 54" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'scroll':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" rx="5" fill="#fef3c7" stroke="#b45309" strokeWidth="2.2" />
          <line x1="21" y1="20" x2="43" y2="20" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="21" y1="28" x2="43" y2="28" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="21" y1="36" x2="38" y2="36" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="41" cy="44" r="5" fill="#dc2626" />
        </svg>
      );
    case 'capitol':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M20 30C20 20 25 14 32 14C39 14 44 20 44 30H20Z" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
          <line x1="32" y1="8" x2="32" y2="14" stroke="#facc15" strokeWidth="2.5" />
          <rect x="10" y="30" width="44" height="22" rx="2" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
          <line x1="18" y1="34" x2="18" y2="48" stroke="#64748b" strokeWidth="3" />
          <line x1="27" y1="34" x2="27" y2="48" stroke="#64748b" strokeWidth="3" />
          <line x1="37" y1="34" x2="37" y2="48" stroke="#64748b" strokeWidth="3" />
          <line x1="46" y1="34" x2="46" y2="48" stroke="#64748b" strokeWidth="3" />
          <rect x="8" y="52" width="48" height="4" rx="2" fill="#94a3b8" />
        </svg>
      );
    case 'wagon':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M12 36C12 20 20 14 32 14C44 14 52 20 52 36H12Z" fill="#fef9c3" stroke="#b45309" strokeWidth="2" />
          <rect x="10" y="36" width="44" height="10" rx="2" fill="#92400e" />
          <circle cx="20" cy="48" r="7" fill="#78350f" stroke="#fbbf24" strokeWidth="2.2" />
          <circle cx="44" cy="48" r="7" fill="#78350f" stroke="#fbbf24" strokeWidth="2.2" />
        </svg>
      );
    case 'train':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="12" y="22" width="38" height="22" rx="4" fill="#334155" stroke="#38bdf8" strokeWidth="2" />
          <rect x="38" y="13" width="8" height="9" rx="1" fill="#475569" />
          <circle cx="45" cy="9" r="3.5" fill="#cbd5e1" opacity="0.8" />
          <rect x="16" y="26" width="10" height="8" rx="1.5" fill="#fde047" />
          <circle cx="21" cy="48" r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx="42" cy="48" r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.2" />
        </svg>
      );
    case 'scales':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <line x1="32" y1="12" x2="32" y2="52" stroke="#facc15" strokeWidth="3.5" />
          <line x1="14" y1="20" x2="50" y2="20" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 20L9 34H19L14 20Z" fill="none" stroke="#fde047" strokeWidth="1.8" />
          <path d="M50 20L45 34H55L50 20Z" fill="none" stroke="#fde047" strokeWidth="1.8" />
          <path d="M8 34C8 39 20 39 20 34H8Z" fill="#f59e0b" />
          <path d="M44 34C44 39 56 39 56 34H44Z" fill="#f59e0b" />
          <rect x="20" y="50" width="24" height="5" rx="2" fill="#d97706" />
        </svg>
      );
    case 'rocket':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M32 8C40 16 42 28 42 40H22C22 28 24 16 32 8Z" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="32" cy="25" r="5" fill="#0ea5e9" stroke="#fff" strokeWidth="1.8" />
          <path d="M22 34L14 44H22V34ZM42 34L50 44H42V34Z" fill="#ef4444" />
          <path d="M27 42L32 56L37 42H27Z" fill="#facc15" />
        </svg>
      );
    case 'globe':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#0284c7" stroke="#7dd3fc" strokeWidth="2.2" />
          <ellipse cx="32" cy="32" rx="11" ry="22" stroke="#bae6fd" strokeWidth="1.5" />
          <line x1="10" y1="32" x2="54" y2="32" stroke="#bae6fd" strokeWidth="1.5" />
          <path d="M18 20C22 24 27 21 28 27C25 32 20 33 17 28Z" fill="#34d399" />
          <path d="M36 22C42 20 47 26 44 34C39 36 35 31 36 22Z" fill="#34d399" />
        </svg>
      );
    case 'compass':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#1e293b" stroke="#facc15" strokeWidth="2.5" />
          <polygon points="32,14 37,32 32,29 27,32" fill="#ef4444" />
          <polygon points="32,50 37,32 32,35 27,32" fill="#e2e8f0" />
          <circle cx="32" cy="32" r="3" fill="#facc15" />
        </svg>
      );
  }
};
