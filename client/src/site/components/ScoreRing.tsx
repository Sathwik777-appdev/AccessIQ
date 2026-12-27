import React from 'react';
import { grade, scoreToken } from '../lib/score';

interface ScoreRingProps {
  score: number;
  size?: number;
  /** Animate the arc in on mount (skipped under reduced motion via CSS). */
  label?: string;
}

/** Circular 0–100 score with letter grade. The number is always shown as text, never colour alone. */
export const ScoreRing: React.FC<ScoreRingProps> = ({ score, size = 160, label = 'Accessibility score' }) => {
  const stroke = Math.max(8, Math.round(size / 14));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const token = scoreToken(score);
  const color = `rgb(var(--${token}))`;
  const g = grade(score);
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${score} out of 100, grade ${g.letter}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'rgb(var(--veil) / 0.08)' }} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-1000 ease-editorial motion-reduce:transition-none"
          style={{ stroke: color, filter: `drop-shadow(0 0 ${size / 16}px rgb(var(--${token}) / 0.35))` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="font-display font-extrabold leading-none text-ink tabular-nums" style={{ fontSize: size * 0.3 }}>
          {score}
        </span>
        <span className="mt-1 font-mono uppercase tracking-[0.1em] text-ink-3" style={{ fontSize: Math.max(10, size * 0.075) }}>
          Grade {g.letter}
        </span>
      </div>
    </div>
  );
};
