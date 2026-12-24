import { AvatarSeed } from '../types/game';
import { getRealmByIndex } from '../data/realms';

interface CultivatorPortraitProps {
  avatar: AvatarSeed;
  realmIndex: number;
  physiqueIds?: string[];
  size?: number;
  isDeceased?: boolean;
  uid: string;
}

export function CultivatorPortrait({
  avatar,
  realmIndex,
  physiqueIds = [],
  size = 64,
  isDeceased = false,
  uid
}: CultivatorPortraitProps) {
  const realm = getRealmByIndex(realmIndex);
  const hasDualPupils = physiqueIds.includes('dual_pupils');
  const hasEternal = physiqueIds.includes('eternal_immortal_physique');
  const hasSwordHeart = physiqueIds.includes('heavenly_sword_heart');
  const hasChaos = physiqueIds.includes('chaos_dao_embryo');
  const showHalo = realmIndex >= 5 || hasEternal || hasChaos || avatar.ornament === 'halo';

  const auraGradId = `aura_${uid}`;
  const clipId = `clip_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${isDeceased ? 'opacity-90' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraGradId} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor={hasEternal ? '#fde68a' : realm.auraHex} stopOpacity="0.32" />
          <stop offset="72%" stopColor={realm.auraHex} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#f4f1ea" stopOpacity="0.96" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="44" />
        </clipPath>
      </defs>

      {/* Outer ink ring */}
      <circle cx="50" cy="50" r="47" fill={`url(#${auraGradId})`} stroke={hasEternal ? '#d6a442' : hasChaos ? '#7e3af2' : realm.auraHex} strokeWidth={realmIndex >= 7 ? 3 : 2} />

      {/* Inner dashed meridian halo for higher realms */}
      {showHalo && (
        <circle
          cx="50"
          cy="50"
          r="39"
          fill="none"
          stroke={hasEternal ? '#d6a442' : realm.auraHex}
          strokeWidth="1.2"
          strokeDasharray="4 3"
          opacity="0.72"
        />
      )}

      {/* Subtle sword silhouette behind Heavenly Sword Heart */}
      {hasSwordHeart && (
        <g clipPath={`url(#${clipId})`} opacity="0.38">
          <line x1="20" y1="82" x2="80" y2="18" stroke="#7e3af2" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="29" y1="68" x2="38" y2="77" stroke="#d6a442" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      <g clipPath={`url(#${clipId})`}>
        {/* Flowing misty clouds inside portrait */}
        <path d="M5 72 Q25 60 48 68 T96 64 L96 98 L5 98 Z" fill={realm.auraHex} opacity="0.12" />

        {/* Back Hair */}
        {avatar.hairStyle === 0 && (
          <path d="M26 42 Q22 72 28 90 L72 90 Q78 72 74 42 Z" fill={avatar.hairColor} />
        )}
        {avatar.hairStyle === 1 && (
          <path d="M27 38 Q22 65 25 84 L75 84 Q78 65 73 38 Z" fill={avatar.hairColor} />
        )}
        {avatar.hairStyle === 2 && (
          <>
            <path d="M25 40 Q18 68 24 88 L76 88 Q82 68 75 40 Z" fill={avatar.hairColor} />
            <circle cx="50" cy="19" r="9.5" fill={avatar.hairColor} />
          </>
        )}
        {avatar.hairStyle === 3 && (
          <path d="M26 40 Q25 66 30 82 L70 82 Q75 66 74 40 Z" fill={avatar.hairColor} />
        )}

        {/* Outer Hanfu Robe */}
        <path
          d="M14 98 C16 74 30 66 50 66 C70 66 84 74 86 98 Z"
          fill={avatar.robeColor}
          stroke="#1f2421"
          strokeWidth="1.5"
        />
        {/* Cross-collar robe lapel */}
        <path d="M36 67 L50 86 L64 67" fill="#f4f1ea" opacity="0.92" />
        <path d="M39 67 L54 88" stroke={avatar.robeTrim} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M61 67 L46 88" stroke={avatar.robeTrim} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M35 90 Q50 85 65 90 L67 98 L33 98 Z" fill={avatar.robeTrim} opacity="0.35" />

        {/* Neck */}
        <rect x="44" y="57" width="12" height="12" rx="5" fill={avatar.skinTone} />

        {/* Face (stylized chibi/anime proportions) */}
        <ellipse cx="50" cy="45" rx="18" ry="19.5" fill={avatar.skinTone} stroke="#2d332f" strokeWidth="1.2" />

        {/* Soft cheeks */}
        <ellipse cx="38" cy="50" rx="3.8" ry="2.2" fill="#e5989b" opacity="0.28" />
        <ellipse cx="62" cy="50" rx="3.8" ry="2.2" fill="#e5989b" opacity="0.28" />

        {/* Eyes */}
        {avatar.expression === 'serene' ? (
          <>
            <path d="M38 46 Q42 42 46 46" fill="none" stroke="#1f2421" strokeWidth="2" strokeLinecap="round" />
            <path d="M54 46 Q58 42 62 46" fill="none" stroke="#1f2421" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="42" cy="45.5" rx="3.3" ry="3.8" fill={hasDualPupils ? '#4c1d95' : '#1f2421'} />
            <ellipse cx="58" cy="45.5" rx="3.3" ry="3.8" fill={hasDualPupils ? '#4c1d95' : '#1f2421'} />
            {hasDualPupils ? (
              <>
                <circle cx="41" cy="45.5" r="1.2" fill="#fde047" />
                <circle cx="43.2" cy="45.5" r="1.1" fill="#c4b5fd" />
                <circle cx="57" cy="45.5" r="1.2" fill="#fde047" />
                <circle cx="59.2" cy="45.5" r="1.1" fill="#c4b5fd" />
              </>
            ) : (
              <>
                <circle cx="40.9" cy="44.2" r="1.1" fill="#ffffff" />
                <circle cx="56.9" cy="44.2" r="1.1" fill="#ffffff" />
              </>
            )}
          </>
        )}

        {/* Eyebrows */}
        {avatar.expression === 'fierce' ? (
          <>
            <line x1="37" y1="39.5" x2="46" y2="41.2" stroke={avatar.hairColor} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="63" y1="39.5" x2="54" y2="41.2" stroke={avatar.hairColor} strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M37 40.5 Q42 38.5 46 40.5" fill="none" stroke={avatar.hairColor} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M54 40.5 Q58 38.5 63 40.5" fill="none" stroke={avatar.hairColor} strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}

        {/* Forehead Dao Mark for higher realms or rare bloodlines */}
        {(realmIndex >= 4 || hasDualPupils || hasChaos) && (
          <path
            d="M50 32.5 L52 36 L50 39 L48 36 Z"
            fill={hasEternal ? '#d6a442' : hasDualPupils ? '#7e3af2' : '#b53a2d'}
          />
        )}

        {/* Gentle mouth */}
        <path
          d={avatar.expression === 'fierce' ? 'M46 54.5 L54 54.5' : 'M46 53.5 Q50 56.5 54 53.5'}
          fill="none"
          stroke="#6b443c"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Front Hair Bangs */}
        <path
          d="M30 40 C31 24 41 20 50 20 C59 20 69 24 70 40 C66 32 61 29 56 33 C52 28 47 28 44 33 C39 29 34 32 30 40 Z"
          fill={avatar.hairColor}
        />

        {/* Topknot / Hairpin / Crown / Ribbon ornaments */}
        {avatar.ornament === 'crown' && (
          <g>
            <circle cx="50" cy="18" r="7.5" fill={avatar.hairColor} />
            <path d="M41 21 L44 13 L50 17 L56 13 L59 21 Z" fill="#d6a442" stroke="#78350f" strokeWidth="0.9" />
          </g>
        )}
        {avatar.ornament === 'pin' && (
          <g>
            <line x1="33" y1="22" x2="68" y2="16" stroke="#d6a442" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="67" cy="16" r="3" fill="#1f7a5c" stroke="#f4f1ea" strokeWidth="0.9" />
          </g>
        )}
        {avatar.ornament === 'ribbon' && (
          <g>
            <path d="M42 21 Q50 15 58 21" fill="none" stroke={avatar.robeTrim} strokeWidth="3" strokeLinecap="round" />
            <path d="M58 21 Q66 25 70 33" fill="none" stroke={avatar.robeTrim} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* Subtle corner spirit dot on active/eternal immortals */}
      {isDeceased && (
        <circle cx="80" cy="20" r="6" fill="#373d38" stroke="#f4f1ea" strokeWidth="1.4" />
      )}
      {isDeceased && (
        <text x="80" y="23" textAnchor="middle" fill="#e6e2d8" fontSize="7" fontWeight="700">
          ✦
        </text>
      )}
    </svg>
  );
}
