import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let tick: ((time: number) => void) | null = null;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Smooth wheel scrolling for the public site, synced with GSAP ScrollTrigger. Off under reduced motion. */
export function startSmoothScroll(): Lenis | null {
  // Scroll-driven scenes assume a fresh start; don't let the browser restore mid-story positions
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  tick = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function stopSmoothScroll() {
  if (tick) gsap.ticker.remove(tick);
  lenis?.destroy();
  lenis = null;
  tick = null;
}

export const getLenis = () => lenis;

/** Scroll to top or an element, through Lenis when active. */
export function scrollToTarget(target: number | HTMLElement, immediate = true) {
  if (lenis) lenis.scrollTo(target, { immediate, force: true });
  else if (typeof target === 'number') window.scrollTo(0, target);
  else target.scrollIntoView();
}

export { gsap, ScrollTrigger };
