import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Globe,
  Wrench,
  GitCompare,
  Sparkles,
  Eye,
  Languages,
  FileText,
  LogOut,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { NewsletterSignup } from './NewsletterSignup';
import { QuickAuditModal } from './QuickAuditModal';
import { ToastProvider } from './Toast';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { VisionSimulator } from './VisionSimulator';

export default function Layout() {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, logout } = useAuth();
  const [quickAuditOpen, setQuickAuditOpen] = useState(false);
  const [visionSimOpen, setVisionSimOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const currentYear = new Date().getFullYear();
  const userEmail = user?.email || '';
  const userInitials = (userEmail.split('@')[0] || 'U')
    .split(/[._-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';

  // Close the user menu on route change, outside click, or Escape
  useEffect(() => setUserMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!userMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setUserMenuOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  const navItems = [
    { to: '/dashboard', label: t('navDashboard'), icon: BarChart3 },
    { to: '/sites', label: t('navSites'), icon: Globe },
    { to: '/remediations', label: t('navRemediations'), icon: Wrench },
    { to: '/compare', label: t('navCompare'), icon: GitCompare },

    { to: '/executive-brief', label: t('navExecutiveBrief'), icon: FileText },
  ];

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        const activeEl = document.activeElement;
        if (activeEl) {
          const tagName = activeEl.tagName.toLowerCase();
          if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
            return; // don't trigger if user is typing
          }
        }
        e.preventDefault();
        setQuickAuditOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#f4f6fb] text-slate-900 flex flex-col font-sans relative overflow-x-hidden">
        {/* Subtle Top Atmospheric Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-blue-50/70 via-indigo-50/25 to-transparent z-0"
        />

        {/* Skip to main content — accessibility dogfooding */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Header — Crisp Government Tech Navigation */}
        <header className="bg-white/85 backdrop-blur-xl backdrop-saturate-150 sticky top-0 z-40 border-b border-slate-200/80 shadow-[0_1px_0_rgba(15,23,42,0.03),0_4px_16px_-8px_rgba(15,23,42,0.08)] print:hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Brand Identity */}
              <Link
                to="/dashboard"
                className="flex items-center gap-2.5 group focus:outline-none focus:ring-2 focus:ring-primary-600 rounded-lg py-1 px-1 -ml-1 transition-colors"
                aria-label="AccessIQ dashboard"
              >
                <img src="/logo.png" alt="AccessIQ" className="h-7 sm:h-8 object-contain" />
              </Link>

              {/* Navigation Tabs */}
              <nav aria-label="Main navigation" className="hidden md:flex items-center">
                <ul className="flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl">
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={to === '/dashboard'}
                        className={({ isActive }) =>
                          `flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            isActive
                              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/60'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                          }`
                        }
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>

              {/* Actions & Utilities Strip */}
              <div className="flex items-center gap-2">
                {/* Mobile Navigation Icons */}
                <nav aria-label="Mobile navigation" className="flex md:hidden items-center gap-1">
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/dashboard'}
                      aria-label={label}
                      className={({ isActive }) =>
                        `p-2 rounded-lg text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 font-bold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </NavLink>
                  ))}
                </nav>

                <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block"></div>

                {/* Citizen Vision Simulator Toggle */}
                <button
                  type="button"
                  onClick={() => setVisionSimOpen(!visionSimOpen)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all focus:outline-none focus:ring-2 focus:ring-slate-900 ${
                    visionSimOpen
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                  aria-label="Toggle Citizen Vision Simulator"
                  title="Citizen Vision & Audio Simulator"
                >
                  <Eye size={13} className={visionSimOpen ? 'text-indigo-600' : 'text-slate-500'} />
                  <span className="hidden lg:inline">Vision Sim</span>
                </button>

                {/* Bilingual Language Switcher */}
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-all focus:outline-none focus:ring-2 focus:ring-slate-900"
                  aria-label={`Switch language. Current: ${language === 'en' ? 'English' : 'Kannada'}`}
                  title="Switch Language (ಕನ್ನಡ / English)"
                >
                  <Languages size={13} className="text-slate-500" />
                  <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
                </button>

                {/* Quick Audit Button */}
                <button
                  type="button"
                  onClick={() => setQuickAuditOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-slate-900/30 active:scale-[0.98]"
                  aria-label="Open Quick Audit modal (Shortcut: Command K)"
                >
                  <Sparkles size={13} className="text-emerald-400" />
                  <span className="hidden sm:inline">{t('quickAudit')}</span>
                  <kbd className="hidden sm:inline-flex items-center text-[10px] font-mono text-slate-300 bg-slate-800 px-1 py-0.5 rounded border border-slate-700">
                    ⌘K
                  </kbd>
                </button>

                {/* Account Menu */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-label={`Account menu for ${userEmail || 'authorized user'}`}
                    className="inline-flex items-center gap-1.5 rounded-full pl-0.5 pr-1.5 py-0.5 border border-slate-200 bg-white hover:bg-slate-50 shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shadow-inner">
                      {userInitials}
                    </span>
                    <ChevronDown size={13} className={`text-slate-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {userMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-popover p-1.5 animate-fade-up z-50"
                    >
                      <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Signed in as</p>
                        <p className="text-sm font-semibold text-slate-900 truncate" title={userEmail}>
                          {userEmail || 'Authorized user'}
                        </p>
                      </div>
                      <Link
                        role="menuitem"
                        to="/executive-brief"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      >
                        <FileText size={15} className="text-slate-400" /> Executive brief
                      </Link>
                      <button
                        role="menuitem"
                        type="button"
                        onClick={() => void logout()}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-rose-700 hover:bg-rose-50"
                      >
                        <LogOut size={15} /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Landmark */}
        <main id="main-content" className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 print:p-0 relative z-10">
          <Outlet />
        </main>

        {/* Footer Landmark */}
        <footer className="mt-16 bg-slate-950 text-slate-400 print:hidden relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-4 space-y-4">
                <div className="inline-flex items-center rounded-xl bg-white px-3 py-2 shadow-btn-dark">
                  <img src="/logo.png" alt="AccessIQ" className="h-6 object-contain" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Latest problems need latest solutions
                </p>
                <p className="text-sm leading-relaxed max-w-sm">
                  People ship apps faster than ever with AI prompts—often forgetting accessibility. AccessIQ delivers continuous WCAG auditing, prioritised fixes, and audit-ready reporting.
                </p>
                <p className="inline-flex items-center gap-2 text-xs text-slate-300 rounded-full bg-white/5 ring-1 ring-white/10 px-3 py-1.5">
                  <ShieldCheck size={13} className="text-emerald-400" aria-hidden="true" />
                  Built to WCAG 2.2 AA &amp; GIGW 3.0
                </p>
              </div>

              <nav aria-label="Footer — platform" className="md:col-span-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Platform</h2>
                <ul className="space-y-2.5 text-sm">
                  {navItems.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to} className="hover:text-white transition-colors">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <nav aria-label="Footer — standards" className="md:col-span-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Standards</h2>
                <ul className="space-y-2.5 text-sm">
                  {[
                    { href: 'https://www.w3.org/TR/WCAG22/', label: 'WCAG 2.2' },
                    { href: 'https://guidelines.india.gov.in/', label: 'GIGW 3.0' },
                    { href: 'https://www.w3.org/WAI/ARIA/apg/', label: 'ARIA Practices' },
                    { href: 'https://github.com/dequelabs/axe-core', label: 'axe-core engine' },
                  ].map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        {l.label}
                        <ExternalLink size={11} aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="md:col-span-4">
                <NewsletterSignup variant="dark" source="footer" />
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <p>&copy; {currentYear} AccessIQ. All rights reserved.</p>
              <p className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Signed in as <span className="text-slate-300">{userEmail || 'authorized user'}</span>
              </p>
            </div>
          </div>
        </footer>

        {/* Global Quick Audit Modal */}
        <QuickAuditModal isOpen={quickAuditOpen} onClose={() => setQuickAuditOpen(false)} />

        {/* Citizen Vision & Audio Simulator Floating Tool */}
        <VisionSimulator isOpen={visionSimOpen} onClose={() => setVisionSimOpen(false)} />
      </div>
    </ToastProvider>
  );
}
