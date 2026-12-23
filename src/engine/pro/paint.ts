// The original Gradient Builder drawing code for Rang, Melt and Kasane, kept out of the first
// page load: load.ts imports this file when a picture of one of these styles is first drawn.
import { paintRang as rangOriginal } from './rang-original.js';
import { paintMelt as meltOriginal } from './melt-original.js';
import { paintKasane as kasaneOriginal } from './kasane-original.js';
import { soften as softenOriginal, noise as noiseOriginal } from './finish-original.js';
import { drawBlurred, hasFilter } from '@/lib/blur';
import { newCanvas } from '@/lib/draw-picture';
import { meltTime, type MeltParams } from './melt';
import type { RangParams } from './rang';
import type { KasaneParams } from './kasane';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * Draws Rang. `stops` run from the first colour to the last; `divs` (optional, one fewer than
 * the colours) set where each colour ends, 0..1. `still` drops the grain.
 */
export function paintRang(ctx: Ctx, width: number, height: number, stops: string[], divs: number[] | undefined, params: Partial<RangParams>, still = false) {
  rangOriginal(ctx, width, height, stops, divs, params, still);
}

/** Draws Melt; colours run from the front band to the ground. `time` is Studio time. */
export function paintMelt(ctx: Ctx, width: number, height: number, stops: string[], params: Partial<MeltParams>, time = 0) {
  meltOriginal(ctx, width, height, stops, params, meltTime(time));
}

/** The original Finish step: Soften (0..80) blurs what `paint` draws; without it, `paint` draws as is. */
export function withSoften(ctx: Ctx, width: number, height: number, amount: number, paint: (c: Ctx) => void) {
  if (amount > 0 && !hasFilter(ctx)) {
    // Safari has no canvas filters: the same picture and sizes as the original, with our own blur.
    const c = newCanvas(width, height), side = Math.max(width, height), blur = (amount / 900) * side, k = 1 + (blur * 2.5) / side;
    paint(c.getContext('2d') as Ctx);
    drawBlurred(ctx, c, (width - width * k) / 2, (height - height * k) / 2, width * k, height * k, blur);
  } else if (amount > 0) softenOriginal(ctx, width, height, amount, paint);
  else paint(ctx);
}

/** The original film grain, 0..100, laid over the picture. */
export function addNoise(ctx: Ctx, width: number, height: number, amount: number) {
  noiseOriginal(ctx, width, height, amount);
}

/** Draws Kasane; `divs` (one fewer than the colours, 0..1) set where each colour ends. */
export function paintKasane(ctx: Ctx, width: number, height: number, stops: string[], divs: number[] | undefined, params: Partial<KasaneParams>) {
  kasaneOriginal(ctx, width, height, stops, divs, params);
}
