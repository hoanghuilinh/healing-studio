import { STYLES, defaultParams, type StyleId } from '@/data/styles';
import type { Design } from '@/state/design';
import { renderThumb } from './renderer';
import type { ThumbReply, ThumbRequest } from './thumbs.worker';

type Thumbs = Partial<Record<StyleId, string>>;

let worker: Worker | null | undefined;
let nextId = 0;
let urls: string[] = [];

/** A worker that fails or stays silent this long is given up for the page. */
const WORKER_TIMEOUT_MS = 8000;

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

function giveUpOnWorker() {
  worker?.terminate();
  worker = null;
}

function drawHere(design: Design, width: number, height: number): Thumbs {
  const out: Thumbs = {};
  STYLES.forEach((s) => { out[s.id] = renderThumb({ ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }, width, height); });
  return out;
}

/** All 34 style thumbnails in the design's colours: in a worker when possible, else here. */
export function drawThumbs(design: Design, width: number, height: number): Promise<Thumbs> {
  const w = getWorker();
  if (!w) return Promise.resolve(drawHere(design, width, height));
  const id = ++nextId;
  return new Promise((resolve) => {
    const fallBack = () => {
      cleanup();
      giveUpOnWorker();
      resolve(drawHere(design, width, height));
    };
    const timer = setTimeout(fallBack, WORKER_TIMEOUT_MS);
    const onMessage = (e: MessageEvent<ThumbReply>) => {
      if (e.data.id !== id) return;
      if ('error' in e.data) { fallBack(); return; }
      cleanup();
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
    function cleanup() {
      clearTimeout(timer);
      w!.removeEventListener('message', onMessage);
      w!.removeEventListener('error', fallBack);
    }
    w.addEventListener('message', onMessage);
    w.addEventListener('error', fallBack);
    w.postMessage({ id, design, width, height } satisfies ThumbRequest);
  });
}
