import { useEffect, useRef, useState } from 'react';
import { drawPreview } from '@/lib/pattern-backgrounds';

/**
 * The background of a picture, drawn again when `key` changes. Undefined while it is on its way: what is on the screen
 * stays there until then. Null when its drawing code could not be fetched: the rest is drawn without it.
 */
export function useStill(key: string, draw: () => Promise<HTMLCanvasElement>, on = true): HTMLCanvasElement | null | undefined {
  const [drawn, setDrawn] = useState<{ key: string; picture: HTMLCanvasElement | null } | null>(null);
  const drawRef = useRef(draw);
  useEffect(() => { drawRef.current = draw; });
  useEffect(() => {
    if (on) return drawPreview(() => drawRef.current(), (picture) => setDrawn({ key, picture }));
  }, [key, on]);
  return drawn?.key === key ? drawn.picture : undefined;
}
