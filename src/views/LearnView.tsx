import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { AppSettings } from '../types/chess';
import { LESSONS, OPENINGS } from '../utils/data';
import { ChessBoard } from '../components/ChessBoard';
import { audioManager } from '../utils/audio';

interface LearnViewProps {
  settings: AppSettings;
}

export const LearnView: React.FC<LearnViewProps> = ({ settings }) => {
  const [tab, setTab] = useState<'lessons' | 'openings'>('lessons');

  // Lesson state
  const [lessonIdx, setLessonIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [lessonStatus, setLessonStatus] = useState<'ready' | 'done' | 'retry'>('ready');

  const lesson = LESSONS[lessonIdx];
  const step = lesson.steps[stepIdx];
  const [lessonFen, setLessonFen] = useState(step.fen);

  // Opening Explorer state
  const [openingIdx, setOpeningIdx] = useState(0);
  const [movePos, setMovePos] = useState(0);

  const opening = OPENINGS[openingIdx];
  const openingGame = useMemo(() => {
    const g = new Chess();
    let last: { from: string; to: string } | null = null;
    for (let i = 0; i < movePos && i < opening.moves.length; i++) {
      const m = g.move(opening.moves[i]);
      if (m) last = { from: m.from, to: m.to };
    }
    return { fen: g.fen(), last };
  }, [opening, movePos]);

  const loadLessonStep = (lIdx: number, sIdx: number) => {
    const st = LESSONS[lIdx].steps[sIdx];
    setLessonIdx(lIdx);
    setStepIdx(sIdx);
    setLessonFen(st.fen);
    setSelected(null);
    setLessonStatus('ready');
  };

  const lessonLegal = useMemo(() => {
    if (!selected || lessonStatus === 'done') return [];
    const g = new Chess(lessonFen);
    return g.moves({ square: selected, verbose: true }).map((m) => m.to);
  }, [selected, lessonFen, lessonStatus]);

  const handleLessonSquare = (sq: Square) => {
    if (lessonStatus === 'done') return;
    const g = new Chess(lessonFen);
    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      const m = g.move({ from: selected, to: sq, promotion: 'q' });
      if (m) {
        const uci = `${m.from}${m.to}`;
        if (!step.expectedUci || uci === step.expectedUci) {
          setLessonFen(g.fen());
          setLessonStatus('done');
          setSelected(null);
          audioManager.playSfx('correct', settings.sfxEnabled);
        } else {
          setLessonStatus('retry');
          setSelected(null);
          audioManager.playSfx('wrong', settings.sfxEnabled);
        }
        return;
      }
    }
    const p = g.get(sq);
    if (p && p.color === g.turn()) setSelected(sq);
    else setSelected(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Pembukaan &amp; Pelajaran</h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
            Pelatih interaktif untuk aturan dasar, rokade, en passant, dan eksplorer pembukaan.
          </p>
        </div>
        <div className="tab-bar" role="tablist" aria-label="Pilih tab belajar">
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={tab === 'lessons'}
            onClick={() => setTab('lessons')}
          >
            Modul Pelajaran
          </button>
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={tab === 'openings'}
            onClick={() => setTab('openings')}
          >
            Eksplorer Pembukaan
          </button>
        </div>
      </div>

      {tab === 'lessons' ? (
        <div className="play-layout">
          <div className="board-column">
            <div className="player-bar">
              <div>
                <div className="player-name">{lesson.title}</div>
                <div className="player-meta">
                  Langkah {stepIdx + 1} dari {lesson.steps.length}: {step.title}
                </div>
              </div>
              <span className="badge-tag green">{lesson.level}</span>
            </div>

            <ChessBoard
              fen={lessonFen}
              boardTheme={settings.boardTheme}
              pieceSet={settings.pieceSet}
              is3D={settings.is3D}
              showCoords={settings.showCoords}
              showLegalMoves={settings.showLegalMoves}
              selectedSquare={selected}
              legalTargets={lessonLegal}
              hintSquares={
                lessonStatus === 'retry' && step.expectedUci
                  ? { from: step.expectedUci.slice(0, 2), to: step.expectedUci.slice(2, 4) }
                  : null
              }
              onSquareClick={handleLessonSquare}
            />
          </div>

          <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>Pilih Modul</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {LESSONS.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  className="surface-row"
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    borderColor: i === lessonIdx ? 'var(--accent)' : undefined,
                    background: i === lessonIdx ? 'var(--accent-soft)' : undefined,
                  }}
                  onClick={() => loadLessonStep(i, 0)}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{l.title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{l.summary}</div>
                  </div>
                  <span className="badge-tag">{l.level}</span>
                </button>
              ))}
            </div>

            <hr className="divider" />

            <div className="surface-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
              <strong>Instruksi:</strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--ink-primary)' }}>{step.instruction}</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>Tips: {step.tip}</span>
            </div>

            {lessonStatus === 'done' && (
              <div className="surface-row" style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
                <strong style={{ color: '#c2ec98' }}>Bagus! Langkah berhasil.</strong>
                {stepIdx + 1 < lesson.steps.length ? (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => loadLessonStep(lessonIdx, stepIdx + 1)}
                  >
                    Lanjut
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => loadLessonStep((lessonIdx + 1) % LESSONS.length, 0)}
                  >
                    Modul Berikutnya
                  </button>
                )}
              </div>
            )}

            {lessonStatus === 'retry' && (
              <div className="surface-row" style={{ borderColor: 'var(--warn)', background: 'rgba(229,169,60,0.14)' }}>
                <span style={{ fontSize: '0.88rem' }}>
                  Belum sesuai target. Ikuti petak biru yang disorot di papan.
                </span>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="play-layout">
          <div className="board-column">
            <div className="player-bar">
              <div>
                <div className="player-name">{opening.name}</div>
                <div className="player-meta">Kode ECO: {opening.eco}</div>
              </div>
              <span className="badge-tag green tabular">
                Langkah {movePos}/{opening.moves.length}
              </span>
            </div>

            <ChessBoard
              fen={openingGame.fen}
              boardTheme={settings.boardTheme}
              pieceSet={settings.pieceSet}
              is3D={settings.is3D}
              showCoords={settings.showCoords}
              lastMove={openingGame.last}
              onSquareClick={() => {}}
            />

            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={movePos === 0}
                onClick={() => setMovePos(0)}
              >
                Awal
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={movePos === 0}
                onClick={() => setMovePos((p) => Math.max(0, p - 1))}
              >
                Mundur
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={movePos >= opening.moves.length}
                onClick={() => {
                  setMovePos((p) => Math.min(opening.moves.length, p + 1));
                  audioManager.playSfx('move', settings.sfxEnabled);
                }}
              >
                Maju
              </button>
            </div>
          </div>

          <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>Eksplorer Pembukaan</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {OPENINGS.map((op, i) => (
                <button
                  key={op.id}
                  type="button"
                  className="surface-row"
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    borderColor: i === openingIdx ? 'var(--accent)' : undefined,
                    background: i === openingIdx ? 'var(--accent-soft)' : undefined,
                  }}
                  onClick={() => {
                    setOpeningIdx(i);
                    setMovePos(0);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{op.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{op.description}</div>
                  </div>
                  <span className="badge-tag">{op.eco}</span>
                </button>
              ))}
            </div>

            <hr className="divider" />

            <div className="surface-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
              <strong>Ide Utama:</strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{opening.keyIdea}</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {opening.moves.map((m, i) => (
                <button
                  key={`${m}-${i}`}
                  type="button"
                  className="badge-tag tabular"
                  style={{
                    minHeight: 36,
                    padding: '4px 10px',
                    background: i + 1 === movePos ? 'var(--accent)' : undefined,
                    color: i + 1 === movePos ? '#182010' : undefined,
                    border: '1px solid var(--border-strong)',
                  }}
                  onClick={() => setMovePos(i + 1)}
                >
                  {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}
                  {m}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
