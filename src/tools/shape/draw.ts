// The shapes as a picture file.
import { lineAt } from '@/lib/blend';
import { drawPicture } from '@/lib/draw-picture';
import { canvasBlob } from '@/lib/save';
import { SIDE, blobsOf, boxOf, closed, stopsOf } from './blob';
import { WIDTH, dividerLayers, groundOf, pictureLayers, type Layer } from './layers';
import { sizeOf, type BlobLook, type Settings } from './settings';

function canvasOf(w: number, h: number, k: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  if (!g) throw new Error('This picture is too large for your browser.');
  g.scale(k, k);
  return { c, g };
}
function layers(g: CanvasRenderingContext2D, all: Layer[], w: number, h: number, ground: string | null) {
  if (ground) { g.fillStyle = ground; g.fillRect(0, 0, w, h); }
  for (const l of all) { g.globalAlpha = l.opacity; g.fillStyle = l.colour; g.fill(new Path2D(l.d)); }
}

function drawBlob(g: CanvasRenderingContext2D, b: BlobLook, photo: HTMLImageElement | null) {
  const path = new Path2D(closed(blobsOf(b)[0]));
  if (b.fill === 'outline') { g.strokeStyle = b.colour; g.lineWidth = b.line; g.stroke(path); return; }
  if (b.fill === 'photo' && photo) {
    const { naturalWidth: w, naturalHeight: h } = photo, part = Math.min(w, h);
    g.clip(path);
    drawPicture(g, photo, 0, 0, SIDE, SIDE, [(w - part) / 2, (h - part) / 2, part, part]);
    return;
  }
  const blend = g.createLinearGradient(...lineAt(b.angle, SIDE));
  stopsOf(b).forEach((c, i) => blend.addColorStop(i * 0.25, c));
  g.fillStyle = b.fill === 'gradient' ? blend : b.colour;
  g.fill(path);
}

/** `k`: how many times the size, for a background. The others are drawn at twice theirs. */
export async function pngOf(s: Settings, k: number, photo: string): Promise<Blob> {
  if (s.kind === 'picture') {
    const { w, h } = sizeOf(s.picture), { c, g } = canvasOf(w, h, k);
    layers(g, pictureLayers(s.picture), w, h, s.picture.colours[0]);
    return canvasBlob(c);
  }
  if (s.kind === 'divider') {
    const d = s.divider, { c, g } = canvasOf(WIDTH, d.height, 2);
    layers(g, dividerLayers(d), WIDTH, d.height, d.clear ? null : groundOf(d));
    return canvasBlob(c);
  }
  const { from, side } = boxOf(s.blob), { c, g } = canvasOf(side, side, (SIDE * 2) / side), img = new Image();
  if (s.blob.fill === 'photo') { img.src = photo; await img.decode(); }
  g.translate(-from, -from);
  drawBlob(g, s.blob, img);
  return canvasBlob(c);
}
