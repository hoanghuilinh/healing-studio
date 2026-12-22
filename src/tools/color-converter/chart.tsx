import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { channels, mostChroma, type Colour, type Gamut } from './convert';

/** The strongest chroma any screen has, with a little room to spare. */
export const MOST = 0.37;
const FIELD = 96; // the colours are smooth, so a small picture of them stretches well
const clamp = (v: number, most = 1) => Math.min(most, Math.max(0, v));

/** Every lightness (bottom to top) and chroma (left to right) of one hue that a kind of screen can show. */
function draw(canvas: HTMLCanvasElement, h: number, limit: Gamut) {
  const scale = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth * scale), tall = Math.round(canvas.clientHeight * scale);
  if (!w || !tall) return;
  canvas.width = w;
  canvas.height = tall;
  const g = canvas.getContext('2d', { colorSpace: 'display-p3' });
  if (!g) return;
  // Older browsers only have canvases of sRGB.
  const space: Gamut = g.getContextAttributes?.().colorSpace === 'display-p3' ? 'p3' : 'srgb';
  const field = document.createElement('canvas');
  field.width = field.height = FIELD;
  const f = field.getContext('2d', { colorSpace: space === 'p3' ? 'display-p3' : 'srgb' })!, pixels = f.createImageData(FIELD, FIELD);
  for (let y = 0, i = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) {
    for (const v of channels({ l: 1 - (y + 0.5) / FIELD, c: ((x + 0.5) / FIELD) * MOST, h }, space)) pixels.data[i++] = clamp(v) * 255;
    pixels.data[i++] = 255;
  }
  f.putImageData(pixels, 0, 0);
  const edge = (on: Gamut) => {
    g.beginPath();
    g.moveTo(0, tall);
    for (let i = 0; i <= 120; i++) g.lineTo((mostChroma(i / 120, h, on) / MOST) * w, tall - (i / 120) * tall);
    g.lineTo(0, 0);
  };
  g.save();
  edge(limit);
  g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(field, 0, 0, w, tall);
  g.restore();
  if (limit === 'srgb') return;
  edge('srgb');
  g.lineWidth = 3 * scale;
  g.strokeStyle = 'rgb(0 0 0 / 0.35)';
  g.stroke();
  g.lineWidth = 1.5 * scale;
  g.strokeStyle = '#FFFFFF';
  g.stroke();
}

/** Drag or use the arrow keys to change lightness and chroma together. */
export function Chart({ colour, limit, css, onChange }: { colour: Colour; limit: Gamut; css: string; onChange: (part: Pick<Colour, 'l' | 'c'>) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null), areaRef = useRef<HTMLDivElement>(null);
  const { l, c, h } = colour;
  useEffect(() => {
    const canvas = canvasRef.current!, paint = () => draw(canvas, h, limit);
    paint();
    const sized = new ResizeObserver(paint);
    sized.observe(canvas);
    return () => sized.disconnect();
  }, [h, limit]);

  const point = (e: PointerEvent) => {
    const r = areaRef.current!.getBoundingClientRect();
    onChange({ l: clamp(1 - (e.clientY - r.top) / r.height), c: clamp((e.clientX - r.left) / r.width) * MOST });
  };
  const key = (e: KeyboardEvent) => {
    const k = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [0, -0.004], ArrowRight: [0, 0.004], ArrowUp: [0.01, 0], ArrowDown: [-0.01, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange({ l: clamp(l + d[0] * k), c: clamp(c + d[1] * k, MOST) });
  };

  return (
    <div ref={areaRef} className="relative min-h-0 flex-1 cursor-crosshair touch-none"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); point(e); areaRef.current?.querySelector('button')?.focus(); }}
      onPointerMove={(e) => e.buttons === 1 && point(e)}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
      <button type="button" onKeyDown={key}
        className="absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{ left: `${(c / MOST) * 100}%`, top: `${(1 - l) * 100}%`, background: css }}
        aria-label={`Lightness ${Math.round(l * 100)}%, chroma ${c.toFixed(3)}. Arrow keys change it.`} />
    </div>
  );
}
