import { Chess } from 'chess.js';
import { BOARD_THEMES } from './data';
import { BoardThemeId } from '../types/chess';

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const UNICODE_PIECE: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

function drawBoardOnCanvas(
  ctx: CanvasRenderingContext2D,
  game: Chess,
  themeId: BoardThemeId,
  size: number,
  caption: string
): void {
  const theme = BOARD_THEMES[themeId];
  const pad = 24;
  const boardSize = size - pad * 2;
  const sq = boardSize / 8;

  ctx.fillStyle = '#262522';
  ctx.fillRect(0, 0, size, size + 64);

  const board = game.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const isLight = (r + c) % 2 === 0;
      ctx.fillStyle = isLight ? theme.light : theme.dark;
      ctx.fillRect(pad + c * sq, pad + r * sq, sq, sq);

      const p = board[r][c];
      if (p) {
        const key = `${p.color}${p.type}`;
        ctx.font = `${Math.floor(sq * 0.74)}px "Segoe UI Symbol", "Apple Symbols", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = p.color === 'w' ? '#ffffff' : '#1b1a17';
        ctx.strokeStyle = p.color === 'w' ? '#262522' : 'transparent';
        ctx.lineWidth = p.color === 'w' ? 2 : 0;
        const cx = pad + c * sq + sq / 2;
        const cy = pad + r * sq + sq / 2 + 2;
        if (p.color === 'w') ctx.strokeText(UNICODE_PIECE[key], cx, cy);
        ctx.fillText(UNICODE_PIECE[key], cx, cy);
      }
    }
  }

  ctx.fillStyle = '#f5f5f3';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption, size / 2, size + 30);
}

/** Downloads a PNG snapshot of the current board state. */
export function downloadBoardPng(fen: string, themeId: BoardThemeId, caption = 'CaturKita'): void {
  const size = 560;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const game = new Chess(fen);
  drawBoardOnCanvas(ctx, game, themeId, size, caption);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `caturkita-posisi-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}

/**
 * Records an animated replay video (WebM) of a PGN game directly in the browser.
 * Returns true if recorded & downloaded, false if MediaRecorder is unavailable.
 */
export async function exportReplayVideo(
  pgn: string,
  themeId: BoardThemeId,
  onProgress?: (text: string) => void
): Promise<boolean> {
  if (typeof MediaRecorder === 'undefined') return false;
  const canvas = document.createElement('canvas');
  const size = 480;
  canvas.width = size;
  canvas.height = size + 64;
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.captureStream) return false;

  const source = new Chess();
  try {
    source.loadPgn(pgn);
  } catch {
    return false;
  }
  const history = source.history();
  if (history.length === 0) return false;

  const stream = canvas.captureStream(10);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<boolean>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `caturkita-rekap-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      resolve(true);
    };
  });

  recorder.start();
  const replay = new Chess();
  drawBoardOnCanvas(ctx, replay, themeId, size, 'Rekap Partai CaturKita (Awal)');

  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  await delay(420);

  for (let i = 0; i < history.length; i++) {
    replay.move(history[i]);
    const label = `Langkah ${i + 1}/${history.length}: ${history[i]}`;
    onProgress?.(label);
    drawBoardOnCanvas(ctx, replay, themeId, size, label);
    await delay(360);
  }

  await delay(500);
  recorder.stop();
  return done;
}
