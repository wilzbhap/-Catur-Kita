import React, { useMemo } from 'react';
import { Chess, Color, Square } from 'chess.js';
import { BoardThemeId, PieceSetId } from '../types/chess';
import { BOARD_THEMES } from '../utils/data';
import { ChessPiece, DuckPieceIcon } from './ChessPieces';

interface ChessBoardProps {
  fen: string;
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  is3D?: boolean;
  flipped?: boolean;
  selectedSquare?: Square | null;
  legalTargets?: Square[];
  lastMove?: { from: string; to: string } | null;
  hintSquares?: { from: string; to: string } | null;
  showCoords?: boolean;
  showLegalMoves?: boolean;
  duckSquare?: Square | null;
  placingDuck?: boolean;
  visibleSquares?: Set<string> | null;
  dropMode?: boolean;
  disabled?: boolean;
  onSquareClick: (sq: Square) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  boardTheme,
  pieceSet,
  is3D = false,
  flipped = false,
  selectedSquare = null,
  legalTargets = [],
  lastMove = null,
  hintSquares = null,
  showCoords = true,
  showLegalMoves = true,
  duckSquare = null,
  placingDuck = false,
  visibleSquares = null,
  dropMode = false,
  disabled = false,
  onSquareClick,
}) => {
  const theme = BOARD_THEMES[boardTheme];

  const game = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const board = game.board();
  const inCheckColor: Color | null = game.inCheck() ? game.turn() : null;

  const legalSet = useMemo(() => new Set<string>(legalTargets), [legalTargets]);

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div className="board-perspective">
      <div
        className={`chess-board ${is3D ? 'mode-3d' : ''}`}
        role="grid"
        aria-label="Papan catur"
      >
        {displayRanks.map((rank, rVisIdx) =>
          displayFiles.map((file, cVisIdx) => {
            const sq = `${file}${rank}` as Square;
            const rIdx = RANKS.indexOf(rank);
            const cIdx = FILES.indexOf(file);
            const isLight = (rIdx + cIdx) % 2 === 0;
            const piece = board[rIdx][cIdx];
            const isSelected = selectedSquare === sq;
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isHint = hintSquares && (hintSquares.from === sq || hintSquares.to === sq);
            const isLegal = legalSet.has(sq);
            const isDuck = duckSquare === sq;
            const isFogged = visibleSquares !== null && !visibleSquares.has(sq);
            const isKingInCheck =
              inCheckColor !== null &&
              piece &&
              piece.type === 'k' &&
              piece.color === inCheckColor;

            let bg = isLight ? theme.light : theme.dark;
            if (isLast) bg = isLight ? theme.lastLight : theme.lastDark;
            if (isSelected) bg = '#d6e35c';
            if (isHint) bg = isLight ? '#8ecae6' : '#4a98ba';
            if (isKingInCheck) bg = '#e05a4f';
            if (placingDuck && !piece && !isDuck) {
              // Subtle warm tint on valid duck landing squares
              bg = isLight ? '#f4edc2' : '#8b9d52';
            }

            const coordColor = isLight ? theme.coordLight : theme.coordDark;
            const pieceLabel = piece
              ? `${piece.color === 'w' ? 'Putih' : 'Hitam'} ${piece.type.toUpperCase()}`
              : isDuck
                ? 'Bebek pemblokir'
                : 'kosong';

            return (
              <button
                key={sq}
                type="button"
                role="gridcell"
                className="board-square"
                style={{ backgroundColor: bg }}
                disabled={disabled}
                aria-label={`Petak ${sq}, ${isFogged ? 'tertutup kabut' : pieceLabel}${isLegal ? ', langkah legal' : ''}`}
                onClick={() => onSquareClick(sq)}
              >
                {showCoords && cVisIdx === 0 && (
                  <span className="sq-coord-rank" style={{ color: coordColor }}>
                    {rank}
                  </span>
                )}
                {showCoords && rVisIdx === 7 && (
                  <span className="sq-coord-file" style={{ color: coordColor }}>
                    {file}
                  </span>
                )}

                {isFogged ? (
                  <div className="fog-overlay" aria-hidden="true">
                    ?
                  </div>
                ) : (
                  <>
                    {piece && (
                      <div className="piece-wrap">
                        <ChessPiece type={piece.type} color={piece.color} pieceSet={pieceSet} />
                      </div>
                    )}
                    {isDuck && (
                      <div className="piece-wrap wobble-art">
                        <DuckPieceIcon />
                      </div>
                    )}
                    {showLegalMoves && isLegal && !dropMode && (
                      <div className={piece ? 'legal-ring' : 'legal-dot'} aria-hidden="true" />
                    )}
                    {dropMode && !piece && !isDuck && (
                      <div className="legal-dot" style={{ background: 'rgba(129, 182, 76, 0.72)' }} aria-hidden="true" />
                    )}
                  </>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
