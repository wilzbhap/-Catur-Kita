import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { AppSettings, SavedGame } from '../types/chess';
import { evaluatePosition, findBestMove, formatEval } from '../utils/chessEngine';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { IconDownload, IconFlip, IconLightbulb, IconUndo } from '../components/Icons';
import { downloadBoardPng, downloadTextFile, exportReplayVideo } from '../utils/gifExport';
import { audioManager } from '../utils/audio';

interface AnalysisViewProps {
  settings: AppSettings;
  savedGames: SavedGame[];
  onDeleteSaved: (id: string) => void;
  onNotify: (msg: string) => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  settings,
  savedGames,
  onDeleteSaved,
  onNotify,
}) => {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState('');
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [bestHint, setBestHint] = useState<{ san: string; uci: string; evalCp: number } | null>(null);
  const [recording, setRecording] = useState<string | null>(null);
  const [historyPgn, setHistoryPgn] = useState('');

  const game = useMemo(() => {
    try {
      const g = new Chess();
      if (historyPgn) {
        g.loadPgn(historyPgn);
        return g;
      }
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen, historyPgn]);

  const evalCp = useMemo(() => evaluatePosition(game), [game]);
  const currentLegal = useMemo(() => {
    if (!selected) return [];
    return game.moves({ square: selected, verbose: true }).map((m) => m.to);
  }, [game, selected]);

  const handleSquare = (sq: Square) => {
    const g = new Chess();
    if (historyPgn) g.loadPgn(historyPgn);
    else g.load(fen);

    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      const m = g.move({ from: selected, to: sq, promotion: 'q' });
      if (m) {
        setFen(g.fen());
        setHistoryPgn(g.pgn());
        setSelected(null);
        setBestHint(null);
        audioManager.playSfx(m.captured ? 'capture' : 'move', settings.sfxEnabled);
        return;
      }
    }
    const p = g.get(sq);
    if (p && p.color === g.turn()) setSelected(sq);
    else setSelected(null);
  };

  const askEngine = () => {
    const rec = findBestMove(game.fen(), 2);
    if (!rec) {
      onNotify('Tidak ada langkah legal untuk dianalisis.');
      return;
    }
    setBestHint({ san: rec.san, uci: rec.uci, evalCp: rec.evalCp });
    onNotify(`Rekomendasi terbaik: ${rec.san} (${formatEval(rec.evalCp)})`);
  };

  const handleImportFen = () => {
    try {
      const g = new Chess(fenInput.trim());
      setHistoryPgn('');
      setFen(g.fen());
      setBestHint(null);
      setSelected(null);
      onNotify('FEN berhasil dimuat.');
    } catch {
      onNotify('Format FEN tidak valid. Periksa kembali string posisi.');
    }
  };

  const handleImportPgn = () => {
    try {
      const g = new Chess();
      g.loadPgn(pgnInput.trim());
      setHistoryPgn(g.pgn());
      setFen(g.fen());
      setBestHint(null);
      setSelected(null);
      onNotify(`PGN berhasil dimuat (${g.history().length} langkah).`);
    } catch {
      onNotify('Format PGN tidak valid.');
    }
  };

  const handleUndo = () => {
    if (!historyPgn) return;
    const g = new Chess();
    g.loadPgn(historyPgn);
    if (g.undo()) {
      setHistoryPgn(g.pgn());
      setFen(g.fen());
      setBestHint(null);
    }
  };

  const handleExportVideo = async () => {
    const pgn = historyPgn || game.pgn();
    if (!pgn) {
      onNotify('Belum ada langkah untuk direkam menjadi video rekap.');
      return;
    }
    setRecording('Menyiapkan rekaman...');
    const ok = await exportReplayVideo(pgn, settings.boardTheme, (text) => setRecording(text));
    setRecording(null);
    if (ok) onNotify('Video rekap partai (.webm) berhasil diunduh.');
    else onNotify('Browser ini belum mendukung rekaman video canvas. Gunakan tombol Unduh PNG.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Engine &amp; Analisis PGN/FEN</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          Evaluasi posisi lokal, rekomendasi langkah terbaik, impor atau ekspor PGN/FEN, dan simpan rekap partai.
        </p>
      </div>

      <div className="play-layout">
        <div className="board-column">
          <div className="player-bar">
            <span className="player-name">
              Evaluasi: <strong className="tabular">{formatEval(evalCp)}</strong>
            </span>
            <span className="badge-tag green">
              Giliran {game.turn() === 'w' ? 'Putih' : 'Hitam'}
            </span>
          </div>

          <div className="board-and-eval">
            <EvalBar evalCp={evalCp} flipped={flipped} />
            <ChessBoard
              fen={game.fen()}
              boardTheme={settings.boardTheme}
              pieceSet={settings.pieceSet}
              is3D={settings.is3D}
              showCoords={settings.showCoords}
              showLegalMoves={settings.showLegalMoves}
              flipped={flipped}
              selectedSquare={selected}
              legalTargets={currentLegal}
              hintSquares={bestHint ? { from: bestHint.uci.slice(0, 2), to: bestHint.uci.slice(2, 4) } : null}
              onSquareClick={handleSquare}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn-primary" onClick={askEngine}>
              <IconLightbulb size={18} />
              Saran Langkah Terbaik
            </button>
            <button type="button" className="btn-secondary" onClick={handleUndo} disabled={!historyPgn}>
              <IconUndo size={18} />
              Undo
            </button>
            <button type="button" className="btn-secondary" onClick={() => setFlipped((f) => !f)}>
              <IconFlip size={18} />
              Putar
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setHistoryPgn('');
                setFen(new Chess().fen());
                setBestHint(null);
              }}
            >
              Reset
            </button>
          </div>

          {bestHint && (
            <div className="surface-row" style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
              <span>
                Rekomendasi mesin: <strong>{bestHint.san}</strong> (evaluasi {formatEval(bestHint.evalCp)})
              </span>
            </div>
          )}
        </div>

        <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>Ekspor Posisi &amp; Rekap</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                downloadTextFile(`caturkita-${Date.now()}.pgn`, historyPgn || game.pgn() || game.fen());
                onNotify('File PGN diunduh.');
              }}
            >
              <IconDownload size={18} />
              Unduh PGN
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => downloadBoardPng(game.fen(), settings.boardTheme, `CaturKita (${formatEval(evalCp)})`)}
            >
              <IconDownload size={18} />
              Unduh PNG
            </button>
            <button type="button" className="btn-secondary" disabled={Boolean(recording)} onClick={handleExportVideo}>
              {recording ? recording : 'Rekam Rekap (.webm)'}
            </button>
          </div>

          <hr className="divider" />

          <div>
            <label className="field-label" htmlFor="fen-import">Impor FEN</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="fen-import"
                className="text-input"
                type="text"
                placeholder="Tempel string FEN..."
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
              />
              <button type="button" className="btn-secondary" onClick={handleImportFen}>
                Muat
              </button>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="pgn-import">Impor PGN</label>
            <textarea
              id="pgn-import"
              className="textarea-input"
              placeholder="Tempel notasi PGN, misal: 1. e4 e5 2. Nf3 Nc6"
              value={pgnInput}
              onChange={(e) => setPgnInput(e.target.value)}
            />
            <button type="button" className="btn-secondary" style={{ marginTop: 8 }} onClick={handleImportPgn}>
              Muat PGN
            </button>
          </div>

          <hr className="divider" />

          <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Partai Tersimpan ({savedGames.length})</h2>
          {savedGames.length === 0 ? (
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              Belum ada partai tersimpan. Mainkan satu partai lalu tekan tombol Simpan.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
              {savedGames.map((sg) => (
                <div key={sg.id} className="surface-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem' }}>
                      {sg.white} vs {sg.black}
                    </strong>
                    <span className="badge-tag">{sg.result}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {sg.mode} | {sg.movesCount} langkah | {sg.date}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ minHeight: 36, padding: '4px 10px', fontSize: '0.82rem' }}
                      onClick={() => {
                        setHistoryPgn(sg.pgn);
                        setFen(sg.fen);
                        onNotify('Partai dimuat ke papan analisis.');
                      }}
                    >
                      Analisis
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      style={{ minHeight: 36, padding: '4px 10px', fontSize: '0.82rem' }}
                      onClick={() => onDeleteSaved(sg.id)}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
