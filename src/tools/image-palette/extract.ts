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

/** Longest side the picture is read at: enough for its colours, and quick on phones. */
export const SAMPLE_MAX = 160;

/** Colours closer than this look the same side by side, so a plain picture gives fewer. */
const SAME = 0.05;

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

/** Up to `count` colours of the picture, the most used first. The same picture always gives the same ones. */
export function extractPalette({ data, width, height }: ImageData, count: number, look: Look): Pick[] {
  // Alike pixels share a bin (32 steps a channel), so the grouping works on a few thousand at most.
  const labs: (Lab | null)[] = new Array(width * height).fill(null);
  const bins = new Map<number, Bin>();
  for (let i = 0; i < labs.length; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    if (a < 128) continue; // the see-through part of a logo is not one of its colours
    const lab = rgbToLab([r / 255, g / 255, b / 255]);
    labs[i] = lab;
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

/* ---------- names ---------- */

// Hues in OKLCH degrees, each up to the number given.
const HUES: [number, string][] = [
  [12, 'pink'], [38, 'red'], [78, 'orange'], [108, 'yellow'], [130, 'lime'], [160, 'green'], [212, 'teal'],
  [238, 'sky'], [272, 'blue'], [300, 'violet'], [330, 'purple'], [360, 'pink'],
];

/** A plain English name for a colour, e.g. "Deep blue". */
export function describe(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [l, a, b] = rgbToLab([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  const c = Math.hypot(a, b);
  if (l < 0.18) return 'Black';
  if (c < 0.018) return l > 0.96 ? 'White' : l > 0.82 ? 'Light grey' : l > 0.5 ? 'Grey' : 'Dark grey';
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  let hue = HUES.find(([to]) => h <= to)![1];
  if (h > 25 && h <= 105 && l < 0.62 && c < 0.14) hue = 'brown';
  if (hue === 'red' && l > 0.72) hue = 'pink';
  const tone = l > 0.88 ? 'Pale' : l < 0.36 ? 'Deep' : l < 0.5 ? 'Dark' : c < 0.06 ? 'Soft' : l > 0.76 ? 'Light' : '';
  return tone ? `${tone} ${hue}` : hue[0].toUpperCase() + hue.slice(1);
}

/** Names for a whole palette; a repeated one gets a number, so each can be a token. */
export function nameAll(hexes: string[]): string[] {
  const seen = new Map<string, number>();
  return hexes.map((hex) => {
    const name = describe(hex);
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return n > 1 ? `${name} ${n}` : name;
  });
}
