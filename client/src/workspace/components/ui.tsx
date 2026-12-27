import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { FlaskConical } from 'lucide-react';
import { SEVERITY_META } from '../../site/lib/score';
import type { Severity } from '../data/types';

/** Counts up to a number once it scrolls into view. Final value is always in the DOM text for AT. */
export const AnimatedNumber: React.FC<{ value: number; className?: string; format?: (n: number) => string }> = ({
  value,
  className,
  format = (n) => n.toLocaleString(),
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setShown(value);
      return;
    }
    const c = animate(0, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => c.stop();
  }, [inView, value, reduced]);
  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
};

const GLYPHS = '#%&*+=<>/\\[]{}01';
/** Mono label that decodes into place (decorative effect; screen readers get the plain text). */
export const ScrambleText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const reduced = useReducedMotion();
  const [out, setOut] = useState(reduced ? text : '');
  useEffect(() => {
    if (reduced) {
      setOut(text);
      return;
    }
    let frame = 0;
    const total = 18;
    const id = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / total) * text.length);
      setOut(
        text
          .split('')
          .map((ch, i) => (i < revealed || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      );
      if (frame >= total) window.clearInterval(id);
    }, 32);
    return () => window.clearInterval(id);
  }, [text, reduced]);
  return (
    <span className={className}>
      <span aria-hidden="true">{out}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
};

export const SeverityBadge: React.FC<{ severity: Severity; count?: number; className?: string }> = ({ severity, count, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_META[severity].text} ${className}`}
    style={{ backgroundColor: `rgb(var(--sev-${severity}) / 0.08)`, borderColor: `rgb(var(--sev-${severity}) / 0.25)` }}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${SEVERITY_META[severity].bg}`} aria-hidden="true" />
    {SEVERITY_META[severity].label}
    {count !== undefined && <span className="tabular-nums text-ink-2">{count}</span>}
  </span>
);

/** Persistent marker on anything built from generated data. */
export const SampleBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet/[0.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-violet ${className}`}
    title="Generated sample data — not the result of scanning a real website"
  >
    <FlaskConical size={12} aria-hidden="true" />
    Sample data
  </span>
);

export const PageIntro: React.FC<{ eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; actions?: React.ReactNode }> = ({
  eyebrow,
  title,
  lead,
  actions,
}) => (
  <div className="flex flex-col gap-5 pb-8 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      <ScrambleText text={eyebrow} className="font-mono text-meta uppercase text-signal" />
      <h1 className="mt-3 font-display text-[clamp(1.75rem,1.2rem+1.6vw,2.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink [text-wrap:balance]">
        {title}
      </h1>
      {lead && <p className="mt-3 max-w-2xl text-[0.975rem] leading-relaxed text-ink-2">{lead}</p>}
    </div>
    {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-3">{actions}</div>}
  </div>
);

export const Panel: React.FC<{
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  as?: 'section' | 'div';
}> = ({ title, description, action, className = '', children, as = 'section' }) => {
  const Tag = as;
  return (
    <Tag className={`panel p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[1.0625rem] font-bold tracking-[-0.01em] text-ink">{title}</h2>}
            {description && <p className="mt-1 text-sm text-ink-3">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Tag>
  );
};

/** Chart with a disclosure that reveals the same numbers as a table. */
export const ChartFigure: React.FC<{
  label: string;
  table: { head: string[]; rows: (string | number)[][] };
  children: React.ReactNode;
}> = ({ label, table, children }) => (
  <figure>
    <div role="img" aria-label={label}>
      {children}
    </div>
    <details className="group mt-3">
      <summary className="cursor-pointer select-none rounded text-xs font-semibold text-signal hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-signal">
        Show data as a table
      </summary>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-veil/10 text-xs uppercase tracking-wide text-ink-3">
              {table.head.map((h) => (
                <th key={h} scope="col" className="py-2 pr-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i} className="border-b border-veil/[0.06] last:border-0">
                {r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="py-2 pr-4 font-medium text-ink">{c}</th> : <td key={j} className="py-2 pr-4 tabular-nums text-ink-2">{c}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  </figure>
);

export const ChartTooltip: React.FC<{ active?: boolean; payload?: { name?: string; value?: number; payload?: Record<string, unknown> }[]; label?: string | number; unit?: string }> = ({
  active,
  payload,
  label,
  unit = '',
}) => {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-xl border border-veil/10 bg-paper-2/95 px-3.5 py-2.5 text-sm shadow-[0_12px_32px_-12px_rgba(10,22,52,0.35)] backdrop-blur-xl">
      <p className="font-semibold text-ink">{(p.payload?.label as string) ?? label ?? p.name}</p>
      <p className="mt-0.5 tabular-nums text-ink-2">
        {p.value?.toLocaleString()}
        {unit}
      </p>
    </div>
  );
};

export const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
};

export const MotionSection: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className }) => (
  <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay }} className={className}>
    {children}
  </motion.div>
);

/** "1 page" / "3 pages" */
export const plural = (n: number, word: string, many = `${word}s`) => `${n.toLocaleString()} ${n === 1 ? word : many}`;

export const formatDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });

export const Delta: React.FC<{ value: number; invert?: boolean; suffix?: string }> = ({ value, invert = false, suffix = '' }) => {
  if (!value) return <span className="text-ink-3">±0{suffix}</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={`font-semibold tabular-nums ${good ? 'text-verdict-pass' : 'text-verdict-fail'}`}>
      {value > 0 ? '+' : '−'}
      {Math.abs(value)}
      {suffix}
      <span className="sr-only">{good ? ' (better)' : ' (worse)'}</span>
    </span>
  );
};
