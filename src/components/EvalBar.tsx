import React from 'react';
import { formatEval } from '../utils/chessEngine';

interface EvalBarProps {
  evalCp: number;
  flipped?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({ evalCp, flipped = false }) => {
  // Clamp centipawns to [-900, 900] for smooth visual height
  const clamped = Math.max(-900, Math.min(900, evalCp));
  const whitePct = 50 + (clamped / 900) * 46;
  const fillPct = flipped ? 100 - whitePct : whitePct;
  const label = formatEval(evalCp);
  const whiteAhead = evalCp >= 0;

  return (
    <div
      className="eval-bar"
      role="img"
      aria-label={`Evaluasi posisi ${label} (${whiteAhead ? 'Putih unggul' : 'Hitam unggul'})`}
    >
      <div className="eval-bar-fill" style={{ height: `${fillPct}%`, background: flipped ? '#2b2926' : '#f0efe9' }} />
      <span className="eval-bar-label top tabular">{!whiteAhead ? label : ''}</span>
      <span className="eval-bar-label bottom tabular">{whiteAhead ? label : ''}</span>
    </div>
  );
};
