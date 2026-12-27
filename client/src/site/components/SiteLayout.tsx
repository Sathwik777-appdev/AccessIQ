import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { scrollToTarget } from '../lib/smooth-scroll';

/** Shell for all public pages: skip link, header, main landmark, footer. */
export const SiteLayout: React.FC = () => {
  const { pathname, hash } = useLocation();

  // New page → start at the top (unless linking to an in-page anchor)
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    scrollToTarget(target ?? 0);
  }, [pathname, hash]);

  return (
    <div className="relative min-h-screen bg-paper text-ink antialiased selection:bg-aqua/30 selection:text-ink">
      <a href="#site-main" className="skip-link">
        Skip to main content
      </a>
      <div className="relative z-10">
        <SiteHeader />
        <main id="site-main" key={pathname} tabIndex={-1} className="page-enter focus:outline-none">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
};
