// Text on a picture: where it can be read, and how strong a layer between the two has to be.
import { lightOf, lightsOf, limitsOf, scoreFrom, scoreOf, type Goal, type Rgb } from './contrast';

/** A picture made small enough to look at every pixel of it. */
export interface Pixels { w: number; h: number; data: Uint8ClampedArray }
/** Parts of the picture, 0 to 1. */
export interface Box { x: number; y: number; w: number; h: number }
type Side = 'top' | 'bottom' | 'left' | 'right';
export interface Layer {
  kind: 'none' | 'even' | 'fade';
  /** Black, which light text needs, or white. */
  dark: boolean;
  /** How much of it, 0 to 1. */
  strength: number;
}
/** A fade is at full strength behind the text and gone this much further on. */
const OUT = 0.3;
/** This much of the text's place may fail: a few specks do not hide a word. */
const SPECKS = 0.01;

/** Whether a text asks for black behind it, or for white. */
export const wantsDark = (text: Rgb) => scoreOf(text, [0, 0, 0], 'wcag') >= scoreOf(text, [1, 1, 1], 'wcag');

/** The side a fade comes from, the one from where it covers the least; and how far it stays at full strength, to the far end of the text. */
function fadeOf(b: Box): { side: Side; held: number } {
  const ways: { side: Side; held: number }[] = [{ side: 'bottom', held: 1 - b.y }, { side: 'top', held: b.y + b.h }, { side: 'left', held: b.x + b.w }, { side: 'right', held: 1 - b.x }];
  const least = ways.reduce((a, w) => (w.held < a.held ? w : a));
  return { ...least, held: Math.min(1, least.held) };
}

/** How much of the layer lies on a spot of the picture. */
function coverOf(layer: Layer, box: Box): (x: number, y: number) => number {
  if (layer.kind === 'none') return () => 0;
  if (layer.kind === 'even') return () => layer.strength;
  const { side, held } = fadeOf(box);
  const away = { top: (_: number, y: number) => y, bottom: (_: number, y: number) => 1 - y, left: (x: number) => x, right: (x: number) => 1 - x }[side];
  return (x, y) => layer.strength * Math.min(1, Math.max(0, 1 - (away(x, y) - held) / OUT));
}

const ALL: Box = { x: 0, y: 0, w: 1, h: 1 };
/** The smallest box around several. */
export function around(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}
/** The light of every pixel of a box, with the layer on the picture as CSS would lay it there. */
function lights(p: Pixels, box: Box, layer: Layer, of: Box, rule: Goal['rule']): Float64Array {
  const light = lightsOf(rule), cover = coverOf(layer, of), top = layer.dark ? 0 : 255;
  const x0 = Math.min(p.w - 1, Math.max(0, Math.floor(box.x * p.w))), x1 = Math.min(p.w, Math.max(x0 + 1, Math.ceil((box.x + box.w) * p.w)));
  const y0 = Math.min(p.h - 1, Math.max(0, Math.floor(box.y * p.h))), y1 = Math.min(p.h, Math.max(y0 + 1, Math.ceil((box.y + box.h) * p.h)));
  const out = new Float64Array((x1 - x0) * (y1 - y0));
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * p.w + x) * 4, c = cover((x + 0.5) / p.w, (y + 0.5) / p.h), under = (v: number) => Math.round(v * (1 - c) + top * c);
    out[n++] = light(under(p.data[i]), under(p.data[i + 1]), under(p.data[i + 2]));
  }
  return out;
}

/** Whether a text can be read on a pixel of this light. */
function reader(text: Rgb, goal: Goal) {
  const [low, high] = limitsOf(text, goal);
  return (y: number) => y <= low || y >= high;
}
/** The light behind the words, line by line: beside a short last line there is nothing to read. */
const behind = (p: Pixels, lines: Box[], layer: Layer, rule: Goal['rule']) => { const all = around(lines); return lines.map((b) => lights(p, b, layer, all, rule)); };
function shareOf(all: Float64Array[], reads: (y: number) => boolean): number {
  let good = 0, n = 0;
  for (const line of all) for (const y of line) { n++; if (reads(y)) good++; }
  return good / n;
}

/** How much of the place of the words reaches the goal (0 to 1), and the score at its worst, a few specks aside. */
export function judge(p: Pixels, lines: Box[], text: Rgb, goal: Goal, layer: Layer): { share: number; worst: number } {
  const all = behind(p, lines, layer, goal.rule), t = lightOf(text, goal.rule);
  const scores = Float64Array.from(all.flatMap((line) => Array.from(line, (y) => scoreFrom(t, y, goal.rule)))).sort();
  return { share: shareOf(all, reader(text, goal)), worst: scores[Math.floor(scores.length * SPECKS)] };
}
/** Enough of it for a word to be read. */
export const isEnough = (share: number) => share >= 1 - SPECKS;

/** The weakest layer that lets the words be read, in steps of 1%; null when none does. */
export function justEnough(p: Pixels, lines: Box[], text: Rgb, goal: Goal, layer: Layer): number | null {
  const reads = reader(text, goal), holds = (step: number) => isEnough(shareOf(behind(p, lines, { ...layer, strength: step / 100 }, goal.rule), reads));
  if (!holds(100)) return null;
  let no = -1, yes = 100;
  while (yes - no > 1) { const mid = (yes + no) >> 1; if (holds(mid)) yes = mid; else no = mid; }
  return yes / 100;
}

/** Which pixels fail, for the marks on the picture: 1 where the text could not be read. */
export function failing(p: Pixels, box: Box, text: Rgb, goal: Goal, layer: Layer): Uint8Array {
  const reads = reader(text, goal);
  return Uint8Array.from(lights(p, ALL, layer, box, goal.rule), (y) => (reads(y) ? 0 : 1));
}

/** Where a text of this size is read best without any layer: the least of it fails, then the least around it, and of those places the nearest. */
export function bestPlace(p: Pixels, box: Box, text: Rgb, goal: Goal, margin = 0.04): Box {
  // For each corner, how much fails above and to the left of it: any box is then four look-ups.
  const w = p.w + 1, bad = new Uint32Array(w * (p.h + 1)), fails = failing(p, box, text, goal, { kind: 'none', dark: true, strength: 0 });
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const at = (y + 1) * w + x + 1;
    bad[at] = fails[y * p.w + x] + bad[at - 1] + bad[at - w] - bad[at - w - 1];
  }
  const bw = Math.min(p.w, Math.max(1, Math.round(box.w * p.w))), bh = Math.min(p.h, Math.max(1, Math.round(box.h * p.h)));
  const count = (x0: number, y0: number, x1: number, y1: number) => bad[y1 * w + x1] - bad[y0 * w + x1] - bad[y1 * w + x0] + bad[y0 * w + x0];
  const mx = Math.min(Math.round(margin * p.w), (p.w - bw) >> 1), my = Math.min(Math.round(margin * p.h), (p.h - bh) >> 1);
  let best = { x: mx, y: my, fails: Infinity, around: Infinity, far: Infinity };
  for (let y = my; y <= p.h - bh - my; y++) for (let x = mx; x <= p.w - bw - mx; x++) {
    const fails = count(x, y, x + bw, y + bh);
    if (fails > best.fails) continue;
    const around = count(x - mx, y - my, x + bw + mx, y + bh + my), far = Math.hypot(x - box.x * p.w, y - box.y * p.h);
    if (fails < best.fails || around < best.around || (around === best.around && far < best.far)) best = { x, y, fails, around, far };
  }
  return { ...box, x: best.x / p.w, y: best.y / p.h };
}

const TOWARDS: Record<Side, string> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const pct = (v: number) => `${Math.round(v * 100)}%`;
/** The layer as a CSS background, or nothing. */
export function layerCss(layer: Layer, box: Box): string | null {
  if (layer.kind === 'none' || !layer.strength) return null;
  const colour = `rgb(${layer.dark ? '0 0 0' : '255 255 255'} / ${pct(layer.strength)})`;
  if (layer.kind === 'even') return `linear-gradient(${colour}, ${colour})`;
  const { side, held } = fadeOf(box);
  return `linear-gradient(to ${TOWARDS[side]}, ${colour} ${pct(held)}, transparent ${pct(held + OUT)})`;
}

/** Lays the same layer on a canvas. */
export function drawLayer(g: CanvasRenderingContext2D, w: number, h: number, layer: Layer, box: Box) {
  if (layer.kind === 'none' || !layer.strength) return;
  const c = layer.dark ? '0, 0, 0' : '255, 255, 255', full = `rgba(${c}, ${layer.strength})`;
  if (layer.kind === 'even') g.fillStyle = full;
  else {
    // The end may lie outside the picture, where a gradient has no stops: the line is drawn to there.
    const { side, held } = fadeOf(box), end = held + OUT;
    const line: Record<Side, [number, number, number, number]> = { top: [0, 0, 0, h * end], bottom: [0, h, 0, h - h * end], left: [0, 0, w * end, 0], right: [w, 0, w - w * end, 0] };
    const run = g.createLinearGradient(...line[side]);
    run.addColorStop(held / end, full);
    run.addColorStop(1, `rgba(${c}, 0)`);
    g.fillStyle = run;
  }
  g.fillRect(0, 0, w, h);
}
