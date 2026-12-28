import React, { useEffect, useState } from 'react';
import { FamilyPlayer, CartoonConfig } from '../types/player';
import { getMediaUrl, isVideoMime } from '../utils/mediaStore';

export type AvatarMood = 'normal' | 'celebrate' | 'cry';
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarVariant = 'circle' | 'fullbody';

interface PlayerAvatarProps {
  player?: FamilyPlayer | null;
  fallbackEmoji?: string;
  mood?: AvatarMood;
  size?: AvatarSize;
  variant?: AvatarVariant;
  speechBubble?: string;
  className?: string;
}

const CIRCLE_SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-7 h-7 text-base',
  sm: 'w-10 h-10 text-xl',
  md: 'w-14 h-14 text-3xl',
  lg: 'w-20 h-20 text-5xl',
  xl: 'w-28 h-28 sm:w-32 sm:h-32 text-6xl',
};

const FULLBODY_SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-12 aspect-[2/3] text-2xl',
  sm: 'w-20 aspect-[2/3] text-4xl',
  md: 'w-32 aspect-[2/3] text-5xl',
  lg: 'w-40 sm:w-44 aspect-[2/3] text-6xl',
  xl: 'w-48 sm:w-56 aspect-[2/3] text-7xl',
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

      {mood === 'celebrate' && (
        <circle cx="50" cy="48" r="42" fill="#FACC15" opacity="0.22" />
      )}

      {hairStyle === 'long' && (
        <path d="M22 44 C20 22, 80 22, 78 44 L82 88 L18 88 Z" fill={hairColor} />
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
      {hairStyle === 'bun' && <circle cx="50" cy="14" r="11" fill={hairColor} />}

      <path d="M16 100 C18 76, 82 76, 84 100 Z" fill={shirtColor} />
      <rect x="43" y="68" width="14" height="14" rx="5" fill={skinColor} />
      <circle cx="25" cy="50" r="6" fill={skinColor} />
      <circle cx="75" cy="50" r="6" fill={skinColor} />
      <ellipse cx="50" cy="49" rx="25" ry="27" fill={skinColor} />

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

      {hairStyle === 'short' && (
        <path d="M25 44 C25 22, 75 22, 75 44 C68 33, 32 33, 25 44 Z" fill={hairColor} />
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

      {hasBeard && (
        <path
          d="M28 56 C28 76, 72 76, 72 56 C66 64, 34 64, 28 56 Z"
          fill={hairColor}
          opacity="0.9"
        />
      )}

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
          <path d="M35 49 Q40 42 45 49" stroke="#0F172A" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M55 49 Q60 42 65 49" stroke="#0F172A" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M34 40 Q40 36 46 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M54 40 Q60 36 66 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mood === 'cry' && (
        <g>
          <path d="M35 45 L44 49 L35 53" stroke="#0F172A" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M65 45 L56 49 L65 53" stroke="#0F172A" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M34 42 Q40 38 45 40" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M55 40 Q60 38 66 42" stroke={hairColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M37 53 C34 62, 34 70, 37 74 C40 70, 40 62, 37 53 Z" fill="#38BDF8" opacity="0.92" />
          <path d="M63 53 C60 62, 60 70, 63 74 C66 70, 66 62, 63 53 Z" fill="#38BDF8" opacity="0.92" />
        </g>
      )}

      {hasGlasses && (
        <g stroke="#0F172A" strokeWidth="2.4" fill="rgba(255,255,255,0.18)">
          <rect x="31" y="42" width="16" height="12" rx="4" />
          <rect x="53" y="42" width="16" height="12" rx="4" />
          <line x1="47" y1="48" x2="53" y2="48" />
        </g>
      )}

      {mood === 'normal' && (
        <path d="M42 61 Q50 67 58 61" stroke="#7C2D12" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      )}
      {mood === 'celebrate' && (
        <g>
          <path d="M39 59 Q50 74 61 59 Z" fill="#991B1B" />
          <path d="M41 59 Q50 63 59 59 Z" fill="#FFFFFF" />
        </g>
      )}
      {mood === 'cry' && (
        <path d="M41 66 Q50 58 59 66" stroke="#7C2D12" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

function selectMediaForMood(player: FamilyPlayer | null | undefined, mood: AvatarMood) {
  if (!player || player.avatarType !== 'photo') {
    return { mediaId: undefined, mimeType: undefined, legacyUrl: undefined, isCustomForMood: false };
  }
  if (mood === 'celebrate') {
    if (player.celebrateMediaId || player.celebratePhotoDataUrl) {
      return {
        mediaId: player.celebrateMediaId,
        mimeType: player.celebrateMime,
        legacyUrl: player.celebratePhotoDataUrl,
        isCustomForMood: true,
      };
    }
  } else if (mood === 'cry') {
    if (player.cryMediaId || player.cryPhotoDataUrl) {
      return {
        mediaId: player.cryMediaId,
        mimeType: player.cryMime,
        legacyUrl: player.cryPhotoDataUrl,
        isCustomForMood: true,
      };
    }
  }
  return {
    mediaId: player.photoMediaId || player.celebrateMediaId || player.cryMediaId,
    mimeType: player.photoMime || player.celebrateMime || player.cryMime,
    legacyUrl: player.photoDataUrl || player.celebratePhotoDataUrl || player.cryPhotoDataUrl,
    isCustomForMood: false,
  };
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  fallbackEmoji = '🥳',
  mood = 'normal',
  size = 'md',
  variant = 'circle',
  speechBubble,
  className = '',
}) => {
  const selection = selectMediaForMood(player, mood);
  const [resolved, setResolved] = useState<{ url: string; mimeType: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!selection.mediaId) {
      setResolved(null);
      return;
    }
    getMediaUrl(selection.mediaId).then((res) => {
      if (active) setResolved(res);
    });
    return () => {
      active = false;
    };
  }, [selection.mediaId]);

  const mediaUrl = resolved?.url || selection.legacyUrl;
  const effectiveMime = resolved?.mimeType || selection.mimeType || '';
  const isVideo = isVideoMime(effectiveMime);

  // If the user uploaded a video for celebrate/cry, let the video's own motion shine (subtle glow instead of heavy bouncing)
  const animClass =
    mood === 'celebrate'
      ? isVideo
        ? ''
        : 'animate-celebrate'
      : mood === 'cry'
      ? isVideo
        ? ''
        : 'animate-cry-shake'
      : '';

  const ringClass =
    mood === 'celebrate'
      ? 'border-amber-300 shadow-xl shadow-amber-400/40'
      : mood === 'cry'
      ? 'border-sky-400/80 shadow-xl shadow-sky-500/30'
      : 'border-amber-400/40';

  const isLarge = size === 'lg' || size === 'xl';
  const isFullbody = variant === 'fullbody';
  const shapeClass = isFullbody
    ? `rounded-3xl ${FULLBODY_SIZE_CLASSES[size]}`
    : `rounded-full ${CIRCLE_SIZE_CLASSES[size]}`;

  const mediaFitClass = isFullbody ? 'object-contain' : 'object-cover object-top';

  const filterClass =
    mood === 'cry' && !selection.isCustomForMood
      ? 'saturate-50 brightness-90 contrast-110'
      : mood === 'celebrate' && !selection.isCustomForMood
      ? 'brightness-105 saturate-115'
      : '';

  return (
    <div className={`relative inline-flex flex-col items-center justify-center shrink-0 ${className}`}>
      {/* Funny Speech Bubble (e.g. "NÃO FOI DESSA VEZ!") */}
      {speechBubble && (
        <div className="relative mb-2 z-30 rounded-2xl border-2 border-rose-300 bg-white px-3.5 py-1.5 text-center text-xs sm:text-sm font-black uppercase tracking-wide text-rose-600 shadow-lg animate-pop-in">
          {speechBubble}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[8px] border-t-white" />
        </div>
      )}

      <div className={`relative inline-flex items-center justify-center ${animClass}`}>
        {/* Crown on celebrate */}
        {mood === 'celebrate' && isLarge && (
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-3xl sm:text-4xl drop-shadow z-20 pointer-events-none">
            👑
          </span>
        )}

        {/* Golden ambient aura for fullbody celebrate */}
        {mood === 'celebrate' && isFullbody && (
          <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-amber-400/30 via-yellow-300/20 to-amber-500/30 blur-xl pointer-events-none" />
        )}

        <div
          className={`relative overflow-hidden border-2 bg-slate-950/90 flex items-center justify-center ${shapeClass} ${ringClass}`}
        >
          {mediaUrl ? (
            <>
              {isVideo ? (
                <video
                  key={mediaUrl}
                  src={mediaUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full ${mediaFitClass} ${filterClass}`}
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt={player?.name ?? 'Avatar'}
                  className={`w-full h-full ${mediaFitClass} transition ${filterClass}`}
                />
              )}
              {mood === 'cry' && !selection.isCustomForMood && (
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
    </div>
  );
};
