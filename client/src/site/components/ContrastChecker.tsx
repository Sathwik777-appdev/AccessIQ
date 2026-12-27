import React, { useId, useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { contrastRatio, formatRatio, parseHex, WCAG_THRESHOLDS } from '../lib/contrast';

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange }) => {
  const id = useId();
  const valid = parseHex(value) !== null;
  return (
    <div>
      <label htmlFor={id} className="meta-label">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-3">
        <input
          type="color"
          aria-label={`${label} colour picker`}
          value={valid ? normalise(value) : '#000000'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-11 w-11 flex-shrink-0 cursor-pointer border border-veil/15 bg-transparent p-0.5"
        />
        <input
          id={id}
          type="text"
          inputMode="text"
          spellCheck={false}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!valid}
          aria-describedby={!valid ? `${id}-error` : undefined}
          className="site-field font-mono uppercase"
        />
      </div>
      {!valid && (
        <p id={`${id}-error`} className="mt-2 text-xs font-medium text-verdict-fail">
          Enter a hex colour such as #0B1628 or #FFF.
        </p>
      )}
    </div>
  );
};

function normalise(hex: string): string {
  const rgb = parseHex(hex);
  return rgb ? `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}` : '#000000';
}

/** Working WCAG 2.x contrast checker using the same formula as the scanner. */
export const ContrastChecker: React.FC = () => {
  const [foreground, setForeground] = useState('#A0A7B1');
  const [background, setBackground] = useState('#FFFFFF');
  const ratio = contrastRatio(foreground, background);

  return (
    <div className="glass-strong grid overflow-hidden lg:grid-cols-2">
      <div className="space-y-8 p-6 sm:p-10">
        <ColorField label="Text colour" value={foreground} onChange={setForeground} />
        <button
          type="button"
          onClick={() => {
            setForeground(background);
            setBackground(foreground);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink-2 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
        >
          <ArrowLeftRight size={16} strokeWidth={1.75} aria-hidden="true" /> Swap colours
        </button>
        <ColorField label="Background colour" value={background} onChange={setBackground} />
      </div>

      <div className="flex flex-col border-t border-veil/10 lg:border-l lg:border-t-0">
        <div
          className="flex flex-1 flex-col justify-center p-6 sm:p-10"
          style={ratio ? { backgroundColor: normalise(background), color: normalise(foreground) } : undefined}
        >
          <p className="font-display text-display-s font-extrabold">The quick brown fox applies online.</p>
          <p className="mt-2 text-sm">Body text at 14px should reach 4.5:1 to meet Level AA.</p>
        </div>
        <div className="border-t border-veil/10 p-6 sm:p-10">
          <p className="meta-label">Contrast ratio</p>
          <p className="mt-2 font-display text-display-l font-extrabold tabular-nums text-ink" aria-live="polite" aria-atomic="true">
            {ratio ? formatRatio(ratio) : '—'}
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-2">
            {WCAG_THRESHOLDS.map((t) => {
              const pass = ratio !== null && ratio >= t.min;
              return (
                <li key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-veil/[0.07] bg-veil/[0.03] px-3 py-3 text-[13px]">
                  <span className="text-ink-2">
                    {t.label} <span className="font-mono text-[11px] text-ink-3">≥ {t.min}:1</span>
                  </span>
                  {ratio === null ? (
                    <span className="text-ink-3">—</span>
                  ) : pass ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-verdict-pass">
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" /> Pass
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-verdict-fail">
                      <X size={14} strokeWidth={2.5} aria-hidden="true" /> Fail
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};
