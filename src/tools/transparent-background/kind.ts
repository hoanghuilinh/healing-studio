// Is it a logo on an even background, or ink on paper? The two are taken out in different ways. And is it a photo, which is neither?
import { groundOf, type Cut, type Picture } from './cut';

export type Kind = 'logo' | 'ink';

/** A small copy, each pixel the mean of those it stands for. */
export function shrunk({ width: w, height: h, data: d }: Picture, most: number): Picture {
  const k = Math.min(1, most / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), out = new Uint8ClampedArray(W * H * 4);
  if (k === 1) return { width: w, height: h, data: d };
  const sum = new Float64Array(W * 4), xs = Int32Array.from({ length: W + 1 }, (_, x) => Math.round((x * w) / W));
  for (let Y = 0; Y < H; Y++) {
    const y0 = Math.round((Y * h) / H), y1 = Math.max(y0 + 1, Math.round(((Y + 1) * h) / H));
    sum.fill(0);
    for (let y = y0; y < y1; y++) for (let X = 0; X < W; X++) for (let o = (y * w + xs[X]) * 4, end = (y * w + Math.max(xs[X] + 1, xs[X + 1])) * 4; o < end; o += 4) { const a = d[o + 3]; sum[X * 4] += d[o] * a; sum[X * 4 + 1] += d[o + 1] * a; sum[X * 4 + 2] += d[o + 2] * a; sum[X * 4 + 3] += a; }
    for (let X = 0; X < W; X++) { const o = (Y * W + X) * 4, a = sum[X * 4 + 3], many = Math.max(1, xs[X + 1] - xs[X]) * (y1 - y0); if (a) for (let c = 0; c < 3; c++) out[o + c] = sum[X * 4 + c] / a; out[o + 3] = a / many; }
  }
  return { width: W, height: H, data: out };
}

const lightOf = (d: ArrayLike<number>, o: number) => (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8;

export function kindOf(picture: Picture): Kind {
  const small = shrunk(picture, 400), { width: w, height: h, data: d } = small, n = w * h, [r, g, b] = groundOf(small), ring: number[] = [];
  for (let i = 0; i < n; i++) { if (d[i * 4 + 3] < 200) return 'logo'; const x = i % w; if (x < 2 || x >= w - 2 || i < 2 * w || i >= n - 2 * w) ring.push(i); }
  // One clean color all around. A scan of white paper has some grain.
  if (ring.filter((i) => Math.max(Math.abs(d[i * 4] - r), Math.abs(d[i * 4 + 1] - g), Math.abs(d[i * 4 + 2] - b)) <= 6).length >= ring.length * 0.97) return 'logo';
  // Paper is the brightest that is near, also where a shadow falls on it. What is much darker than that is ink: thin lines, and not many of them.
  const cell = Math.max(6, Math.ceil(Math.max(w, h) / 24)), W = Math.ceil(w / cell), H = Math.ceil(h / cell), tops = new Float32Array(W * H);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const all: number[] = []; for (let y = Y * cell; y < Math.min(h, (Y + 1) * cell); y++) for (let x = X * cell; x < Math.min(w, (X + 1) * cell); x++) all.push(lightOf(d, (y * w + x) * 4)); tops[Y * W + X] = all.sort((a, b) => a - b)[Math.floor(all.length * 0.8)]; }
  const over = (from: Float32Array, pick: (a: number, b: number) => number) => from.map((v, i) => { const X = i % W, Y = (i / W) | 0; for (let y = Math.max(0, Y - 2); y <= Math.min(H - 1, Y + 2); y++) for (let x = Math.max(0, X - 2); x <= Math.min(W - 1, X + 2); x++) v = pick(v, from[y * W + x]); return v; });
  const paper = over(over(tops, Math.max), Math.min);
  const deep = new Uint16Array(n), inks: number[] = []; let thick = 0;
  for (let i = 0; i < n; i++) if (lightOf(d, i * 4) < paper[Math.floor(((i / w) | 0) / cell) * W + Math.floor((i % w) / cell)] * 0.75) { inks.push(lightOf(d, i * 4)); deep[i] = 1; }
  const dark = inks.length, middle = (all: number[], at = 0.5) => all.sort((a, b) => a - b)[Math.floor(all.length * at)] ?? 0, rim = ring.map((i) => lightOf(d, i * 4));
  if (ring.filter((i) => !deep[i]).length < ring.length * 0.9 || dark < n * 0.0008 || dark > n * 0.3 || middle([...tops]) < 60) return 'logo';
  // Paper has hardly a color of its own; and white letters on gray only make the gray between them look dark.
  if (middle(ring.map((i) => 1 - Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / Math.max(1, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]))) > 0.42 || middle(inks) > middle(rim, 0.1) * 0.9) return 'logo';
  // How far it is to the paper, from each place in the ink.
  const far = (i: number) => (i < 0 || i >= n ? 0 : deep[i]);
  for (let i = 0; i < n; i++) if (deep[i]) deep[i] = Math.min(i % w ? far(i - 1) : 0, far(i - w)) + 1;
  for (let i = n - 1; i >= 0; i--) if (deep[i]) { deep[i] = Math.min(deep[i], ((i + 1) % w ? far(i + 1) : 0) + 1, far(i + w) + 1); if (deep[i] > 6) thick++; }
  return thick > dark * 0.12 ? 'logo' : 'ink';
}

/** Whether what went was no even background: it has a pattern of its own, as the leaves and the ground in a photo, or the edges of the picture stay in part. */
export function isPhoto(given: Picture, made: Cut): boolean {
  const { data: d, width: w, height: h } = shrunk(given, 400), { data: a } = shrunk(made, 400);
  let gone = 0, rough = 0;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const o = (y * w + x) * 4, r = o + 4, b = o + w * 4; if (a[o + 3] || a[r + 3] || a[b + 3]) continue;
    gone++;
    for (let k = 0; k < 3; k++) if (Math.abs(d[o + k] - d[r + k]) > 3 || Math.abs(d[o + k] - d[b + k]) > 3) { rough++; break; }
  }
  return made.plain < 0.97 || rough > gone * 0.12;
}
