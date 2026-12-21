import { STYLES, defaultParams, type StyleId } from '@/data/styles';
import type { Design } from '@/state/design';
import { renderThumb } from './renderer';
import type { ThumbReply, ThumbRequest } from './thumbs.worker';

type Thumbs = Partial<Record<StyleId, string>>;

let worker: Worker | null | undefined;
let nextId = 0;
let urls: string[] = [];

// One worker for the page; null when the browser cannot draw WebGL off-screen.
function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const probe = typeof OffscreenCanvas !== 'undefined' && new OffscreenCanvas(1, 1).getContext('webgl');
    worker = probe ? new Worker(new URL('./thumbs.worker.ts', import.meta.url), { type: 'module' }) : null;
  } catch {
    worker = null;
  }
  return worker;
}

/** All 34 style thumbnails in the design's colours: in a worker when possible, else here. */
export function drawThumbs(design: Design, width: number, height: number): Promise<Thumbs> {
  const w = getWorker();
  if (!w) {
    const out: Thumbs = {};
    STYLES.forEach((s) => { out[s.id] = renderThumb({ ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }, width, height); });
    return Promise.resolve(out);
  }
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const onMessage = (e: MessageEvent<ThumbReply>) => {
      if (e.data.id !== id) return;
      w.removeEventListener('message', onMessage);
      // Free the previous set: only the latest thumbnails are on screen.
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls = [];
      const out: Thumbs = {};
      for (const [style, blob] of e.data.thumbs) {
        const u = URL.createObjectURL(blob);
        urls.push(u);
        out[style as StyleId] = u;
      }
      resolve(out);
    };
    w.addEventListener('message', onMessage);
    w.addEventListener('error', reject, { once: true });
    w.postMessage({ id, design, width, height } satisfies ThumbRequest);
  });
}
