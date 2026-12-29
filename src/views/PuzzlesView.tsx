import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { AppSettings, RatingsMap } from '../types/chess';
import { FINAL_PUZZLES } from '../utils/data';
import { ChessBoard } from '../components/ChessBoard';
import { IconLightbulb, IconRefresh } from '../components/Icons';
import { audioManager } from '../utils/audio';

interface PuzzlesViewProps {
  settings: AppSettings;
  ratings: RatingsMap;
  solvedIds: string[];
  onPuzzleResult: (puzzleId: string, correct: boolean, puzzleRating: number) => void;
}

export const PuzzlesView: React.FC<PuzzlesViewProps> = ({
  settings,
  ratings,
  solvedIds,
  onPuzzleResult,
}) => {
  const [filter, setFilter] = useState<'Semua' | 'Skakmat' | 'Fork' | 'Pin' | 'Pertahanan'>('Semua');
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [showHint, setShowHint] = useState(false);

  const list = useMemo(() => {
    const base = filter === 'Semua' ? FINAL_PUZZLES : FINAL_PUZZLES.filter((p) => p.theme === filter);
    return [...base].sort((a, b) => Math.abs(a.rating - ratings.puzzle) - Math.abs(b.rating - ratings.puzzle));
  }, [filter, ratings.puzzle]);

  const puzzle = list[idx % list.length];
  const game = useMemo(() => new Chess(puzzle.fen), [puzzle.fen]);
  const [displayFen, setDisplayFen] = useState(puzzle.fen);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);

  const syncPuzzle = (newIdx: number, nextList = list) => {
    const p = nextList[newIdx % nextList.length];
    setIdx(newIdx % nextList.length);
    setDisplayFen(p.fen);
    setSelected(null);
    setStatus('playing');
    setShowHint(false);
    setLastMove(null);
  };

  const currentLegal = useMemo(() => {
    if (!selected || status !== 'playing') return [];
    const g = new Chess(displayFen);
    return g.moves({ square: selected, verbose: true }).map((m) => m.to);
  }, [selected, displayFen, status]);

  const handleSquare = (sq: Square) => {
    if (status === 'correct') return;
    const g = new Chess(displayFen);

    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      const attempt = g.move({ from: selected, to: sq, promotion: 'q' });
      if (attempt) {
        const uci = `${attempt.from}${attempt.to}`;
        const expected = puzzle.solutionUci[0];
        if (uci === expected || attempt.san.includes('#')) {
          setDisplayFen(g.fen());
          setLastMove({ from: attempt.from, to: attempt.to });
          setStatus('correct');
          setSelected(null);
          audioManager.playSfx('correct', settings.sfxEnabled);
          onPuzzleResult(puzzle.id, true, puzzle.rating);
        } else {
          setStatus('wrong');
          setSelected(null);
          audioManager.playSfx('wrong', settings.sfxEnabled);
          onPuzzleResult(puzzle.id, false, puzzle.rating);
        }
        return;
      }
    }

    const piece = g.get(sq);
    if (piece && piece.color === g.turn()) {
      setSelected(sq);
      setStatus('playing');
    } else {
      setSelected(null);
    }
  };

  const retry = () => {
    setDisplayFen(puzzle.fen);
    setSelected(null);
    setStatus('playing');
    setLastMove(null);
  };

  const hintSquares = showHint
    ? { from: puzzle.solutionUci[0].slice(0, 2), to: puzzle.solutionUci[0].slice(2, 4) }
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Puzzle Taktik</h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
            Menyesuaikan rating puzzle kamu ({ratings.puzzle}). Streak saat ini: {ratings.puzzleStreak}.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(['Semua', 'Skakmat', 'Fork', 'Pin', 'Pertahanan'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="btn-secondary"
              style={{
                minHeight: 40,
                padding: '6px 12px',
                borderColor: filter === t ? 'var(--accent)' : undefined,
              }}
              onClick={() => {
                setFilter(t);
                const nextList = t === 'Semua' ? FINAL_PUZZLES : FINAL_PUZZLES.filter((p) => p.theme === t);
                syncPuzzle(0, nextList);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="play-layout">
        <div className="board-column">
          <div className="player-bar">
            <div className="player-info">
              <div>
                <div className="player-name">{puzzle.title}</div>
                <div className="player-meta">
                  Giliran {game.turn() === 'w' ? 'Putih' : 'Hitam'} | Tema {puzzle.theme}
                </div>
              </div>
            </div>
            <span className="badge-tag green tabular">Rating {puzzle.rating}</span>
          </div>

          <ChessBoard
            fen={displayFen}
            boardTheme={settings.boardTheme}
            pieceSet={settings.pieceSet}
            is3D={settings.is3D}
            showCoords={settings.showCoords}
            showLegalMoves={settings.showLegalMoves}
            flipped={puzzle.turn === 'b'}
            selectedSquare={selected}
            legalTargets={currentLegal}
            lastMove={lastMove}
            hintSquares={hintSquares}
            onSquareClick={handleSquare}
          />
        </div>

        <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>
              Teka-teki {idx + 1} / {list.length}
            </h2>
            <span className="badge-tag tabular">{solvedIds.length} selesai</span>
          </div>

          <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
            Temukan langkah terbaik untuk {puzzle.turn === 'w' ? 'Putih' : 'Hitam'}.
          </p>

          {status === 'correct' && (
            <div className="surface-row" style={{ flexDirection: 'column', alignItems: 'flex-start', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
              <strong style={{ color: '#c2ec98' }}>Benar! Taktik ditemukan.</strong>
              <span style={{ fontSize: '0.88rem', color: 'var(--ink-primary)' }}>{puzzle.explanation}</span>
            </div>
          )}

          {status === 'wrong' && (
            <div className="surface-row" style={{ flexDirection: 'column', alignItems: 'flex-start', borderColor: 'var(--danger)', background: 'rgba(224,90,79,0.16)' }}>
              <strong style={{ color: '#ffb4ad' }}>Belum tepat.</strong>
              <span style={{ fontSize: '0.88rem', color: 'var(--ink-primary)' }}>
                Coba cari ancaman skak atau serangan ganda.
              </span>
            </div>
          )}

          {showHint && status !== 'correct' && (
            <div className="surface-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <strong style={{ fontSize: '0.85rem', color: 'var(--warn)' }}>Petunjuk:</strong>
              <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{puzzle.hint}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={() => setShowHint(true)}>
              <IconLightbulb size={18} />
              Petunjuk
            </button>
            <button type="button" className="btn-secondary" onClick={retry}>
              <IconRefresh size={18} />
              Ulangi
            </button>
            <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={() => syncPuzzle(idx + 1)}>
              Puzzle Berikutnya
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
