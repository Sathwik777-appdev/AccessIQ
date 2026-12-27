import React from 'react';
import { FileDown } from 'lucide-react';
import { ScoreRing } from './ScoreRing';

/** Illustrative product preview — clearly labelled, not a real scan. */
export const ReportPreview: React.FC = () => {
  const bars = [
    { label: 'Critical', value: 3, color: 'bg-sev-critical' },
    { label: 'Serious', value: 7, color: 'bg-sev-serious' },
    { label: 'Moderate', value: 5, color: 'bg-sev-moderate' },
    { label: 'Minor', value: 2, color: 'bg-sev-minor' },
  ];
  const max = 7;
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-aqua/25 via-[#5B9BFF]/10 to-violet/25 blur-3xl" />
      <div className="glass-strong p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sev-critical/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-sev-moderate/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-verdict-pass/80" />
          </div>
          <span className="chip">Sample report</span>
        </div>
        <div className="mt-7 flex items-center gap-6">
          <ScoreRing score={68} size={124} />
          <div className="min-w-0">
            <p className="font-mono text-meta uppercase text-ink-3">your-site.com</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-ink">17 issues found</p>
            <p className="mt-1 text-sm text-ink-2">across 142 elements · WCAG 2.2 AA</p>
          </div>
        </div>
        <div className="mt-8 space-y-3">
          {bars.map((b) => (
            <div key={b.label} className="grid grid-cols-[5.5rem_1fr_1.5rem] items-center gap-3 text-sm">
              <span className="text-ink-2">{b.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-veil/[0.06]">
                <span className={`block h-full rounded-full ${b.color}`} style={{ width: `${(b.value / max) * 100}%` }} />
              </span>
              <span className="text-right font-mono text-ink tabular-nums">{b.value}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-xl border border-veil/[0.08] bg-veil/[0.04] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="h-2 w-2 rounded-full bg-sev-critical" /> Images must have alternative text
          </div>
          <p className="mt-2 font-mono text-[12px] text-ink-3">WCAG 1.1.1 · 12 elements</p>
          <code className="mt-3 block truncate rounded-lg bg-veil/[0.05] px-3 py-2 font-mono text-[12px] text-aqua">
            &lt;img src="hero.jpg" <span className="text-verdict-pass">alt="Team reviewing a report"</span>&gt;
          </code>
        </div>
      </div>
      <div className="glass absolute -bottom-6 -left-4 hidden items-center gap-3 px-4 py-3 sm:flex">
        <FileDown size={18} className="text-aqua" />
        <span className="text-sm font-medium text-ink">audit-report.pdf</span>
      </div>
    </div>
  );
};

