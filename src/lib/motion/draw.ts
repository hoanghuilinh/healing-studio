// Draws one frame of a showcase video at a given time. Pure drawing on a 2D canvas, so the
// preview, the video export and the GIF export all show exactly the same frames.
import { drawFramed, drawHeading, type Art, type Shot } from '@/tools/screenshot/compose';
import { between, clamp01, easeInOutCubic, easeInOutSine, easeOutCubic, spring } from './easing';
import { TRANSITION_SECONDS, sceneAt, type Motion, type Scene } from './model';

export interface MotionArt {
  /** The moving gradient at a time, already drawn at the canvas size or larger. */
  background: (time: number) => CanvasImageSource | null;
  /** Pictures added this visit, by index. */
  images: (NonNullable<Art['image']> | null)[];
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
  const img = sc.image >= 0 ? art.images[sc.image] ?? null : null;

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

  ctx.save();
  switch (sc.template) {
    case 'rise': {
      const e = easeOutCubic(between(p, 0, 0.45));
      ctx.globalAlpha = e;
      ctx.translate(cx, cy + (1 - e) * H * 0.12);
      ctx.scale(0.94 + 0.06 * e, 0.94 + 0.06 * e);
      ctx.translate(-cx, -cy);
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot);
      break;
    }
    case 'kenburns': {
      const e = easeInOutSine(p);
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.2));
      ctx.translate(cx + (e - 0.5) * W * 0.03, cy);
      ctx.scale(1 + 0.12 * e, 1 + 0.12 * e);
      ctx.translate(-cx, -cy);
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot);
      break;
    }
    case 'scroll': {
      // The frame keeps a screen's shape; the picture scrolls from top to bottom inside it.
      const aspect = sc.frame === 'phone' ? 9 / 19.5 : 16 / 10;
      ctx.globalAlpha = easeOutCubic(between(p, 0, 0.15));
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot, { aspect, y: easeInOutCubic(between(p, 0.15, 0.9)) });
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
      drawFramed(ctx, img, pad, top, boxW, boxH, S, shot);
      break;
    }
  }
  ctx.restore();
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
    ctx.drawImage(bg, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k);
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
