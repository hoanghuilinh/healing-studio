// A picture of the scale, for a document or a post: every size with its name and its words, as PNG or SVG.
import { pieces, split } from '@/lib/lines';
import { loadCanvasFont } from '@/lib/text';
import { pxText, ratioName, stepsOf, type Scale, type Screen } from './scale';
import type { Kind } from './settings';

export type Tone = 'light' | 'dark';
const TONES = {
  light: { back: '#FFFFFF', ink: '#18181B', quiet: '#6B6B73', rule: '#E4E4E7' },
  dark: { back: '#0A0A0B', ink: '#FAFAFA', quiet: '#A1A1AA', rule: '#2A2A2E' },
} as const;

/** What the picture is of. `about`: which fonts these are, for the reader. */
export interface Subject extends Scale { words: string; weight: number; about: string }
/** The fonts of text and headings, as a canvas knows them and as another program does. `label`: the plain one of the page. */
export interface Fonts { shown: Record<Kind, string>; named: Record<Kind, string>; label: string }
type Font = Kind | 'label';
interface Run { x: number; y: number; text: string; size: number; weight: number; font: Font; spacing: number; quiet?: boolean; end?: boolean }
export interface Drawing { w: number; h: number; tone: Tone; runs: Run[]; rules: { x: number; y: number; w: number }[] }

const WIDTH = 1600, HEIGHT = 1200, TALLEST = 2400;
const SIDE = 88, END = WIDTH - SIDE, WORDS_AT = 420, LABEL = 22, TOP = 214, LEAST = 44;
/** Running text is never smaller than this, unless the picture gets too tall for it. */
const READS = 20;

/** For each pixel of its size: how wide a text is, and how far its first letter starts from where it is put. */
export type MeasureText = (text: string, font: Font, weight: number) => { width: number; left: number };

/** As many of the words as fit, cut where one ends. Something of the first always stays, cut between letters if it must be. */
export function wordsThatFit(words: string, room: number, wide: (text: string) => number): string {
  let fits = '';
  for (const { text, spaced } of pieces(words)) {
    const next = `${fits}${fits && spaced ? ' ' : ''}${text}`;
    if (wide(next) > room) {
      if (fits) break;
      const letters = split(text, 'grapheme');
      while (letters.length > 1 && wide(letters.join('')) > room) letters.pop();
      return letters.join('');
    }
    fits = next;
  }
  return fits;
}

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
/** Whether a text runs from right to left: its first letter tells, as with dir="auto". */
const isRtl = (text: string) => RTL.test(text.match(/\p{L}/u)?.[0] ?? '');

/** `spaced`: whether letters will stand closer or further apart, as the scale says. */
export function drawingOf(set: Subject, tone: Tone, measure: MeasureText, spaced = true): Drawing {
  const steps = stepsOf(set), { small, large, fluid } = set, words = set.words.trim() || 'Aa', runs: Run[] = [], rules: Drawing['rules'] = [];
  const rowOf = (size: number, k: number) => Math.max(LEAST, size * k * 1.22), tall = (k: number) => TOP + SIDE + steps.reduce((sum, x) => sum + rowOf(x.large, k), 0);
  // All sizes grow by the same factor, for the steps between them are what the picture is about: as much as its height lets them.
  const most = (h: number) => { let from = 0, to = 6; for (let i = 0; i < 40; i++) { const k = (from + to) / 2; if (tall(k) <= h) from = k; else to = k; } return from; };
  const base = steps.find((x) => x.step === 0)!.large, k = Math.max(most(HEIGHT), Math.min(READS / base, most(TALLEST)));
  const h = Math.round(Math.max(HEIGHT, tall(k))), spare = (h - tall(k)) / steps.length;

  const called = (s: Screen) => `${pxText(s.base)}px × ${s.ratio}`, title = fluid ? `${called(small)} to ${called(large)}` : called(small);
  runs.push({ x: SIDE, y: 128, text: title, size: 46, weight: 600, font: 'label', spacing: -0.02 });
  const room = END - SIDE - measure(title, 'label', 600).width * 46 - LABEL * 2;
  const notes = [set.about, fluid ? `${set.by === 'container' ? 'In boxes' : 'On screens'} from ${small.width} to ${large.width}px wide` : ratioName(small.ratio) ?? ''].filter(Boolean);
  notes.forEach((text, i) => runs.push({ x: END, y: 128 - (notes.length - 1 - i) * 32, text: wordsThatFit(text, room, (t) => measure(t, 'label', 400).width * LABEL), size: LABEL, weight: 400, font: 'label', spacing: 0, quiet: true, end: true }));

  let y = TOP;
  for (const x of steps) {
    const row = rowOf(x.large, k) + spare, size = x.large * k, font = x.step > 1 ? 'heading' : 'text', weight = font === 'heading' ? set.weight : 400;
    rules.push({ x: SIDE, y, w: END - SIDE });
    // Its letters stand in the middle of its row; the label stands on the same line.
    const line = y + row / 2 + size * 0.35, text = wordsThatFit(words, END - WORDS_AT, (t) => (measure(t, font, weight).width + (spaced ? split(t, 'grapheme').length * x.tracking : 0)) * size), end = isRtl(text);
    runs.push({ x: SIDE, y: line, text: x.name, size: LABEL, weight: 600, font: 'label', spacing: 0 });
    runs.push({ x: SIDE + 96, y: line, text: x.small === x.large ? `${pxText(x.large)}px` : `${pxText(x.small)} to ${pxText(x.large)}px`, size: LABEL, weight: 400, font: 'label', spacing: 0, quiet: true });
    // From the edge of the first letter, not the air before it: large and small ones then start on one line.
    runs.push({ x: end ? END : WORDS_AT + measure(text, font, weight).left * size, y: line, text, size, weight, font, spacing: x.tracking, end });
    y += row;
  }
  return { w: WIDTH, h, tone, runs, rules };
}

const LABELS = 'Inter, system-ui, sans-serif';
const xml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const short = (v: number) => `${+v.toFixed(2)}`;

/** Text stays text: it can be changed in a drawing program, and needs its font to be installed there. */
export function svgOf({ w, h, tone, runs, rules }: Drawing, fonts: Fonts): string {
  const t = TONES[tone];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `  <rect width="${w}" height="${h}" fill="${t.back}"/>`,
    ...rules.map((r) => `  <rect x="${short(r.x)}" y="${Math.round(r.y)}" width="${short(r.w)}" height="1" fill="${t.rule}"/>`),
    ...runs.map((r) => {
      // From right to left a text starts at its right edge.
      const rtl = isRtl(r.text), anchor = !!r.end !== rtl ? ' text-anchor="end"' : '';
      return `  <text x="${short(r.x)}" y="${short(r.y)}" font-family="${xml(r.font === 'label' ? LABELS : fonts.named[r.font])}" font-size="${short(r.size)}" font-weight="${r.weight}"${r.spacing ? ` letter-spacing="${short(r.spacing * r.size)}"` : ''}${rtl ? ' direction="rtl"' : ''}${anchor} fill="${r.quiet ? t.quiet : t.ink}">${xml(r.text)}</text>`;
    }),
    '</svg>', '',
  ].join('\n');
}

function canvasOf({ w, h, tone, runs, rules }: Drawing, fonts: Fonts): HTMLCanvasElement {
  const c = document.createElement('canvas'), t = TONES[tone];
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = t.back; g.fillRect(0, 0, w, h);
  g.fillStyle = t.rule;
  for (const r of rules) g.fillRect(r.x, Math.round(r.y), r.w, 1);
  for (const r of runs) {
    g.font = `${r.weight} ${r.size}px ${r.font === 'label' ? fonts.label : fonts.shown[r.font]}`;
    if ('letterSpacing' in g) g.letterSpacing = `${r.spacing * r.size}px`;
    g.direction = isRtl(r.text) ? 'rtl' : 'ltr';
    g.textAlign = r.end ? 'right' : 'left';
    g.fillStyle = r.quiet ? t.quiet : t.ink;
    g.fillText(r.text, r.x, r.y);
  }
  return c;
}

/** The picture of a scale, once its fonts can draw. A browser that cannot space letters on a canvas leaves them as the font has them. */
export async function pictureOf(set: Subject, fonts: Fonts, tone: Tone): Promise<{ canvas: HTMLCanvasElement; svg: string }> {
  const words = set.words || 'Aa', weights = [400, set.weight];
  await loadCanvasFont(`400 600 ${set.weight}`, `${words} ${set.about} 0123456789`);
  await Promise.all(Object.values(fonts.shown).flatMap((f) => weights.map((w) => document.fonts.load(`${w} 40px ${f}`, words)))).catch(() => undefined);
  const g = document.createElement('canvas').getContext('2d')!;
  const measure: MeasureText = (text, font, weight) => { g.font = `${weight} 400px ${font === 'label' ? fonts.label : fonts.shown[font]}`; const m = g.measureText(text); return { width: m.width / 400, left: m.actualBoundingBoxLeft / 400 }; };
  const drawing = drawingOf(set, tone, measure, 'letterSpacing' in g);
  return { canvas: canvasOf(drawing, fonts), svg: svgOf(drawing, fonts) };
}
