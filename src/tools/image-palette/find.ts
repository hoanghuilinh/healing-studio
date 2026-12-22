import { extractPalette, type Look, type Pick } from './extract';
import type { FindReply, FindRequest } from './extract.worker';

let worker: Worker | null | undefined;
let sent: ImageData | null = null;
let nextId = 0;
const waiting = new Map<number, { done: (picks: Pick[]) => void; here: () => Pick[] }>();

/** Without the worker the colours are found on the page itself: the same ones, only less smoothly. */
function giveUp() {
  worker?.terminate();
  worker = null;
  for (const { done, here } of waiting.values()) done(here());
  waiting.clear();
}

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./extract.worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = giveUp;
    worker.onmessage = (e: MessageEvent<FindReply>) => {
      waiting.get(e.data.id)?.done(e.data.picks);
      waiting.delete(e.data.id);
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** The colours of a picture, found in a worker when the browser can start one. */
export function findColours(pixels: ImageData, count: number, look: Look): Promise<Pick[]> {
  const w = getWorker(), here = () => extractPalette(pixels, count, look);
  if (!w) return Promise.resolve(here());
  return new Promise((done) => {
    const id = ++nextId;
    waiting.set(id, { done, here });
    const request: FindRequest = { id, count, look, ...(sent !== pixels && { pixels }) };
    sent = pixels;
    w.postMessage(request);
  });
}
