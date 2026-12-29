import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, PieceSymbol, Square } from 'chess.js';
import {
  AppSettings,
  BotProfile,
  PlayMode,
  RatingsMap,
  SavedGame,
  TimeControl,
  VariantType,
} from '../types/chess';
import { BOTS, TIME_CONTROLS } from '../utils/data';
import {
  buildOddsFen,
  evaluatePosition,
  findBestMove,
  getVisibleSquaresForFog,
  pickBotMove,
} from '../utils/chessEngine';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { BotAvatarArt, DuckChessArt } from '../components/Artwork';
import { Modal } from '../components/GameModal';
import {
  IconDownload,
  IconFlag,
  IconFlip,
  IconLightbulb,
  IconRefresh,
  IconUndo,
} from '../components/Icons';
import { audioManager } from '../utils/audio';
import { downloadBoardPng, exportReplayVideo } from '../utils/gifExport';

interface PlayViewProps {
  initialMode: PlayMode;
  initialVariant: VariantType;
  settings: AppSettings;
  ratings: RatingsMap;
  onGameComplete: (
    category: TimeControl['category'],
    rated: boolean,
    opponentRating: number,
    score: 0 | 0.5 | 1
  ) => number;
  onSaveGame: (sg: SavedGame) => void;
  onNotify: (msg: string) => void;
}

function fmtTime(sec: number): string {
  if (sec >= 3600) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return `${h}j ${m}m`;
  }
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const POCKET_LABEL: Record<PieceSymbol, string> = {
  p: 'Pion',
  n: 'Kuda',
  b: 'Gajah',
  r: 'Benteng',
  q: 'Menteri',
  k: 'Raja',
};

const FourPlayerArena: React.FC = () => {
  const [turn, setTurn] = useState(0);
  const players = [
    { name: 'Merah', color: '#d9534f' },
    { name: 'Biru', color: '#3b82f6' },
    { name: 'Hijau', color: '#65a30d' },
    { name: 'Kuning', color: '#eab308' },
  ];

  const isVoid = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c > 10) || (r > 10 && c < 3) || (r > 10 && c > 10);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="surface-row" style={{ flexWrap: 'wrap' }}>
        <div>
          <strong>Arena 4-Player Chess (Pratinjau Interaktif)</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
            Papan silang 14x14 untuk 4 pemain. Mode aturan penuh sedang disiapkan.
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setTurn((t) => (t + 1) % 4)}
        >
          Giliran Berikutnya ({players[turn].name})
        </button>
      </div>

      <div className="four-player-grid" role="img" aria-label="Pratinjau papan 4-Player Chess 14 kali 14">
        {Array.from({ length: 14 }).map((_, r) =>
          Array.from({ length: 14 }).map((__, c) => {
            if (isVoid(r, c)) return <div key={`${r}-${c}`} className="fp-void" />;
            const isLight = (r + c) % 2 === 0;
            let badge: string | null = null;
            let badgeColor = '#fff';
            if (r === 13 && c >= 3 && c <= 10) { badge = '♟'; badgeColor = '#ef4444'; }
            if (r === 0 && c >= 3 && c <= 10) { badge = '♟'; badgeColor = '#3b82f6'; }
            if (c === 0 && r >= 3 && r <= 10) { badge = '♟'; badgeColor = '#22c55e'; }
            if (c === 13 && r >= 3 && r <= 10) { badge = '♟'; badgeColor = '#eab308'; }
            return (
              <div
                key={`${r}-${c}`}
                className="fp-cell"
                style={{
                  background: isLight ? '#ebecd0' : '#779556',
                  color: badgeColor,
                  textShadow: '0 1px 2px rgba(0,0,0,0.85)',
                }}
              >
                {badge}
              </div>
            );
          })
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {players.map((p, idx) => (
          <span
            key={p.name}
            className="badge-tag"
            style={{
              borderColor: idx === turn ? p.color : undefined,
              background: idx === turn ? 'rgba(255,255,255,0.12)' : undefined,
              color: idx === turn ? '#fff' : undefined,
            }}
          >
            {idx + 1}. {p.name}
          </span>
        ))}
      </div>
    </div>
  );
};

export const PlayView: React.FC<PlayViewProps> = ({
  initialMode,
  initialVariant,
  settings,
  ratings,
  onGameComplete,
  onSaveGame,
  onNotify,
}) => {
  const [phase, setPhase] = useState<'setup' | 'matching' | 'playing'>('setup');
  const [mode, setMode] = useState<PlayMode>(initialMode);
  const [variant, setVariant] = useState<VariantType>(initialVariant);
  const [odds, setOdds] = useState<'none' | 'pawn_f7' | 'knight_b8' | 'rook_a8' | 'queen_d8'>('none');
  const [rated, setRated] = useState(true);
  const [timeControl, setTimeControl] = useState<TimeControl>(TIME_CONTROLS[5]); // 10 min Rapid
  const [selectedBot, setSelectedBot] = useState<BotProfile>(BOTS[1]); // Bima

  // Game runtime state
  const gameRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);

  // Clocks
  const [whiteSec, setWhiteSec] = useState(timeControl.initialSec);
  const [blackSec, setBlackSec] = useState(timeControl.initialSec);
  const [gameResult, setGameResult] = useState<{
    title: string;
    detail: string;
    delta?: number;
  } | null>(null);

  // Duck Chess state
  const [duckSquare, setDuckSquare] = useState<Square | null>(null);
  const [placingDuck, setPlacingDuck] = useState(false);

  // Crazyhouse pocket
  const [whitePocket, setWhitePocket] = useState<PieceSymbol[]>([]);
  const [blackPocket, setBlackPocket] = useState<PieceSymbol[]>([]);
  const [dropPiece, setDropPiece] = useState<PieceSymbol | null>(null);

  // Chat / Bot comments
  const [chatLog, setChatLog] = useState<{ sender: string; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [recordingMsg, setRecordingMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setVariant(initialVariant);
  }, [initialMode, initialVariant]);

  const isVsComputer = mode === 'bot' || mode === 'multiplayer';
  const opponentName = mode === 'bot'
    ? `${selectedBot.name} (${selectedBot.rating})`
    : mode === 'multiplayer'
      ? `Lawan ${selectedBot.name} (${selectedBot.rating})`
      : 'Pemain Hitam (Lokal)';

  const pushChat = (sender: string, text: string) => {
    setChatLog((prev) => [...prev.slice(-18), { sender, text }]);
  };

  const botComment = (kind: keyof BotProfile['comments']) => {
    if (!isVsComputer) return;
    const pool = selectedBot.comments[kind];
    const line = pool[Math.floor(Math.random() * pool.length)];
    pushChat(selectedBot.name, line);
  };

  const finishGame = (title: string, detail: string, score: 0 | 0.5 | 1 | null) => {
    audioManager.playSfx('gameover', settings.sfxEnabled);
    let delta: number | undefined;
    if (score !== null && isVsComputer) {
      delta = onGameComplete(timeControl.category, mode === 'multiplayer' && rated, selectedBot.rating, score);
      if (score === 1) botComment('lose');
      else if (score === 0) botComment('win');
    }
    setGameResult({ title, detail, delta });
  };

  const checkGameOver = (g: Chess) => {
    if (!g.isGameOver()) return false;
    if (g.isCheckmate()) {
      const winnerIsWhite = g.turn() === 'b';
      const title = winnerIsWhite ? 'Putih Menang (Skakmat)' : 'Hitam Menang (Skakmat)';
      finishGame(title, 'Partai selesai karena skakmat.', winnerIsWhite ? 1 : 0);
      return true;
    }
    if (g.isStalemate()) {
      finishGame('Seri (Pat / Stalemate)', 'Tidak ada langkah legal tersisa.', 0.5);
      return true;
    }
    finishGame('Seri', 'Permainan berakhir imbang.', 0.5);
    return true;
  };

  const startNewGame = () => {
    const g = new Chess(variant === 'odds' ? buildOddsFen(odds) : undefined);
    gameRef.current = g;
    setFen(g.fen());
    setSelected(null);
    setLastMove(null);
    setHintMove(null);
    setHistory([]);
    setGameResult(null);
    setDuckSquare(null);
    setPlacingDuck(false);
    setWhitePocket([]);
    setBlackPocket([]);
    setDropPiece(null);
    setWhiteSec(timeControl.initialSec);
    setBlackSec(timeControl.initialSec);
    setFlipped(false);
    setChatLog([]);

    if (mode === 'multiplayer') {
      setPhase('matching');
      window.setTimeout(() => {
        setPhase('playing');
        botComment('start');
      }, 650);
    } else {
      setPhase('playing');
      if (isVsComputer) botComment('start');
      else pushChat('Sistem', 'Mode dua pemain di satu layar dimulai. Giliran Putih.');
    }
  };

  // Clocks tick during active game
  useEffect(() => {
    if (phase !== 'playing' || gameResult || variant === 'fourplayer') return;
    const id = window.setInterval(() => {
      const turn = gameRef.current.turn();
      if (turn === 'w') {
        setWhiteSec((t) => {
          if (t <= 1) {
            finishGame('Waktu Putih Habis', 'Hitam menang berdasarkan waktu.', 0);
            return 0;
          }
          return t - 1;
        });
      } else {
        setBlackSec((t) => {
          if (t <= 1) {
            finishGame('Waktu Hitam Habis', 'Putih menang berdasarkan waktu.', 1);
            return 0;
          }
          return t - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, gameResult, variant]);

  // Bot reply effect
  useEffect(() => {
    if (phase !== 'playing' || gameResult || !isVsComputer || placingDuck || variant === 'fourplayer') return;
    const g = gameRef.current;
    if (g.turn() !== 'b') return;

    const timer = window.setTimeout(() => {
      const mv = pickBotMove(g.fen(), selectedBot, variant === 'duck' ? duckSquare : null);
      if (!mv) {
        checkGameOver(g);
        return;
      }
      const res = g.move(mv);
      if (!res) return;

      if (variant === 'crazyhouse' && res.captured) {
        setBlackPocket((p) => [...p, res.captured as PieceSymbol]);
      }

      setBlackSec((t) => t + timeControl.incrementSec);
      setFen(g.fen());
      setLastMove({ from: res.from, to: res.to });
      setHistory(g.history());
      setHintMove(null);

      if (res.san.includes('+')) {
        audioManager.playSfx('check', settings.sfxEnabled);
        botComment('check');
      } else if (res.captured) {
        audioManager.playSfx('capture', settings.sfxEnabled);
        botComment('capture');
      } else if (res.flags.includes('k') || res.flags.includes('q')) {
        audioManager.playSfx('castle', settings.sfxEnabled);
      } else {
        audioManager.playSfx('move', settings.sfxEnabled);
      }

      // Move duck randomly in Duck Chess for bot
      if (variant === 'duck' && !g.isGameOver()) {
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['3', '4', '5', '6'];
        const empties: Square[] = [];
        for (const f of files) {
          for (const r of ranks) {
            const sq = `${f}${r}` as Square;
            if (!g.get(sq) && sq !== duckSquare) empties.push(sq);
          }
        }
        if (empties.length > 0) {
          setDuckSquare(empties[Math.floor(Math.random() * empties.length)]);
        }
      }

      checkGameOver(g);
    }, 480);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, phase, gameResult, isVsComputer, placingDuck, variant]);

  const legalTargets = useMemo(() => {
    if (!selected || placingDuck || dropPiece) return [];
    const moves = gameRef.current.moves({ square: selected, verbose: true });
    return moves
      .filter((m) => variant !== 'duck' || m.to !== duckSquare)
      .map((m) => m.to);
  }, [selected, fen, placingDuck, variant, duckSquare, dropPiece]);

  const visibleSquares = useMemo(() => {
    if (variant !== 'fog') return null;
    const viewer = mode === 'local' ? gameRef.current.turn() : 'w';
    return getVisibleSquaresForFog(gameRef.current, viewer);
  }, [variant, fen, mode]);

  const evalCp = useMemo(() => evaluatePosition(gameRef.current), [fen]);

  const commitMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    const g = gameRef.current;
    const res = g.move({ from, to, promotion: promotion || 'q' });
    if (!res) return;

    if (variant === 'crazyhouse' && res.captured) {
      if (res.color === 'w') setWhitePocket((p) => [...p, res.captured as PieceSymbol]);
      else setBlackPocket((p) => [...p, res.captured as PieceSymbol]);
    }

    if (res.color === 'w') setWhiteSec((t) => t + timeControl.incrementSec);
    else setBlackSec((t) => t + timeControl.incrementSec);

    setFen(g.fen());
    setLastMove({ from: res.from, to: res.to });
    setHistory(g.history());
    setSelected(null);
    setHintMove(null);

    if (res.san.includes('+')) audioManager.playSfx('check', settings.sfxEnabled);
    else if (res.captured) audioManager.playSfx('capture', settings.sfxEnabled);
    else if (res.flags.includes('k') || res.flags.includes('q')) audioManager.playSfx('castle', settings.sfxEnabled);
    else audioManager.playSfx('move', settings.sfxEnabled);

    if (variant === 'duck' && !g.isGameOver()) {
      setPlacingDuck(true);
      onNotify('Pilih satu petak kosong untuk menaruh bebek pemblokir.');
      return;
    }

    if (!checkGameOver(g) && mode === 'local' && settings.autoFlipLocal) {
      setFlipped(g.turn() === 'b');
    }
  };

  const handleSquareClick = (sq: Square) => {
    if (phase !== 'playing' || gameResult || variant === 'fourplayer') return;
    const g = gameRef.current;

    if (placingDuck) {
      if (g.get(sq) || sq === duckSquare) {
        onNotify('Bebek harus ditempatkan di petak kosong yang berbeda.');
        return;
      }
      setDuckSquare(sq);
      setPlacingDuck(false);
      audioManager.playSfx('click', settings.sfxEnabled);
      if (!checkGameOver(g) && mode === 'local' && settings.autoFlipLocal) {
        setFlipped(g.turn() === 'b');
      }
      return;
    }

    // Crazyhouse drop
    if (dropPiece) {
      if (g.get(sq) || (variant === 'duck' && sq === duckSquare)) {
        onNotify('Pilih petak kosong untuk menjatuhkan bidak.');
        return;
      }
      const turn = g.turn();
      const ok = g.put({ type: dropPiece, color: turn }, sq);
      if (!ok) {
        onNotify('Bidak tidak dapat diletakkan di petak itu.');
        return;
      }
      // Remove dropped piece from pocket
      if (turn === 'w') {
        const idx = whitePocket.indexOf(dropPiece);
        setWhitePocket((prev) => prev.filter((_, i) => i !== idx));
      } else {
        const idx = blackPocket.indexOf(dropPiece);
        setBlackPocket((prev) => prev.filter((_, i) => i !== idx));
      }
      // Advance turn in FEN
      const parts = g.fen().split(' ');
      parts[1] = turn === 'w' ? 'b' : 'w';
      g.load(parts.join(' '));
      setFen(g.fen());
      setDropPiece(null);
      audioManager.playSfx('move', settings.sfxEnabled);
      return;
    }

    // Block human tap during bot turn
    if (isVsComputer && g.turn() === 'b') return;

    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      if (variant === 'duck' && sq === duckSquare) {
        onNotify('Petak tersebut diblokir oleh bebek.');
        return;
      }
      const matching = g.moves({ square: selected, verbose: true }).filter((m) => m.to === sq);
      if (matching.length > 0) {
        if (matching.some((m) => m.promotion)) {
          setPendingPromo({ from: selected, to: sq });
          return;
        }
        commitMove(selected, sq);
        return;
      }
    }

    const p = g.get(sq);
    if (p && p.color === g.turn()) setSelected(sq);
    else setSelected(null);
  };

  const handleUndo = () => {
    if (mode === 'multiplayer' && rated) {
      onNotify('Undo dinonaktifkan pada pertandingan Rated kompetitif.');
      return;
    }
    const g = gameRef.current;
    if (isVsComputer) {
      g.undo();
      g.undo();
    } else {
      g.undo();
    }
    setFen(g.fen());
    setHistory(g.history());
    setSelected(null);
    setPlacingDuck(false);
    setLastMove(null);
    setGameResult(null);
  };

  const handleSaveCurrent = () => {
    const g = gameRef.current;
    const sg: SavedGame = {
      id: `sg-${Date.now()}`,
      date: new Date().toLocaleDateString('id-ID'),
      mode: mode === 'variant' ? `Varian (${variant})` : mode === 'bot' ? 'Lawan Bot' : mode === 'multiplayer' ? 'Online/Rated' : 'Lokal',
      white: 'Kamu (Putih)',
      black: opponentName,
      result: gameResult ? gameResult.title : 'Berlangsung',
      pgn: g.pgn(),
      fen: g.fen(),
      movesCount: history.length,
    };
    onSaveGame(sg);
    onNotify('Partai berhasil disimpan ke perpustakaan.');
  };

  const handleHint = () => {
    const rec = findBestMove(gameRef.current.fen(), 2, variant === 'duck' ? duckSquare : null);
    if (!rec) return;
    setHintMove({ from: rec.move.from, to: rec.move.to });
    onNotify(`Saran langkah: ${rec.san}`);
  };

  // Setup screen
  if (phase === 'setup') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Pengaturan Permainan</h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
              Pilih mode, kontrol waktu, bot lawan, atau varian catur sebelum mulai.
            </p>
          </div>
          <div className="tab-bar" role="tablist" aria-label="Pilih mode main">
            {([
              ['multiplayer', 'Online & Rating'],
              ['bot', 'Lawan Bot'],
              ['local', 'Lokal 2 Pemain'],
              ['variant', 'Varian & Odds'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                className="tab-btn"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {(mode === 'multiplayer' || mode === 'bot') && (
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 10 }}>
                {mode === 'bot' ? 'Pilih Karakter Bot' : 'Perkiraan Level Lawan'}
              </h2>
              <div className="grid-2">
                {BOTS.map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    className="surface-row"
                    style={{
                      textAlign: 'left',
                      width: '100%',
                      borderColor: selectedBot.id === bot.id ? 'var(--accent)' : undefined,
                      background: selectedBot.id === bot.id ? 'var(--accent-soft)' : undefined,
                    }}
                    onClick={() => setSelectedBot(bot)}
                  >
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <BotAvatarArt artKey={bot.artKey} size={48} wobble={selectedBot.id === bot.id} />
                      <div>
                        <div style={{ fontWeight: 800 }}>
                          {bot.name} <span className="tabular" style={{ color: '#b7e686' }}>({bot.rating})</span>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{bot.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{bot.style}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'multiplayer' && (
            <label className="surface-row" htmlFor="rated-toggle">
              <div>
                <strong>Pertandingan Rated</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Hasil akan memperbarui rating {timeControl.category} kamu.
                </div>
              </div>
              <input
                id="rated-toggle"
                type="checkbox"
                checked={rated}
                onChange={(e) => setRated(e.target.checked)}
                style={{ width: 22, height: 22, accentColor: '#81b64c' }}
              />
            </label>
          )}

          {mode === 'variant' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Pilih Varian Catur</h2>
              <div className="grid-2">
                {([
                  ['duck', 'Duck Chess', 'Bebek kuning memblokir satu petak setiap giliran.'],
                  ['crazyhouse', 'Crazyhouse', 'Bidak lawan yang dimakan bisa dijatuhkan kembali.'],
                  ['fog', 'Fog of War', 'Hanya petak sekitar bidak sendiri yang terlihat.'],
                  ['odds', 'Penyeimbang Odds', 'Mulai dengan handicap materi untuk lawan.'],
                  ['fourplayer', '4-Player Chess', 'Pratinjau papan silang 14x14 untuk 4 pemain.'],
                ] as const).map(([vId, title, desc]) => (
                  <button
                    key={vId}
                    type="button"
                    className="surface-row"
                    style={{
                      textAlign: 'left',
                      width: '100%',
                      borderColor: variant === vId ? 'var(--accent)' : undefined,
                      background: variant === vId ? 'var(--accent-soft)' : undefined,
                    }}
                    onClick={() => setVariant(vId)}
                  >
                    <div>
                      <div style={{ fontWeight: 800 }}>{title}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{desc}</div>
                    </div>
                    {vId === 'duck' && <DuckChessArt size={42} />}
                  </button>
                ))}
              </div>

              {variant === 'odds' && (
                <div>
                  <label className="field-label" htmlFor="odds-select">Pilih Handicap Lawan (Hitam)</label>
                  <select
                    id="odds-select"
                    className="select-input"
                    value={odds}
                    onChange={(e) => setOdds(e.target.value as typeof odds)}
                  >
                    <option value="pawn_f7">Tanpa Pion f7</option>
                    <option value="knight_b8">Tanpa Kuda b8</option>
                    <option value="rook_a8">Tanpa Benteng a8</option>
                    <option value="queen_d8">Tanpa Menteri d8</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {variant !== 'fourplayer' && (
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 10 }}>Kontrol Waktu</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {TIME_CONTROLS.map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    className="btn-secondary"
                    style={{
                      borderColor: timeControl.id === tc.id ? 'var(--accent)' : undefined,
                      background: timeControl.id === tc.id ? 'var(--accent-soft)' : undefined,
                    }}
                    onClick={() => setTimeControl(tc)}
                  >
                    <span className="tabular">{tc.label}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>({tc.category})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn-primary" style={{ minWidth: 200 }} onClick={startNewGame}>
              Mulai Bermain
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'matching') {
    return (
      <div className="panel" style={{ textAlign: 'center', padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <BotAvatarArt artKey={selectedBot.artKey} size={76} wobble />
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Menyiapkan meja {timeControl.label}...</h2>
        <p style={{ color: 'var(--ink-secondary)' }}>
          {rated ? `Pertandingan Rated (${timeControl.category})` : 'Pertandingan Unrated'} melawan {selectedBot.name} ({selectedBot.rating})
        </p>
      </div>
    );
  }

  if (variant === 'fourplayer') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>4-Player Chess</h1>
          <button type="button" className="btn-secondary" onClick={() => setPhase('setup')}>
            Kembali ke Pengaturan
          </button>
        </div>
        <FourPlayerArena />
      </div>
    );
  }

  // Group history into pairs
  const moveRows: { num: number; w: string; b?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    moveRows.push({ num: Math.floor(i / 2) + 1, w: history[i], b: history[i + 1] });
  }

  const currentPocket = gameRef.current.turn() === 'w' ? whitePocket : blackPocket;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            {mode === 'variant' ? `Varian: ${variant.toUpperCase()}` : mode === 'local' ? 'Lokal Pass & Play' : mode === 'bot' ? 'Lawan Bot' : `${timeControl.category.toUpperCase()} ${rated ? 'Rated' : 'Unrated'}`}
          </h1>
          {placingDuck && (
            <span className="badge-tag warn">Giliran taruh Bebek!</span>
          )}
        </div>
        <button type="button" className="btn-secondary" onClick={() => setPhase('setup')}>
          Ganti Mode
        </button>
      </div>

      <div className="play-layout">
        <div className="board-column">
          {/* Top player (Black) */}
          <div className="player-bar">
            <div className="player-info">
              {isVsComputer && <BotAvatarArt artKey={selectedBot.artKey} size={36} />}
              <div>
                <div className="player-name">{opponentName}</div>
                <div className="player-meta">Hitam</div>
              </div>
            </div>
            <div className={`clock-chip tabular ${gameRef.current.turn() === 'b' && !gameResult ? 'active' : ''} ${blackSec < 20 ? 'low' : ''}`}>
              {fmtTime(blackSec)}
            </div>
          </div>

          <div className="board-and-eval">
            {settings.showEvalBar && variant !== 'fog' && (
              <EvalBar evalCp={evalCp} flipped={flipped} />
            )}
            <ChessBoard
              fen={fen}
              boardTheme={settings.boardTheme}
              pieceSet={settings.pieceSet}
              is3D={settings.is3D}
              flipped={flipped}
              selectedSquare={selected}
              legalTargets={legalTargets}
              lastMove={lastMove}
              hintSquares={hintMove}
              showCoords={settings.showCoords}
              showLegalMoves={settings.showLegalMoves}
              duckSquare={duckSquare}
              placingDuck={placingDuck}
              visibleSquares={visibleSquares}
              dropMode={Boolean(dropPiece)}
              onSquareClick={handleSquareClick}
            />
          </div>

          {/* Bottom player (White) */}
          <div className="player-bar">
            <div className="player-info">
              <div>
                <div className="player-name">Kamu (Putih)</div>
                <div className="player-meta tabular">
                  Rating {ratings[timeControl.category]}
                </div>
              </div>
            </div>
            <div className={`clock-chip tabular ${gameRef.current.turn() === 'w' && !gameResult ? 'active' : ''} ${whiteSec < 20 ? 'low' : ''}`}>
              {fmtTime(whiteSec)}
            </div>
          </div>

          {/* Crazyhouse Pocket */}
          {variant === 'crazyhouse' && (
            <div className="pocket-row" aria-label="Kantong bidak Crazyhouse">
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', alignSelf: 'center', marginRight: 6 }}>
                Kantong ({gameRef.current.turn() === 'w' ? 'Putih' : 'Hitam'}):
              </span>
              {currentPocket.length === 0 ? (
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', alignSelf: 'center' }}>
                  Kosong. Makan bidak lawan untuk menambah.
                </span>
              ) : (
                currentPocket.map((pc, i) => (
                  <button
                    key={`${pc}-${i}`}
                    type="button"
                    className={`pocket-btn ${dropPiece === pc ? 'selected' : ''}`}
                    onClick={() => setDropPiece((prev) => (prev === pc ? null : pc))}
                  >
                    + {POCKET_LABEL[pc]}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Action bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={handleHint} disabled={Boolean(gameResult)}>
              <IconLightbulb size={18} />
              Saran
            </button>
            <button type="button" className="btn-secondary" onClick={handleUndo} disabled={history.length === 0}>
              <IconUndo size={18} />
              Undo
            </button>
            <button type="button" className="btn-secondary" onClick={() => setFlipped((f) => !f)}>
              <IconFlip size={18} />
              Putar
            </button>
            <button type="button" className="btn-secondary" onClick={handleSaveCurrent}>
              Simpan
            </button>
            <button
              type="button"
              className="btn-danger"
              disabled={Boolean(gameResult)}
              onClick={() => finishGame('Menyerah', 'Kamu menyerah pada partai ini.', 0)}
            >
              <IconFlag size={18} />
              Menyerah
            </button>
          </div>
        </div>

        {/* Side panel: Move list, bot chat, export */}
        <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isVsComputer && (
            <div className="bot-bubble">
              <BotAvatarArt artKey={selectedBot.artKey} size={42} wobble />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                  {selectedBot.name} <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>({selectedBot.rating})</span>
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  {chatLog.filter((c) => c.sender === selectedBot.name).slice(-1)[0]?.text || selectedBot.comments.start[0]}
                </div>
              </div>
            </div>
          )}

          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 8 }}>Notasi Langkah</h2>
            {moveRows.length === 0 ? (
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>Belum ada langkah dimainkan.</p>
            ) : (
              <div className="move-list tabular">
                {moveRows.map((row, idx) => (
                  <React.Fragment key={row.num}>
                    <span className="move-num">{row.num}.</span>
                    <span className={`move-san ${idx === moveRows.length - 1 && !row.b ? 'latest' : ''}`}>{row.w}</span>
                    <span className={`move-san ${idx === moveRows.length - 1 && row.b ? 'latest' : ''}`}>{row.b || ''}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <hr className="divider" />

          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 8 }}>Chat Partai</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 130, overflowY: 'auto', marginBottom: 8 }}>
              {chatLog.map((c, i) => (
                <div key={i} style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>{c.sender}:</strong> {c.text}
                </div>
              ))}
            </div>
            <form
              style={{ display: 'flex', gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                pushChat('Kamu', chatInput.trim());
                setChatInput('');
                if (isVsComputer) {
                  window.setTimeout(() => botComment('goodMove'), 500);
                }
              }}
            >
              <input
                type="text"
                className="text-input"
                aria-label="Tulis pesan chat"
                placeholder="Tulis pesan..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button type="submit" className="btn-secondary">
                Kirim
              </button>
            </form>
          </div>

          <hr className="divider" />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => downloadBoardPng(fen, settings.boardTheme, `CaturKita vs ${opponentName}`)}
            >
              <IconDownload size={16} />
              PNG
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={Boolean(recordingMsg) || history.length === 0}
              onClick={async () => {
                setRecordingMsg('Merekam...');
                const ok = await exportReplayVideo(gameRef.current.pgn(), settings.boardTheme, (t) => setRecordingMsg(t));
                setRecordingMsg(null);
                if (ok) onNotify('Video rekap (.webm) diunduh.');
                else onNotify('Gunakan unduh PNG jika browser tidak mendukung rekaman video.');
              }}
            >
              {recordingMsg || 'Rekap Video'}
            </button>
            <button type="button" className="btn-secondary" onClick={startNewGame}>
              <IconRefresh size={16} />
              Main Lagi
            </button>
          </div>
        </aside>
      </div>

      {/* Promotion Modal */}
      {pendingPromo && (
        <Modal title="Pilih Promosi Pion" onClose={() => setPendingPromo(null)}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((p) => (
              <button
                key={p}
                type="button"
                className="btn-secondary"
                style={{ minHeight: 56 }}
                onClick={() => {
                  const { from, to } = pendingPromo;
                  setPendingPromo(null);
                  commitMove(from, to, p);
                }}
              >
                {POCKET_LABEL[p]}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {/* Game Over Modal */}
      {gameResult && (
        <Modal title={gameResult.title} onClose={() => setGameResult(null)}>
          <p style={{ color: 'var(--ink-secondary)' }}>{gameResult.detail}</p>
          {typeof gameResult.delta === 'number' && (
            <div className="surface-row" style={{ borderColor: gameResult.delta >= 0 ? 'var(--accent)' : 'var(--danger)' }}>
              <span>Perubahan Rating ({timeControl.category})</span>
              <strong className="tabular" style={{ color: gameResult.delta >= 0 ? '#c2ec98' : '#ffb4ad' }}>
                {gameResult.delta >= 0 ? `+${gameResult.delta}` : gameResult.delta}
              </strong>
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={handleSaveCurrent}>
              Simpan Partai
            </button>
            <button type="button" className="btn-primary" onClick={startNewGame}>
              Tanding Ulang
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};
