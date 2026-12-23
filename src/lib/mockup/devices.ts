// Devices drawn flat with canvas 2D, ready to be tilted in perspective (perspective.ts).
// All are made up shapes, not any brand's product: no licence or trademark to worry about.
import { drawPicture } from '@/lib/draw-picture';

export type DeviceKind = 'phone' | 'laptop' | 'tablet' | 'poster' | 'card' | 'browser';
export type DeviceColour = 'black' | 'silver' | 'white' | 'blush';

export const DEVICE_COLOURS: { id: DeviceColour; label: string; body: string; edge: string }[] = [
  { id: 'black', label: 'Black', body: '#18181C', edge: '#2C2C32' },
  { id: 'silver', label: 'Silver', body: '#D9DBE0', edge: '#BFC2C9' },
  { id: 'white', label: 'White', body: '#F4F4F6', edge: '#DADADF' },
  { id: 'blush', label: 'Blush', body: '#E9C9C4', edge: '#D4ADA7' },
];

/** The shape of each device's screen (width / height). */
export const DEVICES: Record<DeviceKind, { label: string; screen: number }> = {
  phone: { label: 'Phone', screen: 9 / 19.5 },
  laptop: { label: 'Laptop', screen: 16 / 10 },
  tablet: { label: 'Tablet', screen: 3 / 4 },
  poster: { label: 'Poster', screen: 2 / 3 },
  card: { label: 'Card', screen: 85 / 55 },
  browser: { label: 'Browser', screen: 16 / 10 },
};

/** A whole device, in units where its screen is 1 wide. */
export function deviceSize(kind: DeviceKind): [number, number] {
  const tall = 1 / DEVICES[kind].screen;
  const sizes: Record<DeviceKind, [number, number]> = {
    phone: [1.08, tall + 0.08],
    laptop: [1.36, tall + 0.16],
    tablet: [1.1, tall + 0.1],
    poster: [1.16, tall + 0.16],
    card: [1, tall],
    browser: [1, tall + 0.06],
  };
  return sizes[kind];
}

export interface Picture { image: CanvasImageSource; width: number; height: number }

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The picture covering a box, centred (a screen shows the top of a tall screenshot, like a phone). */
function cover(ctx: CanvasRenderingContext2D, pic: Picture | null, x: number, y: number, w: number, h: number, top = false) {
  if (!pic) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#E9ECF5');
    g.addColorStop(1, '#C9D0E3');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    return;
  }
  const k = Math.max(w / pic.width, h / pic.height);
  const sw = w / k, sh = h / k;
  drawPicture(ctx, pic.image, x, y, w, h, [(pic.width - sw) / 2, top ? 0 : (pic.height - sh) / 2, sw, sh]);
}

/** A soft reflection across a screen: what makes it read as glass. */
function glare(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.7, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.10)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  g.addColorStop(0.46, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/**
 * Draws a device holding a picture on a new canvas whose longest side is `size` px, with
 * transparent space around it. Returns the canvas.
 */
export function drawDevice(kind: DeviceKind, colour: DeviceColour, pic: Picture | null, size: number): HTMLCanvasElement {
  const c = DEVICE_COLOURS.find((x) => x.id === colour) ?? DEVICE_COLOURS[0];
  const screen = DEVICES[kind].screen;
  const [uw, uh] = deviceSize(kind);
  const k = size / Math.max(uw, uh);
  const W = Math.round(uw * k), H = Math.round(uh * k);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const sw = k; // screen width in px

  switch (kind) {
    case 'phone': {
      const bez = (W - sw) / 2, r = W * 0.16;
      rr(ctx, 0, 0, W, H, r); ctx.fillStyle = c.edge; ctx.fill();
      rr(ctx, W * 0.008, W * 0.008, W * 0.984, H - W * 0.016, r * 0.97); ctx.fillStyle = c.body; ctx.fill();
      const x = bez, y = bez, h = H - 2 * bez;
      ctx.save(); rr(ctx, x, y, sw, h, r - bez); ctx.clip(); cover(ctx, pic, x, y, sw, h, true); glare(ctx, x, y, sw, h); ctx.restore();
      const iw = W * 0.28, ih = W * 0.085;
      rr(ctx, (W - iw) / 2, y + W * 0.03, iw, ih, ih / 2); ctx.fillStyle = '#050506'; ctx.fill();
      break;
    }
    case 'laptop': {
      // The lid, with a thin bezel and a camera, then the base seen from the front.
      const lidW = sw * 1.06, lidH = sw / screen + sw * 0.08, lx = (W - lidW) / 2;
      rr(ctx, lx, 0, lidW, lidH, sw * 0.03); ctx.fillStyle = '#0D0D10'; ctx.fill();
      const x = lx + sw * 0.03, y = sw * 0.035, h = sw / screen;
      ctx.save(); rr(ctx, x, y, sw, h, sw * 0.006); ctx.clip(); cover(ctx, pic, x, y, sw, h, true); glare(ctx, x, y, sw, h); ctx.restore();
      ctx.fillStyle = '#26262B'; ctx.beginPath(); ctx.arc(W / 2, sw * 0.017, sw * 0.004, 0, Math.PI * 2); ctx.fill();
      const by = lidH, bh = H - lidH;
      ctx.beginPath();
      ctx.moveTo(0, by); ctx.lineTo(W, by); ctx.lineTo(W - W * 0.02, by + bh * 0.75); ctx.quadraticCurveTo(W / 2, by + bh * 1.05, W * 0.02, by + bh * 0.75); ctx.closePath();
      ctx.fillStyle = c.body; ctx.fill();
      rr(ctx, W * 0.42, by, W * 0.16, bh * 0.22, [0, 0, bh * 0.2, bh * 0.2]); ctx.fillStyle = c.edge; ctx.fill();
      break;
    }
    case 'tablet': {
      const bez = (W - sw) / 2, r = W * 0.06;
      rr(ctx, 0, 0, W, H, r); ctx.fillStyle = c.edge; ctx.fill();
      rr(ctx, W * 0.006, W * 0.006, W * 0.988, H - W * 0.012, r * 0.95); ctx.fillStyle = c.body; ctx.fill();
      const h = H - 2 * bez;
      ctx.save(); rr(ctx, bez, bez, sw, h, r * 0.4); ctx.clip(); cover(ctx, pic, bez, bez, sw, h, true); glare(ctx, bez, bez, sw, h); ctx.restore();
      break;
    }
    case 'poster': {
      // A thin frame, then a white mount around the picture.
      const f = W * 0.025;
      ctx.fillStyle = colour === 'white' || colour === 'silver' ? c.edge : c.body; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FBFBF8'; ctx.fillRect(f, f, W - 2 * f, H - 2 * f);
      const x = (W - sw) / 2, y = (H - sw / screen) / 2;
      cover(ctx, pic, x, y, sw, sw / screen);
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(f, f, W - 2 * f, H - 2 * f);
      break;
    }
    case 'card': {
      ctx.save(); rr(ctx, 0, 0, W, H, W * 0.03); ctx.clip();
      ctx.fillStyle = c.body; ctx.fillRect(0, 0, W, H);
      cover(ctx, pic, 0, 0, W, H);
      ctx.restore();
      break;
    }
    case 'browser': {
      const bar = sw * 0.06, r = sw * 0.02;
      rr(ctx, 0, 0, W, H, r); ctx.fillStyle = colour === 'black' ? '#2A2A2F' : '#F1F1F4'; ctx.fill();
      ['#FF5F57', '#FEBC2E', '#28C840'].forEach((dot, i) => { ctx.fillStyle = dot; ctx.beginPath(); ctx.arc(bar * 0.6 + i * bar * 0.42, bar / 2, bar * 0.13, 0, Math.PI * 2); ctx.fill(); });
      ctx.save(); rr(ctx, 0, bar, W, H - bar, [0, 0, r, r]); ctx.clip(); cover(ctx, pic, 0, bar, W, H - bar, true); ctx.restore();
      break;
    }
  }
  return canvas;
}
