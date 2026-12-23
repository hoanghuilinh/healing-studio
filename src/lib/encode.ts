// Picture files made in a worker, for canvasBlob in save.ts, which brings this with the first file.
import type { ImageType } from '@/engine/renderer';

export interface EncodeRequest { id: number; picture: ImageBitmap; type: ImageType; quality: number }
/** Without a file when it could not be made. */
export interface EncodeReply { id: number; file?: Blob }

let worker: Worker | null | undefined;
let nextId = 0;
const waiting = new Map<number, (file?: Blob) => void>();

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL('./encode.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }: MessageEvent<EncodeReply>) => { waiting.get(data.id)?.(data.file); waiting.delete(data.id); };
  // It did not load. From here on files are made on the page.
  w.onerror = () => { worker = null; waiting.forEach((done) => done()); waiting.clear(); };
  return (worker = w);
}

/** What is on a canvas, as a picture file; nothing when there is no worker to make it. */
export async function encoded(canvas: HTMLCanvasElement, type: ImageType, quality: number): Promise<Blob | undefined> {
  if (worker === null) return;
  const picture = await createImageBitmap(canvas), w = getWorker(), id = ++nextId;
  return new Promise((done) => { waiting.set(id, done); w.postMessage({ id, picture, type, quality } satisfies EncodeRequest, [picture]); });
}
