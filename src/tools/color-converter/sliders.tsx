import { Slider } from '@/components/slider-row';
import { MOST } from './chart';
import { mostChroma, within, write, type Colour, type Gamut } from './convert';

/** Lightness, chroma, hue and opacity, each on a track that shows where it leads. */
export function ColourSliders({ colour, limit, opacity = true, onMove }: { colour: Colour; limit: Gamut; opacity?: boolean; onMove: (part: Partial<Colour>) => void }) {
  const { l, c, h } = colour, solid = { ...colour, a: 1 }, css = (at: Colour) => write(within(at, limit), 'oklch');
  const along = (steps: number, at: (v: number) => Partial<Colour>) =>
    `linear-gradient(to right, ${Array.from({ length: steps + 1 }, (_, i) => css({ ...solid, ...at(i / steps) })).join(', ')})`;
  const most = mostChroma(l, h, limit), end = `${((most / MOST) * 100).toFixed(2)}%`;
  return (
    <>
      <Slider label="Lightness" steps={200} value={l} track={along(24, (v) => ({ l: v }))} format={(v) => `${+(v * 100).toFixed(1)}%`} onChange={(v) => onMove({ l: v })} />
      {/* Past the strongest colour there is, the track is empty. */}
      <Slider label="Chroma" steps={MOST * 1000} value={c / MOST} track={`linear-gradient(to right, ${css({ ...solid, c: 0 })}, ${css({ ...solid, c: most })} ${end}, transparent ${end})`} format={(v) => (v * MOST).toFixed(3)} onChange={(v) => onMove({ c: v * MOST })} />
      <Slider label="Hue" steps={360} value={h / 360} track={along(36, (v) => ({ h: v * 360 }))} format={(v) => `${Math.round(v * 360)}°`} onChange={(v) => onMove({ h: v * 360 })} />
      {opacity && <Slider label="Opacity" value={colour.a} track={`linear-gradient(to right, transparent, ${css(solid)})`} onChange={(a) => onMove({ a })} />}
    </>
  );
}
