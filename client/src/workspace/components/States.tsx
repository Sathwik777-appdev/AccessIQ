import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2, SearchX } from 'lucide-react';

export const LoadingState: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" className="flex min-h-[40vh] items-center justify-center gap-3 text-ink-2">
    <Loader2 size={20} className="animate-spin text-signal" aria-hidden="true" />
    {label}…
  </div>
);

export const EmptyState: React.FC<{ title: string; body?: string; action?: { to: string; label: string } }> = ({ title, body, action }) => (
  <div className="panel flex flex-col items-center px-6 py-14 text-center">
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-signal/10 text-signal">
      <SearchX size={22} aria-hidden="true" />
    </span>
    <p className="mt-4 font-display text-lg font-bold text-ink">{title}</p>
    {body && <p className="mt-2 max-w-md text-sm text-ink-3">{body}</p>}
    {action && (
      <Link to={action.to} className="site-btn-secondary mt-6 min-h-[42px] px-4 text-sm">
        {action.label}
      </Link>
    )}
  </div>
);
