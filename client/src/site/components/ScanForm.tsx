import React, { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Globe } from 'lucide-react';
import { normaliseScanUrl } from '../lib/url';

interface ScanFormProps {
  size?: 'hero' | 'compact';
  initialUrl?: string;
  autoFocus?: boolean;
  /** Accessible name of the form; give each form on a page its own. */
  label?: string;
}

/** The product's primary action: paste a link, start a scan at /scan?url=… */
export const ScanForm: React.FC<ScanFormProps> = ({ size = 'hero', initialUrl = '', autoFocus = false, label = 'Scan a website for accessibility issues' }) => {
  const id = useId();
  const navigate = useNavigate();
  const [value, setValue] = useState(initialUrl);
  const [error, setError] = useState<string | null>(null);
  const hero = size === 'hero';

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = normaliseScanUrl(value);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setError(null);
    navigate(`/scan?url=${encodeURIComponent(result.url)}`);
  };

  return (
    <form onSubmit={onSubmit} noValidate role="search" aria-label={label}>
      <label htmlFor={id} className={hero ? 'meta-label' : 'sr-only'}>
        Website link
      </label>
      <div
        className={`flex flex-col gap-2 rounded-2xl border bg-paper-2/70 p-1.5 transition-[border-color,box-shadow] duration-200 sm:flex-row sm:items-stretch ${
          hero ? 'mt-3' : ''
        } ${
          error
            ? 'border-verdict-fail/80'
            : 'border-veil/[0.12] focus-within:border-signal/60 focus-within:shadow-[0_0_0_4px_rgba(37,99,255,0.12)]'
        }`}
      >
        <div className="flex flex-1 items-center gap-3 px-3">
          <Globe size={hero ? 20 : 18} strokeWidth={1.5} aria-hidden="true" className="flex-shrink-0 text-ink-3" />
          <input
            id={id}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="off"
            spellCheck={false}
            autoFocus={autoFocus}
            placeholder="yourwebsite.com"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : hero ? `${id}-hint` : undefined}
            className={`w-full min-w-0 border-0 bg-transparent text-ink placeholder:text-ink-3 focus:outline-none focus:ring-0 ${
              hero ? 'py-3.5 text-lg' : 'py-2.5 text-base'
            }`}
          />
        </div>
        <button type="submit" className={`site-btn-primary ${hero ? 'sm:min-h-[54px] sm:px-7' : 'min-h-[44px]'}`}>
          <span>Scan website</span>
          <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-3 text-sm font-medium text-verdict-fail">
          {error}
        </p>
      ) : (
        hero && (
          <p id={`${id}-hint`} className="mt-3 text-sm text-ink-3">
            Checks the page against WCAG 2.2 AA with the axe-core engine. Any public URL works.
          </p>
        )
      )}
    </form>
  );
};
