// Wallpapers: the screen sizes, the settings, and the picture of the devices wearing them.
import { luminance } from '@/engine/color';
import type { StyleId } from '@/data/styles';
import { renderToCanvas } from '@/engine/renderer';
import { drawStill, isPatternBackground, type StillBackground } from '@/lib/pattern-backgrounds';

export type Kind = 'phone' | 'tablet' | 'desktop';
export interface Size { id: string; kind: Kind; label: string; w: number; h: number }

/** Native screen pixels. Each wallpaper is drawn at its own shape, not cropped from another. */
export const SIZES: Size[] = [
  { id: 'iphone-max', kind: 'phone', label: 'iPhone Pro Max', w: 1320, h: 2868 },
  { id: 'iphone-pro', kind: 'phone', label: 'iPhone Pro', w: 1206, h: 2622 },
  { id: 'iphone', kind: 'phone', label: 'iPhone 15 and 16', w: 1179, h: 2556 },
  { id: 'android', kind: 'phone', label: 'Android, Full HD+', w: 1080, h: 2400 },
  { id: 'android-qhd', kind: 'phone', label: 'Android, Quad HD+', w: 1440, h: 3120 },
  { id: 'ipad-13', kind: 'tablet', label: 'iPad 13 inch', w: 2064, h: 2752 },
  { id: 'ipad-11', kind: 'tablet', label: 'iPad 11 inch', w: 1668, h: 2420 },
  { id: 'android-tablet', kind: 'tablet', label: 'Android tablet', w: 1600, h: 2560 },
  { id: 'macbook-14', kind: 'desktop', label: 'MacBook Pro 14 inch', w: 3024, h: 1964 },
  { id: 'full-hd', kind: 'desktop', label: 'Full HD', w: 1920, h: 1080 },
  { id: 'qhd', kind: 'desktop', label: 'Quad HD', w: 2560, h: 1440 },
  { id: '4k', kind: 'desktop', label: '4K', w: 3840, h: 2160 },
  { id: 'ultrawide', kind: 'desktop', label: 'Ultrawide', w: 3440, h: 1440 },
];
export const THIS_DEVICE = 'this-device';

/** The screen this page is on, in real pixels. */
export function thisDevice(): Size | null {
  const w = Math.round(screen.width * devicePixelRatio), h = Math.round(screen.height * devicePixelRatio);
  if (!(w >= 320 && h >= 320 && w <= 8192 && h <= 8192)) return null;
  const touch = navigator.maxTouchPoints > 0;
  const kind: Kind = !touch || w > h * 1.4 ? 'desktop' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';
  return { id: THIS_DEVICE, kind, label: 'This device', w, h };
}

export interface WallSettings {
  bg: string;
  /** Which moment of the moving gradient, 0 to 1. */
  moment: number;
  /** Where in time your own gradient was when it came over from the gradient tool, in seconds. */
  start?: number;
  /** Black laid over the gradient, 0 to 0.7, so icons stand out. */
  dim: number;
  /** Show a clock and a dock in the preview. */
  screen: boolean;
  type: 'jpg' | 'png';
  sizes: string[];
}
/**
 * The sizes ticked first. On a phone or tablet: its own screen, for one picture and not a ZIP; a page
 * about another kind of screen keeps its sizes. On a computer: those of the page, or one of each kind.
 */
export const firstSizes = (page?: { kind: Kind; sizes: string[] }) => {
  const d = thisDevice();
  if (d && d.kind !== 'desktop' && (!page || page.kind === d.kind)) return [SIZES.find((s) => s.w === d.w && s.h === d.h)?.id ?? THIS_DEVICE];
  return page?.sizes ?? [THIS_DEVICE, 'iphone-pro', 'android', 'ipad-11', 'macbook-14', '4k'];
};
export const defaultWall = (bg: string): WallSettings => ({ bg, moment: 0, dim: 0, screen: true, type: 'jpg', sizes: firstSizes() });
export function isWall(v: unknown): v is WallSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  const within = (x: unknown, max: number) => typeof x === 'number' && x >= 0 && x <= max;
  return typeof s.bg === 'string' && within(s.moment, 1) && (s.start === undefined || within(s.start, 1e6)) && within(s.dim, 0.7) && typeof s.screen === 'boolean'
    && (s.type === 'jpg' || s.type === 'png') && Array.isArray(s.sizes) && s.sizes.every((x) => typeof x === 'string');
}

/** Styles whose picture does not change with time: there is no moment to pick. */
export const STILL: ReadonlySet<StyleId> = new Set<StyleId>(['kasane', 'linear', 'radial', 'beehive', 'blocks', 'forms', 'balls', 'skyline', 'mist']);

const SECONDS = 24;
/** One wallpaper, at most as large as the graphics chip can draw. */
export async function drawWallpaper(bg: StillBackground, w: number, h: number, set: Pick<WallSettings, 'moment' | 'dim' | 'start'>): Promise<HTMLCanvasElement> {
  const c = isPatternBackground(bg) ? await drawStill(bg, w, h) : await renderToCanvas(bg.design(), w, h, (set.start ?? 0) + set.moment * SECONDS);
  if (set.dim > 0) {
    const g = c.getContext('2d')!;
    g.fillStyle = `rgb(0 0 0 / ${set.dim})`;
    g.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

/* ---------- preview ---------- */

export const SCENE = { w: 1600, h: 1000 };
/** Where each screen sits in the scene. */
export const SCREENS: Record<Kind, { x: number; y: number; w: number; h: number; r: number; edge: number }> = {
  desktop: { x: 40, y: 40, w: 1300, h: 813, r: 18, edge: 16 },
  tablet: { x: 960, y: 420, w: 370, h: 520, r: 26, edge: 14 },
  phone: { x: 1358, y: 440, w: 230, h: 500, r: 38, edge: 9 },
};
export type Pictures = Record<Kind, HTMLCanvasElement>;

/** White or near black, whichever stands out more from that part of the picture. */
function inkOver(pic: HTMLCanvasElement, x: number, y: number, w: number, h: number): string {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(pic, x * pic.width, y * pic.height, w * pic.width, h * pic.height, 0, 0, 8, 8);
  const px = g.getImageData(0, 0, 8, 8).data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) sum += luminance(`#${[px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
  return sum / 64 > 0.36 ? '#17141F' : '#FFFFFF';
}

export function drawScene(g: CanvasRenderingContext2D, pics: Pictures, withScreen: boolean, font: string) {
  g.clearRect(0, 0, SCENE.w, SCENE.h);
  for (const kind of ['desktop', 'tablet', 'phone'] as const) {
    const s = SCREENS[kind], pic = pics[kind];
    g.save();
    g.shadowColor = 'rgb(0 0 0 / 0.35)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
    g.fillStyle = '#141216';
    g.beginPath(); g.roundRect(s.x - s.edge, s.y - s.edge, s.w + s.edge * 2, s.h + s.edge * 2, s.r + s.edge * 0.8); g.fill();
    g.restore();
    g.save();
    g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, s.r); g.clip();
    g.drawImage(pic, s.x, s.y, s.w, s.h);
    if (withScreen) {
      if (kind === 'desktop') {
        g.fillStyle = inkOver(pic, 0.8, 0, 0.2, 0.06);
        g.font = `500 19px ${font}`; g.textAlign = 'right';
        g.fillText('Tue 9:41', s.x + s.w - 20, s.y + 29);
        // A dock: plain tiles, far enough left to clear the tablet.
        const n = 7, t = 50, gap = 14, dw = n * t + (n + 1) * gap, dx = s.x + 240, dy = s.y + s.h - t - gap * 2 - 14;
        const tint = inkOver(pic, 0.15, 0.88, 0.45, 0.1) === '#FFFFFF' ? '255 255 255' : '23 20 31';
        g.fillStyle = `rgb(${tint} / 0.24)`; g.beginPath(); g.roundRect(dx, dy, dw, t + gap * 2, 22); g.fill();
        g.fillStyle = `rgb(${tint} / 0.6)`;
        for (let i = 0; i < n; i++) { g.beginPath(); g.roundRect(dx + gap + i * (t + gap), dy + gap, t, t, 13); g.fill(); }
      } else {
        g.fillStyle = inkOver(pic, 0.15, 0.08, 0.7, 0.2);
        g.textAlign = 'center';
        const cx = s.x + s.w / 2, k = kind === 'phone' ? 1 : 1.2;
        g.font = `500 ${15 * k}px ${font}`; g.fillText('Tuesday 9 June', cx, s.y + 78 * k);
        g.font = `600 ${70 * k}px ${font}`; g.fillText('9:41', cx, s.y + 146 * k);
        if (kind === 'phone') { g.fillStyle = '#000000'; g.beginPath(); g.roundRect(cx - 33, s.y + 12, 66, 20, 10); g.fill(); }
      }
    }
    g.restore();
  }
}
