// Draws the style thumbnails off the main thread, so dragging a colour stays smooth. Thumbnails go
// back in small batches, in panel order, so the first cards show as soon as they are drawn.
import { STYLES, defaultParams } from '../data/styles';
import type { Design } from '../state/design';
import { Renderer } from './renderer';
import { isProStyle, loadProPaint } from './pro/load';

export interface ThumbRequest { id: number; design: Design; width: number; height: number }
export type ThumbReply = { id: number; thumbs: [string, Blob][]; done: boolean } | { id: number; error: string };

/** Thumbnails per message: small enough that the first cards appear early. */
const BATCH = 4;

let renderer: Renderer | null = null;

self.onmessage = async (e: MessageEvent<ThumbRequest>) => {
  const { id, design, width, height } = e.data;
  const post = (reply: ThumbReply) => (self as unknown as Worker).postMessage(reply);
  try {
    if (!renderer || renderer.lost) renderer = new Renderer(new OffscreenCanvas(width, height), { preserve: true });
    const canvas = renderer.canvas as OffscreenCanvas;
    let batch: [string, Blob][] = [];
    for (const s of STYLES) {
      // Rang, Melt and Kasane need the original drawing code; fetch it only when their turn comes.
      if (isProStyle(s.id)) await loadProPaint();
      renderer.render({ ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }, width, height, 0);
      renderer.check();
      batch.push([s.id, await canvas.convertToBlob({ type: 'image/png' })]);
      if (batch.length === BATCH) { post({ id, thumbs: batch, done: false }); batch = []; }
    }
    post({ id, thumbs: batch, done: true });
  } catch (err) {
    // Some browsers offer WebGL on OffscreenCanvas but not inside a worker: say so,
    // and the page draws the thumbnails itself.
    post({ id, error: (err as Error)?.message ?? String(err) });
  }
};
