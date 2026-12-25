import { useCallback, useRef } from 'react';

/**
 * For a place that holds one picture. Opening one takes a while: of two dropped one after the other the second counts,
 * also when the first is the larger one and is ready later. `await newest(opening)` is null where a newer one is there already.
 */
export function useNewest() {
  const lastRef = useRef(0), shownRef = useRef(0);
  return useCallback(async <T extends object>(opening: Promise<T>): Promise<T | null> => {
    const mine = ++lastRef.current, late = () => mine < shownRef.current;
    try {
      const opened = await opening;
      if (!late()) { shownRef.current = mine; return opened; }
      if ('url' in opened) URL.revokeObjectURL(opened.url as string);
    } catch (e) {
      // One that cannot be opened does not keep out the one before it, and is not told of once a newer one is there.
      if (!late()) throw e;
    }
    return null;
  }, []);
}

/** For a place that holds several: they go in as they came, also when one takes longer to open than the next. */
export function useInTurn() {
  const lineRef = useRef<Promise<unknown>>(Promise.resolve());
  return useCallback(<T>(opening: Promise<T>): Promise<T> => {
    // It may fail before its turn comes: then that is told in its turn.
    opening.catch(() => undefined);
    const mine = lineRef.current.then(() => opening);
    lineRef.current = mine.catch(() => undefined);
    return mine;
  }, []);
}
