// Videos for browsers that cannot encode frame by frame (export.ts does that): recorded as they play, so a clip of six
// seconds takes six seconds.
import { videoFormat } from '@/engine/renderer';
import { mustRead } from '@/lib/reads';

export interface FrameJob {
  canvas: HTMLCanvasElement;
  /** Draws the canvas as it is `at` seconds in. */
  draw: (at: number) => void;
  seconds: number;
  /** Bits a second; without it, a high quality for the size. */
  bitrate?: number;
  onProgress: (fraction: number) => void;
  cancelled: () => boolean;
}

export const aborted = () => new DOMException('Export stopped', 'AbortError');

/**
 * Browsers leave the duration out of the WebM files they record, so some players show it as
 * unknown and cannot seek. Writes it in; a recording is never lost for want of it.
 */
async function withDuration(webm: Blob, seconds: number): Promise<Blob> {
  try {
    const { default: fixWebmDuration } = await import('fix-webm-duration');
    return await fixWebmDuration(webm, seconds * 1000, { logger: false });
  } catch {
    return webm;
  }
}

/** In the one format that this browser records. */
export async function recordFrames({ canvas, draw, seconds, bitrate, onProgress, cancelled }: FrameJob): Promise<{ blob: Blob; ext: string }> {
  const kind = videoFormat();
  if (!kind) throw new Error('This browser cannot record video.');
  mustRead();
  draw(0);
  const stream = canvas.captureStream(30), rec = new MediaRecorder(stream, { mimeType: kind.mime, videoBitsPerSecond: bitrate }), parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const stopped = new Promise<void>((on) => { rec.onstop = () => on(); });
  rec.start(250);
  // Nothing is drawn in a tab that is not in front: the recording waits until the person is back.
  let at = 0, since = performance.now();
  const wait = () => {
    if (rec.state === 'inactive') return;
    if (document.hidden) { rec.pause(); return; }
    rec.resume();
    since = performance.now();
  };
  document.addEventListener('visibilitychange', wait);
  if (document.hidden) wait();
  try {
    await new Promise<void>((on, fail) => {
      const tick = (now: number) => {
        at = Math.min(seconds, at + Math.max(0, now - since) / 1000);
        since = now;
        try { draw(at); } catch (e) { fail(e); return; }
        onProgress(at / seconds);
        if (at < seconds && !cancelled()) requestAnimationFrame(tick); else on();
      };
      requestAnimationFrame(tick);
    });
  } finally {
    document.removeEventListener('visibilitychange', wait);
    if (rec.state !== 'inactive') rec.stop();
    stream.getTracks().forEach((track) => track.stop());
  }
  await stopped;
  if (cancelled()) throw aborted();
  const blob = new Blob(parts, { type: kind.mime.split(';')[0] });
  return { blob: kind.ext === 'webm' ? await withDuration(blob, seconds) : blob, ext: kind.ext };
}
