// Draws one frame of a showcase video at a given time. Pure drawing on a 2D canvas, so the
// preview, the video export and the GIF export all show exactly the same frames.
import { drawBlurred } from '@/lib/blur';
import { drawPicture } from '@/lib/draw-picture';
import { SCREEN, drawFramed, drawHeading, isPage, type Art, type Shot } from '@/tools/screenshot/compose';
import { between, clamp01, easeInOutCubic, easeInOutSine, easeOutCubic, spring } from './easing';
import { TRANSITION_SECONDS, pictureOf, sceneAt, type Motion, type Scene } from './model';

export interface MotionArt {
  /** The moving gradient at a time, already drawn at the canvas size or larger. */
  background: (time: number) => CanvasImageSource | null;
  /** Pictures added this visit, by index; SVG logos also carry their draw-on frames. */
  images: ((NonNullable<Art['image']> & { strokes?: CanvasImageSource[] }) | null)[];
  /** What a scene in a phone shows instead: samples are made for computers, but for this one (null until it is there). */
  inPhone?: MotionArt['images'][number];
  font: string;
}

/** Just enough of a screenshot-studio Shot to draw headings and frames with the same look. */
const shotOf = (m: Motion, sc: Scene): Shot => ({
  mode: 'screenshot', size: 'x-post', bg: m.bg, padding: 40, radius: 30, shadow: 55, frame: sc.frame, chrome: m.chrome,
  title: sc.title, subtitle: sc.subtitle, align: 'center', ink: m.ink, badge: false, heading: true,
});


/** One scene at progress p (0 to 1) of its own length, on a transparent canvas. */
function drawScene(ctx: CanvasRenderingContext2D, W: number, H: number, m: Motion, sc: Scene, p: number, art: MotionArt) {
  const S = Math.min(W, H);
  const pad = S * 0.08;
  const shot = shotOf(m, sc);
  const at = pictureOf(sc, art.images.length), img = (at >= 0 && sc.frame === 'phone' && art.inPhone !== undefined ? art.inPhone : art.images[at]) ?? null;

  if (sc.template === 'title' || !img) {
    // Words alone, centred: the title rises in, then the line under it.
    const maxW = W - 2 * pad, big = S * 1.6;
    const titleOnly = { ...shot, subtitle: '' }, lineOnly = { ...shot, title: '' };
    // Measure first (drawn invisibly), then draw centred.
    ctx.save();
    ctx.globalAlpha = 0;
    const th = sc.title.trim() ? drawHeading(ctx, W, 0, maxW, big, titleOnly, art.font) : 0;
    const lh = sc.subtitle.trim() ? drawHeading(ctx, W, 0, maxW, big, lineOnly, art.font) : 0;
    ctx.restore();
    const top = (H - th - lh) / 2;
    const a = easeOutCubic(between(p, 0, 0.35));
    const b = easeOutCubic(between(p, 0.15, 0.5));
    if (th) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(0, (1 - a) * S * 0.04);
      drawHeading(ctx, W, top, maxW, big, titleOnly, art.font);
      ctx.restore();
    }
    if (lh) {
      ctx.save();
      ctx.globalAlpha = b;
      ctx.translate(0, (1 - b) * S * 0.03);
      drawHeading(ctx, W, top + th, maxW, big, lineOnly, art.font);
      ctx.restore();
    }
    return;
  }

  if (sc.template.startsWith('logo-')) { drawLogo(ctx, W, H, S, m, sc, p, img, art.font); return; }

  // Pictures: an optional heading at the top, the picture below it.
  let top = pad, boxH = H - 2 * pad;
  if (sc.title.trim() || sc.subtitle.trim()) {
    const h = easeOutCubic(between(p, 0.1, 0.4));
    ctx.save();
    ctx.globalAlpha = h;
    ctx.translate(0, (1 - h) * S * 0.02);
    const used = drawHeading(ctx, W, top, W - 2 * pad, S, shot, art.font);
    ctx.restore();
    top += used + S * 0.04;
    boxH -= used + S * 0.04;
  }
  const boxW = W - 2 * pad;
  const cx = W / 2, cy = top + boxH / 2;
  // Of a whole page the frame shows the first screen, where a scroll begins.
  const first = sc.frame !== 'none' && isPage(img) ? { aspect: SCREEN[sc.frame], y: 0 } : undefined;

  ctx.save();
  switch (sc.template) {
    case 'rise': {
      const e = easeOutCubic(between(p, 0, 0.45));
      ctx.globalAlpha = e;
      ctx.translate(cx, cy + (1 - e) * H * 0.12);
      ctx.scale(0.94 + 0.06 * e, 0.94 + 0.06 * e);
      ctx.translate(-cx, -cy);
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot, first);
      break;
    }
    case 'kenburns': {
      const e = easeInOutSine(p);
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.2));
      ctx.translate(cx + (e - 0.5) * W * 0.03, cy);
      ctx.scale(1 + 0.12 * e, 1 + 0.12 * e);
      ctx.translate(-cx, -cy);
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot, first);
      break;
    }
    case 'scroll': {
      // The frame keeps a screen's shape; the picture scrolls from top to bottom inside it.
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.15));
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot, { aspect: SCREEN[sc.frame], y: easeInOutCubic(between(p, 0.15, 0.9)) });
      break;
    }
    case 'tilt': {
      // A 3D swing faked in 2D: a skew and a squash that settle with a spring.
      const e = spring(between(p, 0, 0.6));
      const k = 1 - clamp01(e);
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.25));
      ctx.translate(cx, cy);
      ctx.rotate(-0.08 * k);
      ctx.transform(1, 0, -0.25 * k, 1, 0, 0);
      ctx.scale(1 - 0.12 * k, 1 - 0.2 * k);
      ctx.translate(-cx, -cy);
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot, first);
      break;
    }
  }
  ctx.restore();
}

// One more scratch canvas for logo effects that mask or light the logo on its own.
const logoLayers = new Map<string, HTMLCanvasElement>();
function logoLayer(W: number, H: number) {
  const key = `${W}x${H}`;
  let c = logoLayers.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H); logoLayers.set(key, c); }
  const l = c.getContext('2d')!;
  l.globalCompositeOperation = 'source-over';
  l.clearRect(0, 0, c.width, c.height);
  return c;
}

/**
 * A logo intro: the logo in the middle (a little above it when there are words), then the name
 * and line rising in under it once the logo has landed.
 */
function drawLogo(ctx: CanvasRenderingContext2D, W: number, H: number, S: number, m: Motion, sc: Scene, p: number, img: NonNullable<MotionArt['images'][number]>, font: string) {
  const words = !!(sc.title.trim() || sc.subtitle.trim());
  const box = S * (words ? 0.34 : 0.46);
  const k = Math.min(box / img.width, box / img.height);
  const w = img.width * k, h = img.height * k;
  const cx = W / 2, cy = H / 2 - (words ? S * 0.1 : 0);
  const x = cx - w / 2, y = cy - h / 2;
  const t = between(p, 0, 0.45); // the logo's own part of the scene

  ctx.save();
  // Draw: the outlines are drawn on, then the logo fills in over them. Without an SVG, a wipe.
  const template = sc.template === 'logo-draw' && !img.strokes?.length ? 'logo-wipe' : sc.template;
  switch (template) {
    case 'logo-draw': {
      const frames = img.strokes!;
      const d = easeInOutCubic(between(p, 0, 0.4));
      const fill = easeOutCubic(between(p, 0.32, 0.5));
      ctx.globalAlpha = 1 - fill;
      drawPicture(ctx, frames[Math.round(d * (frames.length - 1))], x, y, w, h);
      ctx.globalAlpha = fill;
      drawPicture(ctx, img.image, x, y, w, h);
      break;
    }
    case 'logo-pop': {
      const e = spring(t);
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.15));
      ctx.translate(cx, cy);
      ctx.scale(0.55 + 0.45 * e, 0.55 + 0.45 * e);
      ctx.translate(-cx, -cy);
      drawPicture(ctx, img.image, x, y, w, h);
      break;
    }
    case 'logo-wipe': {
      // A soft-edged reveal: the clip grows from the left, the edge fades over a tenth of the width.
      const e = easeInOutCubic(t);
      const edge = w * 0.12;
      const at = x - edge + (w + 2 * edge) * e;
      const mask = ctx.createLinearGradient(at - edge, 0, at, 0);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      const layer = logoLayer(W, H);
      const l = layer.getContext('2d')!;
      drawPicture(l, img.image, x, y, w, h);
      l.globalCompositeOperation = 'destination-in';
      l.fillStyle = mask;
      l.fillRect(0, 0, W, H);
      ctx.drawImage(layer, 0, 0);
      break;
    }
    case 'logo-shine': {
      // The logo fades in, then a band of light crosses it, only where the logo is.
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.2));
      const layer = logoLayer(W, H);
      const l = layer.getContext('2d')!;
      drawPicture(l, img.image, x, y, w, h);
      const s2 = easeInOutSine(between(p, 0.15, 0.7));
      const band = w * 0.35;
      const at = x - band + (w + 2 * band) * s2;
      const g = l.createLinearGradient(at - band, y, at + band, y + h * 0.4);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      l.globalCompositeOperation = 'source-atop';
      l.fillStyle = g;
      l.fillRect(x, y, w, h);
      ctx.drawImage(layer, 0, 0);
      break;
    }
    case 'logo-blur': {
      const e = easeOutCubic(t);
      ctx.globalAlpha = e;
      ctx.translate(cx, cy);
      ctx.scale(1.15 - 0.15 * e, 1.15 - 0.15 * e);
      ctx.translate(-cx, -cy);
      drawBlurred(ctx, img.image, x, y, w, h, (1 - e) * S * 0.04);
      break;
    }
    case 'logo-spin': {
      const e = spring(t);
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.2));
      ctx.translate(cx, cy);
      ctx.rotate((1 - Math.min(1.2, e)) * -Math.PI * 0.75);
      ctx.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e);
      ctx.translate(-cx, -cy);
      drawPicture(ctx, img.image, x, y, w, h);
      break;
    }
  }
  ctx.restore();

  if (words) {
    const a = easeOutCubic(between(p, 0.35, 0.65));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(0, (1 - a) * S * 0.03);
    drawHeading(ctx, W, cy + h / 2 + S * 0.06, W - S * 0.16, S * 1.1, shotOf(m, sc), font);
    ctx.restore();
  }
}

// Two scratch canvases per size, reused frame after frame.
const scratch = new Map<string, [HTMLCanvasElement, HTMLCanvasElement]>();
function layers(W: number, H: number) {
  const key = `${W}x${H}`;
  let pair = scratch.get(key);
  if (!pair) {
    const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    pair = [make(), make()];
    scratch.set(key, pair);
  }
  return pair;
}

/** The whole video at `time` seconds: the moving gradient, then the scene (and the one before, during a transition). */
export function drawMotionFrame(ctx: CanvasRenderingContext2D, W: number, H: number, m: Motion, time: number, art: MotionArt) {
  ctx.clearRect(0, 0, W, H);
  const bg = art.background(time);
  if (bg) {
    const b = bg as HTMLCanvasElement;
    const k = Math.max(W / b.width, H / b.height);
    drawPicture(ctx, bg, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k);
  } else {
    ctx.fillStyle = '#777';
    ctx.fillRect(0, 0, W, H);
  }

  const at = sceneAt(m, time);
  const sc = m.scenes[at.index];
  const into = time - at.start;
  const span = Math.min(TRANSITION_SECONDS, sc.duration / 3);
  const inTransition = at.index > 0 && sc.transition !== 'cut' && into < span;

  const [a, b] = layers(W, H);
  const ca = a.getContext('2d')!, cb = b.getContext('2d')!;
  cb.clearRect(0, 0, W, H);
  drawScene(cb, W, H, m, sc, at.local, art);
  if (!inTransition) { ctx.drawImage(b, 0, 0); return; }

  const prev = m.scenes[at.index - 1];
  ca.clearRect(0, 0, W, H);
  drawScene(ca, W, H, m, prev, 1, art);
  const k = easeInOutCubic(into / span);
  ctx.save();
  switch (sc.transition) {
    case 'fade':
      ctx.globalAlpha = 1 - k; ctx.drawImage(a, 0, 0);
      ctx.globalAlpha = k; ctx.drawImage(b, 0, 0);
      break;
    case 'slide':
      ctx.drawImage(a, -k * W, 0);
      ctx.drawImage(b, (1 - k) * W, 0);
      break;
    case 'zoom': {
      ctx.globalAlpha = 1 - k;
      const s = 1 + 0.15 * k;
      ctx.drawImage(a, (W - W * s) / 2, (H - H * s) / 2, W * s, H * s);
      ctx.globalAlpha = k;
      const t = 0.9 + 0.1 * k;
      ctx.drawImage(b, (W - W * t) / 2, (H - H * t) / 2, W * t, H * t);
      break;
    }
  }
  ctx.restore();
}
