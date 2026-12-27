import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLenis } from '../lib/smooth-scroll';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { PRIMARY_NAV } from '../content';
import { useAuth } from '../../context/AuthContext';

/**
 * Sticky header: transparent over the page top, solid paper once scrolled.
 * Below lg, navigation moves into a full-height drawer with focus management.
 */
export const SiteHeader: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  // Header adopts the navy theme while it sits over a section marked data-nav-theme="navy"
  const [onNavy, setOnNavy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
      // the header is 72px tall and sticky: a navy section directly beneath it counts
      const navy = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-theme="navy"]')).some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 76 && r.bottom > 36;
      });
      setOnNavy(navy);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    // re-measure after the route's content has rendered
    const t = window.setTimeout(measure, 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [location.pathname]);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Drawer: lock scroll, trap focus, close on Escape, restore focus on close
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    getLenis()?.stop();
    const drawer = drawerRef.current;
    // Cycle through the close button plus the drawer's links
    const focusables = () => [
      ...(menuButtonRef.current ? [menuButtonRef.current] : []),
      ...Array.from(drawer?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []),
    ];
    focusables()[1]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      // The drawer is portalled away from the button, so DOM order can't be trusted: move explicitly
      const items = focusables();
      if (items.length === 0) return;
      e.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = current === -1 ? 0 : (current + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('keydown', onKey);
    const button = menuButtonRef.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      getLenis()?.start();
      document.removeEventListener('keydown', onKey);
      button?.focus();
    };
  }, [menuOpen]);

  const accountLink = user
    ? { to: '/dashboard', label: 'Open dashboard' }
    : { to: '/login', label: 'Sign in' };

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter,color] duration-300 ease-editorial ${
        onNavy || menuOpen ? 'theme-navy' : ''
      } ${
        scrolled || menuOpen
          ? 'border-b border-veil/[0.08] bg-paper/70 shadow-[0_10px_40px_-24px_rgba(10,22,52,0.35)] backdrop-blur-2xl backdrop-saturate-150'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="site-container flex h-[72px] items-center justify-between gap-6">
        <Link
          to="/"
          className="flex-shrink-0 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
          aria-label="AccessIQ — home"
        >
          <img src={onNavy || menuOpen ? '/logo-on-dark.png' : '/logo-transparent.png'} alt="" width={855} height={174} className="h-7 w-auto sm:h-8" />
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-10">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `link-underline text-[0.9375rem] font-medium transition-colors ${
                      isActive ? 'text-ink' : 'text-ink-2 hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <Link to={accountLink.to} className="link-underline text-[0.9375rem] font-medium text-ink-2 hover:text-ink">
            {accountLink.label}
          </Link>
          <Link to="/scan" className="site-btn-primary min-h-[44px] px-5 text-sm">
            <span>Scan a website</span>
            <ArrowRight size={16} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="-mr-2 inline-flex h-11 w-11 items-center justify-center text-ink lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={24} strokeWidth={1.5} /> : <Menu size={24} strokeWidth={1.5} />}
        </button>
      </div>

      {/* Portalled: the header's backdrop-filter would otherwise contain this fixed drawer */}
      {menuOpen &&
        createPortal(
        <div
          id="mobile-navigation"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          data-lenis-prevent
          className="theme-navy fixed inset-x-0 bottom-0 top-[72px] z-50 flex flex-col overflow-y-auto border-t border-veil/[0.08] bg-paper/95 backdrop-blur-2xl lg:hidden"
        >
          <nav aria-label="Mobile primary" className="site-container flex-1 pt-6">
            <ul>
              {[{ to: '/', label: 'Home' }, ...PRIMARY_NAV].map((item, i) => (
                <li
                  key={item.to}
                  className="border-b border-veil/[0.07]"
                  style={{ animation: `fade-up 0.45s ${80 + i * 50}ms both cubic-bezier(0.2,0.7,0.1,1)` }}
                >
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-baseline justify-between py-5 font-display text-display-s font-extrabold ${
                        isActive ? 'text-signal' : 'text-ink'
                      }`
                    }
                  >
                    {item.label}
                    <span className="font-mono text-meta text-ink-3">0{i + 1}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="site-container grid gap-3 pb-8 pt-8">
            <Link to="/scan" className="site-btn-primary w-full">
              <span>Scan a website</span>
              <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
            </Link>
            <Link to={accountLink.to} className="site-btn-secondary w-full">
              {accountLink.label}
            </Link>
          </div>
        </div>,
          document.body,
        )}
    </header>
  );
};
