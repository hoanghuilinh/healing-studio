// Draws the effects off the main thread, so that a slider goes on answering on a slow phone.
import type { ImageType } from '@/engine/renderer';
import { applyEffects, effectsFile, type Effects } from './effects';

/** `picture` comes when it is another one than last time; `type` when a file is asked for, not pixels to show. */
export interface DrawRequest { id: number; picture?: ImageBitmap; effects: Effects; type?: ImageType }
/** Without either, this browser cannot do it here. */
export interface DrawReply { id: number; pixels?: ImageBitmap; file?: Blob }

let last: ImageBitmap | null = null;

self.onmessage = async (e: MessageEvent<DrawRequest>) => {
  const { id, picture, effects, type } = e.data, post = (self as unknown as Worker).postMessage.bind(self);
  if (picture) { last?.close(); last = picture; }
  try {
    if (type) { post({ id, file: await effectsFile(last!, effects, type) } satisfies DrawReply); return; }
    const pixels = (applyEffects(last!, effects) as OffscreenCanvas).transferToImageBitmap();
    post({ id, pixels } satisfies DrawReply, [pixels]);
  } catch {
    post({ id } satisfies DrawReply);
  }
};
