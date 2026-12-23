// Pictures made smaller, without leaving most of them out. `drawImage` reads four pixels for each one it draws, in
// Firefox always and in other browsers from a canvas: at a tenth of the size a logo has holes, and lines come and go.

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** What pictures are here: none is a video or a part of a drawing. */
type Sized = Exclude<CanvasImageSource, SVGImageElement | HTMLVideoElement | VideoFrame>;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

export function newCanvas(w: number, h: number) {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const isImage = (src: unknown): src is HTMLImageElement => typeof HTMLImageElement !== 'undefined' && src instanceof HTMLImageElement;
const isCanvas = (src: Sized): src is Canvas => 'getContext' in src;

/** Drawings (SVG): a browser draws them anew at any size, sharper than a smaller copy of them. */
const drawings = new WeakSet<HTMLImageElement>();
export const isDrawing = (image: HTMLImageElement) => { drawings.add(image); };

/** Canvases nobody draws on any more: like a picture from a file, what is made from them can be kept. */
const finished = new WeakSet<Sized>();
export const isFinished = (canvas: HTMLCanvasElement) => { finished.add(canvas); return canvas; };

/** A half, a quarter, an eighth... of a picture, made once. */
const kept = new WeakMap<Sized, Canvas[]>();
/** The same for a canvas that may be drawn on again: made each time, on canvases used over and over. */
const spare: Canvas[] = [];
/** The most pixels a half may have: an iPhone has no canvas beyond 16 million. */
const MOST = 16e6;

/** The picture halved this many times: at a half, the four pixels read are all there are. */
function halved(src: Sized, times: number, w: number, h: number): Sized {
  const keep = !isCanvas(src) || finished.has(src), halves = (keep && kept.get(src)) || [];
  let last = src;
  for (let i = 0; i < times; i++) {
    w = Math.max(1, Math.round(w / 2));
    h = Math.max(1, Math.round(h / 2));
    if (!halves[i]) {
      if (w * h > MOST) continue;
      const c = keep ? newCanvas(w, h) : (spare[i] ??= newCanvas(w, h)), g = c.getContext('2d') as Ctx | null;
      if (!g) return last;
      if (!keep) { c.width = w; c.height = h; } // and cleared with it
      g.drawImage(last, 0, 0, w, h);
      halves[i] = c;
    }
    last = halves[i];
  }
  if (keep) kept.set(src, halves);
  return last;
}

/** `drawImage` for a picture that may be much larger than where it goes. `part` is what to draw of it: x, y, width, height. */
export function drawPicture(ctx: Ctx, picture: CanvasImageSource, x: number, y: number, w: number, h: number, part?: readonly [number, number, number, number]) {
  const src = picture as Sized, image = isImage(src), fullW = image ? src.naturalWidth : src.width, fullH = image ? src.naturalHeight : src.height;
  const [px, py, pw, ph] = part ?? [0, 0, fullW, fullH], { a, b, c, d } = ctx.getTransform();
  const times = image && drawings.has(src) ? 0 : Math.floor(Math.log2(Math.min(pw / (w * Math.hypot(a, b)), ph / (h * Math.hypot(c, d)))) + 1e-6);
  if (!(times > 0) || !Number.isFinite(times)) { ctx.drawImage(src, px, py, pw, ph, x, y, w, h); return; }
  const small = halved(src, times, fullW, fullH) as Canvas | HTMLImageElement, kx = small.width / fullW, ky = small.height / fullH;
  ctx.drawImage(small, px * kx, py * ky, pw * kx, ph * ky, x, y, w, h);
}
