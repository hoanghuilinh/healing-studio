import { useEffect, useRef } from 'react';
import { Renderer } from '@/engine/renderer';
import type { Design } from '@/state/design';

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// One canvas and one WebGL context for every moving card on the page. Browsers cap
// the number of contexts (WebKit warns after a few dozen), and pointing at many cards
// in a row would otherwise make a new one each time.
let shared: { canvas: HTMLCanvasElement; renderer: Renderer } | null | undefined;
function sharedPreview() {
  if (shared === null || (shared && !shared.renderer.lost)) return shared;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 block size-full';
    shared = { canvas, renderer: new Renderer(canvas) };
  } catch {
    shared = null;
  }
  return shared;
}

/**
 * The card's design, moving, drawn only while the card is pointed at or focused.
 * Callers show one at a time; the shared canvas moves to whichever card is live.
 */
export function LivePreview({ design }: { design: Design }) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current!;
    const p = sharedPreview();
    if (!p) return;
    host.appendChild(p.canvas);
    const w = host.clientWidth, h = host.clientHeight;
    let raf = 0, t = 0, last = performance.now();
    const rate = 0.2 + design.speed * 2.3;
    const tick = (now: number) => {
      t += ((now - last) / 1000) * rate;
      last = now;
      p.renderer.render({ ...design, motion: true }, w, h, t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (p.canvas.parentNode === host) p.canvas.remove();
    };
  }, [design]);
  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />;
}
