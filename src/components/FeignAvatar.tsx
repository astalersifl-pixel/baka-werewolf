import React from 'react';
import { PLAYER_COLORS } from '../shared/feignRoles';
import { HatId, PlayerColorId } from '../shared/feignTypes';

interface FeignAvatarProps {
  color: PlayerColorId;
  hat: HatId;
  alive?: boolean;
  size?: number;
  className?: string;
}

export const FeignAvatar: React.FC<FeignAvatarProps> = ({
  color,
  hat,
  alive = true,
  size = 56,
  className = '',
}) => {
  const palette = PLAYER_COLORS[color] ?? PLAYER_COLORS.red;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`${!alive ? 'opacity-45 grayscale' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse cx="40" cy="72" rx="19" ry="5" fill="rgba(15, 23, 42, 0.25)" />

      {/* Hooded cloak body (Feign style cute rounded silhouette) */}
      <path
        d="M20 68 C20 44 26 24 40 24 C54 24 60 44 60 68 Z"
        fill={palette.fill}
        stroke="#0F172A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Head / Hood */}
      <circle
        cx="40"
        cy="36"
        r="16"
        fill={palette.fill}
        stroke="#0F172A"
        strokeWidth="3"
      />
      {/* Face shadow oval */}
      <ellipse cx="40" cy="37" rx="11" ry="9" fill="#1E293B" />

      {/* Eyes */}
      {alive ? (
        <>
          <circle cx="35.5" cy="36.5" r="2.3" fill="#FFFFFF" />
          <circle cx="44.5" cy="36.5" r="2.3" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <path d="M33 34 L38 39 M38 34 L33 39" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <path d="M42 34 L47 39 M47 34 L42 39" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {/* Hats */}
      {hat === 'crown' && (
        <polygon
          points="27,22 30,11 36,17 40,9 44,17 50,11 53,22"
          fill="#FACC15"
          stroke="#0F172A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {hat === 'detective' && (
        <g>
          <ellipse cx="40" cy="21" rx="18" ry="4" fill="#92400E" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M29 20 C31 11 49 11 51 20 Z" fill="#B45309" stroke="#0F172A" strokeWidth="2.2" />
        </g>
      )}
      {hat === 'cat' && (
        <g>
          <polygon points="26,25 24,11 35,19" fill={palette.fill} stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="54,25 56,11 45,19" fill={palette.fill} stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      )}
      {hat === 'propeller' && (
        <g>
          <path d="M29 21 C31 14 49 14 51 21 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="40" y1="15" x2="40" y2="10" stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="40" cy="10" rx="11" ry="2.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
        </g>
      )}
      {hat === 'glasses' && (
        <g>
          <circle cx="35.5" cy="36.5" r="4.5" fill="none" stroke="#F8FAFC" strokeWidth="1.8" />
          <circle cx="44.5" cy="36.5" r="4.5" fill="none" stroke="#F8FAFC" strokeWidth="1.8" />
          <line x1="39.5" y1="36.5" x2="40.5" y2="36.5" stroke="#F8FAFC" strokeWidth="1.8" />
        </g>
      )}
      {hat === 'beret' && (
        <g>
          <ellipse cx="42" cy="19" rx="15" ry="6" fill="#BE123C" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="42" y1="13" x2="44" y2="9" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {hat === 'leaf' && (
        <g>
          <path d="M40 20 Q40 12 43 9" stroke="#0F172A" strokeWidth="2.2" fill="none" />
          <path
            d="M42 12 C48 6 56 10 52 16 C48 20 42 16 42 12 Z"
            fill="#22C55E"
            stroke="#0F172A"
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  );
};
