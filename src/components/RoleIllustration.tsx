import React from 'react';
import { RoleIconId } from '../shared/feignRoles';

interface RoleIllustrationProps {
  iconId: RoleIconId;
  className?: string;
  isImpostor?: boolean;
}

const OUTLINE = '#1E293B';
const FACE_BG = '#1E293B';
const CHEEK = '#FB7185';

export const RoleIllustration: React.FC<RoleIllustrationProps> = ({
  iconId,
  className = 'h-10 w-10',
  isImpostor = false,
}) => {
  const impAccent = '#DC2626';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {renderIllustration(iconId, isImpostor, impAccent)}
      {isImpostor && (
        <g>
          {/* Subtle cute little devil horns badge for Impostor-aligned flexible roles */}
          <path
            d="M16 14 C13 8 18 6 22 11 Z"
            fill={impAccent}
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M48 14 C51 8 46 6 42 11 Z"
            fill={impAccent}
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
};

function renderIllustration(
  iconId: RoleIconId,
  isImpostor: boolean,
  impAccent: string
): React.ReactNode {
  switch (iconId) {
    // おバカ (dizzy): Chibi character with crooked bucket/propeller & swirl eyes + "?"
    case 'dizzy': {
      const coat = '#F59E0B';
      return (
        <g>
          <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M16 55 C16 40 21 31 32 31 C43 31 48 40 48 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="27" r="13.5" fill="#FDE68A" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="32" cy="28" rx="9.5" ry="7.5" fill={FACE_BG} />
          {/* Swirl / silly eyes */}
          <circle cx="28" cy="27" r="2.6" stroke="#FEF08A" strokeWidth="1.6" />
          <circle cx="28" cy="27" r="0.8" fill="#FEF08A" />
          <circle cx="36" cy="28" r="2.2" stroke="#FEF08A" strokeWidth="1.6" />
          <circle cx="36" cy="28" r="0.7" fill="#FEF08A" />
          <ellipse cx="25.5" cy="31" rx="2" ry="1.1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="38.5" cy="31" rx="2" ry="1.1" fill={CHEEK} opacity="0.85" />
          {/* Silly crooked propeller cap */}
          <path d="M21 18 C23 11 39 10 42 17 Z" fill="#EF4444" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="31" y1="12" x2="30" y2="7" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="30" cy="7" rx="8.5" ry="2" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.8" />
          {/* Floating "?" */}
          <circle cx="51" cy="14" r="6.5" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" />
          <path d="M49.5 12.2 C49.5 10.7 52.8 10.7 52.8 12.4 C52.8 13.5 51 13.8 51 15" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="51" cy="17.1" r="0.9" fill="#D97706" />
        </g>
      );
    }

    // 調査員 (search): Cute little detective with deerstalker cap & big magnifying glass
    case 'search': {
      const coat = isImpostor ? impAccent : '#0284C7';
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M27 32 L31 39 L35 32" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="31" cy="26" r="13" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="27.5" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          <ellipse cx="37" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          {/* Detective cap */}
          <ellipse cx="31" cy="16" rx="15" ry="3.5" fill="#92400E" stroke={OUTLINE} strokeWidth="2.2" />
          <path d="M21 15 C23 7 39 7 41 15 Z" fill="#B45309" stroke={OUTLINE} strokeWidth="2.2" />
          {/* Magnifying glass */}
          <line x1="48" y1="45" x2="55" y2="53" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="44" cy="40" r="8.5" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="2.4" />
          <circle cx="44" cy="40" r="5.5" fill="#BAE6FD" opacity="0.7" />
          <path d="M41 37.5 A4 4 0 0 1 45 36.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }

    // スニッチ (megaphone): Cute informer bird/hood holding a cheerful megaphone
    case 'megaphone': {
      const coat = isImpostor ? impAccent : '#0891B2';
      return (
        <g>
          <ellipse cx="30" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M14 55 C14 40 19 31 30 31 C41 31 46 40 46 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="30" cy="26" r="13" fill="#A5F3FC" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="30" cy="27" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="26.5" cy="26.5" r="2" fill="#FFFFFF" />
          <circle cx="33.5" cy="26.5" r="2" fill="#FFFFFF" />
          <ellipse cx="24" cy="30" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="36" cy="30" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Little reporter beret */}
          <ellipse cx="30" cy="14" rx="11" ry="4" fill="#0E7490" stroke={OUTLINE} strokeWidth="2.1" />
          {/* Megaphone */}
          <path d="M35 39 L51 31 L51 47 L35 42 Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="33" y="42" width="4" height="7" rx="1.5" fill="#EA580C" stroke={OUTLINE} strokeWidth="1.8" />
          {/* Sound lines */}
          <path d="M54 35 L58 33 M55 39 L59 39 M54 43 L58 45" stroke="#0891B2" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    }

    // 監視者 (eye): Cute teal-hooded lookout holding big cozy binoculars
    case 'eye': {
      const coat = isImpostor ? impAccent : '#0D9488';
      return (
        <g>
          <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M16 55 C16 40 21 31 32 31 C43 31 48 40 48 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="26" r="13.5" fill="#99F6E4" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="32" cy="27" rx="9.5" ry="7" fill={FACE_BG} />
          {/* Cute perched owl-like hood ears */}
          <polygon points="21,17 18,9 27,14" fill={coat} stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="43,17 46,9 37,14" fill={coat} stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Big binoculars over eyes */}
          <circle cx="26.5" cy="27" r="6" fill="#334155" stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="37.5" cy="27" r="6" fill="#334155" stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="26.5" cy="27" r="3.8" fill="#5EEAD4" />
          <circle cx="37.5" cy="27" r="3.8" fill="#5EEAD4" />
          <circle cx="25.2" cy="25.8" r="1.4" fill="#FFFFFF" />
          <circle cx="36.2" cy="25.8" r="1.4" fill="#FFFFFF" />
          <rect x="30" y="25" width="4" height="3" fill="#475569" stroke={OUTLINE} strokeWidth="1.5" />
        </g>
      );
    }

    // 追跡者 (footprints): Cute emerald scout with leaf hat & paw/footstep badge + lantern
    case 'footprints': {
      const coat = isImpostor ? impAccent : '#059669';
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="26" r="13" fill="#A7F3D0" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="27" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="26.5" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="26.5" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="30" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="37" cy="30" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Cute scout cap with sprout leaf */}
          <path d="M21 17 C24 11 38 11 41 17 Z" fill="#065F46" stroke={OUTLINE} strokeWidth="2.1" />
          <path d="M31 12 Q32 7 35 6" stroke={OUTLINE} strokeWidth="2" fill="none" />
          <path d="M34 7 C39 3 44 6 41 10 C38 13 34 10 34 7 Z" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.8" />
          {/* Cute glowing paw/footprint token */}
          <circle cx="48" cy="44" r="8.5" fill="#ECFDF5" stroke={OUTLINE} strokeWidth="2.2" />
          <ellipse cx="48" cy="46.5" rx="3.2" ry="2.4" fill="#059669" />
          <circle cx="44.8" cy="42.4" r="1.3" fill="#059669" />
          <circle cx="48" cy="41.4" r="1.3" fill="#059669" />
          <circle cx="51.2" cy="42.4" r="1.3" fill="#059669" />
        </g>
      );
    }

    // 医者 (heart-pulse): Cute healer with nurse cap & cozy pink heart
    case 'heart-pulse': {
      const coat = '#16A34A';
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="27" r="13" fill="#DCFCE7" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="28" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27.5" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27.5" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="37" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Nurse cap with red cross */}
          <path d="M22 16 L24 9 L38 9 L40 16 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M31 10.5 V14.5 M29 12.5 H33" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          {/* Cute big healing heart */}
          <path
            d="M48 49 C48 49 40 44 40 38.5 C40 35.8 42.2 34 44.5 34 C46.2 34 47.4 34.9 48 36 C48.6 34.9 49.8 34 51.5 34 C53.8 34 56 35.8 56 38.5 C56 44 48 49 48 49 Z"
            fill="#FB7185"
            stroke={OUTLINE}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="37.5" r="1.2" fill="#FFE4E6" />
        </g>
      );
    }

    // 警察 (shield-alert): Cute police officer with peaked cap, star badge & whistle
    case 'shield-alert': {
      const coat = isImpostor ? impAccent : '#2563EB';
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="27" r="13" fill="#BFDBFE" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="28" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27.5" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27.5" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          <ellipse cx="37" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          {/* Police cap */}
          <path d="M19 17 L22 8 L40 8 L43 17 Z" fill="#1E3A8A" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="20" y="15.5" width="22" height="3" rx="1.2" fill="#0F172A" />
          <circle cx="31" cy="12" r="2.2" fill="#FACC15" />
          {/* Gold shield badge */}
          <path
            d="M42 36 L54 36 L54 44 C54 49 48 52 48 52 C48 52 42 49 42 44 Z"
            fill="#FACC15"
            stroke={OUTLINE}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="43" r="2.2" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.4" />
        </g>
      );
    }

    // 罠師 (triangle-alert): Cute yellow-helmet craftsman with goggles & cute bear/snap trap
    case 'triangle-alert': {
      const coat = isImpostor ? impAccent : '#CA8A04';
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="27" r="13" fill="#FEF08A" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="28" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27.5" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27.5" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          <ellipse cx="37" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.8" />
          {/* Cute builder helmet + goggles */}
          <path d="M18 19 C20 9 42 9 44 19 Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="23" y="14" width="6.5" height="4.5" rx="1.8" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="32.5" y="14" width="6.5" height="4.5" rx="1.8" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.8" />
          {/* Cute trap icon */}
          <path d="M39 48 C39 41 44 37 48.5 37 C53 37 57 41 57 48 Z" fill="#94A3B8" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M41 48 L43 44 L46 48 L48.5 44 L51 48 L53.5 44 L55.5 48" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
        </g>
      );
    }

    // ベイト (anchor): Cute lime-hooded angler with bucket hat & cute fishing lure
    case 'anchor': {
      const coat = '#65A30D';
      return (
        <g>
          <ellipse cx="30" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M14 55 C14 40 19 31 30 31 C41 31 46 40 46 55 Z" fill={coat} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="30" cy="27" r="13" fill="#D9F99D" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="30" cy="28" rx="9" ry="7" fill={FACE_BG} />
          {/* Cheeky winking expression */}
          <circle cx="26.5" cy="27.5" r="2" fill="#FFFFFF" />
          <path d="M32 27.5 Q34 25.5 36 27.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="24" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="36" cy="31" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Bucket hat */}
          <ellipse cx="30" cy="17" rx="14" ry="3.2" fill="#4D7C0F" stroke={OUTLINE} strokeWidth="2" />
          <path d="M21 16 C22 10 38 10 39 16 Z" fill="#84CC16" stroke={OUTLINE} strokeWidth="2" />
          {/* Fishing rod + golden bait */}
          <path d="M41 44 Q50 26 53 33" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <line x1="53" y1="33" x2="53" y2="43" stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="53" cy="45.5" r="4" fill="#FACC15" stroke={OUTLINE} strokeWidth="2" />
          <circle cx="52" cy="44.5" r="1" fill="#FFFFFF" />
        </g>
      );
    }

    // 殺し屋 (skull): Cute mischievous little crimson wolf-hood character
    case 'skull': {
      return (
        <g>
          <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M16 55 C16 40 21 31 32 31 C43 31 48 40 48 55 Z" fill="#DC2626" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Little wolf ears */}
          <polygon points="19,21 17,9 28,16" fill="#B91C1C" stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round" />
          <polygon points="45,21 47,9 36,16" fill="#B91C1C" stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round" />
          <circle cx="32" cy="27" r="13.5" fill="#EF4444" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="32" cy="28" rx="9.5" ry="7.2" fill={FACE_BG} />
          {/* Mischievous glowing eyes & little fang grin */}
          <circle cx="28" cy="27.2" r="2.1" fill="#FEF08A" />
          <circle cx="36" cy="27.2" r="2.1" fill="#FEF08A" />
          <path d="M25.5 23.5 L30 25.2 M38.5 23.5 L34 25.2" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M29 31.5 Q32 33.5 35 31.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          {/* Cute toy knife/dagger */}
          <path d="M47 45 L55 34 L57 36 L49 47 Z" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="44" y="45" width="5.5" height="3" rx="1" transform="rotate(-40 46 46)" fill="#78350F" stroke={OUTLINE} strokeWidth="1.6" />
        </g>
      );
    }

    // 偽装屋 (theater): Cute orange trickster holding a smiling theatrical mask
    case 'theater': {
      return (
        <g>
          <ellipse cx="31" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill="#EA580C" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="26" r="13" fill="#FDBA74" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="27.5" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Cute striped magician/trickster hat */}
          <path d="M22 16 L24 8 L38 8 L40 16 Z" fill="#7C2D12" stroke={OUTLINE} strokeWidth="2.1" />
          <ellipse cx="31" cy="16" rx="13" ry="3" fill="#C2410C" stroke={OUTLINE} strokeWidth="2" />
          {/* Smiling comedy mask */}
          <path
            d="M40 34 C40 32 56 32 56 34 L56 42 C56 48 48 51 48 51 C48 51 40 48 40 42 Z"
            fill="#FFFFFF"
            stroke={OUTLINE}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M43.5 39 Q45 37.5 46.5 39 M49.5 39 Q51 37.5 52.5 39" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M44.5 43.5 Q48 46.5 51.5 43.5" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }

    // 掃除屋 (spray-can): Cute bandana cleaner holding a bubbly mop/broom
    case 'spray-can': {
      return (
        <g>
          <ellipse cx="30" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M14 55 C14 40 19 31 30 31 C41 31 46 40 46 55 Z" fill="#B91C1C" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="30" cy="27" r="13" fill="#FCA5A5" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="30" cy="28" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="26.5" cy="27.5" r="2" fill="#FFFFFF" />
          <circle cx="33.5" cy="27.5" r="2" fill="#FFFFFF" />
          {/* Cute bandana */}
          <path d="M18 20 C21 12 39 12 42 20 Z" fill="#F87171" stroke={OUTLINE} strokeWidth="2.1" />
          {/* Cute mop & sparkling bubbles */}
          <line x1="48" y1="22" x2="48" y2="43" stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M41 43 L55 43 L57 52 L39 52 Z" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="52" cy="18" r="3" fill="#BAE6FD" stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="56" cy="24" r="2" fill="#E0F2FE" stroke={OUTLINE} strokeWidth="1.4" />
        </g>
      );
    }

    // 連続殺人鬼 (flame): Cute purple phantom wolf with glowing eyes & cute purple flame
    case 'flame': {
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill="#7E22CE" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Hood peak */}
          <path d="M18 25 C18 13 31 9 31 9 C31 9 44 13 44 25 Z" fill="#9333EA" stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round" />
          <circle cx="31" cy="27" r="13" fill="#A855F7" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="28" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27.5" r="2.2" fill="#F0ABFC" />
          <circle cx="34.5" cy="27.5" r="2.2" fill="#F0ABFC" />
          <path d="M25.5 24 L29.5 25.5 M36.5 24 L32.5 25.5" stroke="#E9D5FF" strokeWidth="1.7" strokeLinecap="round" />
          {/* Cute purple flame spirit */}
          <path
            d="M49 50 C44 50 42 46 43 42 C44 39 47 37 48 33 C51 36 55 40 55 44.5 C55 48 52.5 50 49 50 Z"
            fill="#C084FC"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M49 48 C47 48 46.5 46 47.5 44 C48 42.5 49 41.5 49.5 40 C51 42 52 44 51.5 46 C51 47.5 50 48 49 48 Z" fill="#FEF08A" />
        </g>
      );
    }

    // ボマー (bomb): Cute mischievous amber character hugging a round sparking bomb
    case 'bomb': {
      return (
        <g>
          <ellipse cx="30" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M14 55 C14 40 19 31 30 31 C41 31 46 40 46 55 Z" fill="#D97706" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="30" cy="26" r="13" fill="#FCD34D" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="30" cy="27.5" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="26.5" cy="27" r="2" fill="#FFFFFF" />
          <circle cx="33.5" cy="27" r="2" fill="#FFFFFF" />
          <ellipse cx="24" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="36" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Cute safety goggles */}
          <path d="M19 16 C22 10 38 10 41 16 Z" fill="#92400E" stroke={OUTLINE} strokeWidth="2" />
          {/* Round cartoon bomb */}
          <circle cx="48" cy="44" r="8" fill="#334155" stroke={OUTLINE} strokeWidth="2.3" />
          <circle cx="45.5" cy="41.5" r="2" fill="#94A3B8" />
          <path d="M51 36.5 Q54 32 56 33" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
          <circle cx="56.5" cy="32.5" r="2.6" fill="#FACC15" stroke="#EA580C" strokeWidth="1.3" />
        </g>
      );
    }

    // シーフ (hand): Cute indigo phantom thief with top hat, domino mask & shiny diamond
    case 'hand': {
      return (
        <g>
          <ellipse cx="31" cy="57" rx="15" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill="#4F46E5" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="31" cy="27" r="13" fill="#C7D2FE" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="28" rx="9" ry="7" fill={FACE_BG} />
          {/* Cute phantom domino mask */}
          <rect x="22.5" y="24.5" width="17" height="5.5" rx="2.7" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.5" />
          <circle cx="27.5" cy="27.2" r="1.7" fill={OUTLINE} />
          <circle cx="34.5" cy="27.2" r="1.7" fill={OUTLINE} />
          {/* Top hat */}
          <rect x="23" y="8" width="16" height="9" rx="2" fill="#312E81" stroke={OUTLINE} strokeWidth="2.1" />
          <ellipse cx="31" cy="17" rx="13" ry="2.8" fill="#312E81" stroke={OUTLINE} strokeWidth="2" />
          <rect x="23" y="13.5" width="16" height="2.2" fill="#F43F5E" />
          {/* Shiny stolen gem */}
          <polygon points="49,36 55,41 49,50 43,41" fill="#38BDF8" stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <line x1="43" y1="41" x2="55" y2="41" stroke="#E0F2FE" strokeWidth="1.4" />
        </g>
      );
    }

    // サバイバー (shield-check): Cute teal-hooded camper with cozy armored vest & helmet
    case 'shield-check': {
      return (
        <g>
          <ellipse cx="31" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M15 55 C15 40 20 31 31 31 C42 31 47 40 47 55 Z" fill="#0F766E" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Armored vest straps */}
          <rect x="22" y="37" width="18" height="14" rx="4" fill="#99F6E4" stroke={OUTLINE} strokeWidth="2" />
          <circle cx="31" cy="26" r="13" fill="#5EEAD4" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="31" cy="27.5" rx="9" ry="7" fill={FACE_BG} />
          <circle cx="27.5" cy="27" r="2" fill="#FFFFFF" />
          <circle cx="34.5" cy="27" r="2" fill="#FFFFFF" />
          <ellipse cx="25" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="37" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          {/* Cozy protective helmet */}
          <path d="M18 20 C20 10 42 10 44 20 Z" fill="#14B8A6" stroke={OUTLINE} strokeWidth="2.2" />
          {/* Cute shield badge with checkmark */}
          <path
            d="M42 36 L54 36 L54 44 C54 49 48 52 48 52 C48 52 42 49 42 44 Z"
            fill="#10B981"
            stroke={OUTLINE}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M45 43.5 L47.2 46 L51.2 41" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }

    // 道化師 (sparkles): Cute pink jester with twin bell-hat & playful tongue wink
    case 'sparkles': {
      return (
        <g>
          <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="rgba(15,23,42,0.14)" />
          <path d="M16 55 C16 40 21 31 32 31 C43 31 48 40 48 55 Z" fill="#DB2777" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Cute scalloped jester collar */}
          <path d="M21 34 L25 39 L29 35 L32 40 L35 35 L39 39 L43 34 Z" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="32" cy="27" r="13" fill="#FBCFE8" stroke={OUTLINE} strokeWidth="2.4" />
          <ellipse cx="32" cy="28" rx="9" ry="7" fill={FACE_BG} />
          {/* Playful wink + tongue */}
          <circle cx="28.5" cy="27" r="2" fill="#FFFFFF" />
          <path d="M33.5 27 Q35.5 25 37.5 27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="26" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <ellipse cx="38" cy="30.5" rx="1.8" ry="1" fill={CHEEK} opacity="0.85" />
          <path d="M30 31.5 Q32 34.5 34 31.5" fill="#FB7185" stroke="#FFFFFF" strokeWidth="1.2" />
          {/* Twin bell jester hat */}
          <path d="M20 19 C15 11 22 6 29 14 Z" fill="#EC4899" stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M44 19 C49 11 42 6 35 14 Z" fill="#8B5CF6" stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="17" cy="10" r="2.7" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.8" />
          <circle cx="47" cy="10" r="2.7" fill="#FACC15" stroke={OUTLINE} strokeWidth="1.8" />
        </g>
      );
    }
  }
}
