// A card as a picture, and on paper.
import { newCanvas } from '@/lib/draw-picture';
import { withSize } from '@/lib/files';
import { canvasBlob } from '@/lib/save';
import { canvasFamily, loadCanvasFont } from '@/lib/text';
import type { LoadedImage } from '@/lib/upload';
import { MONO, TIGHT, cardOf, cardSvg, type CardDrawing, type Fonts } from './card';
import { wordsOf } from './card-words';
import { lightness, sideOf, type Drawn } from './drawing';
import { drawCode, insideOf } from './files';
import { paperOf, type Card, type Settings } from './settings';
import { sheetOf, type PaperId, type Sheet } from './sheet';
import { signOf } from './signs';
import { plate, short } from './svg';

/** What another program calls the fonts of the page. */
const NAMED: Fonts = { sans: 'Inter, system-ui, sans-serif', mono: MONO };

export interface Subject { set: Settings; card: Card; password: string; drawing: Drawn; own?: LoadedImage | null; title: string }
const drawn = async ({ set, card, password, drawing }: Subject) => {
  const fonts: Fonts = { sans: canvasFamily(), mono: MONO }, first = cardOf(set, card, password, sideOf(drawing, set), fonts);
  // Letters from another script come in a file of their own: ask for those that are on it, and measure again.
  await loadCanvasFont('400 600', first.runs.map((r) => r.text).join(' '));
  return { fonts, c: cardOf(set, card, password, sideOf(drawing, set), fonts) };
};

function painted(c: CardDrawing, { set, drawing, own }: Subject, fonts: Fonts, px: number): HTMLCanvasElement {
  const k = px / c.w, canvas = newCanvas(px, Math.round(c.h * k)) as HTMLCanvasElement, g = canvas.getContext('2d');
  if (!g) throw new Error('This picture is too large for your browser.');
  g.scale(k, k);
  if (c.inks.length > 1) {
    const ground = g.createLinearGradient(...c.line);
    c.inks.forEach((ink, i) => ground.addColorStop(i / 4, ink));
    g.fillStyle = ground;
  } else g.fillStyle = c.inks[0];
  g.fill(new Path2D(plate({ x: 0, y: 0, w: c.w, h: c.h, r: c.round })));
  const { x, y, side, r } = c.code;
  g.fillStyle = set.ground;
  g.fill(new Path2D(plate({ x, y, w: side, h: side, r })));
  for (const t of c.runs) {
    g.font = `${t.weight} ${t.size}px ${t.mono ? fonts.mono : fonts.sans}`;
    if ('letterSpacing' in g) g.letterSpacing = t.weight === 600 && !t.mono ? `${TIGHT * t.size}px` : '0px';
    g.textAlign = t.at === 'middle' ? 'center' : t.at;
    g.direction = t.rtl ? 'rtl' : 'ltr';
    g.fillStyle = t.quiet ? c.quiet : c.text;
    g.fillText(t.text, t.x, t.y);
  }
  // Whole pixels for a square, as in a code by itself, and in the middle of its place.
  const code = drawCode(drawing, { ...set, clear: true }, Math.max(1, Math.floor((side * k) / sideOf(drawing, set))), own);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(code, Math.round((x + side / 2) * k - code.width / 2), Math.round((y + side / 2) * k - code.height / 2));
  return canvas;
}

/** The card as a file. A picture of something on paper says how large it is there. */
export async function cardFile(subject: Subject, format: 'png' | 'svg'): Promise<Blob> {
  const { fonts, c } = await drawn(subject), paper = paperOf(subject.card);
  if (format === 'svg') return new Blob([cardSvg(c, subject.drawing, subject.set, { fonts: NAMED, own: subject.own ? await insideOf(subject.own) : undefined, sign: signOf(subject.set.sign), title: subject.title, mm: { w: paper.w, h: (paper.w * c.h) / c.w } })], { type: 'image/svg+xml' });
  const png = await canvasBlob(painted(c, subject, fonts, paper.px));
  return paper.id === 'slide' ? png : withSize(png, paper.px / paper.w);
}

/** Where the cards of a page go, and the lines to cut along: between them, and around those that are as white as the paper and have no other edge. */
function laidOut(c: CardDrawing, { w, h, cols, rows, card, step }: Sheet, label: boolean) {
  const places = Array.from({ length: cols * rows }, (_, i) => ({ x: card.x + step.w * (i % cols), y: card.y + step.h * Math.floor(i / cols) })), between = (count: number, first: number, size: number, by: number) => Array.from({ length: count - 1 }, (_, i) => short(first + size + (by - size) / 2 + by * i));
  const around = (label || places.length === 1) && card.w < w && c.inks.every((ink) => lightness(ink) > 0.9);
  const lines = [...between(cols, card.x, card.w, step.w).map((x) => `M${x} 0v${h}`), ...between(rows, card.y, card.h, step.h).map((y) => `M0 ${y}h${w}`), ...(around ? places.map((p) => plate({ ...p, w: card.w, h: card.h, r: (c.round * card.w) / c.w })) : [])].join('');
  return { places: places.map(({ x, y }) => `x="${short(x)}" y="${short(y)}" width="${short(card.w)}" height="${short(card.h)}"`), cut: lines && `<path d="${lines}" fill="none" stroke="#B0B0B0" stroke-width=".15" stroke-dasharray="2 1.5"/>` };
}
/** Opens the window of the printer with these pages and nothing else, sizes in millimetres. From there they can be a PDF too. `behind`: the color of a page that is painted all over. */
function printPages(pages: string[], { w, h }: Pick<Sheet, 'w' | 'h'>, behind = '') {
  const sheet = document.createElement('div');
  sheet.id = 'print';
  // A page is a whole number of points: without a color behind it a card as large as its paper ends in a thin white line, and one as high as the page would begin another.
  sheet.innerHTML = `<style>@media screen { #print { display: none } }
@page { size: ${w}mm ${h}mm; margin: 0 }
@media print { html, body { margin: 0; height: auto; min-height: 0; background: none } ${behind && `html { background: ${behind}; -webkit-print-color-adjust: exact; print-color-adjust: exact } `}body > :not(#print) { display: none !important } #print > div { position: relative; height: ${h - 2}mm } #print > div + div { break-before: page } #print svg { position: absolute; top: 0; left: 0; width: ${w}mm; height: ${h}mm; -webkit-print-color-adjust: exact; print-color-adjust: exact } }</style>`;
  // Read as the files are, not as a page: a logo of somebody else's has a part in it.
  const read = (page: string) => new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${page}</svg>`, 'image/svg+xml').documentElement;
  for (const page of pages) { const div = document.createElement('div'); div.append(document.importNode(read(page), true)); sheet.append(div); }
  document.getElementById('print')?.remove();
  document.body.append(sheet);
  // A phone goes on while its window is open, and draws the pages when they are looked at. The next touch or key on this page
  // says that the window is closed; until then whatever is printed is this.
  const away = new AbortController(), done = () => { away.abort(); sheet.remove(); };
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, done, { capture: true, signal: away.signal });
  window.print();
}

/** One card, as many times as it fits. */
export async function printCards(subject: Subject, id: PaperId, many: boolean): Promise<void> {
  const { fonts, c } = await drawn(subject), { w } = paperOf(subject.card), label = subject.card.size === 'label', sheet = sheetOf({ w, h: (w * c.h) / c.w }, id, { many, label }), { places, cut } = laidOut(c, sheet, label);
  const art = cardSvg(c, subject.drawing, subject.set, { fonts, own: subject.own ? await insideOf(subject.own) : undefined, sign: signOf(subject.set.sign), name: 'print' });
  printPages([`<symbol id="print-card" viewBox="0 0 ${short(c.w)} ${short(c.h)}">${art}</symbol>${cut}${places.map((at) => `<use href="#print-card" ${at}/>`).join('')}`], sheet, sheet.card.w === sheet.w ? c.inks[c.inks.length - 1] : '');
}
/** Labels that all differ, on as many pages as they take. */
export async function printLabels(subjects: Subject[], id: PaperId): Promise<void> {
  await loadCanvasFont('600', subjects.map(({ set, card }) => wordsOf(set, card).title).join(' '));
  const fonts: Fonts = { sans: canvasFamily(), mono: MONO }, cards = subjects.map((s) => cardOf(s.set, s.card, '', sideOf(s.drawing, s.set), fonts)), sheet = sheetOf(paperOf(subjects[0].card), id, { label: true }), { places, cut } = laidOut(cards[0], sheet, true), pages: string[] = [];
  for (let from = 0; from < cards.length; from += places.length) {
    pages.push(cut + cards.slice(from, from + places.length).map((c, i) => cardSvg(c, subjects[from + i].drawing, subjects[from + i].set, { fonts, sign: signOf(subjects[from + i].set.sign), name: `print-${from + i}` }).replace('<svg ', `<svg ${places[i]} `)).join(''));
  }
  printPages(pages, sheet);
}
