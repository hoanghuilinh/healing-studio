import { wantsLightText } from '@/engine/color';
import { drawPicture } from '@/lib/draw-picture';
import type { Swatch } from '@/lib/tokens';

/** The picture over its swatches, w by h. */
export function drawCard(image: CanvasImageSource, iw: number, ih: number, swatches: Swatch[], w: number, h: number, family: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, w, h);
  const top = Math.round(h * 0.7);
  const k = Math.max(w / iw, top / ih);
  g.save();
  g.beginPath();
  g.rect(0, 0, w, top);
  g.clip();
  drawPicture(g, image, (w - iw * k) / 2, (top - ih * k) / 2, iw * k, ih * k);
  g.restore();
  const cell = w / swatches.length;
  swatches.forEach((s, i) => {
    const x = Math.round(i * cell), next = Math.round((i + 1) * cell);
    g.fillStyle = s.hex;
    g.fillRect(x, top, next - x, h - top);
    const size = Math.min(h * 0.026, cell * 0.12);
    g.fillStyle = wantsLightText(s.hex) ? '#FFFFFF' : '#17141F';
    g.textBaseline = 'alphabetic';
    g.font = `600 ${size}px ${family}`;
    g.fillText(s.name, x + size, h - size * 2.4, cell - size * 1.5);
    g.font = `400 ${size * 0.9}px ${family}`;
    g.fillText(s.hex, x + size, h - size * 1.1, cell - size * 1.5);
  });
  return c;
}
