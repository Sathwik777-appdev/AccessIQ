import React, { useId, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Mail, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { getErrorMessage } from '../lib/sanitize-url';

interface NewsletterSignupProps {
  source?: 'footer' | 'login' | 'dashboard';
  variant?: 'light' | 'dark' | 'card' | 'site';
  showHeading?: boolean;
  title?: string;
  description?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const NewsletterSignup: React.FC<NewsletterSignupProps> = ({
  source = 'footer',
  variant = 'light',
  title = 'The Accessibility Brief',
  description = 'A monthly digest of WCAG 2.2 changes, GIGW guidance, and remediation patterns. No spam — unsubscribe any time.',
  showHeading = true,
}) => {
  const id = useId();
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const isSite = variant === 'site';
  const isDark = variant === 'dark' || isSite;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const res = await api.subscribeNewsletter(trimmed, source, honeypot);
      setStatus('success');
      setMessage(
        res.alreadySubscribed
          ? 'You’re already on the list — thanks for reading.'
          : 'You’re subscribed. The next issue lands in your inbox soon.',
      );
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(getErrorMessage(err, 'Could not subscribe right now. Please try again.'));
    }
  };

  const wrapper =
    variant === 'card'
      ? 'surface p-6 relative overflow-hidden h-full flex flex-col'
      : '';

  return (
    <div className={wrapper}>
      {variant === 'card' && (
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-primary-100/70 blur-2xl pointer-events-none"
        />
      )}
      <div className={`relative ${variant === 'card' ? 'flex flex-col flex-1' : ''}`}>
        {showHeading && !isSite && (
        <div className="flex items-center gap-2.5 mb-2">
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
              isDark ? 'bg-veil/10 text-sky-300 ring-1 ring-veil/10' : 'bg-primary-50 text-primary-600 ring-1 ring-primary-100'
            }`}
          >
            <Mail size={15} aria-hidden="true" />
          </span>
          <h2 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
        </div>
        )}
        {showHeading && isSite && (
          <h2 className="font-mono text-meta uppercase text-ink-2 mb-3">{title}</h2>
        )}
        {showHeading && (
          <p className={`leading-relaxed mb-4 ${isSite ? 'text-sm text-ink-2 max-w-sm' : `text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}`}>
            {description}
          </p>
        )}
        {variant === 'card' && (
          <ul className="space-y-2 mb-5 text-xs text-slate-600">
            {['WCAG & GIGW changes, explained', 'Fix patterns for the most common failures', 'One email a month — never shared'].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 flex-shrink-0 mt-px" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        )}
        {variant === 'card' && <div className="flex-1" />}

        {status === 'success' ? (
          <div
            role="status"
            className={`flex items-start gap-2 px-3.5 py-3 text-xs font-medium ${isSite ? '' : 'rounded-xl'} ${
              isDark ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20' : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
            }`}
          >
            <CheckCircle2 size={15} className="flex-shrink-0 mt-px" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-2">
            <label htmlFor={`${id}-email`} className="sr-only">
              Email address
            </label>
            {/* Honeypot — hidden from humans and assistive tech */}
            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
            />
            <div
              className={`flex flex-col ${
                isSite ? 'gap-4 sm:flex-row sm:items-end' : variant === 'card' ? 'gap-2' : 'gap-2 sm:flex-row'
              }`}
            >
              <input
                id={`${id}-email`}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={isSite ? 'Work email' : 'you@organisation.gov.in'}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                aria-invalid={status === 'error'}
                aria-describedby={status === 'error' ? `${id}-msg` : undefined}
                className={
                  isSite
                    ? 'site-field'
                    : isDark
                    ? 'block w-full rounded-xl border border-veil/10 bg-veil/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-400/15'
                    : 'input'
                }
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className={`${isSite ? 'site-btn-inverse' : isDark ? 'btn bg-white text-slate-900 hover:bg-slate-100 shadow-btn-dark focus-visible:ring-white' : 'btn-primary'} flex-shrink-0`}
              >
                {status === 'loading' && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                {status !== 'loading' && !isSite && <ArrowRight size={15} aria-hidden="true" />}
                <span>Subscribe</span>
                {status !== 'loading' && isSite && (
                  <ArrowRight size={16} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
                )}
              </button>
            </div>
            {status === 'error' && (
              <p
                id={`${id}-msg`}
                role="alert"
                className={`flex items-center gap-1.5 text-xs font-medium ${isDark ? 'text-rose-300' : 'text-rose-700'}`}
              >
                <AlertCircle size={13} aria-hidden="true" />
                {message}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default NewsletterSignup;
