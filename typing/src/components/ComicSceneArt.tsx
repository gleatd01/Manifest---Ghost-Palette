import React from 'react';

interface ComicSceneArtProps {
  sceneKey: string;
  bgFrom: string;
  bgTo: string;
}

// Original colorful comic SVG scenes covering all 20 built-in comic issues.
export const ComicSceneArt: React.FC<ComicSceneArtProps> = ({ sceneKey, bgFrom, bgTo }) => {
  const gradId = `sc_${sceneKey}`;
  const isCloud = sceneKey.startsWith('cloud_');
  const isGarden = sceneKey.startsWith('garden_');
  const isRace = sceneKey.startsWith('race_');
  const isBot = sceneKey.startsWith('bot_');
  const isCamp = sceneKey.startsWith('camp_');
  const isCity = sceneKey.startsWith('city_');
  const isVillain = sceneKey.startsWith('villain_');
  const isRoof = sceneKey.startsWith('roof_');
  const isSpace = sceneKey.startsWith('space_');
  const isMech = sceneKey.startsWith('mech_');
  const isSkate = sceneKey.startsWith('skate_');
  const isDragon = sceneKey.startsWith('dragon_');

  return (
    <svg viewBox="0 0 280 130" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgFrom} />
          <stop offset="100%" stopColor={bgTo} />
        </linearGradient>
      </defs>
      <rect width="280" height="130" fill={`url(#${gradId})`} />

      {/* Subtle comic halftone dots */}
      {[24, 68, 112, 156, 200, 244].map((x) => (
        <circle key={x} cx={x} cy={16} r={2} fill="rgba(255,255,255,0.28)" />
      ))}

      {isCloud && (
        <>
          <circle cx="235" cy="34" r="20" fill="#fde047" stroke="#1e293b" strokeWidth="2" />
          <path d="M0 104 Q45 78 90 98 Q145 70 198 96 Q245 76 280 94 L280 130 L0 130 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          {sceneKey !== 'cloud_home' ? (
            <g transform={sceneKey === 'cloud_stars' ? 'translate(88,44) rotate(-8)' : 'translate(78,56)'}>
              <rect x="0" y="18" width="96" height="36" rx="8" fill="#f59e0b" stroke="#1e293b" strokeWidth="2.5" />
              <rect x="64" y="2" width="22" height="18" rx="3" fill="#ef4444" stroke="#1e293b" strokeWidth="2" />
              <rect x="14" y="27" width="20" height="16" rx="3" fill="#e0f2fe" stroke="#1e293b" strokeWidth="2" />
              <rect x="44" y="27" width="20" height="16" rx="3" fill="#e0f2fe" stroke="#1e293b" strokeWidth="2" />
              <circle cx="24" cy="56" r="10" fill="#1e293b" />
              <circle cx="72" cy="56" r="10" fill="#1e293b" />
            </g>
          ) : (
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
          <g transform={sceneKey === 'garden_pop' ? 'translate(135,28) rotate(18)' : 'translate(120,42)'}>
            <path d="M18 0C10 -16 2 -14 8 -2M20 0C22 -18 32 -16 26 -2" stroke="#15803d" strokeWidth="5" strokeLinecap="round" fill="none" />
            <polygon points="4,0 36,0 20,68" fill="#f97316" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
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
          {sceneKey === 'race_finish' && <rect x="220" y="34" width="12" height="68" fill="#1e293b" />}
          <g transform="translate(55,76)">
            <ellipse cx="22" cy="18" rx="22" ry="14" fill="#15803d" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="48" cy="18" r="8" fill="#86efac" stroke="#1e293b" strokeWidth="2" />
            <circle cx="51" cy="16" r="1.8" fill="#0f172a" />
          </g>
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
          <path d="M128 96 Q140 62 152 96 Z" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
          <path d="M134 96 Q140 74 146 96 Z" fill="#fde047" />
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

      {isCity && (
        <>
          {/* Action speed lines */}
          <line x1="0" y1="22" x2="280" y2="54" stroke="rgba(255,255,255,0.28)" strokeWidth="3" />
          <line x1="0" y1="54" x2="280" y2="18" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {/* Skyline silhouettes */}
          {[
            { x: 10, w: 38, h: 68 },
            { x: 52, w: 46, h: 86 },
            { x: 104, w: 34, h: 62 },
            { x: 146, w: 48, h: 92 },
            { x: 202, w: 36, h: 74 },
            { x: 242, w: 34, h: 58 }
          ].map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={130 - b.h} width={b.w} height={b.h} fill="#1e293b" />
              <rect x={b.x + 8} y={138 - b.h} width="6" height="8" fill="#fde047" opacity="0.8" />
              <rect x={b.x + 20} y={152 - b.h} width="6" height="8" fill="#38bdf8" opacity="0.8" />
            </g>
          ))}
          {sceneKey === 'city_boom' ? (
            <polygon points="140,14 152,44 186,38 160,60 184,84 150,74 140,104 128,74 96,84 118,60 94,38 128,44" fill="#fde047" stroke="#e11d48" strokeWidth="3" />
          ) : (
            <g transform="translate(112,38)">
              {/* Hero flying silhouette with flowing cape */}
              <path d="M8 22L-24 12L-14 34L12 36Z" fill="#ef4444" stroke="#1e293b" strokeWidth="2" />
              <ellipse cx="24" cy="24" rx="18" ry="11" fill="#22c55e" stroke="#1e293b" strokeWidth="2.4" />
              <circle cx="42" cy="18" r="10" fill="#fde6c4" stroke="#1e293b" strokeWidth="2.2" />
              <path d="M35 14Q44 7 50 15" fill="#1e293b" />
            </g>
          )}
        </>
      )}

      {isVillain && (
        <>
          <line x1="0" y1="30" x2="280" y2="95" stroke="rgba(255,255,255,0.22)" strokeWidth="4" />
          <line x1="0" y1="88" x2="280" y2="18" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
          {sceneKey.includes('golem') || sceneKey.includes('peel') ? (
            <g transform="translate(96,24)">
              <rect x="0" y="18" width="84" height="84" rx="8" fill="#fde047" stroke="#1e293b" strokeWidth="3" />
              <rect x="10" y="28" width="22" height="16" fill="#fef9c3" stroke="#1e293b" strokeWidth="2" />
              <rect x="52" y="28" width="22" height="16" fill="#fef9c3" stroke="#1e293b" strokeWidth="2" />
              <circle cx="22" cy="36" r="4" fill="#0f172a" />
              <circle cx="62" cy="36" r="4" fill="#0f172a" />
              <path d="M22 72Q42 58 62 72" stroke="#1e293b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </g>
          ) : sceneKey.includes('frost') || sceneKey.includes('melt') ? (
            <g>
              <polygon points="40,130 68,26 96,130" fill="#bae6fd" stroke="#0369a1" strokeWidth="2.5" />
              <polygon points="108,130 144,18 180,130" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
              <polygon points="188,130 218,34 248,130" fill="#7dd3fc" stroke="#0369a1" strokeWidth="2.5" />
            </g>
          ) : (
            <g>
              <polygon points="48,118 82,42 116,118" fill="#312e81" stroke="#1e293b" strokeWidth="2.5" />
              <polygon points="118,62 252,22 252,84" fill="#f0abfc" opacity="0.65" />
              <polygon points="124,62 195,46 184,64 252,48 188,82 196,62" fill="#fde047" stroke="#1e293b" strokeWidth="1.8" />
              <circle cx="82" cy="40" r="14" fill="#a855f7" stroke="#1e293b" strokeWidth="2.5" />
            </g>
          )}
        </>
      )}

      {isRoof && (
        <>
          <rect x="0" y="96" width="94" height="34" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <rect x="184" y="88" width="96" height="42" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          {/* Grappling vine line */}
          <path d="M18 0 Q130 78 260 12" stroke="#fef08a" strokeWidth="3.5" fill="none" strokeDasharray="6 2" />
          {sceneKey.includes('clock') ? (
            <g transform="translate(114,24)">
              <rect x="0" y="20" width="52" height="86" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="26" cy="40" r="21" fill="#fffdf7" stroke="#0f172a" strokeWidth="3" />
              <line x1="26" y1="40" x2="26" y2="25" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
              <line x1="26" y1="40" x2="38" y2="40" stroke="#e11d48" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ) : (
            <g transform="translate(118,46)">
              <circle cx="22" cy="14" r="10" fill="#ef4444" stroke="#0f172a" strokeWidth="2.2" />
              <ellipse cx="22" cy="36" rx="11" ry="15" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2.2" />
              <circle cx="19" cy="13" r="2.2" fill="#fff" />
              <circle cx="26" cy="13" r="2.2" fill="#fff" />
            </g>
          )}
        </>
      )}

      {isSpace && (
        <>
          {[18, 46, 84, 128, 174, 212, 248, 266].map((x, i) => (
            <circle key={x} cx={x} cy={14 + ((i * 29) % 72)} r={i % 2 === 0 ? 2.2 : 1.4} fill="#fef9c3" />
          ))}
          {/* Ringed planet */}
          <g transform="translate(216,42)">
            <ellipse cx="0" cy="0" rx="34" ry="8" fill="none" stroke="#fde047" strokeWidth="3.5" transform="rotate(-14)" />
            <circle cx="0" cy="0" r="18" fill="#a855f7" stroke="#0f172a" strokeWidth="2" />
          </g>
          {/* Rocket */}
          <g transform={sceneKey === 'space_magnet' ? 'translate(84,42) rotate(-32)' : 'translate(76,56) rotate(-12)'}>
            <polygon points="0,12 18,0 54,0 74,12 54,24 18,24" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.2" />
            <polygon points="-14,12 0,4 0,20" fill="#fb923c" />
            <circle cx="42" cy="12" r="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        </>
      )}

      {isMech && (
        <>
          <rect x="0" y="98" width="280" height="32" fill="#78350f" stroke="#1e293b" strokeWidth="2" />
          <polygon points="18,98 44,44 70,98" fill="#15803d" stroke="#1e293b" strokeWidth="2" />
          <polygon points="210,98 238,34 266,98" fill="#166534" stroke="#1e293b" strokeWidth="2" />
          {sceneKey === 'mech_race' && (
            <ellipse cx="140" cy="54" rx="22" ry="34" fill="none" stroke="#fde047" strokeWidth="5" />
          )}
          {/* Copper Acorn Jetpack hero */}
          <g transform="translate(114,34)">
            <rect x="-8" y="22" width="12" height="24" rx="4" fill="#94a3b8" stroke="#0f172a" strokeWidth="2" />
            <polygon points="-5,46 1,46 -2,66" fill="#fb923c" />
            <ellipse cx="22" cy="36" rx="18" ry="20" fill="#d97706" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M8 22Q22 4 36 22Z" fill="#78350f" stroke="#0f172a" strokeWidth="2.2" />
            <rect x="12" y="28" width="20" height="8" rx="3" fill="#67e8f9" stroke="#0f172a" strokeWidth="1.8" />
          </g>
        </>
      )}

      {isSkate && (
        <>
          <path d="M0 98 Q140 82 280 98 L280 130 L0 130 Z" fill="#1e293b" />
          <path d="M22 92 Q92 66 154 78" stroke="#38bdf8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M40 98 Q106 76 164 84" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" />
          <g transform="translate(120,56) rotate(-14)">
            <rect x="0" y="18" width="68" height="10" rx="5" fill="#06b6d4" stroke="#0f172a" strokeWidth="2.4" />
            <circle cx="14" cy="32" r="5" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="54" cy="32" r="5" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="34" cy="2" r="10" fill="#f472b6" stroke="#0f172a" strokeWidth="2.2" />
          </g>
        </>
      )}

      {isDragon && (
        <>
          <ellipse cx="66" cy="96" rx="44" ry="14" fill="#16a34a" stroke="#1e293b" strokeWidth="2.2" />
          <ellipse cx="218" cy="84" rx="48" ry="15" fill="#22c55e" stroke="#1e293b" strokeWidth="2.2" />
          <g transform="translate(106,30)">
            <path d="M22 24 L-8 8 L4 34 Z" fill="#34d399" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="34" cy="30" rx="22" ry="13" fill="#10b981" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="58" cy="22" r="10" fill="#10b981" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="62" cy="20" r="2" fill="#0f172a" />
            <rect x="24" y="48" width="18" height="16" rx="2" fill="#fde047" stroke="#1e293b" strokeWidth="2" />
            <line x1="33" y1="42" x2="33" y2="48" stroke="#1e293b" strokeWidth="2" />
          </g>
        </>
      )}

      {!isCloud && !isGarden && !isRace && !isBot && !isCamp && !isCity && !isVillain && !isRoof && !isSpace && !isMech && !isSkate && !isDragon && (
        <>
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
