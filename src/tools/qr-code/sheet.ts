// Cards on the paper of a printer: as many as fit, with lines to cut along.

export const PAPERS = [{ id: 'a4', label: 'A4', w: 210, h: 297 }, { id: 'letter', label: 'US Letter', w: 215.9, h: 279.4 }] as const;
/** `own`: paper as large as the card, for a print shop or a PDF. */
export type PaperId = (typeof PAPERS)[number]['id'] | 'own';

interface Size { w: number; h: number }
export interface Sheet extends Size {
  cols: number;
  rows: number;
  /** How large the cards are on it, and where the first one starts. */
  card: Size & { x: number; y: number };
  /** From one card to the next. */
  step: Size;
}
/** Most printers leave the edge of the paper white. In millimetres, as is everything here. */
const EDGE = 4.5;

/** The most cards at a good size. A card gets a little smaller for more of them to fit, a label never: 40 millimetres are 40. */
export function sheetOf(card: Size, id: PaperId, { many = true, label = false } = {}): Sheet {
  const paper = PAPERS.find((p) => p.id === id);
  if (!paper || (paper.w === card.w && paper.h === card.h)) return { ...card, cols: 1, rows: 1, card: { ...card, x: 0, y: 0 }, step: card };
  // Labels are cut out one by one. The paper of cards is cut into equal parts, each with a white edge as wide on every side.
  const apart = label ? 3 : 2 * EDGE, least = label ? 1 : 0.85, most = many ? 8 : 1;
  let best: Sheet | null = null, covered = 0;
  for (const { w, h } of [paper, { w: paper.h, h: paper.w }]) for (let cols = 1; cols <= most; cols++) for (let rows = 1; rows <= most; rows++) {
    const fits = (room: number, one: number, count: number) => (room - 2 * EDGE - apart * (count - 1)) / (one * count), k = Math.min(1, fits(w, card.w, cols), fits(h, card.h, rows)), area = cols * rows * k * k;
    if ((cols * rows > 1 && k < least) || area <= covered + 1e-6) continue;
    const cw = card.w * k, ch = card.h * k, gap = (free: number, count: number) => (count > 1 ? Math.min(free / count, (free - 2 * EDGE) / (count - 1)) : 0), dx = gap(w - cols * cw, cols), dy = gap(h - rows * ch, rows);
    best = { w, h, cols, rows, card: { w: cw, h: ch, x: (w - cols * cw - (cols - 1) * dx) / 2, y: (h - rows * ch - (rows - 1) * dy) / 2 }, step: { w: cw + dx, h: ch + dy } };
    covered = area;
  }
  return best!;
}
/** Where paper is Letter and not A4, as far as the language and the clock of this device tell. */
export function usualPaper(): PaperId {
  const region = /-([A-Z]{2})\b/.exec(navigator.language)?.[1] ?? '', zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return ['US', 'CA', 'MX', 'CO', 'CL', 'VE', 'PR', 'CR', 'GT', 'PA', 'DO'].includes(region) && /^(America|US|Canada|Pacific\/Honolulu)/.test(zone) ? 'letter' : 'a4';
}
