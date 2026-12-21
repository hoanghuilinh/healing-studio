// Draws the style thumbnails off the main thread, so dragging a colour stays smooth.
import { STYLES, defaultParams } from '../data/styles';
import type { Design } from '../state/design';
import { Renderer } from './renderer';

export interface ThumbRequest { id: number; design: Design; width: number; height: number }
export type ThumbReply = { id: number; thumbs: [string, Blob][] } | { id: number; error: string };

let renderer: Renderer | null = null;

self.onmessage = async (e: MessageEvent<ThumbRequest>) => {
  const { id, design, width, height } = e.data;
  const post = (reply: ThumbReply) => (self as unknown as Worker).postMessage(reply);
  try {
    if (!renderer) renderer = new Renderer(new OffscreenCanvas(width, height), { preserve: true });
    const canvas = renderer.canvas as OffscreenCanvas;
    const thumbs: [string, Blob][] = [];
    for (const s of STYLES) {
      renderer.render({ ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }, width, height, 0);
      thumbs.push([s.id, await canvas.convertToBlob({ type: 'image/png' })]);
    }
    post({ id, thumbs });
  } catch (err) {
    // Some browsers offer WebGL on OffscreenCanvas but not inside a worker: say so,
    // and the page draws the thumbnails itself.
    post({ id, error: (err as Error)?.message ?? String(err) });
  }
};
