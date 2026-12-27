import React, { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Routes, useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../lib/smooth-scroll';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Drop-in for <Routes>: keeps rendering the previous location until the browser has
 * snapshotted it, then swaps inside document.startViewTransition so every navigation
 * (links, redirects, programmatic) animates. Browsers without the API, and users who
 * prefer reduced motion, get an instant swap (pages still play their own CSS entrance).
 */
export const TransitionRoutes: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [display, setDisplay] = useState(location);

  useLayoutEffect(() => {
    if (location.key === display.key) return;
    const doc = document as ViewTransitionDocument;
    const samePage = location.pathname === display.pathname;
    if (samePage || !doc.startViewTransition || prefersReducedMotion()) {
      setDisplay(location);
      return;
    }
    doc.startViewTransition(() => {
      flushSync(() => setDisplay(location));
    });
  }, [location, display]);

  return <Routes location={display}>{children}</Routes>;
};
