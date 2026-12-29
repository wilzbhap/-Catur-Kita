import React, { useEffect, useState } from 'react';
import { IconPause, IconPlay, IconRefresh } from '../components/Icons';
import { audioManager } from '../utils/audio';

interface ClockViewProps {
  sfxEnabled: boolean;
}

const PRESETS = [
  { label: '1 + 0', base: 60, inc: 0, delay: 0 },
  { label: '3 + 2', base: 180, inc: 2, delay: 0 },
  { label: '5 + 0', base: 300, inc: 0, delay: 0 },
  { label: '5 + 3d', base: 300, inc: 0, delay: 3 },
  { label: '10 + 0', base: 600, inc: 0, delay: 0 },
  { label: '15 + 10', base: 900, inc: 10, delay: 0 },
];

function fmtClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const tenths = safe < 10 ? `.${Math.floor((safe % 1) * 10)}` : '';
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${tenths}`;
}

export const ClockView: React.FC<ClockViewProps> = ({ sfxEnabled }) => {
  const [baseSec, setBaseSec] = useState(300);
  const [incSec, setIncSec] = useState(2);
  const [delaySec, setDelaySec] = useState(0);

  const [whiteTime, setWhiteTime] = useState(300);
  const [blackTime, setBlackTime] = useState(300);
  const [delayLeft, setDelayLeft] = useState(0);
  const [active, setActive] = useState<'w' | 'b' | null>(null);
  const [paused, setPaused] = useState(false);
  const [whiteMoves, setWhiteMoves] = useState(0);
  const [blackMoves, setBlackMoves] = useState(0);
  const [flagged, setFlagged] = useState<'w' | 'b' | null>(null);

  useEffect(() => {
    if (!active || paused || flagged) return;
    const id = window.setInterval(() => {
      setDelayLeft((prev) => {
        if (prev > 0) return Math.max(0, prev - 0.1);
        if (active === 'w') {
          setWhiteTime((t) => {
            if (t <= 0.1) {
              setFlagged('w');
              audioManager.playSfx('gameover', sfxEnabled);
              return 0;
            }
            return t - 0.1;
          });
        } else {
          setBlackTime((t) => {
            if (t <= 0.1) {
              setFlagged('b');
              audioManager.playSfx('gameover', sfxEnabled);
              return 0;
            }
            return t - 0.1;
          });
        }
        return 0;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [active, paused, flagged, sfxEnabled]);

  const applyPreset = (base: number, inc: number, delay: number) => {
    setBaseSec(base);
    setIncSec(inc);
    setDelaySec(delay);
    setWhiteTime(base);
    setBlackTime(base);
    setDelayLeft(0);
    setActive(null);
    setPaused(false);
    setWhiteMoves(0);
    setBlackMoves(0);
    setFlagged(null);
  };

  const reset = () => applyPreset(baseSec, incSec, delaySec);

  const tapSide = (side: 'w' | 'b') => {
    if (flagged) return;
    if (active === null) {
      const next = side === 'w' ? 'b' : 'w';
      setActive(next);
      setDelayLeft(delaySec);
      audioManager.playSfx('tick', sfxEnabled);
      return;
    }
    if (paused) {
      setPaused(false);
      return;
    }
    if (active !== side) return;

    audioManager.playSfx('tick', sfxEnabled);
    if (side === 'w') {
      setWhiteTime((t) => t + incSec);
      setWhiteMoves((m) => m + 1);
      setActive('b');
    } else {
      setBlackTime((t) => t + incSec);
      setBlackMoves((m) => m + 1);
      setActive('w');
    }
    setDelayLeft(delaySec);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Jam Catur Digital</h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            Letakkan HP di samping papan fisik. Ketuk sisi yang sedang berjalan untuk mengganti giliran.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="btn-secondary"
              style={{
                minHeight: 40,
                padding: '6px 12px',
                borderColor: baseSec === p.base && incSec === p.inc && delaySec === p.delay ? 'var(--accent)' : undefined,
              }}
              onClick={() => applyPreset(p.base, p.inc, p.delay)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="clock-fullscreen">
        <button
          type="button"
          className={`clock-pad flipped ${active === 'b' && !paused ? 'running' : ''} ${flagged === 'b' ? 'flagged' : ''}`}
          onClick={() => tapSide('b')}
          aria-label={`Jam Hitam ${fmtClock(blackTime)}`}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
            HITAM {flagged === 'b' ? '(WAKTU HABIS)' : `(${blackMoves} langkah)`}
          </span>
          <span className="clock-big-time tabular">{fmtClock(blackTime)}</span>
          {active === 'b' && delayLeft > 0 && !paused && (
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }} className="tabular">
              Delay: {delayLeft.toFixed(1)}d
            </span>
          )}
        </button>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '4px 0', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-secondary"
            disabled={!active || Boolean(flagged)}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <IconPlay size={18} /> : <IconPause size={18} />}
            {paused ? 'Lanjut' : 'Jeda'}
          </button>
          <button type="button" className="btn-secondary" onClick={reset}>
            <IconRefresh size={18} />
            Reset
          </button>
          <span className="badge-tag" style={{ alignSelf: 'center' }}>
            +{incSec}d inc / {delaySec}d delay
          </span>
        </div>

        <button
          type="button"
          className={`clock-pad ${active === 'w' && !paused ? 'running' : ''} ${flagged === 'w' ? 'flagged' : ''}`}
          onClick={() => tapSide('w')}
          aria-label={`Jam Putih ${fmtClock(whiteTime)}`}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
            PUTIH {flagged === 'w' ? '(WAKTU HABIS)' : `(${whiteMoves} langkah)`}
          </span>
          <span className="clock-big-time tabular">{fmtClock(whiteTime)}</span>
          {active === 'w' && delayLeft > 0 && !paused && (
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }} className="tabular">
              Delay: {delayLeft.toFixed(1)}d
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
