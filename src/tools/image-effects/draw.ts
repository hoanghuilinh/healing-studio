// Pictures with effects, drawn in a worker when the browser can, else on the page: the same ones, only less smoothly.
import type { ImageType } from '@/engine/renderer';
import { drawPicture } from '@/lib/draw-picture';
import { applyEffects, effectsFile, type Effects } from './effects';
import type { DrawReply, DrawRequest } from './effects.worker';

/** Pixels to show, or a file when one was asked for. */
interface Drawn { pixels?: CanvasImageSource; file?: Blob }

let worker: Worker | null | undefined;
let sent: HTMLCanvasElement | null = null;
let nextId = 0;
const waiting = new Map<number, { done: (drawn: Drawn | Promise<Drawn>) => void; here: () => Promise<Drawn> }>();

function giveUp() {
  worker?.terminate();
  worker = null;
  const left = [...waiting.values()];
  waiting.clear();
  for (const { done, here } of left) done(here());
}

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./effects.worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = giveUp;
    worker.onmessage = ({ data }: MessageEvent<DrawReply>) => {
      if (!data.pixels && !data.file) { giveUp(); return; }
      waiting.get(data.id)?.done(data);
      waiting.delete(data.id);
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** `src` with the effects: a file of `type`, or pixels to show. */
async function draw(src: HTMLCanvasElement, effects: Effects, type?: ImageType): Promise<Drawn> {
  const here = async (): Promise<Drawn> => (type ? { file: await effectsFile(src, effects, type) } : { pixels: applyEffects(src, effects) });
  if (!getWorker()) return here();
  // The picture goes along once: while a slider moves, only the settings do.
  const picture = sent === src ? undefined : await createImageBitmap(src).catch(() => null);
  const w = worker;
  if (picture === null || !w) return here();
  return new Promise((done) => {
    const id = ++nextId;
    waiting.set(id, { done, here });
    if (picture) sent = src;
    w.postMessage({ id, picture, effects, type } satisfies DrawRequest, picture ? [picture] : []);
  });
}

/**
 * The picture at a size, ready for its effects. A phone's photo is turned the right way up here. It is kept in ordinary memory, where the worker
 * reads it: WebKit on Linux gives back one on the graphics card from the wrong thread, and the page dies of it.
 */
export function pictureAt(image: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawPicture(c.getContext('2d', { willReadFrequently: true })!, image, 0, 0, w, h);
  return c;
}

/** `src` with the effects, as a file. */
export const fileOf = async (src: HTMLCanvasElement, e: Effects, type: ImageType) => (await draw(src, e, type)).file!;

let busy = false;
let next: [HTMLCanvasElement, HTMLCanvasElement, Effects] | null = null;

/** Shows `src` with the effects on a canvas of the page. Of what is asked for while one picture is being drawn, only the last is drawn next. */
export async function preview(canvas: HTMLCanvasElement, src: HTMLCanvasElement, e: Effects) {
  if (busy) { next = [canvas, src, e]; return; }
  busy = true;
  const { pixels } = await draw(src, e).catch((): Drawn => ({}));
  busy = false;
  // When another picture has come meanwhile, this one is not wanted any more.
  if (pixels && (!next || next[1] === src)) {
    canvas.width = src.width; // clears it too
    canvas.height = src.height;
    canvas.getContext('2d')!.drawImage(pixels, 0, 0);
  }
  if (pixels && 'close' in pixels) pixels.close();
  const wish = next;
  next = null;
  if (wish) void preview(...wish);
}
