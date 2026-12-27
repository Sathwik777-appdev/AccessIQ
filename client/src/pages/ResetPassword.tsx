import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authLinkError } from '../lib/supabase';
import { getErrorMessage } from '../lib/sanitize-url';
import { usePageMeta } from '../site/hooks/usePageMeta';

const MIN_LENGTH = 8;

/**
 * Opened from the password-reset email. Supabase signs the person in through the link, so the
 * page only has to set the new password on that session. A signed-in visitor can use it too.
 */
export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [linkError] = useState(authLinkError);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  usePageMeta('Choose a new password', 'Set a new password for your AccessIQ account.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) {
      setError(`Use a password of at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError('The two passwords don’t match.');
      return;
    }
    try {
      setSubmitting(true);
      await updatePassword(password);
      navigate('/app', { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Couldn’t change the password. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div className="flex justify-center py-10" role="status">
        <Loader2 className="h-7 w-7 animate-spin text-signal" aria-label="Checking the link" />
      </div>
    );
  } else if (!user) {
    body = (
      <>
        <p className="meta-label">Reset password</p>
        <h1 className="mt-6 font-display text-display-m font-extrabold text-ink">
          This link has expired.
        </h1>
        <p className="mt-4 text-base text-ink-2">
          Password-reset links work once and expire after an hour.
          {linkError ? ` Supabase said: “${linkError}”.` : ''} Request a new link and use it
          straight away.
        </p>
        <Link to="/login" state={{ forgot: true }} className="site-btn-primary mt-8 w-full">
          <span>Send a new link</span>
          <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
        </Link>
      </>
    );
  } else {
    body = (
      <>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-signal/10 text-signal">
          <KeyRound size={22} aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-display-m font-extrabold text-ink">
          Choose a new password.
        </h1>
        <p className="mt-4 text-base text-ink-2">
          For <strong className="font-semibold text-ink">{user.email}</strong>. You’ll stay signed
          in afterwards.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-8 flex items-start gap-3 rounded-xl border border-verdict-fail/30 bg-verdict-fail/[0.08] px-4 py-3 text-sm text-verdict-fail"
          >
            <AlertCircle
              size={18}
              strokeWidth={1.75}
              className="mt-px flex-shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          <div>
            <label htmlFor="new-password" className="meta-label mb-2 block">
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoFocus
                required
                minLength={MIN_LENGTH}
                aria-describedby="new-password-hint"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="site-field pr-12"
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-3 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
                aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff size={18} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} strokeWidth={1.75} />
                )}
              </button>
            </div>
            <p id="new-password-hint" className="mt-2 text-sm text-ink-3">
              At least {MIN_LENGTH} characters.
            </p>
          </div>

          <div>
            <label htmlFor="confirm-password" className="meta-label mb-2 block">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={Boolean(error) && password !== confirm}
              className="site-field"
              disabled={submitting}
            />
          </div>

          <button type="submit" disabled={submitting} className="site-btn-primary w-full">
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <span>Save new password</span>
                <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <div className="site-aurora" aria-hidden="true">
        <span className="site-orb left-[-10%] top-[-10%] h-[32rem] w-[32rem] bg-aqua/25" />
        <span className="site-orb bottom-[-15%] right-[-5%] h-[30rem] w-[30rem] bg-violet/20 [animation-delay:-9s]" />
      </div>
      <main className="relative z-10 flex min-h-screen flex-col px-gutter py-8">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="AccessIQ — home">
            <img src="/logo-on-dark.png" alt="" width={855} height={174} className="h-7 w-auto" />
          </Link>
          <Link
            to="/login"
            className="ml-auto inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="link-underline">Back to sign in</span>
          </Link>
        </div>
        <div className="glass-strong mx-auto my-auto w-full max-w-md p-8 sm:p-10">{body}</div>
      </main>
    </div>
  );
}
