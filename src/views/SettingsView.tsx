import React from 'react';
import { AppSettings, BoardThemeId, PieceSetId } from '../types/chess';
import { BOARD_THEMES } from '../utils/data';
import { ChessBoard } from '../components/ChessBoard';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetStats: () => void;
}

const PREVIEW_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdate,
  onResetStats,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Visual &amp; Audio</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          Atur tampilan papan 2D atau 3D, gaya bidak, suara efek langkah, serta musik menu.
        </p>
      </div>

      <div className="play-layout">
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="field-label" htmlFor="theme-select">Tema Papan</label>
            <select
              id="theme-select"
              className="select-input"
              value={settings.boardTheme}
              onChange={(e) => onUpdate({ boardTheme: e.target.value as BoardThemeId })}
            >
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => (
                <option key={id} value={id}>{BOARD_THEMES[id].name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="piece-select">Set Bidak</label>
            <select
              id="piece-select"
              className="select-input"
              value={settings.pieceSet}
              onChange={(e) => onUpdate({ pieceSet: e.target.value as PieceSetId })}
            >
              <option value="neo">Neo (Gaya Chess.com)</option>
              <option value="classic">Klasik (Staunton)</option>
              <option value="minimal">Minimal (Huruf K/Q/R/B/N/P)</option>
            </select>
          </div>

          <div className="grid-2">
            <label className="surface-row" htmlFor="toggle-3d">
              <span>Mode Papan 3D</span>
              <input
                id="toggle-3d"
                type="checkbox"
                checked={settings.is3D}
                onChange={(e) => onUpdate({ is3D: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>

            <label className="surface-row" htmlFor="toggle-sfx">
              <span>Efek Suara Langkah</span>
              <input
                id="toggle-sfx"
                type="checkbox"
                checked={settings.sfxEnabled}
                onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>

            <label className="surface-row" htmlFor="toggle-menu-music">
              <span>Backsound Menu</span>
              <input
                id="toggle-menu-music"
                type="checkbox"
                checked={settings.menuMusicEnabled}
                onChange={(e) => onUpdate({ menuMusicEnabled: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>

            <label className="surface-row" htmlFor="toggle-coords">
              <span>Tampilkan Koordinat</span>
              <input
                id="toggle-coords"
                type="checkbox"
                checked={settings.showCoords}
                onChange={(e) => onUpdate({ showCoords: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>

            <label className="surface-row" htmlFor="toggle-legal">
              <span>Titik Langkah Legal</span>
              <input
                id="toggle-legal"
                type="checkbox"
                checked={settings.showLegalMoves}
                onChange={(e) => onUpdate({ showLegalMoves: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>

            <label className="surface-row" htmlFor="toggle-eval">
              <span>Bar Evaluasi Saat Main</span>
              <input
                id="toggle-eval"
                type="checkbox"
                checked={settings.showEvalBar}
                onChange={(e) => onUpdate({ showEvalBar: e.target.checked })}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>
          </div>

          <label className="surface-row" htmlFor="toggle-autoflip">
            <span>Putar Papan Otomatis (Mode Lokal)</span>
            <input
              id="toggle-autoflip"
              type="checkbox"
              checked={settings.autoFlipLocal}
              onChange={(e) => onUpdate({ autoFlipLocal: e.target.checked })}
              style={{ width: 22, height: 22, accentColor: '#81b64c' }}
            />
          </label>

          <hr className="divider" />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              Kembalikan rating Bullet, Blitz, Rapid, dan Puzzle ke awal.
            </span>
            <button type="button" className="btn-danger" onClick={onResetStats}>
              Reset Rating Lokal
            </button>
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Pratinjau Papan</h2>
          <ChessBoard
            fen={PREVIEW_FEN}
            boardTheme={settings.boardTheme}
            pieceSet={settings.pieceSet}
            is3D={settings.is3D}
            showCoords={settings.showCoords}
            lastMove={{ from: 'f1', to: 'c4' }}
            onSquareClick={() => {}}
          />
        </div>
      </div>
    </div>
  );
};
