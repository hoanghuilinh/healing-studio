'use client';

// The card in the tool: how it looks on the page, and its controls. It comes when somebody asks for a card.
import { useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/icon';
import { Check, Chips, Group } from '@/components/choices';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { btn } from '@/lib/ui';
import { printCards } from './card-files';
import { usePaper, useCard, type Printing, type Shown } from './card-stage';
import { withWord, wordsOf } from './card-words';
import { TextField } from './field';
import { CARDS, type Card, type Settings } from './settings';

export { CardStage, type Printing } from './card-stage';

const PAINTS: { id: Card['paint']; label: string }[] = [{ id: 'paper', label: 'Light' }, { id: 'ink', label: 'Full color' }, { id: 'blend', label: 'Gradient' }];
/** The words under a check box that shows on the card what is in the code. */
const SHOWN: Partial<Record<Settings['kind'], string>> = { wifi: 'The network and the password, for people who type them.', link: 'The address, for people who would rather see where it goes.', event: 'The day, the time and the place.', chat: 'The number, for people who type it.' };

interface PanelProps extends Shown {
  title: string;
  /** What the code still needs. */
  missing: string | null;
  onCard: (card: Card) => void;
  /** Kept by the tool, so that it stays when somebody looks at another panel. */
  printing: Printing;
  onPrinting: (next: Printing) => void;
}

export function CardPanel({ onCard, title, missing, printing, onPrinting, ...shown }: PanelProps) {
  const { set, card } = shown, [busy, setBusy] = useState(false), words = wordsOf(set, card), { c } = useCard(shown), change = (patch: Partial<Card>) => onCard({ ...card, ...patch });
  const label = card.size === 'label', { paper, papers, count, says } = usePaper(shown, c, printing);
  const print = async () => {
    if (missing) { toast(missing); return; }
    setBusy(true);
    try { await printCards({ ...shown, title }, paper, !printing.one); } catch (e) { toast(whyFailed(e, 'The card could not be printed. Download it instead.')); } finally { setBusy(false); }
  };
  return (
    <>
      <Group title="Size"><Chips label="Size of the card" value={card.size} options={CARDS} onChange={(size) => change({ size })} /></Group>
      <TextField label="Title" example="No title" value={words.title} most={60} onChange={(v) => onCard(withWord(set, card, 'title', v))} />
      {!label && <TextField label="Line under it" example="No line" value={words.text} most={160} onChange={(v) => onCard(withWord(set, card, 'text', v))} />}
      <Group title="Colors"><Chips label="Colors of the card" value={card.paint} options={PAINTS} onChange={(paint) => change({ paint })} /></Group>
      {!label && set.kind !== 'text' && <Check checked={card.plain} onChange={(plain) => change({ plain })} title="In plain letters too">{SHOWN[set.kind] ?? 'What is in the code, for people who cannot scan it.'}</Check>}
      {card.size !== 'slide' && (
        <>
          <Group title="Paper in the printer"><Chips label="Paper in the printer" value={paper} options={papers} onChange={(paper) => onPrinting({ ...printing, paper })} /></Group>
          {count > 1 && <Check checked={!printing.one} onChange={(on) => onPrinting({ ...printing, one: !on })} title="Fill the page">{`${count} of them, with lines to cut along.`}</Check>}
          <button type="button" className={`${btn} self-start`} onClick={print} {...off(busy)}><Icon name="print" />Print</button>
          <p className="text-xs text-muted-foreground">{says} The same window saves a PDF. Leave its scale at 100%.</p>
        </>
      )}
    </>
  );
}
