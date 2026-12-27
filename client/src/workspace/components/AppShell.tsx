import React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { AlertCircle, BarChart3, Bug, FileText, FileSearch, History, LogIn, LogOut, Radio, ScanLine, ArrowUpRight, ChevronDown, FlaskConical } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { WorkspaceProvider, useWorkspace } from '../data/WorkspaceContext';
import { SampleBadge, formatDate } from './ui';
import { EmptyState } from './States';
import { usePageMeta } from '../../site/hooks/usePageMeta';

const NAV = [
  { to: '/app', label: 'Overview', icon: BarChart3, end: true },
  { to: '/app/scan', label: 'New scan', icon: ScanLine },
  { to: '/app/issues', label: 'Issues', icon: Bug },
  { to: '/app/pages', label: 'Pages', icon: FileSearch },
  { to: '/app/reports', label: 'Reports', icon: FileText },
  { to: '/app/history', label: 'History', icon: History },
] as const;

const TITLES: Record<string, string> = {
  '/app': 'Overview',
  '/app/scan': 'New scan',
  '/app/issues': 'Issues explorer',
  '/app/pages': 'Pages',
  '/app/reports': 'Reports',
  '/app/history': 'Scan history',
};

const ScanPicker: React.FC = () => {
  const { scans, current, select } = useWorkspace();
  if (!scans.length) return null;
  return (
    <label className="relative flex min-w-0 items-center">
      <span className="sr-only">Scan shown in the workspace</span>
      <select
        value={current?.id ?? ''}
        onChange={(e) => select(e.target.value)}
        className="h-10 w-full min-w-0 max-w-[22rem] cursor-pointer appearance-none truncate rounded-xl border border-veil/10 bg-paper-2 pl-3.5 pr-9 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(10,22,52,0.05)] transition-colors hover:border-signal/40 focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20"
      >
        {scans.map((s) => (
          <option key={s.id} value={s.id}>
            {s.host} · {formatDate(s.startedAt)} · score {s.score}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 text-ink-3" aria-hidden="true" />
    </label>
  );
};

/** Switch between live scans (real crawler, saved to the database) and generated sample data. */
const ModeSwitch: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { mode, setMode } = useWorkspace();
  const opts = [
    { value: 'live' as const, label: 'Live', icon: Radio, title: 'Real scans from the crawler, saved to your account' },
    { value: 'sample' as const, label: 'Sample', icon: FlaskConical, title: 'Generated sample data for a fictional store' },
  ];
  return (
    <div role="radiogroup" aria-label="Workspace data" className="inline-flex flex-shrink-0 rounded-xl border border-veil/10 bg-veil/[0.04] p-0.5">
      {opts.map((o) => {
        const on = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.title}
            onClick={() => setMode(o.value)}
            className={`relative inline-flex items-center gap-1.5 rounded-[10px] px-2.5 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${compact ? 'h-7 text-xs' : 'h-8 text-[13px]'} ${
              on ? 'text-ink' : 'text-ink-3 hover:text-ink'
            }`}
          >
            {on && (
              <motion.span
                layoutId={`ws-mode-${compact ? 'c' : 'f'}`}
                className="absolute inset-0 rounded-[10px] bg-paper-2 shadow-[0_1px_3px_rgba(10,22,52,0.12)]"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                aria-hidden="true"
              />
            )}
            <o.icon size={13} className={`relative ${on ? (o.value === 'live' ? 'text-verdict-pass' : 'text-violet') : ''}`} aria-hidden="true" />
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
};

const SignInPrompt: React.FC = () => {
  const { setMode } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <div className="panel mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-signal/10 text-signal">
        <LogIn size={22} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">Sign in to run live scans</h1>
      <p className="mt-2 max-w-md text-sm text-ink-3">
        Live scans crawl a real website, audit every page with axe-core and save the results to your account, so they need a signed-in session.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="site-btn-primary min-h-[42px] px-5 text-sm" onClick={() => navigate('/login', { state: { from: location } })}>
          Sign in
        </button>
        <button type="button" className="site-btn-secondary min-h-[42px] px-5 text-sm" onClick={() => setMode('sample')}>
          Explore sample data
        </button>
      </div>
    </div>
  );
};

/** Routes that work without a selected scan. */
const NO_SCAN_NEEDED = ['/app/scan', '/app/history'];

const Content: React.FC = () => {
  const { needsSignIn, error, refresh, loading, scans, mode } = useWorkspace();
  const { pathname } = useLocation();
  if (needsSignIn) return <SignInPrompt />;
  if (error)
    return (
      <div role="alert" className="panel mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center">
        <AlertCircle size={28} className="text-verdict-fail" aria-hidden="true" />
        <p className="mt-4 font-display text-lg font-bold text-ink">Couldn’t load your scans</p>
        <p className="mt-2 text-sm text-ink-3">{error}</p>
        <button type="button" className="site-btn-secondary mt-6 min-h-[42px] px-4 text-sm" onClick={() => void refresh()}>
          Try again
        </button>
      </div>
    );
  if (!loading && !scans.length && !NO_SCAN_NEEDED.includes(pathname))
    return (
      <EmptyState
        title={mode === 'live' ? 'No live scans yet' : 'No scans yet'}
        body="Run your first scan to see scores, issues by severity and category, page-by-page results and a downloadable report."
        action={{ to: '/app/scan', label: 'Scan a website' }}
      />
    );
  return <Outlet />;
};

const NavItems: React.FC<{ orientation: 'vertical' | 'horizontal' }> = ({ orientation }) => (
  <LayoutGroup id={`ws-nav-${orientation}`}>
    <ul className={orientation === 'vertical' ? 'space-y-1' : 'flex gap-1'}>
      {NAV.map(({ to, label, icon: Icon, ...rest }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={'end' in rest}
            className={({ isActive }) =>
              `relative flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[0.9rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aqua ${
                isActive ? 'text-ink' : 'text-ink-2 hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="ws-nav-active"
                    className="absolute inset-0 rounded-xl border border-veil/10 bg-veil/[0.08]"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <Icon size={18} strokeWidth={1.75} className={`relative ${isActive ? 'text-aqua' : ''}`} aria-hidden="true" />
                <span className="relative">{label}</span>
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  </LayoutGroup>
);

const SignOutButton: React.FC<{ iconOnly?: boolean }> = ({ iconOnly }) => {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <button
      type="button"
      onClick={() => void logout()}
      aria-label={iconOnly ? `Sign out ${user.email}` : undefined}
      title={iconOnly ? 'Sign out' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-lg font-semibold text-ink-2 outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-aqua ${iconOnly ? 'h-8 w-8 justify-center' : 'text-[13px]'}`}
    >
      <LogOut size={iconOnly ? 16 : 14} aria-hidden="true" />
      {!iconOnly && 'Sign out'}
    </button>
  );
};

const SidebarNote: React.FC = () => {
  const { mode } = useWorkspace();
  const { user } = useAuth();
  return mode === 'sample' ? (
    <>
      <SampleBadge />
      <p className="mt-3 text-[13px] leading-relaxed text-ink-2">You’re viewing generated sample data for a fictional store. Switch to Live to scan your own site.</p>
    </>
  ) : (
    <>
      <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-verdict-pass">
        <Radio size={12} aria-hidden="true" /> Live scans
      </span>
      <p className="mt-3 text-[13px] leading-relaxed text-ink-2">Real crawls audited with axe-core in Chromium, saved to your account.</p>
      <Link to="/scan" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-aqua hover:underline">
        Quick single-page check <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
      {user && (
        <div className="mt-4 border-t border-veil/10 pt-3">
          <p className="truncate text-[12px] text-ink-3" title={user.email}>
            {user.email}
          </p>
          <div className="mt-1">
            <SignOutButton />
          </div>
        </div>
      )}
    </>
  );
};

const Shell: React.FC = () => {
  const { pathname } = useLocation();
  const section = Object.keys(TITLES)
    .sort((a, b) => b.length - a.length)
    .find((k) => pathname === k || pathname.startsWith(`${k}/`));
  const title = section ? TITLES[section] : 'Workspace';
  usePageMeta(`${title} · Workspace`, 'Explore accessibility scan results: scores, issues, pages, reports and history.');

  return (
    <div className="min-h-screen bg-paper text-ink lg:pl-[17rem]">
      <a href="#ws-main" className="skip-link">
        Skip to content
      </a>

      {/* Sidebar (desktop) */}
      <aside className="theme-navy navy-band fixed inset-y-0 left-0 z-40 hidden w-[17rem] flex-col overflow-y-auto border-r border-veil/[0.06] px-4 py-6 lg:flex">
        <Link to="/" className="mb-8 block rounded px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua" aria-label="AccessIQ — website home">
          <img src="/logo-on-dark.png" alt="" width={855} height={174} className="h-7 w-auto" />
        </Link>
        <p className="mb-2 px-3.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3">Workspace</p>
        <nav aria-label="Workspace">
          <NavItems orientation="vertical" />
        </nav>
        <div className="mt-auto rounded-2xl border border-veil/10 bg-veil/[0.05] p-4">
          <SidebarNote />
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-veil/[0.07] bg-paper/80 backdrop-blur-xl">
          <div className="theme-navy navy-band flex h-14 items-center justify-between px-4 lg:hidden">
            <Link to="/" aria-label="AccessIQ — website home" className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua">
              <img src="/logo-on-dark.png" alt="" width={855} height={174} className="h-6 w-auto" />
            </Link>
            <div className="flex items-center gap-1">
              <ModeSwitch compact />
              <SignOutButton iconOnly />
            </div>
          </div>
          <nav aria-label="Workspace" className="relative theme-navy navy-band overflow-x-auto px-2 pb-2 lg:hidden">
            <NavItems orientation="horizontal" />
          </nav>
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
            <p className="hidden font-display text-[0.95rem] font-bold text-ink sm:block">{title}</p>
            <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-3">
              <ScanPicker />
              <span className="hidden lg:inline-flex">
                <ModeSwitch />
              </span>
            </div>
          </div>
        </header>

        <main id="ws-main" tabIndex={-1} className="mx-auto w-full max-w-[86rem] px-4 py-8 focus:outline-none sm:px-6 lg:px-10 lg:py-10">
          <Content />
        </main>
      </div>
    </div>
  );
};

export const AppShell: React.FC = () => (
  <MotionConfig reducedMotion="user">
    <WorkspaceProvider>
      <Shell />
    </WorkspaceProvider>
  </MotionConfig>
);

export default AppShell;
