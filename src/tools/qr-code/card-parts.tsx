'use client';

// The card on the page: how it looks, and its controls. It comes when somebody asks for a card.
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/icon';
import { Check, Chips, Group } from '@/components/tool-controls';
import { whyFailed } from '@/lib/not-loaded';
import { useCanvasFont } from '@/lib/text';
import { btn } from '@/lib/ui';
import type { LoadedImage } from '@/lib/upload';
import { cardOf, cardSvg, factsOf, wordsOf } from './card';
import { MONO, paperOf, printCards } from './card-files';
import { readsFrom } from './check';
import { TextField } from './content';
import { sideOf, type Drawing } from './drawing';
import { CARDS, type Card, type Settings } from './settings';
import { PAPERS, sheetOf, usualPaper, type PaperId } from './sheet';
import { imageTag } from './svg';

interface Shown { set: Settings; card: Card; password: string; drawing: Drawing; own: LoadedImage | null }
function useCard({ set, card, password, drawing, own }: Shown) {
  const { title, text } = wordsOf(set, card), font = useCanvasFont('400 600', [title, text, ...factsOf(set, password).map((f) => `${f.label ?? ''} ${f.value}`)].join(' '));
  return useMemo(() => {
    if (!font) return null;
    const fonts = { sans: font.family, mono: MONO }, c = cardOf(set, card, password, sideOf(drawing, set), fonts);
    return { c, svg: cardSvg(c, drawing, set, { fonts, own: own ? { ratio: own.width / own.height, tag: imageTag(own.url) } : undefined, name: 'page' }) };
  }, [font, set, card, password, drawing, own]);
}

/** The card as it will be, as large as there is room for it. `faint`: there is nothing in its code yet. */
export function CardStage({ label, faint, ...shown }: Shown & { label: string; faint: boolean }) {
  const made = useCard(shown), paper = paperOf(shown.card), ratio = made ? made.c.w / made.c.h : paper.w / paper.h;
  return (
    <div role="img" aria-label={label} className={`overflow-clip forced-color-adjust-none ${shown.card.size === 'label' ? 'rounded-[9.6%/7.68%]' : 'rounded-sm shadow-[0_0_0_1px_var(--border)]'} [&>svg]:block [&>svg]:size-full`} style={{ width: `min(100cqw, ${100 * ratio}cqh)`, aspectRatio: ratio }}>
      {made && <div className={`contents [&>svg]:block [&>svg]:size-full ${faint ? '[&>svg]:opacity-20' : ''}`} dangerouslySetInnerHTML={{ __html: made.svg }} />}
    </div>
  );
}

const PAINTS: { id: Card['paint']; label: string }[] = [{ id: 'paper', label: 'Light' }, { id: 'ink', label: 'Full color' }, { id: 'blend', label: 'Gradient' }];
/** The words under a check box that shows on the card what is in the code. */
const SHOWN: Partial<Record<Settings['kind'], string>> = { wifi: 'The network and the password, for people who type them.', link: 'The address, for people who would rather see where it goes.', event: 'The day, the time and the place.' };

/** How the cards go on paper. Kept by the tool, so that it stays when somebody looks at another panel. */
export interface Printing { paper?: PaperId; one?: boolean }
interface PanelProps extends Shown {
  title: string;
  /** What the code still needs. */
  missing: string | null;
  onCard: (card: Card) => void;
  printing: Printing;
  onPrinting: (next: Printing) => void;
}

export function CardPanel({ onCard, title, missing, printing, onPrinting, ...shown }: PanelProps) {
  const { set, card, drawing } = shown, [busy, setBusy] = useState(false), words = wordsOf(set, card), made = useCard(shown), size = paperOf(card), change = (patch: Partial<Card>) => onCard({ ...card, ...patch });
  // The words that come by themselves go with what is in the code. Typed ones stay.
  const typed = (part: 'title' | 'text') => (v: string) => change({ [part]: v === wordsOf(set, { ...card, [part]: undefined })[part] ? undefined : v });
  const label = card.size === 'label', whole = { w: size.w, h: made ? (size.w * made.c.h) / made.c.w : size.h }, same = PAPERS.find((p) => p.w === size.w && p.h === size.h);
  const paper: PaperId = same && (printing.paper ?? 'own') === 'own' ? same.id : printing.paper ?? usualPaper(), full = sheetOf(whole, paper, { label }), sheet = printing.one ? sheetOf(whole, paper, { many: false, label }) : full, count = full.cols * full.rows;
  // Where paper is measured in inches, so is what is on it.
  const inches = paper === 'letter', by = ({ w, h }: { w: number; h: number }) => (inches ? `${(w / 25.4).toFixed(1)} × ${(h / 25.4).toFixed(1)} in` : `${Math.round(w)} × ${Math.round(h)} mm`);
  const wide = made ? ((made.c.code.side / made.c.w) * sheet.card.w) / 10 : 0, metres = readsFrom(drawing, set, wide);
  const print = async () => {
    if (missing) { toast(missing); return; }
    setBusy(true);
    try { await printCards({ ...shown, title }, paper, !printing.one); } catch (e) { toast(whyFailed(e, 'The card could not be printed. Download it instead.')); } finally { setBusy(false); }
  };
  return (
    <>
      <Group title="Size"><Chips label="Size of the card" value={card.size} options={CARDS} onChange={(size) => change({ size })} /></Group>
      <TextField label="Title" example="No title" value={words.title} most={60} onChange={typed('title')} />
      {!label && <TextField label="Line under it" example="No line" value={words.text} most={160} onChange={typed('text')} />}
      <Group title="Colors"><Chips label="Colors of the card" value={card.paint} options={PAINTS} onChange={(paint) => change({ paint })} /></Group>
      {!label && set.kind !== 'text' && <Check checked={card.plain} onChange={(plain) => change({ plain })} title="In plain letters too">{SHOWN[set.kind] ?? 'What is in the code, for people who cannot scan it.'}</Check>}
      {size.id !== 'slide' && (
        <>
          <Group title="Paper in the printer">
            <Chips label="Paper in the printer" value={paper} options={[...PAPERS, ...(same ? [] : [{ id: 'own' as const, label: 'As large as the card' }])]} onChange={(paper) => onPrinting({ ...printing, paper })} />
          </Group>
          {count > 1 && <Check checked={!printing.one} onChange={(on) => onPrinting({ ...printing, one: !on })} title="Fill the page">{`${count} of them, with lines to cut along.`}</Check>}
          <button type="button" className={`${btn} self-start`} onClick={print} disabled={busy}><Icon name="print" />Print</button>
          <p className="text-xs text-muted-foreground">
            {sheet === full && count > 1 ? `Each is ${by(sheet.card)}.` : `${by(sheet.card)} on paper.`} {wide > 0 && `The code is ${inches ? `${(wide / 2.54).toFixed(1)} in` : `${wide.toFixed(1)} cm`} wide, for phones up to ${inches ? `${(metres * 3.281).toFixed(1)} ft` : `${metres} m`} away.`} The same window saves a PDF. Leave its scale at 100%.
          </p>
        </>
      )}
    </>
  );
}
