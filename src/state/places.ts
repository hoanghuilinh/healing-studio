import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';

/** Panels that take turns in one spot: `open` runs when `id` changes, with the place where that one was left. */
function useTurns<T>(id: string, read: () => T, open: (left?: T) => void) {
  const leftRef = useRef(new Map<string, T>());
  const idRef = useRef(id);
  const note = useEffectEvent(() => { leftRef.current.set(idRef.current, read()); });
  const turn = useEffectEvent(() => open(leftRef.current.get(id)));
  useEffect(() => {
    const on = () => note();
    // On its way down: the scrolling of a box inside the page does not come back up.
    document.addEventListener('scroll', on, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', on, { capture: true });
  }, []);
  // Before the paint, so nothing is seen to jump.
  useLayoutEffect(() => {
    if (idRef.current === id) return;
    idRef.current = id;
    turn();
  }, [id]);
}

/**
 * The tabs of a tool on a phone (`layout` in lib/ui.ts), where the page itself scrolls under a picture
 * and tabs that stay. Another tab opens at the start of its panel, and one opened before where it was
 * left. The page would stay as far down as the last panel was: in a shorter one, that is past its end.
 */
export function usePanelPlaces(panel: string, mainRef: RefObject<HTMLElement | null>) {
  useTurns(panel, () => window.scrollY, (left = 0) => {
    const main = mainRef.current;
    // Nothing stays above the panels on a large screen, nor zoomed in to 300 or 400% (`tiny` in globals.css).
    if (!main || !panel || getComputedStyle(main.firstElementChild!).position !== 'sticky') return;
    const box = main.getBoundingClientRect(), start = box.top + window.scrollY;
    // Nothing is under the tabs yet, and nothing was.
    if (window.scrollY <= start && left <= start) return;
    // Its panel may have become shorter since.
    window.scrollTo(0, Math.max(start, Math.min(left, start + box.height - window.innerHeight)));
  });
}

/** Views that take turns in one <main>, as pages do: a new one opens at its top, and one left before where it was left. */
export function useViewPlaces(view: string, mainRef: RefObject<HTMLElement | null>) {
  useTurns(view, () => ({ page: window.scrollY, main: mainRef.current?.scrollTop ?? 0 }), (left) => {
    // On a phone the page scrolls, on a large screen <main>.
    window.scrollTo(0, left?.page ?? 0);
    mainRef.current?.scrollTo(0, left?.main ?? 0);
  });
}
