// A gradient of CSS: its colours, how two of them blend, and the colour at any place of it.
import { contrast, fromLinear, hexToRgb, labToLinear, linearToLab, rgbToHex, toLinear } from '../../engine/color';

export type Shape = 'linear' | 'radial' | 'conic';
/** Where two colours meet: in even steps, round the colour wheel, or the way browsers did it before 2023. */
export type Blend = 'oklab' | 'oklch' | 'srgb';
/** How solid a colour is, `alpha`, and where it stands, `at`: both 0 to 100. */
export interface Stop { hex: string; alpha: number; at: number }

export interface Gradient {
  shape: Shape;
  /** Degrees, as CSS counts them: 0 goes up, 90 to the right. A conic one starts there. */
  angle: number;
  /** Centre of a radial or conic one, 0 to 100. */
  x: number;
  y: number;
  /** A radial one as a circle, not as an ellipse in the shape of its box. */
  circle: boolean;
  blend: Blend;
  /** Colours come and go slowly, so that no edge shows where a blend begins. */
  soft: boolean;
  stops: Stop[];
}

export const MIN_STOPS = 2, MAX_STOPS = 8;
export const SHAPES: { id: Shape; label: string }[] = [{ id: 'linear', label: 'Linear' }, { id: 'radial', label: 'Radial' }, { id: 'conic', label: 'Conic' }];
export const BLENDS: { id: Blend; label: string; space: string; note: string }[] = [
  { id: 'oklab', label: 'Even', space: 'OKLab', note: 'Every step looks as big as the next, and nothing goes dark halfway.' },
  { id: 'oklch', label: 'Vivid', space: 'OKLCH', note: 'Goes round the colour wheel, so the colours between are as strong as the ends.' },
  { id: 'srgb', label: 'Classic', space: 'sRGB', note: 'How browsers have always done it. Opposite colours turn grey halfway.' },
];

export const isGradient = (v: unknown): v is Gradient => {
  const g = v as Partial<Gradient> | null, num = (x: unknown, most: number) => typeof x === 'number' && x >= 0 && x <= most;
  return typeof g === 'object' && !!g && SHAPES.some((s) => s.id === g.shape) && BLENDS.some((b) => b.id === g.blend)
    && num(g.angle, 360) && num(g.x, 100) && num(g.y, 100) && typeof g.circle === 'boolean' && typeof g.soft === 'boolean'
    && Array.isArray(g.stops) && g.stops.length >= MIN_STOPS && g.stops.length <= MAX_STOPS
    && g.stops.every((s) => typeof s === 'object' && !!s && typeof s.hex === 'string' && /^#[0-9A-F]{6}$/.test(s.hex) && num(s.alpha, 100) && num(s.at, 100));
};

/* ---------- the colour at a place ---------- */

type Three = [number, number, number];
/** Red, green, blue and how solid, each 0 to 1. */
type Rgba = [number, number, number, number];
type Mix = Pick<Gradient, 'stops' | 'blend' | 'soft'>;
const RAD = Math.PI / 180;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const chroma = ([, a, b]: Three) => Math.hypot(a, b);
const labOf = (hex: string) => linearToLab(hexToRgb(hex).map(toLinear) as Three);
/**
 * Colours as faint as this pass for grey. Nobody sees their hue, but it would send the blend round the
 * wheel its own way: from a grey it goes straight on instead, as the even blend does.
 */
const GREY = 0.025;
const isGrey = ({ hex }: Pick<Stop, 'hex'>) => chroma(labOf(hex)) <= GREY;
const pairs = (g: Mix) => inOrder(g.stops).map((s, i, all) => [all[i - 1], s] as const).slice(1);
/** The blend as CSS should be told: where every colour stands beside a grey, the vivid one is the even one. */
export const toldBlend = (g: Mix): Blend => (g.blend === 'oklch' && pairs(g).every(([a, b]) => isGrey(a) || isGrey(b)) ? 'oklab' : g.blend);
/**
 * Whether browsers show the newer blends as they are meant. Two of them part from the rest: Chrome leaves
 * a grey round the colour wheel in a direction of its own, white to orange by way of green; Firefox goes
 * back to the classic blend from one colour to another that lets more or less through.
 */
export const agreed = (g: Mix) => g.blend === 'srgb' || ((g.blend === 'oklab' || !g.stops.some(isGrey)) && pairs(g).every(([a, b]) => a.hex === b.hex || a.alpha === b.alpha));

/**
 * Between two colours, as CSS does it: each counts by how solid it is, or a clear end would leave a
 * dark edge. Only a hue has no share in that.
 */
function between(a: Stop, b: Stop, t: number, blend: Blend): Rgba {
  const p = a.alpha / 100, q = b.alpha / 100, alpha = p + (q - p) * t;
  if (!alpha) return [...hexToRgb(p ? b.hex : a.hex), 0];
  const part = (x: number, y: number) => (x * p * (1 - t) + y * q * t) / alpha;
  if (blend === 'srgb') { const [u, v] = [a, b].map((s) => hexToRgb(s.hex)); return [part(u[0], v[0]), part(u[1], v[1]), part(u[2], v[2]), alpha]; }
  const [m, n] = [labOf(a.hex), labOf(b.hex)];
  let lab: Three = [part(m[0], n[0]), part(m[1], n[1]), part(m[2], n[2])];
  if (blend === 'oklch') {
    const [c, d] = [m, n].map(chroma), [h, k] = [m, n].map(([, x, y]) => Math.atan2(y, x) / RAD);
    if (c > GREY && d > GREY) {
      const hue = (h + ((((k - h) % 360) + 540) % 360 - 180) * t) * RAD, strong = part(c, d);
      lab = [lab[0], strong * Math.cos(hue), strong * Math.sin(hue)];
    }
  }
  return [...(labToLinear(lab).map((x) => clamp(fromLinear(x))) as Three), alpha];
}

const ease = (t: number) => t * t * (3 - 2 * t);
/** The colours from first to last; of two at one place, the one listed first comes first. */
export const inOrder = (stops: Stop[]) => stops.map((s, i) => ({ s, i })).sort((a, b) => a.s.at - b.s.at || a.i - b.i).map(({ s }) => s);
const stopOf = ([r, g, b, a]: Rgba, at: number): Stop => ({ hex: rgbToHex([r, g, b]), alpha: Math.round(a * 1000) / 10, at });

/** The colour at a place, 0 to 100. */
export function colourAt(g: Mix, at: number): Stop {
  const all = inOrder(g.stops), next = all.findIndex((s) => s.at > at);
  if (next < 1) return { ...(next ? all[all.length - 1] : all[0]), at };
  const a = all[next - 1], b = all[next], t = (at - a.at) / (b.at - a.at);
  return stopOf(between(a, b, g.soft ? ease(t) : t, g.blend), at);
}

/**
 * The same gradient for what only knows the classic blend (older browsers, SVG), with colours put in
 * between: as few as it takes to stay within `slack` steps of 255 of the real one, wherever it lies.
 * SVG blends a colour and how solid it is apart from each other, CSS counts the one by the other.
 */
export function inSteps(g: Mix, slack = 2, svg = false): Stop[] {
  const all = inOrder(g.stops), out: Stop[] = [];
  // What light passes: what is seen of a colour is as much of it as it is solid.
  const light = (c: number[]) => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]];
  all.forEach((a, i) => {
    out.push(a);
    const b = all[i + 1], span = b ? b.at - a.at : 0;
    if (!span || (g.blend === 'srgb' && !g.soft && (!svg || a.alpha === b.alpha))) return;
    // Each percent is a place where a colour may go.
    const n = Math.max(10, Math.round(span)), real = Array.from({ length: n + 1 }, (_, k) => between(a, b, g.soft ? ease(k / n) : k / n, g.blend));
    const cuts = real.map((c, k) => stopOf(c, Math.round((a.at + (span * k) / n) * 10) / 10));
    const goal = real.map(light), from = cuts.map((s) => { const c = [...hexToRgb(s.hex), s.alpha / 100]; return svg ? c : light(c); });
    const follows = (x: number, y: number) => {
      for (let k = x + 1; k < y; k++) {
        const t = (k - x) / (y - x), mid = from[x].map((v, c) => v + (from[y][c] - v) * t), seen = svg ? light(mid) : mid;
        if (seen.some((v, c) => Math.abs(v - goal[k][c]) * 255 > slack)) return false;
      }
      return true;
    };
    for (let k = 0; k < n;) {
      let next = k + 1;
      while (next < n && follows(k, next + 1)) next++;
      if (next < n) out.push(cuts[next]);
      k = next;
    }
  });
  return out;
}

/** Where a point of a box `w` by `h` lies on the gradient, 0 to 100. */
export function placeOf(g: Gradient, px: number, py: number, w: number, h: number): number {
  const x = (g.x / 100) * w, y = (g.y / 100) * h, sin = Math.sin(g.angle * RAD), cos = Math.cos(g.angle * RAD);
  if (g.shape === 'linear') return clamp(0.5 + ((px - w / 2) * sin - (py - h / 2) * cos) / (Math.abs(w * sin) + Math.abs(h * cos))) * 100;
  if (g.shape === 'conic') return ((((Math.atan2(px - x, y - py) / RAD - g.angle) % 360) + 360) % 360) / 3.6;
  const { rx, ry } = reachOf(g, w, h);
  return clamp(Math.hypot((px - x) / rx, (py - y) / ry)) * 100;
}

/** How far a radial one reaches: to the farthest corner, as CSS does when nothing is said. */
export function reachOf(g: Pick<Gradient, 'x' | 'y' | 'circle'>, w: number, h: number): { rx: number; ry: number } {
  const fx = Math.max(g.x, 100 - g.x) * w / 100, fy = Math.max(g.y, 100 - g.y) * h / 100, r = Math.hypot(fx, fy);
  return g.circle ? { rx: r, ry: r } : { rx: fx * Math.SQRT2, ry: fy * Math.SQRT2 };
}

/* ---------- whether words read ---------- */

/** The colour that is seen where one that lets something through lies on another. */
export function seenOn(s: Pick<Stop, 'hex' | 'alpha'>, below: string): string {
  const a = s.alpha / 100, [u, v] = [hexToRgb(s.hex), hexToRgb(below)];
  return rgbToHex(u.map((x, i) => x * a + v[i] * (1 - a)) as Three);
}
const PLACES = Array.from({ length: 51 }, (_, i) => i * 2);
/** The lowest contrast of a colour with the gradient, wherever on it. `below` is what the gradient lies on. */
export const worst = (g: Mix, colour: string, below = '#FFFFFF') => Math.min(...PLACES.map((at) => contrast(colour, seenOn(colourAt(g, at), below))));
/**
 * The gradient with each colour as much darker or lighter as it takes for `colour` to reach `need`
 * everywhere on it, with its hue kept. Where it lets too much through for that, it becomes solid.
 */
export function fit(g: Gradient, colour: string, need: number, below = '#FFFFFF'): Gradient {
  const darker = contrast(colour, '#000000') > contrast(colour, '#FFFFFF');
  for (const alpha of [null, 100]) {
    const from = g.stops.map((s) => ({ ...s, alpha: alpha ?? s.alpha }));
    // The colours between two that just pass can be a little lighter or darker than both: then a bit further.
    for (let goal = need; goal < need * 1.5; goal += 0.05) {
      const stops = from.map((s) => ({ ...s, hex: moved(s.hex, darker, (hex) => contrast(colour, seenOn({ hex, alpha: s.alpha }, below)) >= goal) }));
      if (worst({ ...g, stops }, colour, below) >= need) return { ...g, stops };
    }
  }
  return g;
}
/** The colour of that lightness and hue: as strong as it is, or as strong as a screen can show it there. */
export function shown(l: number, a: number, b: number): string {
  for (let k = 1; k > 0; k -= 0.05) {
    const rgb = labToLinear([l, a * k, b * k]);
    if (rgb.every((x) => x > -0.002 && x < 1.002)) return rgbToHex(rgb.map((x) => clamp(fromLinear(x))) as Three);
  }
  return rgbToHex(labToLinear([l, 0, 0]).map((x) => clamp(fromLinear(x))) as Three);
}
function moved(hex: string, darker: boolean, holds: (hex: string) => boolean): string {
  if (holds(hex)) return hex;
  const [l, a, b] = labOf(hex);
  let yes = darker ? 0 : 1, no = l;
  for (let i = 0; i < 24; i++) { const mid = (yes + no) / 2; if (holds(shown(mid, a, b))) yes = mid; else no = mid; }
  return shown(yes, a, b);
}

/* ---------- over a photo ---------- */

const WHITE = '#FFFFFF';
/** What white words have at each place of a gradient, over the worst photo there is: a white one. */
const onWhite = (s: Stop) => contrast(WHITE, seenOn(s, WHITE));
/** Where words may stand on a photo of 3:2: a third of it each way, from the top left. */
const COLUMNS = [22, 50, 78], ROWS = [14, 50, 86];

/** Where white words read best on a shade, `x` and `y` 0 to 2, how well, and on how much of the photo they read. */
export function standing(g: Gradient, need = 4.5): { x: number; y: number; ratio: number; share: number } {
  const all = PLACES.map((at) => onWhite(colourAt(g, at))), of = (px: number, py: number) => all[Math.round(placeOf(g, px * 1.5, py, 150, 100) / 2)];
  let best = { x: 0, y: 2, ratio: 0 };
  // In this order: where two are alike, words stand at the bottom, and on the left.
  for (const y of [2, 0, 1]) for (const x of [0, 1, 2]) { const ratio = of(COLUMNS[x], ROWS[y]); if (ratio > best.ratio + 0.05) best = { x, y, ratio }; }
  let reads = 0;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) if (of(((x + 0.5) / 24) * 100, ((y + 0.5) / 16) * 100) >= need) reads++;
  return { ...best, share: Math.round((reads / 384) * 100) };
}

/** How solid a layer of this colour has to be for white words to reach `need` on a white photo, in percent; null where not even all of it will do. */
export function solidFor(hex: string, need: number): number | null {
  for (let alpha = 1; alpha <= 100; alpha++) if (onWhite({ hex, alpha, at: 0 }) >= need) return alpha;
  return null;
}
/** The shade just as solid as it takes for white words to reach `need` where they stand; the most there is where that is too little. */
export function enough(g: Gradient, need: number): Gradient {
  const most = Math.max(...g.stops.map((s) => s.alpha)), at = (solid: number) => ({ ...g, stops: g.stops.map((s) => ({ ...s, alpha: Math.round((s.alpha / most) * solid) })) });
  let no = 0, yes = 100;
  while (yes - no > 1) { const mid = (yes + no) >> 1; if (standing(at(mid)).ratio >= need) yes = mid; else no = mid; }
  return at(yes);
}

/** A shade whose strongest colour is as solid, and then as dark, as it takes for white words to read there. */
export function deepen(g: Gradient, need = 4.5): Gradient {
  const least = Math.max(...g.stops.map(onWhite));
  if (least >= need) return g;
  return {
    ...g,
    stops: g.stops.map((s) => {
      if (onWhite(s) < least) return s;
      for (let alpha = Math.ceil(s.alpha); alpha <= 100; alpha++) if (onWhite({ ...s, alpha }) >= need) return { ...s, alpha };
      return { ...s, alpha: 100, hex: moved(s.hex, true, (hex) => contrast(WHITE, hex) >= need) };
    }),
  };
}

/* ---------- changes ---------- */

/** One more colour, as the gradient already is there, so that nothing changes until it is. */
export const withStop = (g: Gradient, at: number): Stop[] => [...g.stops, colourAt(g, at)];
/** The middle of the widest gap, where one more colour has the most room. */
export function widestGap(g: Gradient): number {
  const at = [0, ...inOrder(g.stops).map((s) => s.at), 100], gaps = at.slice(1).map((v, i) => v - at[i]), i = gaps.indexOf(Math.max(...gaps));
  return Math.round(at[i] + gaps[i] / 2);
}
export const turned = (g: Gradient): Stop[] => inOrder(g.stops).reverse().map((s) => ({ ...s, at: Math.round((100 - s.at) * 10) / 10 }));
/** Whether a conic one ends in the colour it starts with. If not, a hard line runs from its centre to its edge. */
export function isClosed(g: Gradient): boolean {
  const all = inOrder(g.stops), a = all[0], b = all[all.length - 1];
  return a.hex === b.hex && a.alpha === b.alpha;
}
export function closed(g: Gradient): Stop[] {
  const all = inOrder(g.stops), n = all.length;
  // The others make room for the first one, which comes round again.
  return n < MAX_STOPS ? [...all.map((s) => ({ ...s, at: Math.round((s.at * (n - 1) * 10) / n) / 10 })), { ...all[0], at: 100 }] : [...all.slice(0, -1), { ...all[n - 1], hex: all[0].hex, alpha: all[0].alpha }];
}
