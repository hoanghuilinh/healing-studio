// Mockup scenes: devices placed and tilted on a gradient, drawn onto a 2D canvas.
import { DEVICE_COLOURS, drawDevice, type DeviceColour, type DeviceKind, type Picture } from './devices';
import type { Perspective } from './perspective';

export interface SceneItem {
  device: DeviceKind;
  /** Centre, 0 to 1 of the output. */
  x: number;
  y: number;
  /** Longest side of the device, as a share of the output's shorter side. */
  size: number;
  tilt: number;
  turn: number;
  spin: number;
  /** Which added picture it shows (wraps round when fewer are added). */
  slot: number;
}

export interface MockupScene { id: string; name: string; items: SceneItem[] }

const item = (device: DeviceKind, x: number, y: number, size: number, tilt = 0, turn = 0, spin = 0, slot = 0): SceneItem => ({ device, x, y, size, tilt, turn, spin, slot });

export const SCENES: MockupScene[] = [
  { id: 'phone', name: 'Phone', items: [item('phone', 0.5, 0.5, 0.84)] },
  { id: 'phone-tilted', name: 'Phone, tilted', items: [item('phone', 0.5, 0.5, 0.84, 14, -30, 4)] },
  { id: 'two-phones', name: 'Two phones', items: [item('phone', 0.37, 0.52, 0.78, 0, 24, 0, 0), item('phone', 0.63, 0.48, 0.78, 0, -24, 0, 1)] },
  { id: 'laptop', name: 'Laptop', items: [item('laptop', 0.5, 0.52, 1.05, 0, 0, 0, 0)] },
  { id: 'laptop-tilted', name: 'Laptop, tilted', items: [item('laptop', 0.5, 0.52, 1.0, 16, -26, 0, 0)] },
  { id: 'laptop-and-phone', name: 'Laptop and phone', items: [item('laptop', 0.44, 0.5, 0.98, 0, 0, 0, 0), item('phone', 0.78, 0.6, 0.6, 0, -12, 0, 1)] },
  { id: 'tablet', name: 'Tablet', items: [item('tablet', 0.5, 0.5, 0.86, 10, 18, -4, 0)] },
  { id: 'poster', name: 'Poster', items: [item('poster', 0.5, 0.5, 0.86, 0, -14, 0, 0)] },
  { id: 'business-cards', name: 'Business cards', items: [item('card', 0.42, 0.44, 0.7, 32, 0, -10, 0), item('card', 0.6, 0.58, 0.7, 32, 0, 8, 1)] },
  { id: 'browser', name: 'Browser window', items: [item('browser', 0.5, 0.5, 1.08, 10, -18, 0, 0)] },
];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id) ?? SCENES[0];

export interface MockupSettings {
  scene: string;
  colour: DeviceColour;
  /** Added to every device's own angles, in degrees. */
  tilt: number;
  turn: number;
  spin: number;
  /** 0 to 100. */
  depth: number;
  shadow: number;
  bg: string;
  size: 'landscape' | 'square' | 'portrait' | 'wide';
}

export const OUTPUT_SIZES: Record<MockupSettings['size'], { label: string; w: number; h: number }> = {
  landscape: { label: '4:3', w: 2000, h: 1500 },
  wide: { label: '16:9', w: 1920, h: 1080 },
  square: { label: '1:1', w: 1600, h: 1600 },
  portrait: { label: '4:5', w: 1440, h: 1800 },
};

export function defaultMockup(): MockupSettings {
  return { scene: 'phone-tilted', colour: 'black', tilt: 0, turn: 0, spin: 0, depth: 40, shadow: 55, bg: 'mesh-gradient', size: 'landscape' };
}

const deg = (v: unknown) => typeof v === 'number' && v >= -60 && v <= 60;
const pct = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100;
export function isMockup(v: unknown): v is MockupSettings {
  const m = v as MockupSettings;
  return !!m && typeof m === 'object' && SCENES.some((s) => s.id === m.scene) && DEVICE_COLOURS.some((c) => c.id === m.colour)
    && deg(m.tilt) && deg(m.turn) && deg(m.spin) && pct(m.depth) && pct(m.shadow) && typeof m.bg === 'string' && m.size in OUTPUT_SIZES;
}

/** Which picture a device shows: added pictures in turn, or a sample of the right shape. */
export function pictureFor(it: SceneItem, added: Picture[], samples: { desktop: Picture | null; phone: Picture | null }) {
  if (added.length) return added[it.slot % added.length];
  return it.device === 'phone' || it.device === 'tablet' || it.device === 'card' ? samples.phone : samples.desktop;
}

/** Canvas filters (blur) exist in every current browser but not in Safari before 18. */
let filters: boolean | null = null;
const canFilter = () => {
  if (filters === null) {
    const t = document.createElement('canvas').getContext('2d')!;
    t.filter = 'blur(1px)';
    filters = t.filter === 'blur(1px)';
  }
  return filters;
};

const shadows = new Map<string, HTMLCanvasElement>();
function shadowCanvas(w: number, h: number) {
  const key = `${w}x${h}`;
  let c = shadows.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; shadows.set(key, c); }
  return c;
}

/**
 * The whole scene. `detail` sizes each device's flat picture against its size on screen: 1.5 for
 * exports (sharp when tilted), about 1.1 for the preview (much less to upload to the GPU).
 */
export function drawMockup(
  ctx: CanvasRenderingContext2D, W: number, H: number, m: MockupSettings,
  background: CanvasImageSource | null, picture: (it: SceneItem) => Picture | null, gl: Perspective, detail = 1.5,
) {
  ctx.clearRect(0, 0, W, H);
  if (background) {
    const b = background as HTMLCanvasElement;
    const k = Math.max(W / b.width, H / b.height);
    ctx.drawImage(background, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k);
  }
  const S = Math.min(W, H);
  for (const it of sceneById(m.scene).items) {
    const longest = it.size * S;
    const flat = drawDevice(it.device, m.colour, picture(it), Math.min(2400, Math.round(longest * detail)));
    const width = longest * (flat.width / Math.max(flat.width, flat.height));
    gl.begin(W, H);
    gl.draw(flat, { cx: it.x * W, cy: it.y * H, width, tilt: it.tilt + m.tilt, turn: it.turn + m.turn, spin: it.spin + m.spin, depth: m.depth / 100 });
    if (m.shadow > 0 && canFilter()) {
      // A soft shadow: the tilted device itself, black, blurred and dropped a little. Blurred at
      // a quarter of the size, then scaled up: it is soft anyway, and that is 16 times less work.
      const k = m.shadow / 100;
      const sc = shadowCanvas(Math.ceil(W / 4), Math.ceil(H / 4));
      const sx = sc.getContext('2d')!;
      sx.clearRect(0, 0, sc.width, sc.height);
      sx.filter = `blur(${((S * 0.035 * k) / 4).toFixed(2)}px) brightness(0)`;
      sx.drawImage(gl.canvas, 0, 0, sc.width, sc.height);
      sx.filter = 'none';
      ctx.save();
      ctx.globalAlpha = 0.2 + 0.35 * k;
      ctx.drawImage(sc, 0, S * 0.035 * k, W, H);
      ctx.restore();
    }
    ctx.drawImage(gl.canvas, 0, 0);
  }
}
