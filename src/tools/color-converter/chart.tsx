import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { movable } from '@/lib/movable';
import { channels, mostChroma, type Colour, type Gamut } from './convert';

/** The strongest chroma any screen has, with a little room to spare. */
export const MOST = 0.37;
const FIELD = 96; // the colours are smooth, so a small picture of them stretches well
const clamp = (v: number, most = 1) => Math.min(most, Math.max(0, v));

type Holds = (c: Colour) => boolean;

/**
 * The lightnesses at which a colour starts to hold: from there up to white, and from there down to
 * black. Out of reach (above 1, below 0) when not even the end does.
 */
function edges(c: number, h: number, holds: Holds): [number, number] {
  const from = (end: number) => {
    const at = (l: number) => holds({ l, c, h, a: 1 }), back = end ? -0.02 : 0.02;
    if (!at(end)) return end ? 1.1 : -0.1;
    let yes = end;
    while (yes + back >= 0 && yes + back <= 1 && at(yes + back)) yes += back;
    let no = yes + back;
    for (let i = 0; i < 8; i++) { const mid = (yes + no) / 2; if (at(mid)) yes = mid; else no = mid; }
    return yes;
  };
  return [from(1), from(0)];
}

/** Every lightness (bottom to top) and chroma (left to right) of one hue that a kind of screen can show; pale where it does not hold. */
function draw(canvas: HTMLCanvasElement, h: number, limit: Gamut, holds?: Holds) {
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
  const lightness = (y: number) => 1 - (y + 0.5) / FIELD, ends = Array.from({ length: FIELD }, (_, y) => mostChroma(lightness(y), h, limit));
  for (let y = 0; y < FIELD; y++) {
    // What lies past the edge is cut off below: only as much of it as the edge itself is mixed from.
    const end = Math.min(FIELD, (Math.max(...ends.slice(Math.max(0, y - 2), y + 3)) / MOST) * FIELD + 3);
    for (let x = 0, i = y * FIELD * 4; x < end; x++) {
      for (const v of channels({ l: lightness(y), c: ((x + 0.5) / FIELD) * MOST, h }, space)) pixels.data[i++] = clamp(v) * 255;
      pixels.data[i++] = 255;
    }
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
  const stroke = () => {
    g.lineWidth = 3 * scale;
    g.strokeStyle = 'rgb(0 0 0 / 0.35)';
    g.stroke();
    g.lineWidth = 1.5 * scale;
    g.strokeStyle = '#FFFFFF';
    g.stroke();
  };
  if (holds) {
    const COLUMNS = 40, at = Array.from({ length: COLUMNS + 1 }, (_, i) => edges((i / COLUMNS) * MOST, h, holds));
    const line = (which: 0 | 1, back = false) => { for (let k = 0; k <= COLUMNS; k++) { const i = back ? COLUMNS - k : k; g.lineTo((i / COLUMNS) * w, tall - at[i][which] * tall); } };
    g.beginPath();
    line(0);
    line(1, true);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgb(0 0 0 / 0.75)';
    g.fill();
    g.globalCompositeOperation = 'source-over';
    for (const which of [0, 1] as const) { g.beginPath(); line(which); stroke(); }
  }
  g.restore();
  if (limit === 'srgb') return;
  edge('srgb');
  stroke();
}

/** Drag or use the arrow keys to change lightness and chroma together. With `holds`, the colours for which it is false are pale. */
export function Chart({ colour, limit, css, holds, onChange }: { colour: Colour; limit: Gamut; css: string; holds?: Holds; onChange: (part: Pick<Colour, 'l' | 'c'>) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null), areaRef = useRef<HTMLDivElement>(null);
  const { l, c, h } = colour;
  useEffect(() => {
    const canvas = canvasRef.current!, paint = () => draw(canvas, h, limit, holds);
    paint();
    const sized = new ResizeObserver(paint);
    sized.observe(canvas);
    return () => sized.disconnect();
  }, [h, limit, holds]);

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
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); point(e); areaRef.current?.querySelector('button')?.focus(); }}
      onPointerMove={(e) => e.buttons === 1 && point(e)}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
      <button type="button" onKeyDown={key}
        className="absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{ left: `${(c / MOST) * 100}%`, top: `${(1 - l) * 100}%`, background: css }}
        {...movable('Lightness and chroma', `Lightness ${Math.round(l * 100)}%, chroma ${c.toFixed(3)}`, (c / MOST) * 100, true)} />
    </div>
  );
}
