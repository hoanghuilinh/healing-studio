// The colours of a picture. Its pixels are grouped by how close they look (k-means in OKLab),
// and each group is shown by a real pixel of the picture, so every colour can be pointed at.
import { rgbToHex, rgbToLab, type Lab } from '@/engine/color';

export type Look = 'main' | 'vivid' | 'muted';

export interface Pick {
  hex: string;
  /** Where the colour was taken from, 0..1 of the picture. */
  x: number;
  y: number;
  /** The part of the picture nearest to this colour, 0..1. */
  share: number;
}

export const MIN_PICKS = 3;
export const MAX_PICKS = 8;

/** Longest side the colours are found at: enough for the thin lines of a logo to keep a colour of their own. */
const SAMPLE_MAX = 480;
/** Longest side to hand a picture over at. The rest of the way it is made smaller here, the same in every browser. */
export const READ_MAX = 4 * SAMPLE_MAX;

/** Colours closer than this look the same side by side, so a plain picture gives fewer. */
const SAME = 0.05;
/** For a ring that has to stand elsewhere the colour may differ by this much. */
const SAME_STILL = 0.02;
/** Room between two rings, of the picture's longest side: a ring is 26 px wide, a picture on a phone about 300 to 400. */
const CLEAR = 0.1;

// Lightness spans 0..1 but the two colour axes only about ±0.3: stretched, so that two hues
// of one lightness count as further apart than two shades of one hue.
const HUE = 2;
const near = (a: Lab, b: Lab) => (a[0] - b[0]) ** 2 + (HUE * (a[1] - b[1])) ** 2 + (HUE * (a[2] - b[2])) ** 2;

/** How much a group of alike pixels counts, given how many there are and how colourful they are. */
const WEIGHT: Record<Look, (n: number, chroma: number) => number> = {
  main: (n) => n,
  vivid: (n, c) => Math.sqrt(n) * (0.01 + c) ** 2,
  muted: (n, c) => n * Math.exp(-c * 50),
};

/** Rounds of settling. Each one pulls a colour towards the average of its group, which dulls vivid ones. */
const ROUNDS: Record<Look, number> = { main: 12, vivid: 1, muted: 4 };

interface Bin { lab: Lab; n: number; w: number }

function nearest(lab: Lab, centres: Lab[]) {
  let best = 0, d = Infinity;
  for (let i = 0; i < centres.length; i++) {
    const e = near(lab, centres[i]);
    if (e < d) { d = e; best = i; }
  }
  return { i: best, d };
}

/**
 * Whether a pixel is only the soft edge between two colours: unlike the pixels on either side of
 * it, and in between them. Such a blend is not a colour of the picture (black on white has no grey).
 * On one side at least the picture goes on in the same colour: a row of single pixels, as in a
 * palette saved as a picture, is not an edge.
 */
function isBlend(labs: (Lab | null)[], i: number, width: number) {
  const p = labs[i]!, x = i % width;
  if (x === 0 || x === width - 1) return false;
  const flat = (at: number, step: number) => {
    const next = labs[at + step];
    return !!next && Math.abs(((at + step) % width) - (at % width)) <= 1 && near(labs[at]!, next) < SAME ** 2;
  };
  return [1, width, width + 1, width - 1].some((step) => {
    const a = labs[i - step], b = labs[i + step];
    if (!a || !b) return false;
    const da = Math.sqrt(near(a, p)), db = Math.sqrt(near(p, b));
    return Math.min(da, db) > SAME && da + db < 1.15 * Math.sqrt(near(a, b)) && (flat(i - step, -step) || flat(i + step, step));
  });
}

interface Pixels { data: Uint8ClampedArray; width: number; height: number }

/**
 * The picture at SAMPLE_MAX, each pixel the average of those that fall on it. Browsers make a picture smaller each in
 * its own way: left to them, one in ten pictures had other colours in Firefox than in Chrome.
 */
function smaller(picture: Pixels): Pixels {
  const { data, width, height } = picture, k = Math.max(width, height) / SAMPLE_MAX;
  if (k <= 1) return picture;
  const w = Math.max(1, Math.round(width / k)), h = Math.max(1, Math.round(height / k));
  const sums = new Float64Array(w * h * 5), out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor((y * h) / height) * w;
    for (let x = 0; x < width; x++, i += 4) {
      const to = (row + Math.floor((x * w) / width)) * 5, a = data[i + 3];
      sums[to] += data[i] * a; sums[to + 1] += data[i + 1] * a; sums[to + 2] += data[i + 2] * a;
      sums[to + 3] += a; sums[to + 4]++;
    }
  }
  for (let i = 0, from = 0; i < out.length; i += 4, from += 5) {
    const a = sums[from + 3];
    if (!a) continue;
    for (let c = 0; c < 3; c++) out[i + c] = sums[from + c] / a;
    out[i + 3] = a / sums[from + 4];
  }
  return { data: out, width: w, height: h };
}

/** The pixels that carry a colour: not see-through, and without the blends along edges, unless that would leave nothing. */
function readPixels({ data, width, height }: Pixels) {
  const all: (Lab | null)[] = new Array(width * height).fill(null);
  for (let i = 0; i < all.length; i++) {
    const k = i * 4;
    if (data[k + 3] < 128) continue; // the see-through part of a logo is not one of its colours
    all[i] = rgbToLab([data[k] / 255, data[k + 1] / 255, data[k + 2] / 255]);
  }
  const clean = all.map((lab, i) => (lab && !isBlend(all, i, width) ? lab : null));
  return clean.some(Boolean) ? clean : all;
}
/** Read once per picture; choosing another look or number of colours is then quick. */
const read = new WeakMap<ImageData, { small: Pixels; labs: (Lab | null)[] }>();
function readOnce(picture: ImageData) {
  let known = read.get(picture);
  if (!known) { const small = smaller(picture); read.set(picture, (known = { small, labs: readPixels(small) })); }
  return known;
}

/** Up to `count` colours of the picture, the most used first. The same picture always gives the same ones. */
export function extractPalette(picture: ImageData, count: number, look: Look): Pick[] {
  const { small: { data, width, height }, labs } = readOnce(picture);

  // Alike pixels share a bin (32 steps a channel), so the grouping works on a few thousand at most.
  const bins = new Map<number, Bin>();
  for (let i = 0; i < labs.length; i++) {
    const lab = labs[i];
    if (!lab) continue;
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const bin = bins.get(key);
    if (bin) { bin.n++; for (let k = 0; k < 3; k++) bin.lab[k] += lab[k]; }
    else bins.set(key, { lab: [...lab], n: 1, w: 0 });
  }
  const list = [...bins.values()];
  if (!list.length) return [];
  for (const b of list) {
    b.lab = b.lab.map((v) => v / b.n) as Lab;
    b.w = WEIGHT[look](b.n, Math.hypot(b.lab[1], b.lab[2]));
  }

  // Start from the heaviest bin, then the bins that are both heavy and unlike those chosen.
  const centres: Lab[] = [list.reduce((a, b) => (b.w > a.w ? b : a)).lab];
  while (centres.length < count) {
    let next: Bin | null = null, score = 0;
    for (const b of list) {
      const { d } = nearest(b.lab, centres);
      if (d > SAME ** 2 && b.w * d > score) { score = b.w * d; next = b; }
    }
    if (!next) break;
    centres.push(next.lab);
  }
  for (let round = 0; round < ROUNDS[look]; round++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const b of list) {
      const s = sums[nearest(b.lab, centres).i];
      for (let k = 0; k < 3; k++) s[k] += b.lab[k] * b.w;
      s[3] += b.w;
    }
    sums.forEach((s, i) => { if (s[3] > 0) centres[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  // Groups can drift together while settling.
  const kept = centres.filter((c, i) => centres.slice(0, i).every((o) => near(c, o) > SAME ** 2));

  // Each group's middle on the picture, then its pixel nearest in colour, and in the open if several are.
  const groups = kept.map(() => ({ n: 0, x: 0, y: 0, best: -1, score: Infinity }));
  const owner = new Int16Array(labs.length).fill(-1);
  let total = 0;
  labs.forEach((lab, i) => {
    if (!lab) return;
    const g = nearest(lab, kept).i;
    owner[i] = g;
    total++;
    groups[g].n++;
    groups[g].x += i % width;
    groups[g].y += Math.floor(i / width);
  });
  labs.forEach((lab, i) => {
    if (!lab) return;
    const g = groups[owner[i]];
    const away = Math.hypot((i % width) - g.x / g.n, Math.floor(i / width) - g.y / g.n) / Math.max(width, height);
    const score = Math.sqrt(near(lab, kept[owner[i]])) + away * 0.03;
    if (score < g.score) { g.score = score; g.best = i; }
  });
  // Rings close together cover each other on a phone. The larger group then points at the same colour elsewhere: it has more pixels to choose from.
  const taken: number[] = [];
  const apart = (a: number, b: number) => Math.hypot((a % width) - (b % width), Math.floor(a / width) - Math.floor(b / width)) / Math.max(width, height);
  const clear = (i: number) => taken.every((o) => apart(i, o) >= CLEAR);
  for (const g of groups.filter((one) => one.n > 0).sort((a, b) => a.n - b.n)) {
    if (!clear(g.best)) {
      const from = g.best, own = groups.indexOf(g);
      let least = SAME_STILL;
      labs.forEach((lab, i) => {
        if (!lab || owner[i] !== own) return;
        const score = Math.sqrt(near(lab, labs[from]!)) + apart(i, from) * 0.01;
        if (score < least && clear(i)) { least = score; g.best = i; }
      });
    }
    taken.push(g.best);
  }
  const picks = groups.filter((g) => g.n > 0).map((g): Pick => {
    const p = g.best * 4;
    return {
      hex: rgbToHex([data[p] / 255, data[p + 1] / 255, data[p + 2] / 255]),
      x: ((g.best % width) + 0.5) / width,
      y: (Math.floor(g.best / width) + 0.5) / height,
      share: g.n / total,
    };
  });
  return picks.sort((a, b) => b.share - a.share);
}
