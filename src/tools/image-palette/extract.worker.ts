// Finds the colours of a picture off the main thread, so a slow phone does not freeze meanwhile.
import { extractPalette, type Look, type Pick } from './extract';

/** `pixels` comes with a new picture only; another look or number of colours uses the last one. */
export interface FindRequest { id: number; pixels?: ImageData; count: number; look: Look }
export interface FindReply { id: number; picks: Pick[] }

let last: ImageData | null = null;

self.onmessage = (e: MessageEvent<FindRequest>) => {
  const { id, pixels, count, look } = e.data;
  if (pixels) last = pixels;
  const reply: FindReply = { id, picks: last ? extractPalette(last, count, look) : [] };
  (self as unknown as Worker).postMessage(reply);
};
