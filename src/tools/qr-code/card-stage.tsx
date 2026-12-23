'use client';

// A card on the page, and what comes of it on paper. The tool and the makers on the pages under it show the same.
import { useMemo, useSyncExternalStore } from 'react';
import { useCanvasFont } from '@/lib/text';
import type { LoadedImage } from '@/lib/upload';
import { MONO, PAGE, cardOf, cardSvg, codeOn, type CardDrawing, type Fonts } from './card';
import { factsOf, wordsOf } from './card-words';
import { readsFrom } from './check';
import { sideOf, type Drawing } from './drawing';
import { paperOf, type Card, type Settings } from './settings';
import { PAPERS, sheetOf, usualPaper, type PaperId } from './sheet';
import { imageTag } from './svg';

export interface Shown { set: Settings; card: Card; password: string; drawing: Drawing; own: LoadedImage | null; /** The shapes of the sign in its middle. */ sign: string[] | undefined }
/** The card as it is drawn, and as an SVG. Until the letters it needs are there, with what is known of them. */
export function useCard({ set, card, password, drawing, own, sign }: Shown) {
  const { title, text } = wordsOf(set, card), font = useCanvasFont('400 600', [title, text, ...factsOf(set, password).map((f) => `${f.label ?? ''} ${f.value}`)].join(' '));
  return useMemo(() => {
    const fonts: Fonts = font ? { sans: font.family, mono: MONO } : PAGE, c = cardOf(set, card, password, sideOf(drawing, set), fonts);
    return { c, svg: cardSvg(c, drawing, set, { fonts, own: own ? { ratio: own.width / own.height, tag: imageTag(own.url) } : undefined, sign, name: 'page' }) };
  }, [font, set, card, password, drawing, own, sign]);
}

/** The card as it will be, as large as there is room for it. `faint`: there is nothing in its code yet. */
export function CardStage({ label, faint, ...shown }: Shown & { label: string; faint: boolean }) {
  const { c, svg } = useCard(shown), ratio = c.w / c.h;
  return (
    <div role="img" aria-label={label} className={`overflow-clip forced-color-adjust-none ${shown.card.size === 'label' ? 'rounded-[9.6%/7.68%]' : 'rounded-sm shadow-[0_0_0_1px_var(--border)]'} [&>svg]:block [&>svg]:size-full ${faint ? '[&>svg]:opacity-20' : ''}`} style={{ width: `min(100cqw, ${100 * ratio}cqh)`, aspectRatio: ratio }} dangerouslySetInnerHTML={{ __html: svg }} />
  );
}

/** What somebody chose for the printer: the paper in it, and one card for each page. */
export interface Printing { paper?: PaperId; one?: boolean }
const never = () => () => {};
/** How a card goes on paper, and from how far its code is read there. A finished page knows nothing of the reader's paper: it says A4. */
export function usePaper({ set, card, drawing }: Pick<Shown, 'set' | 'card' | 'drawing'>, c: CardDrawing, { paper: asked, one }: Printing) {
  const usual = useSyncExternalStore<PaperId>(never, usualPaper, () => 'a4');
  const size = paperOf(card), label = card.size === 'label', whole = { w: size.w, h: (size.w * c.h) / c.w }, same = PAPERS.find((p) => p.w === size.w && p.h === size.h);
  const paper: PaperId = same && (asked ?? 'own') === 'own' ? same.id : asked ?? usual, full = sheetOf(whole, paper, { label }), sheet = one ? sheetOf(whole, paper, { many: false, label }) : full, count = full.cols * full.rows;
  // Where paper is measured in inches, so is what is on it.
  const inches = paper === 'letter', by = ({ w, h }: { w: number; h: number }) => (inches ? `${(w / 25.4).toFixed(1)} × ${(h / 25.4).toFixed(1)} in` : `${Math.round(w)} × ${Math.round(h)} mm`);
  const wide = codeOn(c, sheet.card.w), metres = readsFrom(drawing, set, wide);
  return {
    paper, count,
    papers: [...PAPERS, ...(same ? [] : [{ id: 'own' as const, label: 'As large as the card' }])],
    says: `${sheet === full && count > 1 ? `Each is ${by(sheet.card)}.` : `${by(sheet.card)} on paper.`} The code is ${inches ? `${(wide / 2.54).toFixed(1)} in` : `${wide.toFixed(1)} cm`} wide, for phones up to ${inches ? `${(metres * 3.281).toFixed(1)} ft` : `${metres} m`} away.`,
  };
}
