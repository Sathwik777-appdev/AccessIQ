import React, { useEffect, useRef, useState } from 'react';
import type { AccentScene, AccentVariant } from './AccentScene';
import { prefersReducedMotion } from '../lib/smooth-scroll';
import { webglAvailable } from './webgl';

interface AccentCanvasProps {
  variant: AccentVariant;
  /** Index of the highlighted module (modules variant). */
  active?: number;
  className?: string;
  /** Surface the accent sits on. */
  tone?: 'navy' | 'light';
}

/** Decorative 3D accent. Loads three.js lazily and only renders while on screen. */
export const AccentCanvas: React.FC<AccentCanvasProps> = ({ variant, active = 0, className = '', tone = 'navy' }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<AccentScene | null>(null);
  const activeRef = useRef(active);
  const [loaded, setLoaded] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    activeRef.current = active;
    sceneRef.current?.setActive(active);
  }, [active]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let cancelled = false;
    let visible = false;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;

    const onPointer = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      sceneRef.current?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const onVisibility = () => {
      if (document.hidden) sceneRef.current?.stop();
      else if (visible) sceneRef.current?.start();
    };

    import('./AccentScene')
      .then(({ AccentScene }) => {
        if (cancelled) return;
        if (!webglAvailable()) {
          setUnsupported(true);
          return;
        }
        try {
          const scene = new AccentScene(canvas, variant, prefersReducedMotion(), tone);
          sceneRef.current = scene;
          scene.setActive(activeRef.current);
        } catch {
          setUnsupported(true);
          return;
        }
        setLoaded(true);
        io = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) sceneRef.current?.start();
          else sceneRef.current?.stop();
        });
        io.observe(wrap);
        ro = new ResizeObserver(() => sceneRef.current?.resize());
        ro.observe(wrap);
        window.addEventListener('pointermove', onPointer, { passive: true });
        document.addEventListener('visibilitychange', onVisibility);
      })
      .catch(() => setUnsupported(true));

    return () => {
      cancelled = true;
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [variant, tone]);

  return (
    <div ref={wrapRef} aria-hidden="true" className={`relative ${className}`}>
      <div className="absolute inset-[12%] rounded-full bg-gradient-to-br from-aqua/20 via-[#5B9BFF]/10 to-violet/20 blur-3xl" />
      <canvas
        ref={canvasRef}
        className={`relative h-full w-full transition-opacity duration-1000 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
      {unsupported && <div className="crystal-fallback absolute inset-0 m-auto h-1/2 w-auto" />}
    </div>
  );
};
