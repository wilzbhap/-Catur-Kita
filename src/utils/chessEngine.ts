import { Chess, Move, PieceSymbol } from 'chess.js';
import { BotProfile } from '../types/chess';

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables (white perspective, rank 8 to rank 1)
const PST_P = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_N = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_B = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_R = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const PST_Q = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_K = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

function getPst(type: PieceSymbol, idx: number, isWhite: boolean): number {
  const tableIdx = isWhite ? idx : 63 - idx;
  switch (type) {
    case 'p': return PST_P[tableIdx];
    case 'n': return PST_N[tableIdx];
    case 'b': return PST_B[tableIdx];
    case 'r': return PST_R[tableIdx];
    case 'q': return PST_Q[tableIdx];
    case 'k': return PST_K[tableIdx];
  }
}

/** Evaluates position in centipawns from White's perspective (+ = White better). */
export function evaluatePosition(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -99999 : 99999;
  }
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) {
    return 0;
  }

  const board = game.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = r * 8 + c;
      const isWhite = piece.color === 'w';
      const val = PIECE_VALUE[piece.type] + getPst(piece.type, idx, isWhite);
      score += isWhite ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreMove = (m: Move) => {
      let s = 0;
      if (m.captured) s += PIECE_VALUE[m.captured] * 10 - PIECE_VALUE[m.piece];
      if (m.promotion) s += 800;
      if (m.san.includes('+')) s += 80;
      if (m.san.includes('#')) s += 10000;
      return s;
    };
    return scoreMove(b) - scoreMove(a);
  });
}

function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || game.isGameOver()) {
    return evaluatePosition(game);
  }

  const moves = orderMoves(game.moves({ verbose: true }));
  if (moves.length === 0) return evaluatePosition(game);

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export interface EngineRecommendation {
  move: Move;
  evalCp: number;
  san: string;
  uci: string;
}

export function findBestMove(
  fen: string,
  depth = 2,
  duckSquare?: string | null
): EngineRecommendation | null {
  const game = new Chess(fen);
  let moves = orderMoves(game.moves({ verbose: true }));
  if (duckSquare) {
    moves = moves.filter((m) => m.to !== duckSquare);
  }
  if (moves.length === 0) return null;

  const isWhite = game.turn() === 'w';
  let bestMove = moves[0];
  let bestEval = isWhite ? -Infinity : Infinity;

  for (const move of moves) {
    game.move(move);
    const ev = minimax(game, Math.max(0, depth - 1), -Infinity, Infinity, !isWhite);
    game.undo();

    if (isWhite ? ev > bestEval : ev < bestEval) {
      bestEval = ev;
      bestMove = move;
    }
  }

  return {
    move: bestMove,
    evalCp: bestEval,
    san: bestMove.san,
    uci: `${bestMove.from}${bestMove.to}${bestMove.promotion || ''}`,
  };
}

export function pickBotMove(fen: string, bot: BotProfile, duckSquare?: string | null): Move | null {
  const game = new Chess(fen);
  let moves = orderMoves(game.moves({ verbose: true }));
  if (duckSquare) {
    moves = moves.filter((m) => m.to !== duckSquare);
  }
  if (moves.length === 0) return null;

  // Lower-rated bots play with controlled randomness
  if (Math.random() < bot.randomness) {
    const pool = moves.slice(0, Math.min(moves.length, 6));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const isWhite = game.turn() === 'w';
  const scored: { move: Move; score: number }[] = [];

  for (const move of moves) {
    game.move(move);
    const ev = minimax(game, Math.max(0, bot.depth - 1), -Infinity, Infinity, !isWhite);
    game.undo();
    scored.push({ move, score: ev });
  }

  scored.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));
  if (bot.rating < 1000 && scored.length > 2) {
    const pickIdx = Math.random() < 0.65 ? 0 : Math.floor(Math.random() * Math.min(3, scored.length));
    return scored[pickIdx].move;
  }
  return scored[0].move;
}

export function formatEval(cp: number): string {
  if (Math.abs(cp) >= 90000) {
    return cp > 0 ? 'M+' : 'M-';
  }
  const pawns = cp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function buildOddsFen(odds: 'none' | 'pawn_f7' | 'knight_b8' | 'rook_a8' | 'queen_d8'): string {
  switch (odds) {
    case 'pawn_f7':
      return 'rnbqkbnr/ppppp1pp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    case 'knight_b8':
      return 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    case 'rook_a8':
      return '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1';
    case 'queen_d8':
      return 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    default:
      return new Chess().fen();
  }
}

export function getVisibleSquaresForFog(game: Chess, color: 'w' | 'b'): Set<string> {
  const visible = new Set<string>();
  const board = game.board();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;
      const sq = `${files[c]}${8 - r}`;
      visible.add(sq);
      // Reveal 1-square radius around own pieces
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            visible.add(`${files[nc]}${8 - nr}`);
          }
        }
      }
    }
  }

  // Also reveal all destination squares of legal moves for current side
  if (game.turn() === color) {
    for (const m of game.moves({ verbose: true })) {
      visible.add(m.to);
    }
  }

  return visible;
}
