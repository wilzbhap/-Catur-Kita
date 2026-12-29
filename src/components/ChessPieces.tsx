import React from 'react';
import { Color, PieceSymbol } from 'chess.js';
import { PieceSetId } from '../types/chess';

interface PieceProps {
  type: PieceSymbol;
  color: Color;
  pieceSet: PieceSetId;
}

const UNICODE_CLASSIC: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

const LABEL_MINIMAL: Record<PieceSymbol, string> = {
  p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K',
};

/** Clean Chess.com-inspired Neo SVG piece set with crisp outlines */
const NeoPiece: React.FC<{ type: PieceSymbol; color: Color }> = ({ type, color }) => {
  const fill = color === 'w' ? '#fbfbf8' : '#312e2b';
  const stroke = color === 'w' ? '#2c2a27' : '#161513';
  const detail = color === 'w' ? '#dcdad0' : '#4a4641';

  return (
    <svg viewBox="0 0 45 45" width="100%" height="100%" aria-hidden="true">
      <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        {type === 'p' && (
          <>
            <path d="M12 38h21l-1-4c-4-1-6-5-6-10h-7c0 5-2 9-6 10l-1 4z" fill={fill} />
            <path d="M17 22h11" fill="none" stroke={detail} strokeWidth="2" />
            <circle cx="22.5" cy="14" r="6" fill={fill} />
          </>
        )}
        {type === 'r' && (
          <>
            <path d="M11 38h23v-4H11v4zM14 34l2-15h13l2 15H14z" fill={fill} />
            <path d="M12 19h21v-4h-4v-4h-4v4h-5v-4h-4v4h-4v4z" fill={fill} />
            <path d="M17 24h11M16.5 29h12" stroke={detail} strokeWidth="1.6" />
          </>
        )}
        {type === 'n' && (
          <>
            <path
              d="M12 38h21v-4c-1-3-1-6 0-10 1-5-1-11-6-14l-3-4-2 4c-4 1-7 4-9 8l-3 5c-.7 1.3.2 3 1.7 3h4.3l3-2c-.2 3.5-3.5 6.5-5 10l-1 4z"
              fill={fill}
            />
            <circle cx="19" cy="15.5" r="1.4" fill={stroke} stroke="none" />
            <path d="M25 13c3.5 1.5 5 5.5 4.5 10" fill="none" stroke={detail} strokeWidth="1.8" />
          </>
        )}
        {type === 'b' && (
          <>
            <path d="M12 38h21l-1-3H13l-1 3z" fill={fill} />
            <path d="M15 35c1-5 2.5-8 2.5-10 0-3-4-6.5-4-11 0-5 4-9 9-9s9 4 9 9c0 4.5-4 8-4 11 0 2 1.5 5 2.5 10H15z" fill={fill} />
            <circle cx="22.5" cy="5.5" r="2.2" fill={fill} />
            <path d="M20 17h5M22.5 14.5v5" stroke={color === 'w' ? '#2c2a27' : '#d5d2ca'} strokeWidth="2" />
          </>
        )}
        {type === 'q' && (
          <>
            <path d="M11 38h23v-4H11v4z" fill={fill} />
            <path d="M13 34L8 15l8 9 6.5-13L29 24l8-9-5 19H13z" fill={fill} />
            <circle cx="7.5" cy="13.5" r="2.2" fill={fill} />
            <circle cx="16" cy="10.5" r="2" fill={fill} />
            <circle cx="22.5" cy="8.5" r="2.3" fill={fill} />
            <circle cx="29" cy="10.5" r="2" fill={fill} />
            <circle cx="37.5" cy="13.5" r="2.2" fill={fill} />
          </>
        )}
        {type === 'k' && (
          <>
            <path d="M11 38h23v-4H11v4z" fill={fill} />
            <path d="M14 34c-2-5-5-10-4-15 1-4 5-6 9-4l3.5 2 3.5-2c4-2 8 0 9 4 1 5-2 10-4 15H14z" fill={fill} />
            <path d="M22.5 6v10M18 10h9" stroke={stroke} strokeWidth="2.8" />
            <path d="M16 28h13" stroke={detail} strokeWidth="1.8" />
          </>
        )}
      </g>
    </svg>
  );
};

export const ChessPiece: React.FC<PieceProps> = ({ type, color, pieceSet }) => {
  if (pieceSet === 'classic') {
    const key = `${color}${type}`;
    return (
      <span
        aria-hidden="true"
        style={{
          fontSize: 'clamp(1.7rem, 7vw, 2.75rem)',
          lineHeight: 1,
          color: color === 'w' ? '#ffffff' : '#1b1917',
          textShadow:
            color === 'w'
              ? '0 1px 2px rgba(0,0,0,0.85), 0 0 1px #000'
              : '0 1px 0 rgba(255,255,255,0.28)',
          fontFamily: '"Segoe UI Symbol", "Apple Symbols", serif',
        }}
      >
        {UNICODE_CLASSIC[key]}
      </span>
    );
  }

  if (pieceSet === 'minimal') {
    return (
      <span
        aria-hidden="true"
        style={{
          width: '76%',
          height: '76%',
          borderRadius: type === 'k' ? '10px' : '50%',
          background: color === 'w' ? '#fafaf6' : '#282623',
          color: color === 'w' ? '#24221f' : '#f4f4f0',
          border: `2.5px solid ${color === 'w' ? '#3a3733' : '#d2d0c8'}`,
          display: 'grid',
          placeItems: 'center',
          fontWeight: 800,
          fontSize: 'clamp(0.85rem, 3.2vw, 1.25rem)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
        }}
      >
        {LABEL_MINIMAL[type]}
      </span>
    );
  }

  return <NeoPiece type={type} color={color} />;
};

export const DuckPieceIcon: React.FC = () => (
  <svg viewBox="0 0 45 45" width="82%" height="82%" aria-hidden="true">
    <path
      d="M8 29c0-7 6-9 14-9 5 0 9 1 12 4 3 3 3 8 1 11-2 3-7 4-14 4-8 0-13-4-13-10z"
      fill="#ffd43b"
      stroke="#5b3e00"
      strokeWidth="2.4"
    />
    <circle cx="29" cy="15" r="8" fill="#ffe066" stroke="#5b3e00" strokeWidth="2.4" />
    <path d="M36 14l7 2-7 3.5V14z" fill="#f08c00" stroke="#5b3e00" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="31" cy="13" r="1.6" fill="#1d1a14" />
  </svg>
);
