import React from 'react';

interface ArtProps {
  size?: number;
  className?: string;
}

/**
 * Shaded SVG Hero emblem inspired by Chess.com play art.
 * Uses .wobble-art for the requested gentle sway/wobble animation.
 */
export const HeroChessArt: React.FC<ArtProps> = ({ size = 188, className = '' }) => (
  <div className={`wobble-art ${className}`} aria-hidden="true">
    <svg width={size} height={size} viewBox="0 0 220 220" fill="none">
      <defs>
        <radialGradient id="heroBgGlow" cx="50%" cy="50%" r="48%">
          <stop offset="0%" stopColor="#81b64c" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#81b64c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="knightBody" x1="65" y1="32" x2="155" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b5e37d" />
          <stop offset="52%" stopColor="#81b64c" />
          <stop offset="100%" stopColor="#4f7c2b" />
        </linearGradient>
        <linearGradient id="boardTileA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3f4dc" />
          <stop offset="100%" stopColor="#d9dbb7" />
        </linearGradient>
        <linearGradient id="goldCrown" x1="140" y1="44" x2="188" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe17d" />
          <stop offset="100%" stopColor="#d8921e" />
        </linearGradient>
      </defs>

      <circle cx="110" cy="112" r="96" fill="url(#heroBgGlow)" />

      {/* Tilted mini chessboard plinth */}
      <g transform="rotate(-7 110 172)">
        <rect x="44" y="150" width="132" height="36" rx="10" fill="#21201d" />
        <rect x="48" y="142" width="31" height="28" rx="4" fill="url(#boardTileA)" />
        <rect x="79" y="142" width="31" height="28" rx="4" fill="#6a8d47" />
        <rect x="110" y="142" width="31" height="28" rx="4" fill="url(#boardTileA)" />
        <rect x="141" y="142" width="31" height="28" rx="4" fill="#6a8d47" />
      </g>

      {/* Main glossy emerald knight */}
      <g transform="translate(8, -2)">
        <path
          d="M66 154h80l-5-16c-2-18 6-38 2-62-3-18-16-32-34-34l-14-12-4 14c-11 2-20 9-26 19L51 89c-4 6-1 14 6 16l17 4 14-10c1 9-10 21-18 32l-4 23z"
          fill="url(#knightBody)"
          stroke="#263916"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Specular highlight */}
        <path
          d="M93 58c13-1 26 6 31 20 3 9 2 21 0 32"
          stroke="#e5f7c8"
          strokeWidth="5"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
        {/* Knight eye & nostril */}
        <circle cx="88" cy="74" r="4.5" fill="#1e2b12" />
        <circle cx="89.5" cy="72.5" r="1.4" fill="#ffffff" />
        <circle cx="62" cy="94" r="2.6" fill="#2b3f19" />
        {/* Pedestal collar */}
        <rect x="58" y="152" width="94" height="16" rx="8" fill="#5d8f34" stroke="#263916" strokeWidth="3.5" />
      </g>

      {/* Floating golden crown accent */}
      <g transform="rotate(14 166 64)">
        <path
          d="M142 78l4-26 13 13 9-18 9 18 13-13 4 26h-52z"
          fill="url(#goldCrown)"
          stroke="#593a06"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="142" y="77" width="52" height="9" rx="4" fill="#c98515" stroke="#593a06" strokeWidth="2.5" />
        <circle cx="168" cy="45" r="4" fill="#fff0a6" stroke="#593a06" strokeWidth="2" />
      </g>
    </svg>
  </div>
);

/** Playful shaded duck chess emblem */
export const DuckChessArt: React.FC<ArtProps> = ({ size = 60, className = '' }) => (
  <div className={`wobble-art ${className}`} aria-hidden="true">
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <rect x="12" y="54" width="56" height="14" rx="5" fill="#5d8f34" stroke="#263916" strokeWidth="2.5" />
      <rect x="16" y="48" width="24" height="12" rx="2" fill="#ebecd0" />
      <rect x="40" y="48" width="24" height="12" rx="2" fill="#779556" />
      {/* Rubber duck body */}
      <path
        d="M21 44c0-10 8-13 19-13 6 0 12 1 16 4 4 3 6 10 3 15-3 5-10 7-20 7-12 0-18-5-18-13z"
        fill="#ffd43b"
        stroke="#5e4300"
        strokeWidth="2.8"
      />
      <circle cx="48" cy="24" r="12" fill="#ffe066" stroke="#5e4300" strokeWidth="2.8" />
      {/* Beak */}
      <path d="M58 24l11 2-10 5-1-7z" fill="#f08c00" stroke="#5e4300" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="51" cy="21" r="2.2" fill="#1d1a14" />
      <circle cx="51.7" cy="20.2" r="0.8" fill="#ffffff" />
      {/* Wing */}
      <path d="M29 41c4 0 9 2 11 6-5 4-12 3-14-1 0-3 1-5 3-5z" fill="#fcc419" stroke="#5e4300" strokeWidth="2" />
    </svg>
  </div>
);

/** Character avatar art for Bots (Aria, Bima, Elena, Cakra) */
export const BotAvatarArt: React.FC<{ artKey: 'aria' | 'bima' | 'cakra' | 'darma' | 'elena'; size?: number; wobble?: boolean }> = ({
  artKey,
  size = 44,
  wobble = false,
}) => {
  const palette = {
    aria: { bg: '#5a7a42', skin: '#e8b98d', hair: '#2e221b', shirt: '#81b64c', accent: '#ffffff' },
    bima: { bg: '#3e535c', skin: '#d8a67a', hair: '#423934', shirt: '#6a5b4e', accent: '#f0efe9' },
    elena: { bg: '#5a4d66', skin: '#efc6a6', hair: '#3d241c', shirt: '#b76e79', accent: '#fff4f5' },
    cakra: { bg: '#222b26', skin: '#3b4540', hair: '#1d2420', shirt: '#2f3d35', accent: '#81b64c' },
    darma: { bg: '#4b5563', skin: '#d9a074', hair: '#2d2520', shirt: '#5b8a42', accent: '#fef08a' },
  }[artKey];

  const svg = (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ borderRadius: 12, flexShrink: 0 }} aria-hidden="true">
      <rect width="64" height="64" rx="12" fill={palette.bg} />
      {artKey === 'cakra' ? (
        <>
          <rect x="16" y="16" width="32" height="28" rx="9" fill={palette.skin} stroke="#9ed16b" strokeWidth="2.5" />
          <line x1="32" y1="8" x2="32" y2="16" stroke="#9ed16b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="8" r="3.5" fill="#9ed16b" />
          <rect x="22" y="25" width="7" height="5" rx="2" fill="#9ed16b" />
          <rect x="35" y="25" width="7" height="5" rx="2" fill="#9ed16b" />
          <path d="M24 36h16" stroke="#cfeaa9" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 64c2-11 9-16 20-16s18 5 20 16" fill={palette.shirt} stroke="#81b64c" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M10 64c2-13 10-19 22-19s20 6 22 19" fill={palette.shirt} />
          <circle cx="32" cy="29" r="14" fill={palette.skin} />
          <path
            d={
              artKey === 'elena'
                ? 'M17 28c0-10 6-16 15-16s15 6 15 16c0 5-2 10-4 12-1-8-4-14-11-15-7 1-10 7-11 15-2-2-4-7-4-12z'
                : 'M18 27c0-9 6-15 14-15s14 6 14 15c-4-5-9-7-14-7s-10 2-14 7z'
            }
            fill={palette.hair}
          />
          <circle cx="27" cy="30" r="2" fill="#231f1b" />
          <circle cx="37" cy="30" r="2" fill="#231f1b" />
          {artKey === 'bima' && (
            <>
              <circle cx="27" cy="30" r="4.5" stroke="#262522" strokeWidth="1.8" />
              <circle cx="37" cy="30" r="4.5" stroke="#262522" strokeWidth="1.8" />
              <line x1="31.5" y1="30" x2="32.5" y2="30" stroke="#262522" strokeWidth="1.8" />
            </>
          )}
          <path d="M27 36.5c2.2 2.2 7.8 2.2 10 0" stroke="#5b3424" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );

  return wobble ? <div className="wobble-art">{svg}</div> : svg;
};
