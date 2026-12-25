// Takes ink off its paper: a signature, a sketch or a stamp, out of a photo or a scan. Paper is only as white as the light that falls on
// it, so that light is found first, and what is darker than it is ink. Nothing here needs a page: a worker runs it.
import type { Color, Cut, Picture, Spot } from './cut';
import { linesIn, takeLine } from './lines';

export interface InkWish {
  /** How much darker than its paper something has to be, 0 to 100. 50 is as measured. */
  reach: number;
  /** The ink has one color, or each place its own; null: as it looks. */
  one: boolean | null;
  /** Straight lines stay: the one somebody signed on, or a box. */
  lines: boolean;
  spots: Spot[];
}

const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));
const lightOf = (d: ArrayLike<number>, o: number) => (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8;

/** What bare paper looks like in each cell of a coarse net over the picture. */
function paperOf({ width: w, height: h, data: d }: Picture, cell: number, gw: number, gh: number): Float32Array {
  // Room around it, as the paper goes on there: else what is left of a shadow at the edge counts as ink.
  const r = 3, m = 2 * r, W = gw + 2 * m, H = gh + 2 * m, bins = new Int32Array(256);
  let net = new Float32Array(W * H * 3);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x1 = Math.min(w, (gx + 1) * cell), y1 = Math.min(h, (gy + 1) * cell), sum = [0, 0, 0];
    let many = 0;
    bins.fill(0);
    for (let y = gy * cell; y < y1; y++) for (let x = gx * cell; x < x1; x++) { bins[lightOf(d, (y * w + x) * 4)]++; many++; }
    // Its brightest quarter.
    let left = many * 0.25, l = 255; while (l > 0 && (left -= bins[l]) > 0) l--;
    many = 0;
    for (let y = gy * cell; y < y1; y++) for (let x = gx * cell; x < x1; x++) { const o = (y * w + x) * 4; if (lightOf(d, o) >= l) { many++; for (let k = 0; k < 3; k++) sum[k] += d[o + k]; } }
    for (let k = 0; k < 3; k++) net[((gy + m) * W + gx + m) * 3 + k] = sum[k] / many;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const at = (clamp(y, m, H - m - 1) * W + clamp(x, m, W - m - 1)) * 3; for (let k = 0; k < 3; k++) net[(y * W + x) * 3 + k] = net[at + k]; }
  const over = (r: number, put: (at: number, k: number) => number) => { const out = new Float32Array(net.length); for (let y = r; y < H - r; y++) for (let x = r; x < W - r; x++) for (let k = 0; k < 3; k++) out[(y * W + x) * 3 + k] = put(y * W + x, k); net = out; };
  const most = (sign: number) => (at: number, k: number) => { let v = -Infinity; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) v = Math.max(v, net[(at + dy * W + dx) * 3 + k] * sign); return v * sign; };
  // Where ink fills a cell, the paper around it tells how bright it would be there: first the brightest near, then the darkest of those. All of it gets smooth then.
  over(r, most(1)); over(m, most(-1));
  const out = new Float32Array(gw * gh * 3), at = (x: number, y: number, k: number) => net[((clamp(y, 0, gh - 1) + m) * W + clamp(x, 0, gw - 1) + m) * 3 + k];
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) for (let k = 0; k < 3; k++) { let v = 0; for (let dy = -2; dy < 3; dy++) for (let dx = -2; dx < 3; dx++) v += at(x + dx, y + dy, k) * (3 - Math.abs(dx)) * (3 - Math.abs(dy)); out[(y * gw + x) * 3 + k] = v / 81; }
  return out;
}

export function ink(picture: Picture, wish: InkWish): Cut & { /** It has several colors. */ many: boolean; /** How many straight lines there are. */ lines: number } {
  const { width: w, height: h, data: d } = picture, n = w * h, cell = Math.max(4, Math.ceil(Math.max(w, h) / 80)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), paper = paperOf(picture, cell, gw, gh);
  // How dark each pixel is beside its paper, and its color as it would be on white under even light.
  const dark = new Uint8Array(n), bare = new Uint8ClampedArray(n * 3), row = new Float32Array(gw * 3), bins = new Int32Array(256);
  for (let y = 0, i = 0; y < h; y++) {
    const fy = clamp((y + 0.5) / cell - 0.5, 0, gh - 1), y0 = Math.floor(fy), y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let g = 0; g < gw * 3; g++) row[g] = paper[y0 * gw * 3 + g] * (1 - ty) + paper[y1 * gw * 3 + g] * ty;
    for (let x = 0; x < w; x++, i++) {
      const fx = clamp((x + 0.5) / cell - 0.5, 0, gw - 1), x0 = Math.floor(fx), x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0; let least = 1;
      for (let k = 0; k < 3; k++) { const r = d[i * 4 + k] / Math.max(1, row[x0 * 3 + k] * (1 - tx) + row[x1 * 3 + k] * tx); bare[i * 3 + k] = r * 255; if (r < least) least = r; }
      bins[(dark[i] = Math.round((1 - least) * 255))]++;
    }
  }
  // Where paper ends and ink begins: the split that leaves the two most even in themselves.
  let all = 0, best = 0, split = 40, m0 = 0, s0 = 0;
  for (let v = 0; v < 256; v++) all += v * bins[v];
  for (let v = 0; v < 255; v++) { m0 += bins[v]; s0 += v * bins[v]; const m1 = n - m0; if (!m0 || !m1) continue; const b = m0 * m1 * (s0 / m0 - (all - s0) / m1) ** 2; if (b > best) { best = b; split = v; } }
  let many = 0, sum = 0, squares = 0; for (let v = 0; v <= split; v++) { many += bins[v]; sum += v * bins[v]; squares += v * v * bins[v]; }
  const mean = sum / many, stray = Math.sqrt(Math.max(0, squares / many - mean * mean));
  // How dark a line is in its middle, not at its rims.
  const middle = new Int32Array(256); let middles = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const v = dark[i]; if (v > split && ((v >= dark[i - 1] && v >= dark[i + 1]) || (v >= dark[i - w] && v >= dark[i + w]))) { middle[v]++; middles++; } }
  let half = middles * 0.5, typical = 255; while (typical > split && (half -= middle[typical]) > 0) typical--;
  const shift = (wish.reach - 50) / 50, low = Math.min(split, mean + 3 * stray + 4) * 2 ** shift, high = Math.max(low + 16, low + (typical - low) * 0.8 * 1.35 ** shift);
  const see = new Uint8Array(n);
  for (let i = 0; i < n; i++) see[i] = Math.round(clamp((dark[i] - low) / (high - low), 0, 1) * 255);
  const lines = linesIn(see, w, h); for (const line of lines) if (line.rim || !wish.lines) takeLine(see, w, h, line);

  // In one piece what hangs together. Small and faint ones are dust, a fold, or the last of a shadow; faint pixels stay beside others only.
  const FAINT = 24, label = new Int32Array(n), stack: number[] = [], small = Math.max(8, n * 0.000008), areas: Cut['areas'] = [];
  const pieces: { from: number; many: number; dust: boolean }[] = [{ from: 0, many: 0, dust: true }], near = (i: number, f: (j: number) => void) => { const x = i % w; for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx < 2; dx++) { const j = i + dy + dx; if (j >= 0 && j < n && x + dx >= 0 && x + dx < w && j !== i) f(j); } };
  for (let i = 0; i < n; i++) if (see[i] > FAINT && !label[i]) {
    const id = pieces.length; let top = 0, many = 0;
    label[i] = id; stack.push(i);
    while (stack.length) { const j = stack.pop()!; many++; if (see[j] > top) top = see[j]; near(j, (q) => { if (see[q] > FAINT && !label[q]) { label[q] = id; stack.push(q); } }); }
    pieces.push({ from: i, many, dust: many < small || top < 110 || (many < small * 6 && top < 150) });
  }
  // What was pressed goes, or comes back.
  for (const { x, y, away, near: about = 1 / 120 } of wish.spots) {
    const X = clamp(Math.floor(x * w), 0, w - 1), Y = clamp(Math.floor(y * h), 0, h - 1), far = Math.max(2, Math.round(Math.max(w, h) * about));
    let id = 0, best = Infinity;
    for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) { const j = (Y + dy) * w + X + dx, off = dx * dx + dy * dy; if (X + dx >= 0 && X + dx < w && j >= 0 && j < n && label[j] && off < best && pieces[label[j]].dust !== away) { best = off; id = label[j]; } }
    if (!id) continue;
    pieces[id].dust = away;
    let left = w, right = 0, top = h, bottom = 0;
    for (let j = 0; j < n; j++) if (label[j] === id) { const x = j % w, y = (j / w) | 0; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
    areas.push({ x, y, away, left, top, width: right - left + 1, height: bottom - top + 1, many: pieces[id].many });
  }
  for (let i = 0; i < n; i++) {
    if (label[i]) { if (pieces[label[i]].dust) see[i] = 0; } else if (see[i]) { let beside = false; near(i, (j) => { if (label[j] && !pieces[label[j]].dust) beside = true; }); if (!beside) see[i] = 0; }
  }

  // The ink itself: from where it is strongest, as a thin line is paler for its rims.
  bins.fill(0); let strong = 0; const mid = [0, 0, 0], own: Color = [0, 0, 0];
  for (let i = 0; i < n; i++) if (see[i] > 230) { bins[dark[i]]++; strong++; for (let k = 0; k < 3; k++) mid[k] += bare[i * 3 + k]; }
  let left = strong * 0.15, from = 255, core = 0, apart = 0; while (from > 0 && (left -= bins[from]) > 0) from--;
  for (let i = 0; i < n; i++) if (see[i] > 230) {
    if (dark[i] >= from) { core++; for (let k = 0; k < 3; k++) own[k] += bare[i * 3 + k]; }
    // How far its hue is from that of all.
    const l = (bare[i * 3] + bare[i * 3 + 1] + bare[i * 3 + 2]) / 3, m = (mid[0] + mid[1] + mid[2]) / 3 / strong;
    for (let k = 0; k < 3; k++) apart += (bare[i * 3 + k] - l - mid[k] / strong + m) ** 2;
  }
  for (let k = 0; k < 3; k++) own[k] = Math.round(own[k] / Math.max(1, core));
  const several = Math.sqrt(apart / Math.max(1, strong)) > 34, each = wish.one === null ? several : !wish.one, out = new Uint8ClampedArray(n * 4), o = (((h >> 1) * w + (w >> 1)) / n) * gw * gh | 0;
  for (let i = 0; i < n; i++) { const a = see[i]; if (!a) continue; out[i * 4 + 3] = a; for (let k = 0; k < 3; k++) out[i * 4 + k] = each ? (bare[i * 3 + k] - (255 - a)) / (a / 255) : own[k]; }
  return { width: w, height: h, data: out, ground: [paper[o * 3], paper[o * 3 + 1], paper[o * 3 + 2]].map(Math.round) as Color, shadow: false, plain: 1, areas, many: several, lines: lines.filter((l) => !l.rim).length };
}
