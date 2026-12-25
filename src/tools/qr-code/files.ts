// A code as a file: a picture with sharp squares, or an SVG with what is in the middle inside it.
import { lineAt } from '@/lib/blend';
import { drawPicture, newCanvas } from '@/lib/draw-picture';
import { withSize } from '@/lib/files';
import { canvasBlob } from '@/lib/save';
import type { LoadedImage } from '@/lib/upload';
import { REACH, inksOf, pixelsFor, sideOf, signInk, type Drawn } from './drawing';
import type { Settings } from './settings';
import { signOf } from './signs';
import { imageTag, placesOf, plate, short, svgOf, type Own } from './svg';

export function drawCode(d: Drawn, set: Settings, per: number, own?: LoadedImage | null): HTMLCanvasElement {
  const { size } = d.code, side = sideOf(d, set), c = newCanvas(side * per, side * per) as HTMLCanvasElement, g = c.getContext('2d');
  if (!g) throw new Error('This picture is too large for your browser.');
  g.scale(per, per);
  if (!set.clear) { g.globalAlpha = set.veil ?? 1; g.fillStyle = set.ground; g.fillRect(0, 0, side, side); g.globalAlpha = 1; }
  g.translate(set.margin, set.margin);
  const inks = inksOf(set), mid = size / 2, blend = set.blend === 'linear' ? g.createLinearGradient(...lineAt(set.angle, size)) : g.createRadialGradient(mid, mid, 0, mid, mid, size * REACH);
  if (inks.length > 1) inks.forEach((ink, i) => blend.addColorStop(i / 4, ink));
  const fill = inks.length > 1 ? blend : inks[0];
  g.fillStyle = fill;
  g.fill(new Path2D(d.body));
  g.fillStyle = set.marks ?? fill;
  g.fill(new Path2D(d.marks));
  const places = placesOf(d, set, own ? own.width / own.height : 1), sign = signOf(set.sign);
  if (!places) return c;
  const { thing } = places;
  if (places.plate && set.badge) { g.fillStyle = set.badge; g.fill(new Path2D(plate(places.plate))); }
  if (own) {
    if (thing.r > 0) g.clip(new Path2D(plate(thing)));
    drawPicture(g, own.image, thing.x, thing.y, thing.w, thing.h);
  } else if (sign) {
    g.translate(thing.x, thing.y);
    g.scale(thing.w / 18, thing.h / 18);
    g.fillStyle = signInk(set);
    sign.forEach((p) => g.fill(new Path2D(p), 'evenodd'));
  }
  return c;
}
/** `cm`: how wide it is on paper. Word, Pages and most layout programs go by that. */
export async function pngOf(d: Drawn, set: Settings, px: number, own?: LoadedImage | null, cm?: number): Promise<Blob> {
  const c = drawCode(d, set, pixelsFor(sideOf(d, set), px), own), png = await canvasBlob(c);
  return cm ? withSize(png, c.width / (cm * 10)) : png;
}

/** The most pixels on a side that a photo in the middle takes along: it is a few centimetres wide on a poster. */
const LARGEST = 1200;
/** A picture written into the file: a drawing stays one, so that Illustrator and Figma open it; a photo goes in at the size it needs. */
export async function insideOf(own: LoadedImage): Promise<Own> {
  const ratio = own.width / own.height;
  if (own.svg) {
    const svg = new DOMParser().parseFromString(own.svg, 'image/svg+xml').documentElement as unknown as SVGSVGElement;
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${own.width} ${own.height}`);
    (await import('./nested')).nested(svg);
    return { ratio, tag: ({ x, y, w, h }) => { Object.entries({ x, y, width: w, height: h }).forEach(([k, v]) => svg.setAttribute(k, short(v))); return new XMLSerializer().serializeToString(svg); } };
  }
  const k = Math.min(1, LARGEST / Math.max(own.width, own.height)), c = newCanvas(Math.max(1, Math.round(own.width * k)), Math.max(1, Math.round(own.height * k))) as HTMLCanvasElement;
  drawPicture(c.getContext('2d')!, own.image, 0, 0, c.width, c.height);
  const blob = await canvasBlob(c), reader = new FileReader();
  return new Promise((done, failed) => {
    reader.onload = () => done({ ratio, tag: imageTag(reader.result as string) });
    reader.onerror = () => failed(reader.error);
    reader.readAsDataURL(blob);
  });
}
/** 1024 wide wherever it is opened without a size of its own. */
export const svgFile = async (d: Drawn, set: Settings, title: string, own?: LoadedImage | null, width: number | string = 1024) => svgOf(d, set, { own: own ? await insideOf(own) : undefined, sign: signOf(set.sign), title, width });
