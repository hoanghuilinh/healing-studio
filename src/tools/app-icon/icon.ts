// Draws an app icon or favicon on a 2D canvas, and lists the files each platform wants.
import { drawPicture } from '@/lib/draw-picture';

export type IconShape = 'squircle' | 'rounded' | 'circle' | 'square';
export type Tint = 'none' | 'white' | 'black';

export interface IconSettings {
  bg: string;
  shape: IconShape;
  /** Logo size, 0 to 100. */
  logoSize: number;
  tint: Tint;
  /** Soft shadow under the logo. */
  shadow: boolean;
  /** A light sheen across the top, like glass. */
  glass: boolean;
  /** Letters drawn when there is no logo. */
  letters: string;
  /** What the app is called, in the web manifest and in the names of the files. */
  app?: string;
}
export const APP_MAX = 40;

export function defaultIcon(): IconSettings {
  return { bg: 'mesh-gradient', shape: 'squircle', logoSize: 55, tint: 'none', shadow: true, glass: false, letters: 'Hs' };
}

const SHAPES: IconShape[] = ['squircle', 'rounded', 'circle', 'square'];
export function isIcon(v: unknown): v is IconSettings {
  const s = v as IconSettings;
  return !!s && typeof s === 'object' && typeof s.bg === 'string' && SHAPES.includes(s.shape) && typeof s.logoSize === 'number'
    && s.logoSize >= 0 && s.logoSize <= 100 && ['none', 'white', 'black'].includes(s.tint) && typeof s.shadow === 'boolean'
    && typeof s.glass === 'boolean' && typeof s.letters === 'string' && s.letters.length <= 3
    && (s.app === undefined || (typeof s.app === 'string' && s.app.length <= APP_MAX));
}

/** The outline of a shape in a square at (x, y) of size s. Squircle: a superellipse, as on iOS and macOS. */
export function shapePath(ctx: CanvasRenderingContext2D, shape: IconShape, x: number, y: number, s: number) {
  ctx.beginPath();
  if (shape === 'square') ctx.rect(x, y, s, s);
  else if (shape === 'rounded') ctx.roundRect(x, y, s, s, s * 0.225);
  else if (shape === 'circle') ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
  else {
    const n = 5, r = s / 2, cx = x + r, cy = y + r;
    for (let i = 0; i <= 256; i++) {
      const t = (i / 256) * Math.PI * 2;
      const c = Math.cos(t), sn = Math.sin(t);
      const px = cx + r * Math.sign(c) * Math.abs(c) ** (2 / n);
      const py = cy + r * Math.sign(sn) * Math.abs(sn) ** (2 / n);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
}

export interface IconArt {
  background: CanvasImageSource | null;
  logo: { image: CanvasImageSource; width: number; height: number } | null;
  font: string;
}

/** A logo drawn in one colour: its shape, filled. */
function tinted(logo: NonNullable<IconArt['logo']>, w: number, h: number, colour: string) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  drawPicture(g, logo.image, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/**
 * The icon in a square of size s at (x, y). shape 'square' fills it edge to edge, as iOS and
 * Android want (they cut the shape themselves); other shapes leave the corners clear.
 */
export function drawIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, set: IconSettings, art: IconArt, shape: IconShape = set.shape) {
  ctx.save();
  shapePath(ctx, shape, x, y, s);
  ctx.clip();
  drawBack(ctx, x, y, s, art);
  drawMark(ctx, x, y, s, set, art);
  if (set.glass) drawGlass(ctx, x, y, s);
  ctx.restore();
}

function drawBack(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, art: IconArt) {
  if (art.background) {
    const src = art.background as HTMLCanvasElement;
    const k = Math.max(s / src.width, s / src.height);
    drawPicture(ctx, src, x + (s - src.width * k) / 2, y + (s - src.height * k) / 2, src.width * k, src.height * k);
  } else {
    ctx.fillStyle = '#888';
    ctx.fillRect(x, y, s, s);
  }
}

/** The logo or the letters, in the middle of the square. */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, set: IconSettings, art: IconArt) {
  const box = s * (0.25 + (set.logoSize / 100) * 0.6);
  if (set.shadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = s * 0.04;
    ctx.shadowOffsetY = s * 0.015;
  }
  if (art.logo) {
    const k = Math.min(box / art.logo.width, box / art.logo.height);
    const w = art.logo.width * k, h = art.logo.height * k;
    const src = set.tint === 'none' ? art.logo.image : tinted(art.logo, w * 2, h * 2, set.tint === 'white' ? '#FFFFFF' : '#111114');
    drawPicture(ctx, src, x + (s - w) / 2, y + (s - h) / 2, w, h);
  } else if (set.letters.trim()) {
    ctx.fillStyle = set.tint === 'black' ? '#111114' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = set.letters.trim();
    let px = box * (letters.length > 1 ? 0.72 : 0.9);
    ctx.font = `700 ${px}px ${art.font}`;
    const w = ctx.measureText(letters).width;
    if (w > box) { px *= box / w; ctx.font = `700 ${px}px ${art.font}`; }
    ctx.fillText(letters, x + s / 2, y + s / 2 + px * 0.04);
  }
  ctx.shadowColor = 'transparent';
}

function drawGlass(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + s * 0.6);
  g.addColorStop(0, 'rgba(255,255,255,0.38)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, s, s * 0.6);
}

export type Layer = 'background' | 'foreground' | 'monochrome';

/**
 * One layer of an Android adaptive icon. A launcher shows the middle 72 of its 108 units and cuts
 * the shape itself, so the logo is as large in there as it is in the preview. `part`: how much is sure to be seen.
 */
export function drawLayer(ctx: CanvasRenderingContext2D, size: number, layer: Layer, set: IconSettings, art: IconArt, part = 72 / 108) {
  const seen = size * part, at = (size - seen) / 2;
  if (layer === 'background') {
    drawBack(ctx, 0, 0, size, art);
    if (set.glass) {
      drawGlass(ctx, 0, at, size);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(0, 0, size, at);
    }
    return;
  }
  // Themed icons take only the shape of this layer: a plain colour, no shadow.
  drawMark(ctx, at, at, seen, layer === 'monochrome' ? { ...set, tint: 'white', shadow: false } : set, art);
}

/** The icon of a site that is installed on a phone, in one picture: a circle of 80% of it is sure to be seen. */
export function drawInstalled(ctx: CanvasRenderingContext2D, size: number, set: IconSettings, art: IconArt) {
  for (const layer of ['background', 'foreground'] as const) drawLayer(ctx, size, layer, set, art, 0.8);
}

/** macOS: the icon body sits inside the 1024 grid (824 wide) with a drop shadow, as in Apple's template. */
export function drawMacIcon(ctx: CanvasRenderingContext2D, size: number, set: IconSettings, art: IconArt) {
  const body = size * (824 / 1024), at = (size - body) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = size * 0.03;
  ctx.shadowOffsetY = size * 0.01;
  ctx.fillStyle = '#000';
  shapePath(ctx, 'squircle', at, at, body);
  ctx.fill();
  ctx.restore();
  drawIcon(ctx, at, at, body, set, art, 'squircle');
}

/** Shapes that phones cut an adaptive icon to. The tool shows the logo in each of them. */
export const MASKS = [{ id: 'circle', label: 'Circle' }, { id: 'squircle', label: 'Squircle' }, { id: 'teardrop', label: 'Teardrop' }] as const;

/** The adaptive icon as a phone shows it: the middle of its two layers, cut to a shape. */
export function drawMasked(ctx: CanvasRenderingContext2D, size: number, mask: (typeof MASKS)[number]['id'], set: IconSettings, art: IconArt) {
  ctx.save();
  if (mask === 'teardrop') {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, [size / 2, size / 2, size * 0.1, size / 2]);
  } else shapePath(ctx, mask, 0, 0, size);
  ctx.clip();
  ctx.translate(-size / 4, -size / 4);
  drawLayer(ctx, size * 1.5, 'background', set, art);
  drawLayer(ctx, size * 1.5, 'foreground', set, art);
  ctx.restore();
}

export type Platform = 'web' | 'ios' | 'android' | 'macos';
export const PLATFORMS: { id: Platform; label: string; hint: string }[] = [
  { id: 'web', label: 'Web', hint: 'favicon.ico, PNG icons, apple-touch-icon, web manifest' },
  { id: 'ios', label: 'iOS', hint: '1024 App Store icon, square (iOS rounds it)' },
  { id: 'android', label: 'Android', hint: 'Adaptive icon, launcher icons for each density, Play Store 512' },
  { id: 'macos', label: 'macOS', hint: 'App icon on Apple\u2019s grid, 16 to 1024' },
];

/** Each file to make: its path in the ZIP, its size, and how it is drawn. */
export interface IconFile { path: string; size: number; kind: 'shape' | 'round' | 'full' | 'installed' | 'mac' | Layer; /** No alpha channel (the App Store refuses one). */ opaque?: boolean }

/** Xcode takes these folders as they are. */
const IOS = 'ios/AppIcon.appiconset', MACOS = 'macos/AppIcon.appiconset';

/** `mono`: with the layer for themed icons, which suits letters; a logo's outline may be a plain block. */
export function filesFor(platforms: Platform[], mono = true): IconFile[] {
  const out: IconFile[] = [];
  if (platforms.includes('web')) {
    out.push(
      { path: 'web/icon-192.png', size: 192, kind: 'shape' },
      { path: 'web/icon-512.png', size: 512, kind: 'shape' },
      { path: 'web/icon-maskable-512.png', size: 512, kind: 'installed', opaque: true },
      { path: 'web/apple-touch-icon.png', size: 180, kind: 'full' },
      { path: 'web/favicon-32.png', size: 32, kind: 'shape' },
    );
  }
  if (platforms.includes('ios')) out.push({ path: `${IOS}/AppIcon-1024.png`, size: 1024, kind: 'full', opaque: true });
  if (platforms.includes('android')) {
    out.push({ path: 'android/play-store-512.png', size: 512, kind: 'full' });
    for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]] as const) {
      out.push({ path: `android/mipmap-${d}/ic_launcher.png`, size: s, kind: 'shape' }, { path: `android/mipmap-${d}/ic_launcher_round.png`, size: s, kind: 'round' });
      for (const layer of ['background', 'foreground', ...(mono ? ['monochrome'] as const : [])] as const) {
        out.push({ path: `android/mipmap-${d}/ic_launcher_${layer}.png`, size: (s * 108) / 48, kind: layer });
      }
    }
  }
  if (platforms.includes('macos')) {
    for (const s of [16, 32, 64, 128, 256, 512, 1024]) out.push({ path: `${MACOS}/icon-${s}.png`, size: s, kind: 'mac' });
  }
  return out;
}

const HEAD = `<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
`;
const json = (v: object) => JSON.stringify(v, null, 2);
/** What makes a folder of pictures an icon in the asset catalog of Xcode. */
const catalog = (images: object[]) => json({ images, info: { author: 'xcode', version: 1 } });

/** The files beside the pictures, which tell a browser, Android and Xcode what each of them is for. */
export function notesFor(platforms: Platform[], name: string, mono = true): { path: string; kind: 'HTML' | 'JSON' | 'XML'; text: string }[] {
  const of = <T,>(p: Platform, notes: T[]) => (platforms.includes(p) ? notes : []);
  return [
    ...of('web', [
      { path: 'web/head.html', kind: 'HTML' as const, text: HEAD },
      // Chrome offers to install a site only when this says where it starts.
      { path: 'web/site.webmanifest', kind: 'JSON' as const, text: json({
        name, short_name: name, start_url: '/', display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      }) },
    ]),
    ...of('ios', [{ path: `${IOS}/Contents.json`, kind: 'JSON' as const, text: catalog([{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }]) }]),
    // Android 8 and later build the icon from its layers.
    ...of('android', ['ic_launcher', 'ic_launcher_round'].map((file) => ({ path: `android/mipmap-anydpi-v26/${file}.xml`, kind: 'XML' as const, text: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
${mono ? '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />\n' : ''}</adaptive-icon>
` }))),
    // A size on ordinary screens is half of one on Retina screens: 32 pixels are 32 points, and 16 of them sharper.
    ...of('macos', [{ path: `${MACOS}/Contents.json`, kind: 'JSON' as const, text: catalog([16, 32, 128, 256, 512].flatMap((s) => [1, 2].map((k) => ({ filename: `icon-${s * k}.png`, idiom: 'mac', scale: `${k}x`, size: `${s}x${s}` })))) }]),
  ];
}
