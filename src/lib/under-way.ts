// Work that takes a while, and what the person can do meanwhile: look at another tab, or put the phone down.

/** The title of the page itself, while the tab says something else. */
let own = '';

/**
 * While another tab is in front, the title of this one says how far its work is ("40%"), and when that is done.
 * Gives back what tells it the next words; the last ones stay until the person is back.
 */
export function tabSays(at: string) {
  let over = false;
  const show = () => {
    if (document.hidden) { own ||= document.title; document.title = at ? `${at} · ${own}` : own; return; }
    if (own) { document.title = own; own = ''; }
    if (over) document.removeEventListener('visibilitychange', show);
  };
  document.addEventListener('visibilitychange', show);
  return (next: string, last = false) => { at = next; over = last; show(); };
}

/**
 * Makes a file that takes a while. Until it is there the browser asks before the tab is closed, and the screen stays on: a phone
 * that goes dark stops the work. `pauses`: it goes on only while its tab is in front.
 */
export async function underWay<T>(report: (fraction: number) => void, pauses: boolean, work: (onProgress: (fraction: number) => void) => Promise<T>): Promise<T> {
  const words = (fraction: number) => `${pauses ? 'Paused at ' : ''}${Math.round(fraction * 100)}%`, says = tabSays(words(0));
  const ask = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
  let over = false, lock: WakeLockSentinel | undefined;
  // Browsers let go of the screen whenever the tab is not in front, and refuse it when the battery is low.
  const stayOn = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { if (over) void l.release(); else lock = l; }, () => undefined); };
  document.addEventListener('visibilitychange', stayOn);
  addEventListener('beforeunload', ask);
  stayOn();
  try {
    const made = await work((fraction) => { report(fraction); says(words(fraction)); });
    says('Done', true);
    return made;
  } catch (e) {
    says('Stopped', true);
    throw e;
  } finally {
    over = true;
    document.removeEventListener('visibilitychange', stayOn);
    removeEventListener('beforeunload', ask);
    void lock?.release();
  }
}
