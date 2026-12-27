import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ScrollTrigger, scrollToTarget, startSmoothScroll, stopSmoothScroll } from '../lib/smooth-scroll';

/** Shell for all public pages: skip link, header, main landmark, footer. */
export const SiteLayout: React.FC = () => {
  const { pathname, hash } = useLocation();

  // Smooth scrolling for the public site only (the app keeps native scrolling)
  useEffect(() => {
    startSmoothScroll();
    return () => stopSmoothScroll();
  }, []);

  // New page → start at the top (unless linking to an in-page anchor)
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    scrollToTarget(target ?? 0);
    // Layout differs per route: let scroll-driven effects re-measure
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname, hash]);

  return (
    <div className="relative min-h-screen bg-paper text-ink antialiased selection:bg-aqua/30 selection:text-ink">
      <div className="site-grain" aria-hidden="true" />
      <div className="site-aurora" aria-hidden="true">
        <span className="site-orb left-[-10%] top-[-12%] h-[34rem] w-[34rem] bg-aqua/25" />
        <span className="site-orb right-[-8%] top-[20%] h-[30rem] w-[30rem] bg-[#5B9BFF]/25 [animation-delay:-7s]" />
        <span className="site-orb bottom-[-15%] left-[30%] h-[28rem] w-[28rem] bg-violet/20 [animation-delay:-14s]" />
      </div>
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
