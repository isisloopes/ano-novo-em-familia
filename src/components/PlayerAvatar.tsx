import React from 'react';
import { FamilyPlayer, CartoonConfig } from '../types/player';

export type AvatarMood = 'normal' | 'celebrate' | 'cry';
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface PlayerAvatarProps {
  player?: FamilyPlayer | null;
  fallbackEmoji?: string;
  mood?: AvatarMood;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-7 h-7 text-base',
  sm: 'w-10 h-10 text-xl',
  md: 'w-14 h-14 text-3xl',
  lg: 'w-20 h-20 text-5xl',
  xl: 'w-28 h-28 sm:w-32 sm:h-32 text-6xl',
};

const CartoonSVG: React.FC<{ config: CartoonConfig; mood: AvatarMood }> = ({ config, mood }) => {
  const { skinColor, hairStyle, hairColor, shirtColor, hasGlasses, hasBeard } = config;
  const bg =
    mood === 'celebrate'
      ? '#422006'
      : mood === 'cry'
      ? '#1E293B'
      : '#0F172A';

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <rect width="100" height="100" fill={bg} />

      {/* Festive glow behind head when celebrating */}
      {mood === 'celebrate' && (
        <circle cx="50" cy="48" r="42" fill="#FACC15" opacity="0.22" />
      )}

      {/* Back hair for long/curly styles */}
      {hairStyle === 'long' && (
        <path
          d="M22 44 C20 22, 80 22, 78 44 L82 88 L18 88 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'curly' && (
        <g fill={hairColor}>
          <circle cx="24" cy="44" r="12" />
          <circle cx="76" cy="44" r="12" />
          <circle cx="26" cy="30" r="11" />
          <circle cx="74" cy="30" r="11" />
          <circle cx="38" cy="22" r="11" />
          <circle cx="62" cy="22" r="11" />
          <circle cx="50" cy="20" r="12" />
          <circle cx="24" cy="58" r="10" />
          <circle cx="76" cy="58" r="10" />
        </g>
      )}
      {hairStyle === 'bun' && (
        <circle cx="50" cy="14" r="11" fill={hairColor} />
      )}

      {/* Shoulders / Shirt */}
      <path
        d="M16 100 C18 76, 82 76, 84 100 Z"
        fill={shirtColor}
      />

      {/* Neck */}
      <rect x="43" y="68" width="14" height="14" rx="5" fill={skinColor} />

      {/* Ears */}
      <circle cx="25" cy="50" r="6" fill={skinColor} />
      <circle cx="75" cy="50" r="6" fill={skinColor} />

      {/* Head */}
      <ellipse cx="50" cy="49" rx="25" ry="27" fill={skinColor} />

      {/* Cheeks */}
      <ellipse
        cx="34"
        cy="56"
        rx="4.5"
        ry="2.8"
        fill={mood === 'cry' ? '#60A5FA' : '#FB7185'}
        opacity={mood === 'celebrate' ? 0.55 : 0.35}
      />
      <ellipse
        cx="66"
        cy="56"
        rx="4.5"
        ry="2.8"
        fill={mood === 'cry' ? '#60A5FA' : '#FB7185'}
        opacity={mood === 'celebrate' ? 0.55 : 0.35}
      />

      {/* Front Hair */}
      {hairStyle === 'short' && (
        <path
          d="M25 44 C25 22, 75 22, 75 44 C68 33, 32 33, 25 44 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'spiky' && (
        <path
          d="M24 44 L28 24 L38 32 L46 16 L54 30 L64 18 L72 30 L76 44 C68 35, 32 35, 24 44 Z"
          fill={hairColor}
        />
      )}
      {(hairStyle === 'long' || hairStyle === 'bun') && (
        <path
          d="M25 46 C25 22, 75 22, 75 46 C66 32, 54 30, 50 35 C46 30, 34 32, 25 46 Z"
          fill={hairColor}
        />
      )}

      {/* Beard */}
      {hasBeard && (
        <path
          d="M28 56 C28 76, 72 76, 72 56 C66 64, 34 64, 28 56 Z"
          fill={hairColor}
          opacity="0.9"
        />
      )}

      {/* Eyes & Eyebrows by Mood */}
      {mood === 'normal' && (
        <g>
          <circle cx="40" cy="48" r="3.4" fill="#0F172A" />
          <circle cx="60" cy="48" r="3.4" fill="#0F172A" />
          <circle cx="41.2" cy="46.8" r="1.1" fill="#FFFFFF" />
          <circle cx="61.2" cy="46.8" r="1.1" fill="#FFFFFF" />
          <path d="M35 41 Q40 39 45 41" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M55 41 Q60 39 65 41" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mood === 'celebrate' && (
        <g>
          {/* Joyful curved eyes ^ ^ */}
          <path d="M35 49 Q40 42 45 49" stroke="#0F172A" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M55 49 Q60 42 65 49" stroke="#0F172A" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M34 40 Q40 36 46 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M54 40 Q60 36 66 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mood === 'cry' && (
        <g>
          {/* Squeezed crying eyes > < */}
          <path d="M35 45 L44 49 L35 53" stroke="#0F172A" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M65 45 L56 49 L65 53" stroke="#0F172A" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sad brows */}
          <path d="M34 42 Q40 38 45 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M55 40 Q60 38 66 42" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Streaming tears */}
          <path d="M37 53 C34 62, 34 70, 37 74 C40 70, 40 62, 37 53 Z" fill="#38BDF8" opacity="0.92" />
          <path d="M63 53 C60 62, 60 70, 63 74 C66 70, 66 62, 63 53 Z" fill="#38BDF8" opacity="0.92" />
        </g>
      )}

      {/* Glasses */}
      {hasGlasses && (
        <g stroke="#0F172A" strokeWidth="2.4" fill="rgba(255,255,255,0.18)">
          <rect x="31" y="42" width="16" height="12" rx="4" />
          <rect x="53" y="42" width="16" height="12" rx="4" />
          <line x1="47" y1="48" x2="53" y2="48" />
        </g>
      )}

      {/* Mouth by Mood */}
      {mood === 'normal' && (
        <path
          d="M42 61 Q50 67 58 61"
          stroke="#7C2D12"
          strokeWidth="2.8"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mood === 'celebrate' && (
        <g>
          <path d="M39 59 Q50 74 61 59 Z" fill="#991B1B" />
          <path d="M41 59 Q50 63 59 59 Z" fill="#FFFFFF" />
        </g>
      )}
      {mood === 'cry' && (
        <path
          d="M41 66 Q50 58 59 66"
          stroke="#7C2D12"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  fallbackEmoji = '🥳',
  mood = 'normal',
  size = 'md',
  className = '',
}) => {
  const animClass =
    mood === 'celebrate'
      ? 'animate-celebrate'
      : mood === 'cry'
      ? 'animate-cry-shake'
      : '';

  const ringClass =
    mood === 'celebrate'
      ? 'border-amber-300 shadow-lg shadow-amber-400/40'
      : mood === 'cry'
      ? 'border-sky-400/80 shadow-lg shadow-sky-500/25'
      : 'border-amber-400/40';

  const isLarge = size === 'lg' || size === 'xl';

  // Pick mood-specific custom photo if provided, falling back to main photo
  const hasCustomCelebrate = Boolean(player?.celebratePhotoDataUrl);
  const hasCustomCry = Boolean(player?.cryPhotoDataUrl);
  const activePhotoSrc =
    player?.avatarType === 'photo'
      ? mood === 'celebrate'
        ? player.celebratePhotoDataUrl || player.photoDataUrl
        : mood === 'cry'
        ? player.cryPhotoDataUrl || player.photoDataUrl
        : player.photoDataUrl || player.celebratePhotoDataUrl || player.cryPhotoDataUrl
      : undefined;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${animClass} ${className}`}>
      {/* Crown on celebrate */}
      {mood === 'celebrate' && isLarge && (
        <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-3xl sm:text-4xl drop-shadow z-20 pointer-events-none">
          👑
        </span>
      )}

      <div
        className={`relative overflow-hidden rounded-full border-2 bg-slate-900 flex items-center justify-center ${SIZE_CLASSES[size]} ${ringClass}`}
      >
        {activePhotoSrc ? (
          <>
            <img
              src={activePhotoSrc}
              alt={player?.name ?? 'Avatar'}
              className={`w-full h-full object-cover transition ${
                mood === 'cry' && !hasCustomCry
                  ? 'saturate-50 brightness-90 contrast-110'
                  : mood === 'celebrate' && !hasCustomCelebrate
                  ? 'brightness-105 saturate-115'
                  : ''
              }`}
            />
            {mood === 'cry' && !hasCustomCry && (
              <div className="absolute inset-0 bg-sky-500/20 pointer-events-none" />
            )}
          </>
        ) : player?.cartoon ? (
          <CartoonSVG config={player.cartoon} mood={mood} />
        ) : (
          <span className="leading-none">{fallbackEmoji}</span>
        )}
      </div>

      {/* Mood Badges on corners */}
      {mood === 'celebrate' && (
        <span
          className={`absolute -bottom-1 -right-1 z-20 pointer-events-none ${
            isLarge ? 'text-2xl' : 'text-xs'
          }`}
        >
          🎉
        </span>
      )}
      {mood === 'cry' && (
        <span
          className={`absolute -bottom-1 -right-1 z-20 pointer-events-none ${
            isLarge ? 'text-2xl' : 'text-xs'
          }`}
        >
          😭
        </span>
      )}
    </div>
  );
};
