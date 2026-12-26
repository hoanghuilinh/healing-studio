// Exports videos (showcase, logo intro, gradient) frame by frame: every frame is drawn, then encoded. Faster than
// recording in real time on most machines, and never drops a frame on slow ones.
// MP4 and WebM use WebCodecs through mediabunny; GIF uses gifenc. Both load only when exporting.
import { isProStyle, loadProPaint } from '@/engine/pro/load';
import { Renderer } from '@/engine/renderer';
import { breathe } from '@/lib/breathe';
import { loadGif } from '@/lib/gif';
import { mustRead } from '@/lib/reads';
import { underWay } from '@/lib/under-way';
import type { Design } from '@/state/design';
import { drawMotionFrame, type MotionArt } from './draw';
import { totalSeconds, type Motion } from './model';
import { aborted, recordFrames, type FrameJob } from './record';

export type VideoFormat = 'mp4' | 'webm';

export interface ExportJob {
  motion: Motion;
  design: Design;
  /** Pictures and font, as for the preview; the background is drawn here. */
  art: Omit<MotionArt, 'background'>;
  width: number;
  height: number;
  /** 0 to 1. */
  onProgress: (fraction: number) => void;
  /** Set to true to stop; the export then throws an AbortError. */
  cancelled: () => boolean;
}

const gradientTime = (d: Design, seconds: number) => seconds * (0.2 + d.speed * 2.3);

/** A frame drawer at a size, with its own WebGL renderer for the moving gradient. Files are made from what is read back; a recording is not. */
async function framer(job: ExportJob, w: number, h: number, willReadFrequently = true) {
  if (isProStyle(job.design.style)) await loadProPaint();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently })!;
  const glCanvas = document.createElement('canvas');
  const gl = new Renderer(glCanvas, { preserve: true });
  // The gradient is soft: a third of the size is enough and much faster.
  const bw = Math.max(64, Math.round(w / 3)), bh = Math.max(64, Math.round(h / 3));
  const art: MotionArt = { ...job.art, background: (t) => { gl.render(job.design, bw, bh, gradientTime(job.design, t)); gl.check(); return glCanvas; } };
  return { canvas, ctx, draw: (t: number) => drawMotionFrame(ctx, w, h, job.motion, t, art), dispose: () => gl.dispose() };
}

/** Which codecs go in each format, the best first. */
const CODECS: Record<VideoFormat, ('avc' | 'vp9' | 'vp8' | 'av1')[]> = { mp4: ['avc', 'vp9', 'av1'], webm: ['vp9', 'vp8', 'av1'] };
const loadEncoder = () => import('mediabunny');
/** Fetches the video code ahead of its use, so that an export starts at once, also when the network has gone away since. */
export const warmEncoder = () => { if (typeof VideoEncoder !== 'undefined') loadEncoder().catch(() => undefined); };

/**
 * Which formats this browser can encode frame by frame (WebCodecs); empty means record in real
 * time instead. Fails when its code could not be fetched: nothing is known about the browser then.
 */
export async function encodableFormats(width: number, height: number): Promise<VideoFormat[]> {
  if (typeof VideoEncoder === 'undefined') return [];
  const { getFirstEncodableVideoCodec } = await loadEncoder();
  const can = (f: VideoFormat) => getFirstEncodableVideoCodec(CODECS[f], { width, height }).catch(() => null);
  const out: VideoFormat[] = [];
  for (const f of ['mp4', 'webm'] as const) if (await can(f)) out.push(f);
  return out;
}

/** MP4 (H.264 where the browser has it) or WebM (VP9), 30 frames a second. */
async function encodeFrames(job: FrameJob, format: VideoFormat): Promise<Blob> {
  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, QUALITY_HIGH, getFirstEncodableVideoCodec } = await loadEncoder();
  const { width, height } = job.canvas;
  const codec = await getFirstEncodableVideoCodec(CODECS[format], { width, height });
  if (!codec) throw new Error(`This browser cannot make ${format.toUpperCase()} files.`);
  const fps = 30;
  const frames = Math.round(job.seconds * fps);
  const output = new Output({ format: format === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() });
  const source = new CanvasSource(job.canvas, { codec, ...(job.bitrate ? { bitrate: job.bitrate } : { quality: QUALITY_HIGH }), keyFrameInterval: 1 });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();
  for (let i = 0; i < frames; i++) {
    if (job.cancelled()) { await output.cancel(); throw aborted(); }
    job.draw(i / fps);
    await source.add(i / fps, 1 / fps);
    job.onProgress((i + 1) / frames);
    if (i % 5 === 0) await breathe();
  }
  await output.finalize();
  return new Blob([output.target.buffer!], { type: format === 'mp4' ? 'video/mp4' : 'video/webm' });
}

export async function encodeVideo(job: ExportJob, format: VideoFormat): Promise<Blob> {
  const f = await framer(job, job.width, job.height);
  try {
    return await underWay(job.onProgress, false, (onProgress) => encodeFrames({ canvas: f.canvas, draw: f.draw, seconds: totalSeconds(job.motion), onProgress, cancelled: job.cancelled }, format));
  } finally {
    f.dispose();
  }
}

/** The same where the browser cannot encode it. */
export async function recordVideo(job: ExportJob) {
  const f = await framer(job, job.width, job.height, false);
  try {
    return await underWay(job.onProgress, true, (onProgress) => recordFrames({ canvas: f.canvas, draw: f.draw, seconds: totalSeconds(job.motion), bitrate: Math.round(job.width * job.height * 30 * 0.15), onProgress, cancelled: job.cancelled }));
  } finally {
    f.dispose();
  }
}

/**
 * Draws the moments of a gradient video on one canvas. Motion follows the design's Speed slider,
 * starting from `startTime`. With `loop`, the last frame flows into the first, so the video
 * repeats without a jump (for website backgrounds): each frame mixes the picture at t with
 * the picture one video-length earlier, fading from the first to the second over the clip.
 */
async function gradientClip(d: Design, width: number, height: number, seconds: number, startTime: number, loop = false) {
  if (isProStyle(d.style)) await loadProPaint();
  const canvas = document.createElement('canvas');
  const r = new Renderer(canvas, { preserve: true });
  const k = r.room(width, height);
  const w = Math.round(width * k / 2) * 2, h = Math.round(height * k / 2) * 2;
  // Looping draws on a 2D canvas where the two moments are mixed; otherwise the WebGL one is used.
  const out = loop ? document.createElement('canvas') : null;
  const ctx = out?.getContext('2d') ?? null;
  if (out) { out.width = w; out.height = h; }
  const rate = 0.2 + d.speed * 2.3;
  return {
    canvas: out ?? canvas,
    width: w,
    height: h,
    /** Draws the clip `at` seconds in. */
    draw: (at: number) => {
      const t = startTime + at * rate;
      r.render(d, w, h, t);
      r.check();
      if (!ctx) return;
      ctx.globalAlpha = 1;
      ctx.drawImage(canvas, 0, 0);
      r.render(d, w, h, t - seconds * rate);
      ctx.globalAlpha = Math.min(1, at / seconds);
      ctx.drawImage(canvas, 0, 0);
    },
    dispose: () => r.dispose(),
  };
}

/**
 * The gradient tool's video. Frame by frame where the browser has WebCodecs, in the format asked
 * for or the other one; recorded in real time elsewhere, in the one format that browser records.
 */
export async function exportGradientVideo(
  d: Design, size: { w: number; h: number; seconds: number }, startTime: number, format: VideoFormat,
  opts: { loop: boolean; onProgress: (fraction: number) => void; cancelled: () => boolean },
): Promise<{ blob: Blob; ext: string }> {
  const formats = await encodableFormats(size.w, size.h);
  const ext = formats.includes(format) ? format : formats[0];
  const clip = await gradientClip(d, size.w, size.h, size.seconds, startTime, opts.loop);
  // Enough bits for a soft gradient with grain.
  try {
    return await underWay(opts.onProgress, !ext, async (onProgress) => {
      const job: FrameJob = { canvas: clip.canvas, draw: clip.draw, seconds: size.seconds, bitrate: Math.round(clip.width * clip.height * 30 * 0.12), onProgress, cancelled: opts.cancelled };
      return ext ? { blob: await encodeFrames(job, ext), ext } : recordFrames(job);
    });
  } finally {
    clip.dispose();
  }
}

/** An even 8 by 8 pattern, -0.5 to 0.5: which pixels take the lighter of two colours. */
const PATTERN = Float32Array.from({ length: 64 }, (_, i) => {
  let v = 0;
  for (let bit = 0; bit < 3; bit++) {
    const x = (i >> bit) & 1, y = (i >> (3 + bit)) & 1;
    v = v * 4 + ((x ^ y) * 2 + y);
  }
  return (v + 0.5) / 64 - 0.5;
});
/** Hides the rings that 256 colours leave in a gradient. A fixed pattern, so still parts do not flicker. */
function dither(data: Uint8ClampedArray, w: number, strength = 8) {
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const x = p % w, y = (p - x) / w, d = PATTERN[(y & 7) * 8 + (x & 7)] * strength;
    data[i] += d;
    data[i + 1] += d;
    data[i + 2] += d;
  }
}

/**
 * A looping GIF. GIFs are large, so it is smaller (longest side `maxSide`) and slower (15 fps)
 * than the video; each frame gets its own 256 colours.
 */
export async function encodeGif(job: ExportJob, maxSide = 720): Promise<Blob> {
  mustRead();
  const { GIFEncoder, quantize, applyPalette } = await loadGif();
  const k = Math.min(1, maxSide / Math.max(job.width, job.height));
  const w = Math.round(job.width * k), h = Math.round(job.height * k);
  const fps = 15;
  const frames = Math.round(totalSeconds(job.motion) * fps);
  const f = await framer(job, w, h);
  const gif = GIFEncoder();
  try {
    await underWay(job.onProgress, false, async (onProgress) => {
      for (let i = 0; i < frames; i++) {
        if (job.cancelled()) throw aborted();
        f.draw(i / fps);
        const { data } = f.ctx.getImageData(0, 0, w, h);
        const palette = quantize(data, 256);
        dither(data, w);
        // GIF counts in hundredths of a second: frames of 6 and 7 of them, so the whole keeps its length.
        const until = (n: number) => Math.round((n * 100) / fps);
        gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: (until(i + 1) - until(i)) * 10, repeat: 0 });
        onProgress((i + 1) / frames);
        await breathe();
      }
    });
  } finally {
    f.dispose();
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' });
}
