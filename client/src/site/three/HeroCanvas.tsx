import React, { useEffect, useRef, useState } from 'react';
import type { CrystalScene } from './CrystalScene';
import { prefersReducedMotion } from '../lib/smooth-scroll';

interface HeroCanvasProps {
  /** Receives the scene once created, so the page can drive it from scroll. */
  onScene?: (scene: CrystalScene | null) => void;
  onReady?: () => void;
  className?: string;
}

/** Fixed full-viewport WebGL canvas. three.js is loaded after first paint; a CSS fallback covers no-WebGL. */
export const HeroCanvas = React.forwardRef<HTMLDivElement, HeroCanvasProps>(({ onScene, onReady, className = '' }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const callbacks = useRef({ onScene, onReady });
  callbacks.current = { onScene, onReady };

  useEffect(() => {
    let scene: CrystalScene | null = null;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onPointer = (e: PointerEvent) =>
      scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    const onResize = () => scene?.resize();
    const onVisibility = () => (document.hidden ? scene?.stop() : scene?.start());

    import('./CrystalScene')
      .then(({ CrystalScene, webglAvailable }) => {
        if (cancelled) return;
        if (!webglAvailable()) {
          setFallback(true);
          callbacks.current.onReady?.();
          return;
        }
        try {
          scene = new CrystalScene(canvas, {
            reducedMotion: prefersReducedMotion(),
            onReady: () => callbacks.current.onReady?.(),
          });
        } catch {
          setFallback(true);
          callbacks.current.onReady?.();
          return;
        }
        scene.start();
        callbacks.current.onScene?.(scene);
        window.addEventListener('pointermove', onPointer, { passive: true });
        window.addEventListener('resize', onResize);
        document.addEventListener('visibilitychange', onVisibility);
      })
      .catch(() => {
        setFallback(true);
        callbacks.current.onReady?.();
      });

    return () => {
      cancelled = true;
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      callbacks.current.onScene?.(null);
      scene?.dispose();
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none fixed inset-0 z-0 ${className}`}>
      <canvas ref={canvasRef} className="h-full w-full" />
      {fallback && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#071330] lg:justify-end lg:pr-[14vw]">
          <div className="crystal-fallback" />
        </div>
      )}
    </div>
  );
});
HeroCanvas.displayName = 'HeroCanvas';
