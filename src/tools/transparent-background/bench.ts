// The page's side of the work: two workers, one for a small copy that answers at once while something is being changed, one for the whole
// picture. Where there are no workers, the page does it itself.
import { pause } from '@/lib/not-loaded';
import type { Picture } from './cut';
import type { Ask, Desk, Found } from './desk';
import type { Reply, Request } from './desk.worker';
import type { Shape, Size } from './shape';

/** A picture to work on: its size, and its pixels with its longest side at most so long. */
export interface Source extends Size { read: (most: number) => Picture }
export interface Shown { pixels: ImageBitmap; found: Found }

/** The longest side of the small copy. Pictures up to there have none. */
const SMALL = 1100;
const LARGE = 4096;

function bench(most: number) {
  let worker: Worker | null | undefined, sent: Source | null = null, desk: Desk | null = null, next = 0, last: Promise<unknown> = Promise.resolve();
  const waiting = new Map<number, (reply: Reply | null) => void>();
  const giveUp = () => { worker?.terminate(); worker = null; sent = null; const all = [...waiting.values()]; waiting.clear(); for (const done of all) done(null); };
  const start = () => {
    if (worker !== undefined) return worker;
    try {
      worker = new Worker(new URL('./desk.worker.ts', import.meta.url), { type: 'module' });
      worker.onerror = giveUp;
      worker.onmessage = ({ data }: MessageEvent<Reply>) => { if (!data.shown && !data.file) { giveUp(); return; } waiting.get(data.id)?.(data); waiting.delete(data.id); };
    } catch { worker = null; }
    return worker;
  };
  const call = async (source: Source, ask: Ask, shape?: Shape): Promise<Omit<Reply, 'id'>> => {
    if (start()) {
      const id = ++next, picture = sent === source ? undefined : source.read(most);
      const reply = await new Promise<Reply | null>((done) => { waiting.set(id, done); sent = source; worker!.postMessage({ id, picture, ask, shape } satisfies Request, picture ? [picture.data.buffer as ArrayBuffer] : []); });
      if (reply) return reply;
    }
    const { Desk } = await import('./desk');
    desk ??= new Desk();
    if (sent !== source) { desk.take(source.read(most)); sent = source; }
    if (shape) return { file: await desk.file(ask, shape) };
    const { picture: { data, width, height }, found } = desk.show(ask);
    return { shown: { pixels: await createImageBitmap(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height)), found } };
  };
  /** One after the other. What nobody waits for any more when its turn comes is left out. */
  return (live: () => boolean, ...what: Parameters<typeof call>) => { const mine = last.then(() => (live() ? call(...what) : null)); last = mine.catch(() => undefined); return mine; };
}

const quick = bench(SMALL), full = bench(LARGE), always = () => true;

/** Shows what comes of a picture: of a large one from its small copy first. Gives back how to stop it. */
export function show(source: Source, ask: Ask, put: (shown: Shown, whole: boolean) => void, fail: (why: unknown) => void): () => void {
  let on = true;
  const live = () => on;
  (async () => {
    let { kind } = ask;
    if (Math.max(source.width, source.height) > SMALL) {
      const first = await quick(live, source, ask);
      if (!on || !first?.shown) return;
      put(first.shown, false);
      kind = first.shown.found.kind; // both must take it for the same
      await pause(300);
    }
    const all = await full(live, source, { ...ask, kind });
    if (on && all?.shown) put(all.shown, true);
  })().catch((e) => { if (on) fail(e); });
  return () => { on = false; };
}

/** The PNG. */
export async function fileOf(source: Source, ask: Ask, shape: Shape): Promise<Blob> {
  const made = await full(always, source, ask, shape);
  return new Blob([made!.file!], { type: 'image/png' });
}
