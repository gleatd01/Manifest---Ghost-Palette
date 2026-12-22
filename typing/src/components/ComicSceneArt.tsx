import React from 'react';

interface ComicSceneArtProps {
  sceneKey: string;
  bgFrom: string;
  bgTo: string;
}

// Original colorful comic SVG scenes for all 24 panels across the 6 built-in comics.
export const ComicSceneArt: React.FC<ComicSceneArtProps> = ({ sceneKey, bgFrom, bgTo }) => {
  const gradId = `sc_${sceneKey}`;
  const isCloud = sceneKey.startsWith('cloud_');
  const isGarden = sceneKey.startsWith('garden_');
  const isRace = sceneKey.startsWith('race_');
  const isBot = sceneKey.startsWith('bot_');
  const isCamp = sceneKey.startsWith('camp_');

  return (
    <svg viewBox="0 0 280 130" className="h-full w-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgFrom} />
          <stop offset="100%" stopColor={bgTo} />
        </linearGradient>
      </defs>
      <rect width="280" height="130" fill={`url(#${gradId})`} />

      {/* Subtle comic halftone dots */}
      {[28, 76, 124, 172, 220, 258].map((x) => (
        <circle key={x} cx={x} cy={18} r={2} fill="rgba(255,255,255,0.28)" />
      ))}

      {isCloud && (
        <>
          <circle cx="235" cy="34" r="20" fill="#fde047" stroke="#1e293b" strokeWidth="2" />
          <path d="M0 104 Q45 78 90 98 Q145 70 198 96 Q245 76 280 94 L280 130 L0 130 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          {sceneKey !== 'cloud_home' && (
            <g transform={sceneKey === 'cloud_stars' ? 'translate(88,44) rotate(-8)' : 'translate(78,56)'}>
              <rect x="0" y="18" width="96" height="36" rx="8" fill="#f59e0b" stroke="#1e293b" strokeWidth="2.5" />
              <rect x="64" y="2" width="22" height="18" rx="3" fill="#ef4444" stroke="#1e293b" strokeWidth="2" />
              <rect x="14" y="27" width="20" height="16" rx="3" fill="#e0f2fe" stroke="#1e293b" strokeWidth="2" />
              <rect x="44" y="27" width="20" height="16" rx="3" fill="#e0f2fe" stroke="#1e293b" strokeWidth="2" />
              <circle cx="24" cy="56" r="10" fill="#1e293b" />
              <circle cx="72" cy="56" r="10" fill="#1e293b" />
            </g>
          )}
          {sceneKey === 'cloud_home' && (
            <g transform="translate(105,64)">
              <ellipse cx="35" cy="40" rx="34" ry="12" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
              <ellipse cx="35" cy="30" rx="22" ry="8" fill="#d97706" stroke="#1e293b" strokeWidth="2" />
              <ellipse cx="35" cy="22" rx="22" ry="8" fill="#f59e0b" stroke="#1e293b" strokeWidth="2" />
              <circle cx="35" cy="18" r="5" fill="#fef08a" />
            </g>
          )}
        </>
      )}

      {isGarden && (
        <>
          <rect x="0" y="92" width="280" height="38" fill="#65a30d" stroke="#1e293b" strokeWidth="2" />
          {[18, 52, 86, 120, 154, 188, 222, 256].map((x) => (
            <rect key={x} x={x} y="68" width="12" height="30" rx="2" fill="#92400e" stroke="#1e293b" strokeWidth="1.8" />
          ))}
          {/* Giant Carrot */}
          <g transform={sceneKey === 'garden_pop' ? 'translate(135,28) rotate(18)' : 'translate(120,42)'}>
            <path d="M18 0C10 -16 2 -14 8 -2M20 0C22 -18 32 -16 26 -2" stroke="#15803d" strokeWidth="5" strokeLinecap="round" fill="none" />
            <polygon points="4,0 36,0 20,68" fill="#f97316" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
          {/* Rabbit silhouette */}
          <g transform="translate(55,66)">
            <ellipse cx="14" cy="24" rx="11" ry="15" fill="#fef3c7" stroke="#1e293b" strokeWidth="2" />
            <circle cx="14" cy="8" r="8" fill="#fef3c7" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="10" cy="-3" rx="3" ry="8" fill="#fbcfe8" stroke="#1e293b" strokeWidth="1.8" />
            <ellipse cx="18" cy="-3" rx="3" ry="8" fill="#fbcfe8" stroke="#1e293b" strokeWidth="1.8" />
          </g>
        </>
      )}

      {isRace && (
        <>
          <rect x="0" y="92" width="280" height="38" fill="#4ade80" stroke="#1e293b" strokeWidth="2" />
          <line x1="0" y1="108" x2="280" y2="108" stroke="#fef9c3" strokeWidth="3" strokeDasharray="10 8" />
          {sceneKey === 'race_finish' && (
            <rect x="220" y="34" width="12" height="68" fill="#1e293b" />
          )}
          {/* Tortoise */}
          <g transform="translate(55,76)">
            <ellipse cx="22" cy="18" rx="22" ry="14" fill="#15803d" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="48" cy="18" r="8" fill="#86efac" stroke="#1e293b" strokeWidth="2" />
            <circle cx="51" cy="16" r="1.8" fill="#0f172a" />
          </g>
          {/* Hare */}
          <g transform={sceneKey === 'race_laces' ? 'translate(158,64) rotate(24)' : 'translate(150,58)'}>
            <ellipse cx="18" cy="24" rx="13" ry="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="20" cy="8" r="9" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="14" cy="-5" rx="3.2" ry="10" fill="#fed7aa" stroke="#1e293b" strokeWidth="1.8" />
            <ellipse cx="24" cy="-5" rx="3.2" ry="10" fill="#fed7aa" stroke="#1e293b" strokeWidth="1.8" />
            <rect x="10" y="37" width="14" height="7" rx="3" fill="#ef4444" stroke="#1e293b" strokeWidth="1.8" />
          </g>
        </>
      )}

      {isBot && (
        <>
          <rect x="0" y="96" width="280" height="34" fill="#312e81" stroke="#1e293b" strokeWidth="2" />
          {/* Friendly Key Bots */}
          <g transform="translate(58,48)">
            <rect x="0" y="8" width="44" height="40" rx="10" fill="#22c55e" stroke="#1e293b" strokeWidth="2.5" />
            <rect x="8" y="16" width="28" height="16" rx="4" fill="#e0f2fe" stroke="#1e293b" strokeWidth="1.8" />
            <text x="17" y="29" fontSize="14" fontWeight="900" fill="#0f172a">F</text>
            <line x1="22" y1="8" x2="22" y2="-4" stroke="#1e293b" strokeWidth="2.5" />
            <circle cx="22" cy="-6" r="4" fill="#fde047" stroke="#1e293b" strokeWidth="1.8" />
          </g>
          <g transform="translate(174,48)">
            <rect x="0" y="8" width="44" height="40" rx="10" fill="#06b6d4" stroke="#1e293b" strokeWidth="2.5" />
            <rect x="8" y="16" width="28" height="16" rx="4" fill="#e0f2fe" stroke="#1e293b" strokeWidth="1.8" />
            <text x="18" y="29" fontSize="14" fontWeight="900" fill="#0f172a">J</text>
            <line x1="22" y1="8" x2="22" y2="-4" stroke="#1e293b" strokeWidth="2.5" />
            <circle cx="22" cy="-6" r="4" fill="#fb7185" stroke="#1e293b" strokeWidth="1.8" />
          </g>
          <path d="M106 72 Q140 50 170 72" stroke="#fde047" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}

      {isCamp && (
        <>
          <polygon points="36,96 62,36 88,96" fill="#15803d" stroke="#1e293b" strokeWidth="2" />
          <polygon points="196,96 226,28 256,96" fill="#166534" stroke="#1e293b" strokeWidth="2" />
          <rect x="0" y="94" width="280" height="36" fill="#78350f" stroke="#1e293b" strokeWidth="2" />
          {/* Campfire */}
          <path d="M128 96 Q140 62 152 96 Z" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
          <path d="M134 96 Q140 74 146 96 Z" fill="#fde047" />
          {/* Flying pancake */}
          <ellipse
            cx={sceneKey === 'camp_flip' ? 140 : 120}
            cy={sceneKey === 'camp_flip' ? 32 : 64}
            rx="22"
            ry="8"
            fill="#d97706"
            stroke="#1e293b"
            strokeWidth="2.2"
          />
          <circle cx="115" cy={sceneKey === 'camp_flip' ? 30 : 62} r="2.5" fill="#1d4ed8" />
        </>
      )}

      {!isCloud && !isGarden && !isRace && !isBot && !isCamp && (
        <>
          {/* Moonbeam Hollow Owl Detective scenes */}
          <circle cx="222" cy="30" r="18" fill="#fef08a" stroke="#1e293b" strokeWidth="2" />
          <rect x="0" y="94" width="280" height="36" fill="#14532d" stroke="#1e293b" strokeWidth="2" />
          <rect x="92" y="26" width="96" height="72" rx="14" fill="#92400e" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="116" y="48" width="48" height="48" rx="18" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="140" cy="70" r="10" fill="#7c3aed" stroke="#1e293b" strokeWidth="2" />
          <text x="135" y="75" fontSize="12" fontWeight="900" fill="#fef08a">?</text>
        </>
      )}
    </svg>
  );
};
