import { buildFrag, VERT } from './shader';
import { hexToLab, lightness } from './color';
import type { StyleId } from '../data/styles';
import { centerOf, finishOf, paramsOf, type Design } from '../state/design';
import { worded } from '../lib/not-loaded';
import { mustRead } from '../lib/reads';
import { canvasBlob } from '../lib/save';
import { isProStyle, loadProPaint, proPaint, whenProPaint, type ProPaint } from './pro/load';

// Copies a picture onto the canvas (Rang is drawn by the original code on a 2D canvas first).
const BLIT = `precision mediump float;
uniform sampler2D u_tex;
uniform vec2 u_res;
void main() { vec2 uv = gl_FragCoord.xy / u_res; gl_FragColor = texture2D(u_tex, vec2(uv.x, 1.0 - uv.y)); }`;

type Uniforms = Record<string, WebGLUniformLocation | null>;
const NAMES = ['u_res', 'u_time', 'u_n', 'u_light', 'u_center', 'u_lab', 'u_pos', 'u_rlab', 'u_stop', 'u_dark', 'u_p', 'u_grain', 'u_seed'];

/** Draws a Design onto a canvas with WebGL. One instance per canvas; one program per style, compiled on first use. */
export class Renderer {
  // An OffscreenCanvas works too, so style thumbnails can be drawn in a worker.
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  private gl: WebGLRenderingContext;
  private vert: WebGLShader;
  private buf: WebGLBuffer;
  private programs = new Map<StyleId, { prog: WebGLProgram; u: Uniforms }>();
  private blit: { prog: WebGLProgram; tex: WebGLTexture; res: WebGLUniformLocation | null } | null = null;
  /** The 2D picture the original Gradient Builder code paints (Rang, Melt), and what it was painted from. */
  private rang: { canvas: HTMLCanvasElement | OffscreenCanvas; key: string } | null = null;
  /** The last picture asked for, drawn again when the original drawing code arrives. */
  private last: [Design, number, number, number] | null = null;
  /** Stops waiting for the original drawing code; set while it is on its way. */
  private notWaiting: (() => void) | null = null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas, opts: { preserve?: boolean } = {}) {
    this.canvas = canvas;
    const gl = (canvas as HTMLCanvasElement).getContext('webgl', {
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: !!opts.preserve,
    });
    if (!gl) throw worded('Gradients need WebGL, and your browser has it switched off. Turn on WebGL or hardware acceleration in its settings and reload, or open this page in another browser.');
    this.gl = gl;
    this.vert = this.compile(gl.VERTEX_SHADER, VERT);
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  private compile(type: number, src: string) {
    const gl = this.gl;
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !this.lost) throw new Error(gl.getShaderInfoLog(s) ?? 'shader error');
    return s;
  }

  private program(id: StyleId) {
    const cached = this.programs.get(id);
    if (cached) return cached;
    const gl = this.gl;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, this.vert);
    gl.attachShader(prog, this.compile(gl.FRAGMENT_SHADER, buildFrag(id)));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !this.lost) throw new Error(`${id}: ${gl.getProgramInfoLog(prog) ?? 'link error'}`);
    const u: Uniforms = {};
    NAMES.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
    const entry = { prog, u };
    this.programs.set(id, entry);
    return entry;
  }

  /** The browser took WebGL away: nothing draws until a new Renderer is made (src/lib/context-loss.ts). */
  get lost(): boolean {
    return this.gl.isContextLost();
  }

  /** For files: rather no file than one with the picture missing. */
  check() {
    if (this.lost) throw new Error('The browser stopped drawing.');
  }

  /** How much of a size this graphics chip can draw (1: all of it). Tried, not read: a browser that guards against fingerprints says 2048, and draws far more. */
  room(width: number, height: number): number {
    const { gl, canvas } = this;
    canvas.width = width;
    canvas.height = height;
    return gl.drawingBufferWidth === width && gl.drawingBufferHeight === height ? 1 : Math.min(1, (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number) / Math.max(width, height));
  }

  /** Rang, Melt and Kasane: the original drawing, painted again only when its inputs (or, for Melt, the time) change. */
  private renderRang(pro: ProPaint, d: Design, width: number, height: number, time = 0) {
    const { gl } = this;
    const stops = d.colours.map((c) => c.hex);
    const melt = d.style === 'melt';
    const finish = finishOf(d);
    const key = JSON.stringify(melt ? [d.style, width, height, stops, d.melt, finish, time] : [d.style, width, height, stops, d.divs, d.style === 'kasane' ? d.kasane : d.rang, finish]);
    if (!this.rang) {
      const c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1);
      this.rang = { canvas: c, key: '' };
    }
    const pic = this.rang;
    if (pic.key !== key) {
      pic.canvas.width = width;
      pic.canvas.height = height;
      const ctx = pic.canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
      // The original picture, then the original Finish: Soften for all three, Noise for Melt.
      pro.withSoften(ctx, width, height, finish.soften, (c) => {
        if (melt) pro.paintMelt(c, width, height, stops, d.melt ?? {}, time);
        else if (d.style === 'kasane') pro.paintKasane(c, width, height, stops, d.divs, d.kasane ?? {});
        else pro.paintRang(c, width, height, stops, d.divs, d.rang ?? {});
      });
      if (melt) pro.addNoise(ctx, width, height, finish.noise);
      pic.key = key;
      this.uploadBlit(pic.canvas);
    }
    const b = this.blit!;
    gl.useProgram(b.prog);
    const loc = gl.getAttribLocation(b.prog, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, width, height);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.uniform2f(b.res, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private uploadBlit(source: HTMLCanvasElement | OffscreenCanvas) {
    const { gl } = this;
    if (!this.blit) {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, this.vert);
      gl.attachShader(prog, this.compile(gl.FRAGMENT_SHADER, BLIT));
      gl.linkProgram(prog);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.blit = { prog, tex, res: gl.getUniformLocation(prog, 'u_res') };
    }
    gl.bindTexture(gl.TEXTURE_2D, this.blit.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source as TexImageSource);
  }

  render(d: Design, width: number, height: number, time = 0) {
    const { gl } = this;
    this.last = [d, width, height, time];
    if (this.lost) return;
    if (isProStyle(d.style)) {
      const pro = proPaint();
      if (pro) {
        if (this.canvas.width !== width || this.canvas.height !== height) {
          this.canvas.width = width;
          this.canvas.height = height;
        }
        this.renderRang(pro, d, width, height, time);
        return;
      }
      // The original drawing code is still loading: show the colours as a plain ramp for now
      // (the style's placeholder shader), and draw the real picture the moment it arrives.
      if (!this.notWaiting) {
        this.notWaiting = whenProPaint(() => {
          this.notWaiting = null;
          if (!this.disposed && this.last) this.render(...this.last);
        });
      }
    }
    const { prog, u } = this.program(d.style);
    gl.useProgram(prog);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);

    const cols = d.colours.slice(0, 6);
    const n = cols.length;
    const lab = new Float32Array(18), pos = new Float32Array(12), rlab = new Float32Array(18), stop = new Float32Array(6);
    cols.forEach((c, i) => {
      lab.set(hexToLab(c.hex), i * 3);
      pos.set([c.x, c.y], i * 2);
    });
    [...cols].sort((a, b) => a.stop - b.stop).forEach((c, i) => {
      rlab.set(hexToLab(c.hex), i * 3);
      stop[i] = c.stop;
    });
    const dark = cols.reduce((a, b) => (lightness(b.hex) < lightness(a.hex) ? b : a));
    const light = cols.reduce((a, b) => (lightness(b.hex) > lightness(a.hex) ? b : a));
    const p = paramsOf(d);

    gl.uniform2f(u.u_res, width, height);
    gl.uniform1f(u.u_time, time);
    gl.uniform1i(u.u_n, n);
    gl.uniform3fv(u.u_lab, lab);
    gl.uniform2fv(u.u_pos, pos);
    gl.uniform3fv(u.u_rlab, rlab);
    gl.uniform1fv(u.u_stop, stop);
    gl.uniform3fv(u.u_dark, hexToLab(dark.hex));
    gl.uniform3fv(u.u_light, hexToLab(light.hex));
    const ctr = centerOf(d);
    gl.uniform2f(u.u_center, ctr.x, ctr.y);
    gl.uniform4f(u.u_p, p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 0);
    gl.uniform1f(u.u_grain, d.grain);
    gl.uniform1f(u.u_seed, d.seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.disposed = true;
    this.notWaiting?.();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

export type ImageType = 'image/png' | 'image/jpeg' | 'image/webp';

/** Renders off-screen and returns an image blob (PNG unless asked otherwise). */
export async function renderToBlob(d: Design, width: number, height: number, time = 0, type: ImageType = 'image/png'): Promise<Blob> {
  if (isProStyle(d.style)) await loadProPaint();
  const canvas = document.createElement('canvas');
  const r = new Renderer(canvas, { preserve: true });
  try {
    const k = r.room(width, height);
    r.render(d, Math.round(width * k), Math.round(height * k), time);
    r.check();
    return await canvasBlob(canvas, type);
  } finally {
    r.dispose();
  }
}

/**
 * Renders off-screen straight onto a 2D canvas: no PNG to encode and decode, so it is much
 * cheaper than renderToBlob when the picture is only drawn again (a tool's background).
 */
export async function renderToCanvas(d: Design, width: number, height: number, time = 0): Promise<HTMLCanvasElement> {
  if (isProStyle(d.style)) await loadProPaint();
  const gl = document.createElement('canvas');
  const r = new Renderer(gl, { preserve: true });
  try {
    const k = r.room(width, height);
    const w = Math.round(width * k), h = Math.round(height * k);
    r.render(d, w, h, time);
    r.check();
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    out.getContext('2d')!.drawImage(gl, 0, 0);
    return out;
  } finally {
    r.dispose();
  }
}

/** Runs work once the browser is idle (or after `timeout` ms), so it does not hold up the page appearing. */
export function whenIdle(work: () => void, timeout = 600): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(work, { timeout });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(work, 200);
  return () => clearTimeout(id);
}

let thumbRenderer: Renderer | null = null;
/**
 * Small preview image, drawn with one shared off-screen context. Rang, Melt and Kasane show a
 * plain ramp until the original drawing code has loaded: await loadProPaint() first if it matters.
 */
export function renderThumb(d: Design, width: number, height: number): string {
  mustRead();
  if (!thumbRenderer || thumbRenderer.lost) thumbRenderer = new Renderer(document.createElement('canvas'), { preserve: true });
  thumbRenderer.render(d, width, height, 0);
  return (thumbRenderer.canvas as HTMLCanvasElement).toDataURL('image/png');
}

/** Best video format this browser can record: WebM where supported, MP4 on Safari. */
export function videoFormat(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const options = [
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
    { mime: 'video/mp4', ext: 'mp4' },
  ];
  return options.find((o) => MediaRecorder.isTypeSupported(o.mime)) ?? null;
}

/**
 * Draws the moments of a gradient video on one canvas. Motion follows the design's Speed slider,
 * starting from `startTime`. With `loop`, the last frame flows into the first, so the video
 * repeats without a jump (for website backgrounds): each frame mixes the picture at t with
 * the picture one video-length earlier, fading from the first to the second over the clip.
 */
export async function gradientClip(d: Design, width: number, height: number, seconds: number, startTime: number, loop = false) {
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
 * Records the moving gradient in real time (a 6 second clip takes 6 seconds), for browsers that
 * cannot encode frame by frame (src/lib/motion/export.ts does that).
 */
export async function recordGradient(
  d: Design, width: number, height: number, seconds: number, startTime: number,
  opts: { loop?: boolean; onProgress: (fraction: number) => void; cancelled: () => boolean },
): Promise<{ blob: Blob; ext: string }> {
  const fmt = videoFormat();
  if (!fmt) throw new Error('This browser cannot record video.');
  mustRead();
  const clip = await gradientClip(d, width, height, seconds, startTime, opts.loop);
  const chunks: Blob[] = [];
  try {
    clip.draw(0);
    const stream = clip.canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: gradientBitrate(clip.width, clip.height) });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise<void>((res) => (rec.onstop = () => res()));
    rec.start(250);
    const t0 = performance.now();
    await new Promise<void>((res, rej) => {
      const tick = (now: number) => {
        const at = Math.max(0, now - t0) / 1000;
        try { clip.draw(Math.min(at, seconds)); } catch (e) { rej(e); return; }
        opts.onProgress(Math.min(1, at / seconds));
        if (at < seconds && !opts.cancelled()) requestAnimationFrame(tick);
        else res();
      };
      requestAnimationFrame(tick);
    });
    rec.stop();
    await done;
    stream.getTracks().forEach((tr) => tr.stop());
  } finally {
    clip.dispose();
  }
  if (opts.cancelled()) throw new DOMException('Export stopped', 'AbortError');
  const blob = new Blob(chunks, { type: fmt.mime.split(';')[0] });
  return { blob: fmt.ext === 'webm' ? await withDuration(blob, seconds) : blob, ext: fmt.ext };
}

/**
 * Browsers leave the duration out of the WebM files they record, so some players show it as
 * unknown and cannot seek. Writes it in; a recording is never lost for want of it.
 */
export async function withDuration(webm: Blob, seconds: number): Promise<Blob> {
  try {
    const { default: fixWebmDuration } = await import('fix-webm-duration');
    return await fixWebmDuration(webm, seconds * 1000, { logger: false });
  } catch {
    return webm;
  }
}

/** Enough for a soft gradient with grain at 30 frames a second, in bits a second. */
export const gradientBitrate = (w: number, h: number) => Math.round(w * h * 30 * 0.12);
