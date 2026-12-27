import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, ArrowRight, ArrowLeft, MailCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/sanitize-url';
import { usePageMeta } from '../site/hooks/usePageMeta';

interface LocationState {
  from?: { pathname?: string; search?: string };
  /** Open straight on the reset-link form (from an expired reset link). */
  forgot?: boolean;
}

export default function Login() {
  const { user, loading: authLoading, login, signUp, requestPasswordReset } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from;
  // Return to the exact page, including a pending scan URL in the query string
  const fromPath = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(
    (location.state as LocationState | null)?.forgot ? 'forgot' : 'signin',
  );
  // Set once an email has gone out: an account confirmation or a password-reset link
  const [sent, setSent] = useState<{ email: string; kind: 'confirm' | 'reset' } | null>(null);
  const isSignUp = mode === 'signup';
  const isForgot = mode === 'forgot';

  usePageMeta(
    isSignUp ? 'Create account' : isForgot ? 'Reset password' : 'Sign in',
    'Sign in to your AccessIQ workspace.',
  );

  const switchMode = (next: typeof mode) => {
    setMode(next);
    setError(null);
    setPassword('');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center" role="status">
        <Loader2 className="h-7 w-7 animate-spin text-signal" aria-label="Checking session" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isForgot) {
      if (!email.trim()) {
        setError('Enter the email address you signed up with.');
        return;
      }
      try {
        setSubmitting(true);
        await requestPasswordReset(email.trim());
        setSent({ email: email.trim(), kind: 'reset' });
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Couldn’t send the reset email. Please try again.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    if (isSignUp && password.length < 8) {
      setError('Use a password of at least 8 characters.');
      return;
    }

    try {
      setSubmitting(true);
      if (isSignUp) {
        const { needsConfirmation } = await signUp(email.trim(), password);
        if (needsConfirmation) {
          setSent({ email: email.trim(), kind: 'confirm' });
          return;
        }
      } else {
        await login(email.trim(), password);
      }
      navigate(fromPath, { replace: true });
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          isSignUp
            ? 'Couldn’t create the account. Please try again.'
            : 'Invalid email or password.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-paper text-ink lg:grid lg:grid-cols-2">
      <div className="site-aurora" aria-hidden="true">
        <span className="site-orb left-[-10%] top-[-10%] h-[32rem] w-[32rem] bg-aqua/25" />
        <span className="site-orb bottom-[-15%] right-[-5%] h-[30rem] w-[30rem] bg-violet/20 [animation-delay:-9s]" />
      </div>
      {/* Editorial panel */}
      <aside className="relative z-10 hidden flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-white/[0.03] p-gutter text-ink backdrop-blur-xl lg:flex">
        <Link
          to="/"
          className="inline-flex w-fit focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
          aria-label="AccessIQ — home"
        >
          <img src="/logo-on-dark.png" alt="" width={855} height={174} className="h-8 w-auto" />
        </Link>
        <div>
          <p className="font-mono text-meta uppercase text-aqua">Customer workspace</p>
          <p className="mt-6 max-w-lg font-display text-display-m font-extrabold [text-wrap:balance]">
            Every site you scan, <span className="text-gradient">every issue, in one place.</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-6 border-t border-white/10 pt-6 font-mono text-meta uppercase">
          {[
            ['Standard', 'WCAG 2.2 AA'],
            ['Reports', 'PDF & CSV'],
            ['Accounts', 'Supabase Auth'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink-3">{k}</dt>
              <dd className="mt-1 text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>

      {/* Form */}
      <main className="relative z-10 flex min-h-screen flex-col px-gutter py-8 lg:min-h-0">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden" aria-label="AccessIQ — home">
            <img src="/logo-on-dark.png" alt="" width={855} height={174} className="h-7 w-auto" />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="link-underline">Back to site</span>
          </Link>
        </div>

        <div className="glass-strong mx-auto my-auto w-full max-w-md p-8 sm:p-10">
          {sent ? (
            <div role="status">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-signal/10 text-signal">
                <MailCheck size={22} aria-hidden="true" />
              </span>
              <h1 className="mt-6 font-display text-display-m font-extrabold text-ink">
                Check your inbox.
              </h1>
              {sent.kind === 'confirm' ? (
                <p className="mt-4 text-base text-ink-2">
                  We sent a confirmation link to{' '}
                  <strong className="font-semibold text-ink">{sent.email}</strong>. Open it to
                  activate your account, then sign in.
                </p>
              ) : (
                <p className="mt-4 text-base text-ink-2">
                  If <strong className="font-semibold text-ink">{sent.email}</strong> has an
                  AccessIQ account, we’ve sent it a link to choose a new password. The link works
                  once and expires after an hour. If nothing arrives, check your spam folder.
                </p>
              )}
              <button
                type="button"
                className="site-btn-secondary mt-8 w-full"
                onClick={() => {
                  setSent(null);
                  switchMode('signin');
                }}
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              <p className="meta-label">
                {isSignUp ? 'Create account' : isForgot ? 'Reset password' : 'Sign in'}
              </p>
              <h1 className="mt-6 font-display text-display-m font-extrabold text-ink">
                {isSignUp
                  ? 'Start scanning.'
                  : isForgot
                    ? 'Forgot your password?'
                    : 'Welcome back.'}
              </h1>
              <p className="mt-4 text-base text-ink-2">
                {isSignUp
                  ? 'Create an account to run full-site scans and keep their history.'
                  : isForgot
                    ? 'Enter your account’s email and we’ll send you a link to choose a new one.'
                    : 'Sign in to run scans and see your saved results.'}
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
                  <label htmlFor="login-email" className="meta-label mb-2 block">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={Boolean(error) && !email.trim()}
                    className="site-field"
                    disabled={submitting}
                  />
                </div>

                {!isForgot && (
                  <div>
                    <div className="mb-2 flex items-baseline justify-between gap-4">
                      <label htmlFor="login-password" className="meta-label block">
                        Password
                      </label>
                      {!isSignUp && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="link-underline text-sm font-medium text-signal-deep"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete={isSignUp ? 'new-password' : 'current-password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={Boolean(error) && !password}
                        className="site-field pr-12"
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-3 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? (
                          <EyeOff size={18} strokeWidth={1.75} />
                        ) : (
                          <Eye size={18} strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={submitting} className="site-btn-primary w-full">
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                      <span>
                        {isSignUp
                          ? 'Creating account…'
                          : isForgot
                            ? 'Sending link…'
                            : 'Signing in…'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {isSignUp ? 'Create account' : isForgot ? 'Send reset link' : 'Sign in'}
                      </span>
                      <ArrowRight
                        size={18}
                        strokeWidth={1.75}
                        className="btn-arrow"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-10 border-t border-veil/10 pt-6 text-sm text-ink-2">
                {isSignUp
                  ? 'Already have an account?'
                  : isForgot
                    ? 'Remembered it?'
                    : 'Don’t have an account?'}{' '}
                <button
                  type="button"
                  onClick={() => switchMode(isSignUp || isForgot ? 'signin' : 'signup')}
                  className="link-underline font-semibold text-signal-deep"
                >
                  {isSignUp || isForgot ? 'Sign in' : 'Create one'}
                </button>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
