// Draws a screenshot card or a social image on a 2D canvas. Pure drawing: no React, no state,
// so the preview and the export draw exactly the same picture at any size.

export type Mode = 'screenshot' | 'social';
export type Frame = 'none' | 'browser' | 'phone';
export type Ink = 'light' | 'dark';

export interface Shot {
  mode: Mode;
  /** Size id from SIZES. */
  size: string;
  /** Background id from backgrounds.ts. */
  bg: string;
  /** Space around the screenshot or text, 0 to 100. */
  padding: number;
  /** Corner radius of the screenshot, 0 to 100. */
  radius: number;
  /** Shadow under the screenshot, 0 to 100. */
  shadow: number;
  frame: Frame;
  /** Colour of the browser bar or phone body. */
  chrome: Ink;
  title: string;
  subtitle: string;
  align: 'left' | 'center';
  /** Colour of the text. */
  ink: Ink;
  /** A small "Made with Healing Studio" label in the corner. Off unless chosen. */
  badge: boolean;
  /** Screenshot mode: the title and line above the screenshot. Missing in settings saved before it existed. */
  heading?: boolean;
}

export interface Size { id: string; label: string; w: number; h: number }

export const SIZES: Record<Mode, Size[]> = {
  screenshot: [
    { id: 'dribbble', label: 'Dribbble', w: 1600, h: 1200 },
    { id: 'x-post', label: 'X post', w: 1600, h: 900 },
    { id: 'linkedin-post', label: 'LinkedIn post', w: 1200, h: 627 },
    { id: 'square', label: 'Square', w: 1080, h: 1080 },
    { id: 'story', label: 'Story', w: 1080, h: 1920 },
  ],
  social: [
    { id: 'og', label: 'Share card', w: 1200, h: 630 },
    { id: 'x-header', label: 'X header', w: 1500, h: 500 },
    { id: 'linkedin-cover', label: 'LinkedIn cover', w: 1584, h: 396 },
    { id: 'youtube', label: 'YouTube banner', w: 2560, h: 1440 },
    { id: 'square', label: 'Square', w: 1080, h: 1080 },
  ],
};

export const sizeOf = (s: Pick<Shot, 'mode' | 'size'>) => SIZES[s.mode].find((z) => z.id === s.size) ?? SIZES[s.mode][0];

export function defaultShot(): Shot {
  return {
    mode: 'screenshot', size: 'dribbble', bg: 'mesh-gradient', padding: 40, radius: 30, shadow: 50, frame: 'browser', chrome: 'light',
    title: 'Your product name', subtitle: 'One line about what it does', align: 'left', ink: 'light', badge: false,
  };
}

const MODES: Mode[] = ['screenshot', 'social'];
const FRAMES: Frame[] = ['none', 'browser', 'phone'];
const INKS: Ink[] = ['light', 'dark'];
const pct = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100;
const text = (v: unknown) => typeof v === 'string' && v.length <= 200;

/** Settings read back from storage must be whole and in range. */
export function isShot(v: unknown): v is Shot {
  const s = v as Shot;
  return !!s && typeof s === 'object' && MODES.includes(s.mode) && typeof s.size === 'string' && typeof s.bg === 'string'
    && pct(s.padding) && pct(s.radius) && pct(s.shadow) && FRAMES.includes(s.frame) && INKS.includes(s.chrome)
    && text(s.title) && text(s.subtitle) && (s.align === 'left' || s.align === 'center') && INKS.includes(s.ink) && typeof s.badge === 'boolean'
    && (s.heading === undefined || typeof s.heading === 'boolean');
}

export interface Art {
  /** The gradient, already drawn at the canvas size or larger. */
  background: CanvasImageSource | null;
  /** The screenshot (screenshot mode) or the logo (social mode). */
  image: { image: CanvasImageSource; width: number; height: number } | null;
  /** CSS font family for the text. */
  font: string;
  /** Show the empty drop hint when there is no screenshot: the preview does, the export does not. */
  hint: boolean;
}

const INK = { light: '#FFFFFF', dark: '#111114' };

function cover(ctx: CanvasRenderingContext2D, src: CanvasImageSource, W: number, H: number) {
  const sw = (src as HTMLCanvasElement).width, sh = (src as HTMLCanvasElement).height;
  const k = Math.max(W / sw, H / sh);
  ctx.drawImage(src, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The screenshot's frame: where the frame sits, where the picture goes inside it, and their corners. */
function layoutFrame(frame: Frame, aspect: number, boxW: number, boxH: number, radius: number) {
  // Frame size as a share of its width: browser bar height, phone bezel.
  const bar = frame === 'browser' ? 0.045 : 0;
  const bezel = frame === 'phone' ? 0.035 : 0;
  const inner = 1 - 2 * bezel;
  const ratio = 1 / (inner / aspect + bar + 2 * bezel); // frame width / frame height
  const fw = Math.min(boxW, boxH * ratio);
  const fh = fw / ratio;
  const outerR = frame === 'phone' ? fw * 0.13 : (radius / 100) * 0.08 * Math.min(fw, fh) * 2;
  return {
    fw, fh, outerR,
    content: { x: fw * bezel, y: fw * (bar + bezel), w: fw * inner, h: fw * inner / aspect },
    contentR: frame === 'phone' ? Math.max(0, outerR - fw * bezel) : frame === 'browser' ? [0, 0, outerR, outerR] : outerR,
    barH: fw * bar,
  };
}

function wrap(ctx: CanvasRenderingContext2D, words: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of words.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Biggest font size (down to min) at which the text fits in maxLines lines of maxW. */
function fitText(ctx: CanvasRenderingContext2D, words: string, font: (px: number) => string, start: number, min: number, maxW: number, maxLines: number) {
  let px = start;
  for (; px > min; px *= 0.94) {
    ctx.font = font(px);
    const lines = wrap(ctx, words, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { px, lines };
  }
  ctx.font = font(min);
  return { px: min, lines: wrap(ctx, words, maxW).slice(0, maxLines) };
}

export function compose(ctx: CanvasRenderingContext2D, W: number, H: number, s: Shot, art: Art) {
  const S = Math.min(W, H);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (art.background) cover(ctx, art.background, W, H);
  else { ctx.fillStyle = '#888'; ctx.fillRect(0, 0, W, H); }

  if (s.mode === 'screenshot') drawScreenshot(ctx, W, H, S, s, art);
  else drawSocial(ctx, W, H, S, s, art);

  if (s.badge) {
    const px = Math.max(11, S * 0.022);
    ctx.font = `600 ${px}px ${art.font}`;
    const label = 'Made with Healing Studio';
    const tw = ctx.measureText(label).width;
    const ph = px * 2, pw = tw + px * 1.6, m = S * 0.03;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    rounded(ctx, W - m - pw, H - m - ph, pw, ph, ph / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, W - m - pw + px * 0.8, H - m - ph / 2);
  }
  ctx.restore();
}

function drawScreenshot(ctx: CanvasRenderingContext2D, W: number, H: number, S: number, s: Shot, art: Art) {
  const pad = S * (0.03 + (s.padding / 100) * 0.2);
  const boxW = W - 2 * pad;
  let top = pad, boxH = H - 2 * pad;
  // The heading takes the top of the picture; the screenshot fits the rest.
  if (s.heading && (s.title.trim() || s.subtitle.trim())) {
    const used = drawHeading(ctx, W, top, boxW, S, s, art.font);
    top += used + S * 0.05;
    boxH -= used + S * 0.05;
  }
  const img = art.image;
  if (!img) {
    if (!art.hint) return;
    const f = layoutFrame(s.frame, 16 / 10, boxW, boxH, s.radius);
    const x = (W - f.fw) / 2, y = top + (boxH - f.fh) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(2, S * 0.004);
    ctx.setLineDash([S * 0.015, S * 0.012]);
    rounded(ctx, x, y, f.fw, f.fh, s.frame === 'phone' ? f.outerR : Math.max(f.outerR, S * 0.02));
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${S * 0.04}px ${art.font}`;
    ctx.fillText('Drop, paste or choose a screenshot', W / 2, y + f.fh / 2);
    return;
  }

  drawFramed(ctx, img, pad, top, boxW, boxH, S, s);
}

export interface FrameStyle { frame: Frame; chrome: Ink; radius: number; shadow: number }

/**
 * A picture in its frame (browser, phone or none), with corners and shadow, as large as fits the
 * box and centred in it. With `view`, the frame shows only part of a tall picture: a window of
 * the given shape (width / height), `y` from 0 (top) to 1 (bottom); the showcase video scrolls it.
 * Returns where the frame went.
 */
export function drawFramed(
  ctx: CanvasRenderingContext2D, img: NonNullable<Art['image']>, bx: number, by: number, boxW: number, boxH: number, S: number,
  s: FrameStyle, view?: { aspect: number; y: number },
) {
  const shape = view ? Math.max(view.aspect, img.width / img.height) : img.width / img.height;
  const f = layoutFrame(s.frame, shape, boxW, boxH, s.radius);
  const x = bx + (boxW - f.fw) / 2, y = by + (boxH - f.fh) / 2;
  const dark = s.chrome === 'dark';
  // Shadow: drawn under the frame's shape, before anything is clipped.
  if (s.shadow > 0) {
    const k = s.shadow / 100;
    ctx.save();
    ctx.shadowColor = `rgba(0,0,0,${0.12 + 0.33 * k})`;
    ctx.shadowBlur = S * 0.09 * k;
    ctx.shadowOffsetY = S * 0.035 * k;
    ctx.fillStyle = dark ? '#1C1C20' : '#FFFFFF';
    rounded(ctx, x, y, f.fw, f.fh, f.outerR);
    ctx.fill();
    ctx.restore();
  }

  if (s.frame === 'browser') {
    ctx.fillStyle = dark ? '#2A2A2F' : '#F1F1F4';
    rounded(ctx, x, y, f.fw, f.barH + 1, [f.outerR, f.outerR, 0, 0]);
    ctx.fill();
    const r = f.barH * 0.13;
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + f.barH * 0.6 + i * r * 3.2, y + f.barH / 2, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = dark ? '#3A3A40' : '#FFFFFF';
    const aw = f.fw * 0.36, ah = f.barH * 0.56;
    rounded(ctx, x + (f.fw - aw) / 2, y + (f.barH - ah) / 2, aw, ah, ah / 2);
    ctx.fill();
  } else if (s.frame === 'phone') {
    ctx.fillStyle = dark ? '#16161A' : '#E6E6EB';
    rounded(ctx, x, y, f.fw, f.fh, f.outerR);
    ctx.fill();
  }

  ctx.save();
  rounded(ctx, x + f.content.x, y + f.content.y, f.content.w, f.content.h, f.contentR);
  ctx.clip();
  if (view && shape !== img.width / img.height) {
    const sh = img.width / shape;
    ctx.drawImage(img.image, 0, (img.height - sh) * Math.min(1, Math.max(0, view.y)), img.width, sh, x + f.content.x, y + f.content.y, f.content.w, f.content.h);
  } else {
    ctx.drawImage(img.image, x + f.content.x, y + f.content.y, f.content.w, f.content.h);
  }
  ctx.restore();

  if (s.frame === 'phone') {
    // The camera island.
    const iw = f.fw * 0.26, ih = f.fw * 0.075;
    ctx.fillStyle = '#000000';
    rounded(ctx, x + (f.fw - iw) / 2, y + f.content.y + f.fw * 0.03, iw, ih, ih / 2);
    ctx.fill();
  }
  return { x, y, w: f.fw, h: f.fh };
}

/** Title and line centred above the screenshot. Returns the height it took. */
export function drawHeading(ctx: CanvasRenderingContext2D, W: number, top: number, maxW: number, S: number, s: Shot, font: string) {
  ctx.save();
  ctx.fillStyle = INK[s.ink];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let y = top;
  if (s.title.trim()) {
    const t = fitText(ctx, s.title.trim(), (px) => `700 ${px}px ${font}`, S * 0.08, S * 0.035, maxW, 2);
    ctx.font = `700 ${t.px}px ${font}`;
    t.lines.forEach((l, i) => ctx.fillText(l, W / 2, y + t.px * (0.9 + i * 1.1)));
    y += t.lines.length * t.px * 1.1;
  }
  if (s.subtitle.trim()) {
    const px = S * 0.036;
    ctx.font = `500 ${px}px ${font}`;
    ctx.globalAlpha *= 0.88; // multiplied, so a fading heading fades its line too
    const lines = wrap(ctx, s.subtitle.trim(), maxW).slice(0, 2);
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y + px * (1.4 + i * 1.3)));
    y += lines.length * px * 1.3 + px * 0.5;
  }
  ctx.restore();
  return y - top;
}

function drawSocial(ctx: CanvasRenderingContext2D, W: number, H: number, S: number, s: Shot, art: Art) {
  const m = S * (0.07 + (s.padding / 100) * 0.12);
  const maxW = W - 2 * m;
  const centre = s.align === 'center';
  ctx.fillStyle = INK[s.ink];
  ctx.textAlign = centre ? 'center' : 'left';
  ctx.textBaseline = 'alphabetic';
  const tx = centre ? W / 2 : m;

  const title = s.title.trim() ? fitText(ctx, s.title.trim(), (px) => `700 ${px}px ${art.font}`, S * 0.16, S * 0.05, maxW, 2) : null;
  const titleH = title ? title.lines.length * title.px * 1.1 : 0;
  const subPx = S * 0.06;
  ctx.font = `500 ${subPx}px ${art.font}`;
  const sub = s.subtitle.trim() ? wrap(ctx, s.subtitle.trim(), maxW).slice(0, 2) : [];
  const subH = sub.length ? sub.length * subPx * 1.3 + subPx * 0.5 : 0;

  // The logo, at most a fifth of the height, never wider than a third of the width.
  let logo: { w: number; h: number } | null = null;
  if (art.image) {
    const k = Math.min((H * 0.2) / art.image.height, (W * 0.33) / art.image.width);
    logo = { w: art.image.width * k, h: art.image.height * k };
  }
  const gap = S * 0.05;
  const textH = titleH + subH;

  let y: number;
  if (centre) {
    const total = (logo ? logo.h + gap : 0) + textH;
    y = (H - total) / 2;
    if (logo && art.image) { ctx.drawImage(art.image.image, (W - logo.w) / 2, y, logo.w, logo.h); y += logo.h + gap; }
  } else {
    if (logo && art.image) ctx.drawImage(art.image.image, m, m, logo.w, logo.h);
    y = H - m - textH;
    if (logo && y < m + logo.h + gap) y = m + logo.h + gap; // short banners: keep text below the logo
  }

  ctx.fillStyle = INK[s.ink];
  if (title) {
    ctx.font = `700 ${title.px}px ${art.font}`;
    title.lines.forEach((l, i) => ctx.fillText(l, tx, y + title.px * (0.9 + i * 1.1)));
    y += titleH;
  }
  if (sub.length) {
    ctx.font = `500 ${subPx}px ${art.font}`;
    ctx.globalAlpha = 0.88;
    sub.forEach((l, i) => ctx.fillText(l, tx, y + subPx * (1.4 + i * 1.3)));
    ctx.globalAlpha = 1;
  }
}
