// Construction guides for a square logo canvas, as plain shapes in a 1024-unit box.
// Drawn as SVG by the tool, so the export is a real vector file.

export const BOX = 1024;
const C = BOX / 2;
const PHI = (1 + Math.sqrt(5)) / 2;

export type GuideId = 'square' | 'diagonals' | 'circles' | 'golden' | 'spiral' | 'keylines' | 'thirds';

export const GUIDES: { id: GuideId; label: string; hint: string }[] = [
  { id: 'square', label: 'Square grid', hint: 'Even rows and columns' },
  { id: 'diagonals', label: 'Diagonals', hint: 'Corner to corner, and the center lines' },
  { id: 'circles', label: 'Circles', hint: 'Evenly spaced rings from the center' },
  { id: 'golden', label: 'Golden circles', hint: 'Rings that shrink by the golden ratio' },
  { id: 'spiral', label: 'Golden spiral', hint: 'Golden rectangles and their spiral' },
  { id: 'keylines', label: 'Icon keylines', hint: 'Circle, square and rectangles for app icons' },
  { id: 'thirds', label: 'Thirds', hint: 'The rule of thirds' },
];

export type Shape =
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r?: number }
  | { kind: 'path'; d: string };

const line = (x1: number, y1: number, x2: number, y2: number): Shape => ({ kind: 'line', x1, y1, x2, y2 });
const circle = (r: number, cx = C, cy = C): Shape => ({ kind: 'circle', cx, cy, r });
const centred = (w: number, h: number, r?: number): Shape => ({ kind: 'rect', x: C - w / 2, y: C - h / 2, w, h, r });

/** Golden rectangles cut into squares, with the quarter arcs that make the spiral. */
function spiral(): Shape[] {
  const out: Shape[] = [];
  let w = BOX, h = BOX / PHI;
  let x = 0, y = C - h / 2;
  out.push({ kind: 'rect', x, y, w, h });
  const arcs: string[] = [];
  // Each step cuts a square off one side, turning clockwise: left, top, right, bottom.
  for (let i = 0; i < 8; i++) {
    const s = Math.min(w, h);
    let sq: { x: number; y: number }, from: [number, number], to: [number, number];
    switch (i % 4) {
      case 0: sq = { x, y }; from = [x, y + s]; to = [x + s, y]; x += s; w -= s; break;
      case 1: sq = { x, y }; from = [x, y]; to = [x + s, y + s]; y += s; h -= s; break;
      case 2: sq = { x: x + w - s, y }; from = [x + w, y]; to = [x + w - s, y + s]; w -= s; break;
      default: sq = { x, y: y + h - s }; from = [x + s, y + h]; to = [x, y + h - s]; h -= s; break;
    }
    out.push({ kind: 'rect', x: sq.x, y: sq.y, w: s, h: s });
    arcs.push(`${arcs.length ? '' : `M${from[0]} ${from[1]} `}A${s} ${s} 0 0 1 ${to[0]} ${to[1]}`);
  }
  out.push({ kind: 'path', d: arcs.join(' ') });
  return out;
}

export function guideShapes(id: GuideId, divisions: number): Shape[] {
  switch (id) {
    case 'square': {
      const out: Shape[] = [];
      for (let i = 1; i < divisions; i++) {
        const p = (BOX * i) / divisions;
        out.push(line(p, 0, p, BOX), line(0, p, BOX, p));
      }
      return out;
    }
    case 'diagonals':
      return [line(0, 0, BOX, BOX), line(BOX, 0, 0, BOX), line(C, 0, C, BOX), line(0, C, BOX, C)];
    case 'circles':
      return [1, 0.75, 0.5, 0.25].map((k) => circle(C * k));
    case 'golden': {
      // Six rings, each the last divided by the golden ratio, plus the ones that sit
      // on the centre lines like a logo's construction circles.
      const out: Shape[] = [];
      let r = C;
      for (let i = 0; i < 6; i++) { out.push(circle(r)); r /= PHI; }
      const small = C / PHI / PHI;
      out.push(circle(small, C, C - C / PHI + small), circle(small, C, C + C / PHI - small));
      return out;
    }
    case 'spiral':
      return spiral();
    case 'keylines': {
      // In the spirit of app icon keylines: an inner safe square, a circle, and the
      // portrait and landscape rectangles, all inside a padded square.
      const pad = BOX * 0.0625;
      return [
        centred(BOX - 2 * pad, BOX - 2 * pad),
        circle(BOX * 0.4),
        centred(BOX * 0.72, BOX * 0.72, BOX * 0.06),
        centred(BOX * 0.64, BOX * 0.8, BOX * 0.06),
        centred(BOX * 0.8, BOX * 0.64, BOX * 0.06),
        line(0, C, BOX, C), line(C, 0, C, BOX),
      ];
    }
    case 'thirds':
      return [line(BOX / 3, 0, BOX / 3, BOX), line((2 * BOX) / 3, 0, (2 * BOX) / 3, BOX), line(0, BOX / 3, BOX, BOX / 3), line(0, (2 * BOX) / 3, BOX, (2 * BOX) / 3)];
  }
}

/* ---------- settings ---------- */

export const LINE_COLOURS = [
  { id: 'pink', label: 'Pink', hex: '#FF3D7F' },
  { id: 'blue', label: 'Blue', hex: '#2F6BFF' },
  { id: 'ink', label: 'Ink', hex: '#16161A' },
  { id: 'white', label: 'White', hex: '#FFFFFF' },
] as const;
export type LineColour = (typeof LINE_COLOURS)[number]['id'];
export type Paper = 'light' | 'dark' | 'none';
export const PAPER: Record<Paper, string | null> = { light: '#FFFFFF', dark: '#141418', none: null };

export interface GridSettings {
  guides: GuideId[];
  divisions: number;
  colour: LineColour;
  /** Line weight, 0 to 100. */
  weight: number;
  /** Line opacity, 0 to 100. */
  opacity: number;
  paper: Paper;
  /** Logo size, 0 to 100. */
  logoSize: number;
  /** Logo opacity, 0 to 100. */
  logoOpacity: number;
}

export function defaultGrid(): GridSettings {
  return { guides: ['golden', 'diagonals'], divisions: 8, colour: 'pink', weight: 30, opacity: 70, paper: 'light', logoSize: 60, logoOpacity: 100 };
}

const pct = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100;
export function isGrid(v: unknown): v is GridSettings {
  const g = v as GridSettings;
  return !!g && typeof g === 'object' && Array.isArray(g.guides) && g.guides.every((id) => GUIDES.some((x) => x.id === id))
    && typeof g.divisions === 'number' && g.divisions >= 2 && g.divisions <= 32 && LINE_COLOURS.some((c) => c.id === g.colour)
    && pct(g.weight) && pct(g.opacity) && Object.hasOwn(PAPER, g.paper) && pct(g.logoSize) && pct(g.logoOpacity);
}

/** Stroke width in box units (pixels at 1024): 1 to 8. */
export const strokeOf = (g: GridSettings) => 1 + (g.weight / 100) * 7;
