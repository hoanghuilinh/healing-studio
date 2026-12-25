import { STYLES, defaultParams, styleById, type StyleId } from '@/data/styles';
import type { Design } from '@/state/design';
import { lastRead } from '@/lib/reads';
import { renderThumb } from './renderer';
import { isProStyle, loadProPaint, whenProPaint } from './pro/load';
import type { ThumbReply, ThumbRequest, Wanted } from './thumbs.worker';

/** Addresses of pictures, by the key they were asked for with. */
export type Pictures = Record<string, string>;
interface Job { left: number; take: (drawn: [string, Blob][]) => void; here: () => void }

let worker: Worker | null | undefined;
let nextId = 0;
const waiting = new Map<number, Job>();
let timer: ReturnType<typeof setTimeout> | undefined;

/** A worker that fails or stays silent this long is given up for the page. */
const WORKER_TIMEOUT_MS = 8000;
/** On the page itself, the page gets a turn after this long. */
const TURN_MS = 30;

function giveUpOnWorker() {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  const jobs = [...waiting.values()];
  waiting.clear();
  jobs.forEach((j) => j.here());
}
/** Any word from the worker is a sign of life for everything it still has to do. */
function watch() {
  clearTimeout(timer);
  if (waiting.size) timer = setTimeout(giveUpOnWorker, WORKER_TIMEOUT_MS);
}

// One worker for the page; null when the browser cannot draw WebGL off-screen.
function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const probe = typeof OffscreenCanvas !== 'undefined' && new OffscreenCanvas(1, 1).getContext('webgl');
    worker = probe ? new Worker(new URL('./thumbs.worker.ts', import.meta.url), { type: 'module' }) : null;
  } catch {
    worker = null;
  }
  worker?.addEventListener('message', ({ data }: MessageEvent<ThumbReply>) => {
    const job = waiting.get(data.id);
    if (!job) return;
    if ('error' in data) { giveUpOnWorker(); return; }
    job.left -= data.pictures.length;
    if (job.left <= 0) waiting.delete(data.id);
    watch();
    job.take(data.pictures);
  });
  worker?.addEventListener('error', giveUpOnWorker);
  return worker;
}

/** On the page itself, a few at a time so that it keeps answering. */
async function drawHere(items: Wanted[], width: number, height: number, onPart: (part: Pictures) => void, signal: AbortSignal, instead?: (key: string) => string) {
  let part: Pictures = {}, since = performance.now();
  const late: Wanted[] = [];
  for (const [key, design] of items) {
    // Rang, Melt and Kasane need the original drawing code: where it did not arrive, only they wait for it.
    const ready = !isProStyle(design.style) || await loadProPaint().catch(() => null);
    if (signal.aborted) return;
    if (!ready) { late.push([key, design]); continue; }
    // No WebGL, or a browser that hides what a page has drawn.
    try { part[key] = renderThumb(design, width, height); } catch { if (instead) onPart(Object.fromEntries(items.map(([k]) => [k, part[k] ?? instead(k)]))); return; }
    if (performance.now() - since < TURN_MS) continue;
    onPart(part);
    part = {};
    await new Promise((next) => setTimeout(next));
    if (signal.aborted) return;
    since = performance.now();
  }
  onPart(part);
  if (late.length) signal.addEventListener('abort', whenProPaint(() => { void drawHere(late, width, height, onPart, signal, instead); }));
}

/**
 * Small pictures of designs: in a worker when possible, else here. `onPart` gets them a few at a time, in
 * the order asked, as soon as they are drawn. What was asked for last comes first; aborting stops the rest.
 * `instead`: a picture to show for each where none can be drawn.
 */
export function drawPictures(items: Wanted[], width: number, height: number, onPart: (part: Pictures) => void, signal: AbortSignal, instead?: (key: string) => string) {
  if (signal.aborted || !items.length) return;
  if (instead && lastRead() === 'noise') { onPart(Object.fromEntries(items.map(([k]) => [k, instead(k)]))); return; }
  const w = getWorker();
  if (!w) { void drawHere(items, width, height, onPart, signal, instead); return; }
  const id = ++nextId;
  const missing = new Map(items);
  waiting.set(id, {
    left: items.length,
    take: (drawn) => {
      const part: Pictures = {};
      for (const [key, blob] of drawn) { part[key] = URL.createObjectURL(blob); missing.delete(key); }
      onPart(part);
    },
    here: () => { void drawHere([...missing], width, height, onPart, signal, instead); },
  });
  signal.addEventListener('abort', () => {
    if (!waiting.delete(id)) return;
    worker?.postMessage({ stop: id } satisfies ThumbRequest);
    watch();
  });
  w.postMessage({ id, items, width, height } satisfies ThumbRequest);
  watch();
}

/** The picture of a style that the site has ready, in the colors of its page. */
export const pictureOf = (id: StyleId) => `/gradients/${styleById(id).name.toLowerCase()}-gradient.half.webp`;

const shown = new Map<string, string>();
/** Every style in the colours of a design, for the cards of the Style panel. */
export function drawThumbs(design: Design, width: number, height: number, onPart: (part: Partial<Record<StyleId, string>>) => void, signal: AbortSignal) {
  const items = STYLES.map((s): Wanted => [s.id, { ...design, style: s.id, params: { [s.id]: defaultParams(s.id) }, grain: 0.08 }]);
  drawPictures(items, width, height, (part) => {
    onPart(part);
    // The picture a card had goes once the card shows the new one.
    const old = Object.keys(part).map((key) => shown.get(key));
    Object.entries(part).forEach(([key, url]) => shown.set(key, url));
    setTimeout(() => old.forEach((url) => { if (url?.startsWith('blob:')) URL.revokeObjectURL(url); }), 1000);
  }, signal, (id) => pictureOf(id as StyleId));
}
