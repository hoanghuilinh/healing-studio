// Some code comes only when it is first needed: videos, GIFs, three of the gradient styles. It can
// fail to arrive: the network is away, or the site was updated while the page stayed open and the
// files the page knows are gone.

/** Whether something failed because its code did not arrive (the name the bundler gives that error). */
export const notLoaded = (e: unknown) => (e as Error | null)?.name === 'ChunkLoadError';

/** A failure that is no fault of ours, with words for the person: what their browser holds back, and what they can do. */
export const worded = (words: string) => Object.assign(new Error(words), { name: 'Worded' });

/** Whether nothing is broken here: it is the network or the browser. */
export const notOurs = (e: unknown) => notLoaded(e) || (e as Error | null)?.name === 'Worded';

/** Why something failed, for the person: its code did not arrive, it has words of its own, or else `otherwise`. */
export function whyFailed(e: unknown, otherwise: string, offline = 'You are offline. Connect and try again.'): string {
  if (!notLoaded(e)) return notOurs(e) ? (e as Error).message : otherwise;
  return navigator.onLine ? 'A part of this tool did not load. Try again, or reload the page.' : offline;
}

/** Waits this long, or until the network is back. */
export const pause = (ms: number) => new Promise<void>((done) => {
  const go = () => { clearTimeout(timer); removeEventListener('online', go); done(); };
  const timer = setTimeout(go, ms);
  addEventListener('online', go);
});

/** Does something over and over until it works, less and less often, for as long as it is `wanted`. */
export async function keepTrying<T>(work: () => Promise<T>, wanted: () => boolean): Promise<T | undefined> {
  for (let wait = 2000; wanted(); wait = Math.min(wait * 2, 60_000)) {
    try { return await work(); } catch { await pause(wait); }
  }
}
