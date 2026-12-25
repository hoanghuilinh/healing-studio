// Reads the codes in a picture. Its pixels go to a worker of this page, and nowhere else.
import { drawPicture } from '@/lib/draw-picture';
import { mustRead } from '@/lib/reads';
import type { ScanReply, ScanRequest, Scanned, Want } from './scan.worker';

export type { Scanned, Want };

let worker: Worker | null = null, id = 0;
let waiting: { done: (found: Scanned[]) => void; fail: (e: Error) => void; quick?: boolean } | null = null;

/** It could not be loaded, or it broke down. The next picture gets a new one. */
function broken(what: string) {
  worker?.terminate();
  worker = null;
  waiting?.fail(Object.assign(new Error('The picture could not be read. Try another one.'), { name: what }));
  waiting = null;
}
function ready(): Worker {
  if (worker) return worker;
  const made = new Worker(new URL('./scan.worker.ts', import.meta.url), { type: 'module' });
  let spoke = false;
  made.onerror = () => broken(spoke ? 'Error' : 'ChunkLoadError');
  made.onmessage = ({ data }: MessageEvent<ScanReply>) => {
    spoke = true;
    if (data.id !== id) return;
    if (!data.found) { broken('Error'); return; }
    waiting?.done(data.found);
    waiting = null;
  };
  return (worker = made);
}

/** What is being read is no longer wanted: it never gets an answer. */
export function forget() {
  if (!waiting) return;
  worker?.terminate();
  worker = null;
  waiting = null;
}
/** The codes in these pixels. A picture takes the place of the one before it. Those of the camera are `quick`, and there is always another one: they never take the place of a picture that somebody chose. */
export function scan({ data, width, height }: ImageData, how: Pick<ScanRequest, 'most' | 'quick' | 'want'> = {}): Promise<Scanned[]> {
  if (how.quick && waiting && !waiting.quick) return Promise.resolve([]);
  forget();
  return new Promise((done, fail) => {
    waiting = { done, fail, quick: how.quick };
    const pixels = data as Uint8ClampedArray<ArrayBuffer>;
    ready().postMessage({ id: ++id, data: pixels, width, height, ...how } satisfies ScanRequest, [pixels.buffer]);
  });
}

/** What a phone's photo is made smaller to: enough for a code that fills a tenth of it. */
const MOST = 4e6;
export function pixelsOf(image: CanvasImageSource, width: number, height: number, most = MOST): ImageData {
  mustRead();
  const k = Math.min(1, Math.sqrt(most / (width * height))), w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k)), c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  drawPicture(g, image, 0, 0, w, h);
  return g.getImageData(0, 0, w, h);
}
