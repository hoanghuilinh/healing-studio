import { useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { styleById, type StyleId } from '@/data/styles';
import { isProStyle, loadProPaint, proPaint, whenProPaint } from '@/engine/pro/load';
import { whyFailed } from '@/lib/not-loaded';

const never = () => () => {};

/**
 * Whether a picture of this style comes out right. Rang, Melt and Kasane are a plain ramp until
 * their drawing code has arrived: a picture that is drawn only once has to be drawn again then.
 */
export const useStyleReady = (style: StyleId) =>
  useSyncExternalStore(isProStyle(style) ? whenProPaint : never, () => !isProStyle(style) || !!proPaint(), () => false);

/** The same for the picture people work on: says so when the code cannot be fetched. */
export function useWorkingStyle(style: StyleId) {
  const ready = useStyleReady(style);
  useEffect(() => {
    if (ready) return;
    let live = true;
    const { name } = styleById(style);
    loadProPaint().catch((e) => {
      if (live) toast(whyFailed(e, `${name} could not be loaded`, `You are offline. ${name} shows once you are connected.`), { id: 'style' });
    });
    return () => { live = false; };
  }, [ready, style]);
  return ready;
}
