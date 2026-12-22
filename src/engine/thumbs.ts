import { STYLES, defaultParams, type StyleId } from '@/data/styles';
import type { Design } from '@/state/design';
import { renderThumb } from './renderer';
import { isProStyle, loadProPaint } from './pro/load';
import type { ThumbReply, ThumbRequest } from './thumbs.worker';

type Thumbs = Partial<Record<StyleId, string>>;

let worker: Worker | null | undefined;
let nextId = 0;
let urls: string[] = [];

/** A worker that fails or stays silent this long is given up for the page. */
const WORKER_TIMEOUT_MS = 8000;
/** On the page itself, the page gets a turn after this long. */
const TURN_MS = 30;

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

/** On the page itself, a few at a time so that it keeps answering, and only until a newer set is asked for. */
async function drawHere(design: Design, width: number, height: number, onPart?: (part: Thumbs) => void): Promise<Thumbs> {
  const id = ++nextId, out: Thumbs = {};
  let part: Thumbs = {}, since = performance.now();
  for (const s of STYLES) {
    // Rang, Melt and Kasane need the original drawing code; without it only they stay empty.
    if (isProStyle(s.id) && !(await loadProPaint().catch(() => null))) continue;
    part[s.id] = renderThumb({ ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }, width, height);
    if (performance.now() - since < TURN_MS) continue;
    onPart?.(part);
    Object.assign(out, part);
    part = {};
    await new Promise((next) => setTimeout(next));
    if (id !== nextId) return out;
    since = performance.now();
  }
  return Object.assign(out, part);
}

/**
 * All 34 style thumbnails in the design's colours: in a worker when possible, else here.
 * `onPart` gets each batch as soon as it is drawn, in panel order; the promise resolves with the
 * full set.
 */
export function drawThumbs(design: Design, width: number, height: number, onPart?: (part: Thumbs) => void): Promise<Thumbs> {
  const w = getWorker();
  if (!w) return drawHere(design, width, height, onPart);
  const id = ++nextId;
  return new Promise((resolve) => {
    const out: Thumbs = {};
    const fresh: string[] = [];
    const fallBack = () => {
      cleanup();
      giveUpOnWorker();
      fresh.forEach((u) => URL.revokeObjectURL(u));
      resolve(drawHere(design, width, height, onPart));
    };
    let timer = setTimeout(fallBack, WORKER_TIMEOUT_MS);
    const onMessage = (e: MessageEvent<ThumbReply>) => {
      if (e.data.id !== id) return;
      if ('error' in e.data) { fallBack(); return; }
      // Progress: give the worker a fresh allowance for the next batch.
      clearTimeout(timer);
      timer = setTimeout(fallBack, WORKER_TIMEOUT_MS);
      const part: Thumbs = {};
      for (const [style, blob] of e.data.thumbs) {
        const u = URL.createObjectURL(blob);
        fresh.push(u);
        part[style as StyleId] = u;
      }
      Object.assign(out, part);
      onPart?.(part);
      if (!e.data.done) return;
      cleanup();
      // Free the previous set now that every card shows the new one.
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls = fresh;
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
