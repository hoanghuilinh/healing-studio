// A background that is lighter here than there: a wall in uneven light, a gradient, darker corners. It changes slowly, so a small copy of
// the picture tells what it is everywhere, also behind what stands on it.
import type { Color, Picture } from './cut';

/** Colors in a coarse net over a picture. Each stands in the middle of a square `cell` pixels wide. */
export interface Net { width: number; height: number; cell: number; colors: Float32Array }

const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));

/** Goes over a picture pixel by pixel, and says the color the net has there. */
export function along({ width: gw, height: gh, cell, colors }: Net, w: number, h: number, f: (i: number, r: number, g: number, b: number) => void) {
  const row = new Float32Array(gw * 3);
  for (let y = 0, i = 0; y < h; y++) {
    const fy = clamp((y + 0.5) / cell - 0.5, 0, gh - 1), y0 = Math.floor(fy), y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let g = 0; g < gw * 3; g++) row[g] = colors[y0 * gw * 3 + g] * (1 - ty) + colors[y1 * gw * 3 + g] * ty;
    for (let x = 0; x < w; x++, i++) {
      const fx = clamp((x + 0.5) / cell - 0.5, 0, gw - 1), x0 = Math.floor(fx) * 3, x1 = Math.min(gw * 3 - 3, x0 + 3), tx = fx - x0 / 3;
      f(i, row[x0] * (1 - tx) + row[x1] * tx, row[x0 + 1] * (1 - tx) + row[x1 + 1] * tx, row[x0 + 2] * (1 - tx) + row[x1 + 2] * tx);
    }
  }
}

/** The best line, or curve, through some values: `of` says a few numbers for each place, and the answer is how much of each. */
export function fitted(many: number, of: (at: number) => number[], value: (at: number) => number, worth: (at: number) => number): number[] {
  const n = of(0).length, m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  for (let at = 0; at < many; at++) { const v = of(at), y = value(at), u = worth(at); for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) m[a][b] += v[a] * v[b] * u; m[a][n] += v[a] * y * u; } }
  for (let a = 0; a < n; a++) {
    m[a][a] += 1e-6 * many;
    for (let b = 0; b < n; b++) if (b !== a) { const t = m[b][a] / m[a][a]; for (let k = a; k <= n; k++) m[b][k] -= t * m[a][k]; }
  }
  return m.map((line, a) => line[n] / line[a]);
}

/** Places that have no value get one from those around them: averages of ever larger squares, laid back from the largest to the smallest. */
function filled(values: Float32Array, known: Uint8Array, w: number, h: number): Float32Array {
  const out = values.slice();
  if (w * h < 2) return out;
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2), half = new Float32Array(W * H * 3), has = new Uint8Array(W * H), sum = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * W + (x >> 1); if (known[i]) { sum[j]++; for (let k = 0; k < 3; k++) half[j * 3 + k] += values[i * 3 + k]; } }
  for (let j = 0; j < W * H; j++) if (sum[j]) { has[j] = 1; for (let k = 0; k < 3; k++) half[j * 3 + k] /= sum[j]; }
  const from = has.every(Boolean) ? half : filled(half, has, W, H);
  along({ width: W, height: H, cell: 2, colors: from }, w, h, (i, r, g, b) => { if (!known[i]) { out[i * 3] = r; out[i * 3 + 1] = g; out[i * 3 + 2] = b; } });
  return out;
}

/** The background in a net, if it is another color here than there; null for one that is the same everywhere. `ground` is its most common color. */
export function unevenOf({ width: w, height: h, data: d }: Picture, ground: Color): Net | null {
  const cell = Math.max(1, Math.ceil(Math.max(w, h) / 256)), W = Math.ceil(w / cell), H = Math.ceil(h / cell), n = W * H, small = new Float32Array(n * 3);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x1 = Math.min(w, (X + 1) * cell), y1 = Math.min(h, (Y + 1) * cell), many = (x1 - X * cell) * (y1 - Y * cell), at = (Y * W + X) * 3;
    for (let y = Y * cell; y < y1; y++) for (let x = X * cell; x < x1; x++) { const o = (y * w + x) * 4; small[at] += d[o]; small[at + 1] += d[o + 1]; small[at + 2] += d[o + 2]; }
    for (let k = 0; k < 3; k++) small[at + k] /= many;
  }
  const off = (i: number, r: number, g: number, b: number) => Math.max(Math.abs(small[i * 3] - r), Math.abs(small[i * 3 + 1] - g), Math.abs(small[i * 3 + 2] - b));
  const step = (i: number, j: number) => off(i, small[j * 3], small[j * 3 + 1], small[j * 3 + 2]), rim: number[] = [], known = new Uint8Array(n), row: number[] = [];
  for (let i = 0; i < n; i++) { const x = i % W; if (x === 0 || x === W - 1 || i < W || i >= n - W) { rim.push(i); if (off(i, ...ground) <= 14) { known[i] = 1; row.push(i); } } }
  // From the edges on as far as it changes slowly.
  for (let at = 0; at < row.length; at++) {
    const i = row[at], x = i % W;
    for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j < 0 || j >= n || known[j] || step(i, j) > 4) continue;
      let calm = true; const X = j % W;
      for (let dy = -W; calm && dy <= W; dy += W) for (let dx = -1; dx < 2; dx++) { const q = j + dy + dx; if (q >= 0 && q < n && X + dx >= 0 && X + dx < W && step(j, q) > 6) { calm = false; break; } }
      if (calm) { known[j] = 1; row.push(j); }
    }
  }
  const along = rim.filter((i) => known[i]).map((i) => off(i, ...ground)).sort((a, b) => a - b);
  if (along.length < rim.length * 0.25 || along[Math.floor(along.length * 0.9)] <= 2.5) return null;
  // A curve through all of it. What strays far from that is the shadow of something: it does not count, unless there is a lot of it.
  const place = (i: number) => { const x = ((i % W) / W) * 2 - 1, y = (Math.floor(i / W) / H) * 2 - 1; return [1, x, y, x * x, x * y, y * y]; }, stray = new Float32Array(n);
  let curve: number[][] = [];
  const at = (i: number, k: number) => place(i).reduce((s, v, a) => s + v * curve[k][a], 0);
  for (let turn = 0; turn < 5; turn++) {
    curve = [0, 1, 2].map((k) => fitted(row.length, (q) => place(row[q]), (q) => small[row[q] * 3 + k], (q) => (turn ? 1 / (1 + (stray[row[q]] / 4) ** 2) : 1)));
    for (const i of row) stray[i] = off(i, at(i, 0), at(i, 1), at(i, 2));
  }
  const usual = row.map((i) => stray[i]).sort((a, b) => a - b)[row.length >> 1], most = Math.max(5, usual * 3), out = row.filter((i) => stray[i] > most);
  if (out.length < row.length * 0.3) for (const i of out) known[i] = 0;
  // How much it strays from the curve is carried on to where nothing is known.
  const rest = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) if (known[i]) for (let k = 0; k < 3; k++) rest[i * 3 + k] = small[i * 3 + k] - at(i, k);
  const colors = filled(rest, known, W, H);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) colors[i * 3 + k] += at(i, k);
  return { width: W, height: H, cell, colors };
}
