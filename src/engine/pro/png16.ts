// A true 16-bit PNG of Rang, Melt or Kasane, made by the original Gradient Builder code. The code
// (and its encoder worker) downloads only when someone asks for one.
import { mustRead } from '@/lib/reads';
import { finishOf, type Design } from '@/state/design';
import { isProStyle } from './load';
import { meltTime } from './melt';

/**
 * Whether a 16-bit PNG can be made for this design here: a Pro style with no Finish (Soften and
 * Noise are 8-bit steps, as in the original), in a browser with workers and CompressionStream.
 */
export function png16Ready(d: Design): boolean {
  const f = finishOf(d);
  return isProStyle(d.style) && f.soften === 0 && f.noise === 0 && typeof Worker !== 'undefined' && typeof CompressionStream !== 'undefined';
}

/** The 16-bit PNG, or null when this device cannot make it (the caller then saves an 8-bit one). */
export async function renderPng16(d: Design, width: number, height: number, time: number): Promise<Blob | null> {
  if (!png16Ready(d)) return null;
  mustRead();
  const { png16 } = await import('./png16-original.js');
  const stops = d.colours.map((c) => c.hex);
  const type = d.style === 'melt' ? 'MELT' : d.style === 'kasane' ? 'BOKASHI' : 'RANG';
  return png16(width, height, { type, stops, divs: d.divs, rang: d.rang ?? {}, bokashi: d.kasane ?? {}, flow: d.melt ?? {} }, meltTime(time)).catch(() => null);
}
