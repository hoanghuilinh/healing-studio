// A camera made of arithmetic: a picture of a flat code as somebody takes it by hand. Every number is written down or comes from the seed,
// so that the same call gives the same pixels everywhere. scripts/capture-images.mjs draws the samples of the page that reads codes with it.
export interface Shot {
  /** Pixels a square takes in the middle of the picture. */
  px?: number;
  /** Turned about the axis across, the upright one, and the one that looks into the camera, in degrees. */
  turned?: [number, number, number];
  /** Out of focus, and moved while it was open: how far, and which way in degrees. All in squares. */
  blur?: number;
  moved?: [number, number];
  /** Round a bottle: its radius, as a part of the code's width. */
  round?: number;
  /** How much of the light is there, and in the shade that lies over one half of it. */
  light?: number;
  shade?: number;
  /** A lamp shines in it: where, as a part of the code's width from its middle, and how wide. */
  lamp?: [number, number, number];
  /** Something lies on it: where its middle is, and its width and height. */
  cover?: [number, number, number, number];
  noise?: number;
  /** The colors of paper and ink, and of what lies behind the paper. */
  paper?: number[];
  ink?: number[];
  behind?: number[];
  /** How many squares of paper are around it, and how much of the picture is around that, as a part of its width. */
  margin?: number;
  around?: number;
  /** What is to be seen at a place, in squares from the code's own top left: its color, when it is not that of the paper or the print (`inked`) there; and where in the code it comes from when that has come apart, or null in between. */
  over?: (u: number, v: number, inked: boolean) => number[] | null;
  from?: (u: number, v: number) => [number, number] | null;
}

/** Numbers from 0 to 1, always the same ones for a seed. */
export const chance = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Sharp edges get as many tries inside each pixel as that along a side. */
const FINE = 3;

export function photo({ size, dark }: { size: number; dark: ArrayLike<number | boolean> }, shot: Shot = {}, seed = 1): { data: Uint8ClampedArray; width: number; height: number } {
  const { px = 4, turned = [0, 0, 0], blur = 0.3, moved, round, light = 1, shade, lamp, cover, noise = 4, paper = [255, 255, 255], ink = [0, 0, 0], behind = [175, 165, 150], margin = 4, around = 0.3, over, from: torn } = shot;
  const whole = size + margin * 2, side = whole * px, width = Math.round(side * (1 + around * 2)), height = width, far = side * 2.2, [a, b, c] = turned.map((d) => (d * Math.PI) / 180), next = chance(seed);
  // The three turns as one, by rows.
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  const R = [cb * cc, -cb * sc, sb, sa * sb * cc + ca * sc, -sa * sb * sc + ca * cc, -sa * cb, -ca * sb * cc + sa * sc, ca * sb * sc + sa * cc, ca * cb];
  let picture = new Float32Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let k = 0; k < FINE * FINE; k++) {
    // The ray through this point, to where it meets the paper.
    const X = (x + ((k % FINE) + 0.5) / FINE - width / 2) / far, Y = (y + (Math.floor(k / FINE) + 0.5) / FINE - height / 2) / far, t = (far * R[8]) / (X * R[2] + Y * R[5] + R[8]), P = [X * t, Y * t, t - far];
    let u = (P[0] * R[0] + P[1] * R[3] + P[2] * R[6]) / side, v = (P[0] * R[1] + P[1] * R[4] + P[2] * R[7]) / side;
    if (round) { const s = Math.max(-1, Math.min(1, u / round)); u = round * Math.asin(s); v += 0.1 * (Math.sqrt(1 - s * s) - 1); }
    const p = (u + 0.5) * whole - margin, q0 = (v + 0.5) * whole - margin, spot = torn ? torn(p, q0) : [p, q0], i = spot ? Math.floor(spot[0]) : -99, j = spot ? Math.floor(spot[1]) : -99, on = i >= -margin && j >= -margin && i < size + margin && j < size + margin, inked = i >= 0 && j >= 0 && i < size && j < size && !!dark[j * size + i];
    const covered = cover && Math.abs(u - cover[0]) < cover[2] / 2 && Math.abs(v - cover[1]) < cover[3] / 2, colour = over?.(p, q0, inked) ?? (covered ? [190, 70, 60] : !on ? behind : inked ? ink : paper);
    for (let q = 0; q < 3; q++) picture[(y * width + x) * 3 + q] += colour[q] / (FINE * FINE);
  }
  /** Each point becomes the mean of those along a line, by weight. */
  const spread = (steps: [dx: number, dy: number, weight: number][]) => {
    const out = new Float32Array(picture.length), sum = steps.reduce((all, s) => all + s[2], 0);
    for (const [dx, dy, weight] of steps) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const from = (Math.max(0, Math.min(height - 1, y + dy)) * width + Math.max(0, Math.min(width - 1, x + dx))) * 3, to = (y * width + x) * 3;
      for (let q = 0; q < 3; q++) out[to + q] += (picture[from + q] * weight) / sum;
    }
    picture = out;
  };
  if (moved) { const long = moved[0] * px, way = (moved[1] * Math.PI) / 180, n = Math.max(2, Math.ceil(long * 2)); spread(Array.from({ length: n }, (_, i) => [Math.round(((i + 0.5) / n - 0.5) * long * Math.cos(way)), Math.round(((i + 0.5) / n - 0.5) * long * Math.sin(way)), 1])); }
  const s = blur * px, reach = Math.ceil(s * 3), bell = Array.from({ length: reach * 2 + 1 }, (_, i) => [i - reach, Math.exp(-((i - reach) ** 2) / (2 * s * s))]);
  if (s > 0.05) { spread(bell.map(([d, w]) => [d, 0, w])); spread(bell.map(([d, w]) => [0, d, w])); }
  const data = new Uint8ClampedArray(width * height * 4).fill(255), slope = next() * 2 * Math.PI, cut = (next() - 0.5) * 0.3 * side;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const X = x - width / 2, Y = y - height / 2, at = y * width + x, here = light * (shade !== undefined && X * Math.cos(slope) + Y * Math.sin(slope) > cut ? shade : 1), glow = lamp ? 400 * Math.exp(-(((X / side - lamp[0]) ** 2 + (Y / side - lamp[1]) ** 2) / lamp[2] ** 2)) : 0;
    for (let q = 0; q < 3; q++) data[at * 4 + q] = picture[at * 3 + q] * here + glow + (next() + next() + next() + next() - 2) * 1.73 * noise;
  }
  return { data, width, height };
}

/** What people do to a code when they take a picture of it, and how a page calls it. The numbers differ a little from one picture to the next. */
export const SHOTS: { name: string; shot: (r: () => number) => Shot }[] = [
  { name: 'Out of focus', shot: (r) => ({ blur: 0.55, turned: [r() * 30 - 15, r() * 30 - 15, r() * 40 - 20] }) },
  { name: 'Moved', shot: (r) => ({ px: 5, blur: 0.2, moved: [0.9 + r() * 0.5, r() * 180], turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
  { name: 'From the side', shot: (r) => ({ px: 4.5, turned: [r() * 96 - 48, r() * 96 - 48, r() * 60 - 30] }) },
  { name: 'Round a bottle', shot: (r) => ({ px: 5, round: 0.62 + r() * 0.18, turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
  { name: 'Half in the shade', shot: (r) => ({ px: 5, shade: 0.28 + r() * 0.12, turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
  { name: 'In the dark', shot: (r) => ({ px: 5, light: 0.14 + r() * 0.08, noise: 5, turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
  { name: 'A lamp shines in it', shot: (r) => ({ px: 5, lamp: [r() * 0.5 - 0.25, r() * 0.5 - 0.25, 0.09 + r() * 0.05], turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
  { name: 'Something lies on it', shot: (r) => ({ px: 5, cover: [r() * 0.4 - 0.2, r() * 0.4 - 0.2, 0.19 + r() * 0.08, 0.12 + r() * 0.05], turned: [r() * 36 - 18, r() * 36 - 18, r() * 50 - 25] }) },
];

/* ---------- what happens to a code before anybody takes a picture of it ---------- */

/** A ragged edge: a wave made of a few. */
const ragged = (r: () => number, rough: number) => { const waves = Array.from({ length: 4 }, (_, i) => [r() * 6.28, (i + 1) * (0.5 + r()), rough / (i + 1)]); return (t: number) => waves.reduce((sum, [from, often, high]) => sum + Math.sin(t * often + from) * high, 0); };
/** One of the three corner marks: its middle, and the way out from there. */
const corner = (r: () => number, size: number) => ([[3.5, 3.5, -1, -1], [size - 3.5, 3.5, 1, -1], [3.5, size - 3.5, -1, 1]] as const)[Math.floor(r() * 3)];
const held = (r: () => number): Shot => ({ px: 4 + r() * 2, blur: 0.2 + r() * 0.2, noise: 3 + r() * 3, turned: [r() * 30 - 15, r() * 30 - 15, r() * 50 - 25] });
const TABLE = [175, 165, 150], PEN = [34, 48, 132];

/** Codes that have been through something, and how a page calls it. What is hurt is in another place in each picture. */
export const DAMAGE: { name: string; shot: (r: () => number, size: number) => Shot }[] = [
  { name: 'A corner torn off', shot: (r, size) => {
    const [cx, cy, sx, sy] = corner(r, size), edge = ragged(r, 0.5), lean = r() * 0.6 - 0.3, c = Math.cos(lean + Math.PI / 4), s = Math.sin(lean + Math.PI / 4), far = 1.5 - r() * 4;
    return { ...held(r), over: (u, v) => { const x = (u - cx) * sx, y = (v - cy) * sy, d = x * c + y * s + edge(x * s - y * c) - far; return d > 0 ? TABLE : d > -0.3 && Math.min(u, v) > -4 && Math.max(u, v) < size + 4 ? [226, 222, 214] : null; } };
  } },
  { name: 'A thumb on a corner', shot: (r, size) => {
    const [cx, cy, sx, sy] = corner(r, size), x = cx + sx * r() * 2.5, y = cy + sy * r() * 2.5, wide = 3.4 + r() * 2.2, lean = r() * 0.8 - 0.4, c = Math.cos(lean + Math.PI / 4), s = Math.sin(lean + Math.PI / 4);
    return { ...held(r), over: (u, v) => { const a = (u - x) * sx, b = (v - y) * sy, along = a * c + b * s, side = Math.abs(a * s - b * c), out = along > 0 ? side : Math.hypot(along, side), dim = (out / wide) ** 2 * 40; return out > wide ? null : along > -wide * 0.55 && along < wide * 0.75 && side < wide * 0.62 ? [238 - dim, 196 - dim, 176 - dim] : [214 - dim, 160 - dim, 132 - dim]; } };
  } },
  { name: 'Scribbled over', shot: (r, size) => {
    const [cx, cy] = corner(r, size), lines = Array.from({ length: 3 + Math.floor(r() * 3) }, () => [r() * Math.PI, r() * 5 - 2.5, 0.25 + r() * 0.3, r() * 6.28]);
    return { ...held(r), over: (u, v) => (Math.hypot(u - cx, v - cy) < 6.5 && lines.some(([t, off, wide, from]) => { const along = (u - cx) * Math.cos(t) + (v - cy) * Math.sin(t); return Math.abs((u - cx) * Math.sin(t) - (v - cy) * Math.cos(t) - off - Math.sin(along * 0.7 + from) * 0.7) < wide; }) ? PEN : null) };
  } },
  { name: 'A sticker on it', shot: (r, size) => {
    const share = 0.08 + r() * 0.12, wide = Math.sqrt(share) * size * (0.9 + r() * 0.6), high = (share * size * size) / wide, x = size * (0.2 + r() * 0.6), y = size * (0.2 + r() * 0.6), t = r() * 0.6 - 0.3, c = Math.cos(t), s = Math.sin(t), letters = Array.from({ length: 60 }, () => r() > 0.35);
    return { ...held(r), over: (u, v) => { const a = (u - x) * c + (v - y) * s, b = (v - y) * c - (u - x) * s; if (Math.abs(a) > wide / 2 || Math.abs(b) > high / 2) return null; const line = (b / high + 0.5) * 3; return line % 1 > 0.3 && line % 1 < 0.72 && Math.abs(a) < wide * 0.42 && letters[(Math.floor(line) * 13 + Math.floor((a + wide / 2) / 0.9)) % 60] ? [30, 30, 30] : [250, 214, 70]; } };
  } },
  { name: 'A blot of ink', shot: (r, size) => {
    const wide = size * Math.sqrt((0.08 + r() * 0.12) / Math.PI), x = size * (0.2 + r() * 0.6), y = size * (0.2 + r() * 0.6), edge = ragged(r, 0.14);
    return { ...held(r), over: (u, v) => (Math.hypot(u - x, v - y) < wide * (1 + edge(Math.atan2(v - y, u - x) * 2)) ? [24, 30, 66] : null) };
  } },
  { name: 'Torn in two', shot: (r, size) => {
    const t = r() * Math.PI, c = Math.cos(t), s = Math.sin(t), edge = ragged(r, 0.5), off = (r() - 0.5) * size * 0.4, apart = 0.3 + r() * 0.7, along = r() * 0.8 - 0.4, lean = (r() * 3 - 1.5) * (Math.PI / 180), half = size / 2;
    return { ...held(r), from: (u, v) => {
      const x = u - half, y = v - half, d = x * c + y * s - off + edge(x * s - y * c);
      if (d < 0) return [u, v];
      // The other piece lies a little away, along the tear, and is turned.
      const p = x - c * apart - s * along, q = y - s * apart + c * along, a = p * Math.cos(lean) + q * Math.sin(lean), b = q * Math.cos(lean) - p * Math.sin(lean);
      return a * c + b * s - off + edge(a * s - b * c) < 0 ? null : [a + half, b + half];
    } };
  } },
  { name: 'Faded', shot: (r, size) => {
    const t = r() * 6.28, least = 0.1 + r() * 0.08, most = least + 0.12;
    return { ...held(r), noise: 3, paper: [240, 236, 226], over: (u, v, inked) => { const k = inked ? least + (most - least) * (0.5 + (((u / size - 0.5) * Math.cos(t) + (v / size - 0.5) * Math.sin(t)) / Math.SQRT2)) : 0; return inked ? [240 * (1 - k), 236 * (1 - k), 226 * (1 - k)] : null; } };
  } },
  { name: 'Scratched', shot: (r, size) => {
    const lines = Array.from({ length: 6 + Math.floor(r() * 5) }, () => [r() * Math.PI, (r() - 0.5) * size, 0.08 + r() * 0.2, r() * 6.28]);
    return { ...held(r), over: (u, v, inked) => (inked && lines.some(([t, off, wide, from]) => { const x = u - size / 2, y = v - size / 2; return Math.abs(x * Math.sin(t) - y * Math.cos(t) - off - Math.sin((x * Math.cos(t) + y * Math.sin(t)) * 0.12 + from)) < wide; }) ? [232, 230, 226] : null) };
  } },
];
