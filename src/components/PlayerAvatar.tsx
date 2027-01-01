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
  sm: 'w-20 sm:w-24 aspect-[2/3] text-4xl',
  md: 'w-28 sm:w-32 aspect-[2/3] text-5xl',
  lg: 'w-36 sm:w-44 aspect-[2/3] text-6xl',
  xl: 'w-44 sm:w-52 aspect-[2/3] text-7xl',
};

const CartoonSVG: React.FC<{ config: CartoonConfig; mood: AvatarMood }> = ({ config, mood }) => {
  const {
    skinColor,
    hairStyle,
    hairColor,
    shirtColor,
    hasGlasses,
    hasBeard,
    noseStyle = 'upturned',
    earStyle = 'normal',
    mouthStyle = 'open',
  } = config;

  const bgStart =
    mood === 'celebrate' ? '#451A03' : mood === 'cry' ? '#0F172A' : '#131C31';
  const bgEnd =
    mood === 'celebrate' ? '#1C1917' : mood === 'cry' ? '#1E293B' : '#0B1120';

  const earRx = earStyle === 'small' ? 4.8 : earStyle === 'large' ? 8.2 : 6.2;
  const earRy = earStyle === 'small' ? 6.5 : earStyle === 'large' ? 10.5 : 8.2;

  return (
    <svg viewBox="0 0 120 140" className="w-full h-full">
      <defs>
        <radialGradient id="avatarBgGrad" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={bgStart} />
          <stop offset="100%" stopColor={bgEnd} />
        </radialGradient>
        <radialGradient id="blushGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={mood === 'cry' ? '#60A5FA' : '#FB7185'} stopOpacity={mood === 'celebrate' ? '0.6' : '0.42'} />
          <stop offset="100%" stopColor={mood === 'cry' ? '#60A5FA' : '#FB7185'} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background */}
      <rect width="120" height="140" fill="url(#avatarBgGrad)" />

      {mood === 'celebrate' && (
        <circle cx="60" cy="64" r="52" fill="#FACC15" opacity="0.18" />
      )}

      {/* ================================================================ */}
      {/* LAYER 1: BACK HAIR (Long / Curly / Bun volume behind head)       */}
      {/* ================================================================ */}
      {hairStyle === 'long' && (
        <g>
          <path
            d="M25 60 C21 30, 99 30, 95 60 L99 116 C99 124, 88 126, 84 118 L36 118 C32 126, 21 124, 21 116 Z"
            fill={hairColor}
          />
          {/* Subtle back hair sheen */}
          <path
            d="M28 70 Q32 95 27 112"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M92 70 Q88 95 93 112"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {hairStyle === 'curly' && (
        <g fill={hairColor}>
          <circle cx="26" cy="58" r="14" />
          <circle cx="94" cy="58" r="14" />
          <circle cx="24" cy="76" r="13" />
          <circle cx="96" cy="76" r="13" />
          <circle cx="28" cy="40" r="14" />
          <circle cx="92" cy="40" r="14" />
          <circle cx="42" cy="27" r="14" />
          <circle cx="78" cy="27" r="14" />
          <circle cx="60" cy="23" r="15" />
          <circle cx="30" cy="92" r="11" />
          <circle cx="90" cy="92" r="11" />
        </g>
      )}

      {hairStyle === 'bun' && (
        <g>
          <circle cx="60" cy="18" r="14" fill={hairColor} />
          <path
            d="M52 14 Q60 9 68 14"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Golden hair tie */}
          <ellipse cx="60" cy="29" rx="11" ry="3.2" fill="#FACC15" />
        </g>
      )}

      {/* ================================================================ */}
      {/* SHOULDERS / SHIRT + NECK (with chin shadow)                      */}
      {/* ================================================================ */}
      <path
        d="M16 140 C18 110, 40 102, 60 102 C80 102, 102 110, 104 140 Z"
        fill={shirtColor}
      />
      {/* Shirt collar curve */}
      <path
        d="M44 104 Q60 116 76 104"
        fill="none"
        stroke="#0F172A"
        strokeOpacity="0.18"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Neck */}
      <rect x="51" y="88" width="18" height="20" rx="7" fill={skinColor} />
      {/* Soft shadow under chin */}
      <ellipse cx="60" cy="94" rx="10" ry="5.5" fill="#0F172A" opacity="0.16" />

      {/* ================================================================ */}
      {/* LAYER 2: EARS (aligned with eyes + subtle inner shadow)          */}
      {/* ================================================================ */}
      <g>
        <ellipse cx="30" cy="67" rx={earRx} ry={earRy} fill={skinColor} />
        <ellipse cx="30.5" cy="67.5" rx={earRx * 0.52} ry={earRy * 0.56} fill="#7C2D12" opacity="0.18" />

        <ellipse cx="90" cy="67" rx={earRx} ry={earRy} fill={skinColor} />
        <ellipse cx="89.5" cy="67.5" rx={earRx * 0.52} ry={earRy * 0.56} fill="#7C2D12" opacity="0.18" />
      </g>

      {/* ================================================================ */}
      {/* LAYER 3: HEAD                                                    */}
      {/* ================================================================ */}
      <path
        d="M31 62 C31 35, 89 35, 89 62 C89 83, 76 96, 60 96 C44 96, 31 83, 31 62 Z"
        fill={skinColor}
      />

      {/* Beard (softly contoured to jawline) */}
      {hasBeard && (
        <path
          d="M33 70 C33 91, 46 98, 60 98 C74 98, 87 91, 87 70 C81 79, 72 82, 60 82 C48 82, 39 79, 33 70 Z"
          fill={hairColor}
          opacity="0.92"
        />
      )}

      {/* ================================================================ */}
      {/* LAYER 4: FACE (Blush, Eyes, Eyebrows, Nose, Mouth)               */}
      {/* ================================================================ */}
      {/* Soft Blush */}
      <ellipse cx="42" cy="74" rx="8.5" ry="5.5" fill="url(#blushGrad)" />
      <ellipse cx="78" cy="74" rx="8.5" ry="5.5" fill="url(#blushGrad)" />

      {/* Eyes & Eyebrows by Mood */}
      {mood === 'normal' && (
        <g>
          {/* Left Eye */}
          <ellipse cx="47" cy="64" rx="5.2" ry="5.8" fill="#FFFFFF" />
          <circle cx="47.3" cy="64.3" r="3.9" fill="#3B2F2F" />
          <circle cx="47.3" cy="64.3" r="2.2" fill="#0F172A" />
          <circle cx="48.8" cy="62.4" r="1.45" fill="#FFFFFF" />
          <circle cx="45.8" cy="65.8" r="0.7" fill="#FFFFFF" />

          {/* Right Eye */}
          <ellipse cx="73" cy="64" rx="5.2" ry="5.8" fill="#FFFFFF" />
          <circle cx="72.7" cy="64.3" r="3.9" fill="#3B2F2F" />
          <circle cx="72.7" cy="64.3" r="2.2" fill="#0F172A" />
          <circle cx="74.2" cy="62.4" r="1.45" fill="#FFFFFF" />
          <circle cx="71.2" cy="65.8" r="0.7" fill="#FFFFFF" />

          {/* Organic Rounded Eyebrows */}
          <path d="M40 54.5 Q47 51.5 53.5 54" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M66.5 54 Q73 51.5 80 54.5" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mood === 'celebrate' && (
        <g>
          {/* Happy squinting crescent eyes ^ ^ */}
          <path d="M41 65 Q47 57.5 53 65" stroke="#1E1B18" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M67 65 Q73 57.5 79 65" stroke="#1E1B18" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          {/* Raised joyful brows */}
          <path d="M40 52.5 Q47 48.5 54 52" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M66 52 Q73 48.5 80 52.5" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mood === 'cry' && (
        <g>
          {/* Squeezed crying eyes > < */}
          <path d="M41 60.5 L51 64.5 L41 68.5" stroke="#1E1B18" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M79 60.5 L69 64.5 L79 68.5" stroke="#1E1B18" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sad sloped brows */}
          <path d="M40 55.5 Q47 51 53.5 52.5" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M66.5 52.5 Q73 51 80 55.5" stroke={hairColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          {/* Animated streaming tears */}
          <g fill="#38BDF8">
            <path d="M44 69 C40.5 78, 40.5 87, 44 92 C47.5 87, 47.5 78, 44 69 Z" opacity="0.9">
              <animate attributeName="opacity" values="0.95;0.55;0.95" dur="0.9s" repeatCount="indefinite" />
            </path>
            <path d="M76 69 C72.5 78, 72.5 87, 76 92 C79.5 87, 79.5 78, 76 69 Z" opacity="0.9">
              <animate attributeName="opacity" values="0.6;0.95;0.6" dur="0.9s" repeatCount="indefinite" />
            </path>
            <circle cx="44" cy="97" r="2.2">
              <animate attributeName="cy" values="92;104" dur="0.9s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur="0.9s" repeatCount="indefinite" />
            </circle>
            <circle cx="76" cy="97" r="2.2">
              <animate attributeName="cy" values="94;106" dur="0.9s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur="0.9s" repeatCount="indefinite" />
            </circle>
          </g>
        </g>
      )}

      {/* Nose (4 cute subtle options) */}
      {noseStyle === 'dot' && (
        <circle cx="60" cy="72" r="2.1" fill="#7C2D12" opacity="0.32" />
      )}
      {noseStyle === 'upturned' && (
        <path
          d="M58.5 69.5 Q60 73.5 62.5 72"
          stroke="#7C2D12"
          strokeOpacity="0.4"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {noseStyle === 'round' && (
        <path
          d="M57 71.5 Q60 75 63 71.5"
          stroke="#7C2D12"
          strokeOpacity="0.4"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {noseStyle === 'thin' && (
        <path
          d="M60 66 L59.2 72.5 Q60.5 73.5 62 72.8"
          stroke="#7C2D12"
          strokeOpacity="0.38"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Mouth by Mood & Style */}
      {mood === 'normal' && mouthStyle === 'open' && (
        <path
          d="M51 79.5 Q60 87 69 79.5"
          stroke="#7C2D12"
          strokeWidth="2.9"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mood === 'normal' && mouthStyle === 'smirk' && (
        <path
          d="M53 81 Q61 84.5 68.5 78.5"
          stroke="#7C2D12"
          strokeWidth="2.9"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mood === 'normal' && mouthStyle === 'laugh' && (
        <g>
          <path d="M49.5 78.5 Q60 91 70.5 78.5 Z" fill="#991B1B" />
          <path d="M51.5 78.5 Q60 82.5 68.5 78.5 Z" fill="#FFFFFF" />
          <ellipse cx="60" cy="85.8" rx="4.5" ry="2.2" fill="#FB7185" />
        </g>
      )}
      {mood === 'celebrate' && (
        <g>
          <path d="M48 77.5 Q60 93.5 72 77.5 Z" fill="#991B1B" />
          <path d="M50 77.5 Q60 82 70 77.5 Z" fill="#FFFFFF" />
          <ellipse cx="60" cy="86.5" rx="5.2" ry="2.6" fill="#FB7185" />
        </g>
      )}
      {mood === 'cry' && (
        <g>
          {/* Trembling sad pout / biquinho */}
          <path
            d="M51 85.5 Q60 77.5 69 85.5"
            stroke="#7C2D12"
            strokeWidth="3.1"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M55 87.5 Q60 85.5 65 87.5"
            stroke="#7C2D12"
            strokeOpacity="0.35"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* ================================================================ */}
      {/* LAYER 5: FRONT / TOP HAIR (100% wraps crown & sides, no bald gap)*/}
      {/* ================================================================ */}
      {hairStyle === 'short' && (
        <g>
          <path
            d="M29 63 C26 36, 40 24, 60 24 C80 24, 94 36, 91 63 C89 53, 84 46, 76 44 C69 42, 62 45, 55 43 C45 40, 34 48, 29 63 Z"
            fill={hairColor}
          />
          <path
            d="M42 33 Q58 27 74 33"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {hairStyle === 'spiky' && (
        <g>
          <path
            d="M29 62 C26 44, 30 34, 36 27 L42 33 L49 18 L57 29 L66 16 L73 29 L83 22 L86 35 C92 42, 93 52, 91 62 C88 50, 81 45, 72 44 C61 42, 46 43, 35 50 Z"
            fill={hairColor}
          />
          <path
            d="M47 32 Q60 27 74 33"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {(hairStyle === 'long' || hairStyle === 'bun') && (
        <g>
          <path
            d="M28 65 C25 36, 40 24, 60 24 C80 24, 95 36, 92 65 C89 53, 81 44, 70 43 C64 42, 60 45, 57 47 C52 43, 40 44, 28 65 Z"
            fill={hairColor}
          />
          <path
            d="M40 34 Q57 27 76 34"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {hairStyle === 'curly' && (
        <g>
          <path
            d="M28 60 C27 36, 41 26, 60 26 C79 26, 93 36, 92 60 C87 50, 80 44, 72 45 C65 46, 60 43, 53 45 C44 47, 35 49, 28 60 Z"
            fill={hairColor}
          />
          <circle cx="42" cy="37" r="7" fill={hairColor} />
          <circle cx="60" cy="34" r="8" fill={hairColor} />
          <circle cx="78" cy="37" r="7" fill={hairColor} />
          <path
            d="M44 33 Q60 28 76 33"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {/* ================================================================ */}
      {/* LAYER 6: ACCESSORIES (Earrings, Glasses)                         */}
      {/* ================================================================ */}
      {earStyle === 'earring' && (
        <g>
          <circle cx="29" cy="75.5" r="3" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
          <circle cx="91" cy="75.5" r="3" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
        </g>
      )}

      {hasGlasses && (
        <g>
          <rect
            x="36.5"
            y="56.5"
            width="20.5"
            height="14.5"
            rx="5.5"
            fill="rgba(255,255,255,0.16)"
            stroke="#0F172A"
            strokeWidth="2.6"
          />
          <rect
            x="63"
            y="56.5"
            width="20.5"
            height="14.5"
            rx="5.5"
            fill="rgba(255,255,255,0.16)"
            stroke="#0F172A"
            strokeWidth="2.6"
          />
          <path d="M57 63 Q60 61.5 63 63" stroke="#0F172A" strokeWidth="2.6" fill="none" />
          <line x1="31" y1="62.5" x2="36.5" y2="63" stroke="#0F172A" strokeWidth="2.4" />
          <line x1="83.5" y1="63" x2="89" y2="62.5" stroke="#0F172A" strokeWidth="2.4" />
          {/* Subtle lens glare */}
          <line x1="40" y1="60" x2="43.5" y2="63.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="66.5" y1="60" x2="70" y2="63.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
        </g>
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
        <div
          className={`relative mb-1.5 z-30 rounded-xl border-2 border-rose-300 bg-white text-center font-black uppercase tracking-wide text-rose-600 shadow-lg animate-pop-in leading-tight ${
            isLarge
              ? 'px-3.5 py-1.5 text-xs sm:text-sm'
              : 'px-2 py-1 text-[9px] sm:text-[10px]'
          }`}
        >
          {speechBubble}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-white" />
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
