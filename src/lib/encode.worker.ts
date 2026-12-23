// Makes picture files away from the page: see canvasBlob in save.ts.
import type { EncodeReply, EncodeRequest } from './encode';

const reply = (r: EncodeReply) => (self as unknown as Worker).postMessage(r);

self.onmessage = async ({ data: { id, picture, type, quality } }: MessageEvent<EncodeRequest>) => {
  try {
    const c = new OffscreenCanvas(picture.width, picture.height);
    c.getContext('bitmaprenderer')!.transferFromImageBitmap(picture);
    reply({ id, file: await c.convertToBlob({ type, quality }) });
  } catch {
    reply({ id });
  }
};
