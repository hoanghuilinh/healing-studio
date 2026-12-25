// Does the work off the main thread, so that the page goes on answering while a large picture is on.
import type { Picture } from './cut';
import { Desk, type Ask, type Found } from './desk';
import type { Shape } from './shape';

/** `picture` comes when it is another one than last time; `shape` when a file is asked for, not something to show. */
export interface Request { id: number; picture?: Picture; ask: Ask; shape?: Shape }
/** Without either, it could not be done here. */
export interface Reply { id: number; shown?: { pixels: ImageBitmap; found: Found }; file?: Uint8Array<ArrayBuffer> }

const desk = new Desk();

self.onmessage = async ({ data: { id, picture, ask, shape } }: MessageEvent<Request>) => {
  const post = (self as unknown as Worker).postMessage.bind(self);
  try {
    if (picture) desk.take(picture);
    if (shape) { const file = await desk.file(ask, shape); post({ id, file } satisfies Reply, [file.buffer]); return; }
    const { picture: { data, width, height }, found } = desk.show(ask), pixels = await createImageBitmap(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height));
    post({ id, shown: { pixels, found } } satisfies Reply, [pixels]);
  } catch {
    post({ id } satisfies Reply);
  }
};
