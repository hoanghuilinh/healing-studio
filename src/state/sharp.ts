import { useEffect, useState, type CSSProperties, type RefObject } from 'react';

/** In quarters, so that a window being resized does not have everything drawn anew at each pixel. A tenth too few nobody sees. */
const quarters = (needed: number) => Math.min(2, Math.max(1, Math.ceil(needed * 4 - 0.4) / 4));

/**
 * How large to draw a preview, `w` by `h`: `side` pixels on its longer side, which is enough on a phone, and up to twice
 * that where it shows large on a dense screen. Never more than its file has (`full`), nor more than `most` times `side`.
 * On the page it is at most `wide` by `high` px either way (`shown`). Before `ready` nobody has looked how large it is there.
 */
export function useSharp(ref: RefObject<HTMLElement | null>, full: { w: number; h: number }, side: number, most = 2) {
  const [density, setDensity] = useState(0), longer = Math.max(full.w, full.h);
  const at = (d: number) => [full.w, full.h].map((n) => Math.max(1, Math.round(n * Math.min(1, (side * d) / longer))));
  const [wide, high] = at(1), [w, h] = at(Math.min(density || 1, most));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => { if (el.clientWidth) setDensity(quarters((el.clientWidth * devicePixelRatio) / wide)); };
    const sized = new ResizeObserver(look), over = new AbortController();
    // A window that moves to another screen can stay as large as it was.
    const moved = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { look(); moved(); }, { once: true, signal: over.signal });
    sized.observe(el);
    moved();
    return () => { over.abort(); sized.disconnect(); };
  }, [ref, wide]);
  return { w, h, wide, high, ready: density > 0, shown: { aspectRatio: `${wide} / ${high}`, maxWidth: `min(100%, ${wide}px)`, maxHeight: `min(100%, ${high}px)` } satisfies CSSProperties };
}
