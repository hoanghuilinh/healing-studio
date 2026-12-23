'use client';

// The maker on the pages about one kind of code: its fields, a card around it, the printer and the files.
import { useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { Row, card as box } from '@/components/maker';
import { btn } from '@/lib/ui';
import { CardStage, usePaper, useCard, type Printing } from './card-stage';
import { withWord, wordsOf } from './card-words';
import { printed } from './check';
import { TextField } from './field';
import { CardLooks, Take, Verdict, useBeside, useMaking } from './maker-parts';
import { CARDS, firstCard, type Card, type Settings } from './settings';
import { useCode } from './use-code';
import { FIELDS, LOCKS } from './words';

/** Messages to begin with. The first is the one on the page. */
const HELLOS = [
  { id: 'Hello, I would like to book a table for ', label: 'Book a table' }, { id: 'Hello, I would like to order ', label: 'Order' }, { id: 'Hello, is this still available?', label: 'Still available?' }, { id: 'Hello, I have a question about ', label: 'Ask something' },
];
const PAIRS = 'grid grid-cols-1 gap-3 @md:grid-cols-2';
/** What the box says that puts it in letters on the card. */
const LETTERS: Partial<Record<Settings['kind'], string>> = { wifi: 'The network and the password in letters too', chat: 'The number in letters too', contact: 'Phone, email and website in letters too', event: 'The day, the time and the place in letters too' };
/** Which link of Google it is, as far as it can be told: only one kind opens the review itself. */
function reviewHint(link: string): string | null {
  if (/g\.page\/r\/[\w-]+\/review|local\/writereview\?/.test(link)) return null;
  if (/maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google|g\.page|share\.google/.test(link)) return 'This link opens your place, and people have to look for the button there. The one from Ask for reviews in your Business Profile opens the review itself.';
  return link.trim() ? 'This does not look like the review link of a Business Profile. The code opens it all the same.' : null;
}

/** `lead`: the sizes that suit it best come first. `sign`: the shapes of the one in its middle. `review`: the link is one for reviews on Google. */
export function CodeMaker({ lead = [], sign, review }: { lead?: (Card['size'] | 'none')[]; sign?: string[]; review?: boolean }) {
  const { set, update } = useMaking(), { password, setPassword } = useBeside(), code = useCode(set, password, null, sign), { said, look, shown, svg, wrong, drawing } = code, { kind, words, card } = set;
  const [last, setLast] = useState<Card>(card ?? firstCard(kind)), [printing, setPrinting] = useState<Printing>({});
  const word = (id: string, v: string) => update((now) => ({ words: { ...now.words, [id]: v } }));
  const change = (part: (now: Settings, card: Card) => Card) => update((now) => (now.card ? { card: part(now, now.card) } : {}));
  const sizes = [{ id: 'none' as const, label: 'Only the code' }, ...CARDS], order = [...lead.map((id) => sizes.find((s) => s.id === id)!), ...sizes.filter((s) => !lead.includes(s.id))];
  const size = (id: Card['size'] | 'none') => {
    if (id !== 'none') { update({ card: { ...(card ?? last), size: id } }); return; }
    if (card) setLast(card);
    update({ card: undefined });
  };
  const hint = review ? reviewHint(words.link ?? '') : null, fields = FIELDS[kind].filter((f) => f.id !== 'address').map((f) => <TextField key={f.id} label={f.label} example={f.example} value={words[f.id] ?? ''} most={f.most} type={f.type} lines={f.type === 'lines'} whole={kind === 'link'} onChange={(v) => word(f.id, v)} />);
  // Next to the picture is room for about four things: what is in the code, and after that what the card is like.
  const beside = kind === 'link' || kind === 'wifi', choice = <Row label="Size"><Chips label="Size" value={card?.size ?? 'none'} options={order} onChange={size} /></Row>;
  const lines = card && (
    <>
      <TextField label="Title" example="No title" value={wordsOf(set, card).title} most={60} onChange={(v) => change((now, c) => withWord(now, c, 'title', v))} />
      {card.size !== 'label' && <TextField label="Line under it" example="No line" value={wordsOf(set, card).text} most={160} onChange={(v) => change((now, c) => withWord(now, c, 'text', v))} />}
    </>
  );
  return (
    <div className={`@container ${box}`}>
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-[minmax(0,13fr)_minmax(0,15fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className={`grid h-80 min-h-0 flex-none place-items-center [container-type:size] @md:h-auto ${card ? '@md:min-h-80 @md:flex-1' : '@md:aspect-square'}`}>
            {card ? <CardStage set={look} card={card} password={password} drawing={shown} own={null} sign={sign} faint={!!wrong} label={wrong ? 'No QR code yet' : `Card with a QR code. ${said.says}`} />
              : <div role="img" aria-label={wrong ? 'No QR code yet' : `QR code. ${said.says}`} className={`w-[min(100cqw,100cqh)] overflow-clip rounded-lg forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] [&>svg]:block [&>svg]:w-full ${wrong ? '[&>svg]:opacity-10' : ''}`} dangerouslySetInnerHTML={{ __html: svg }} />}
          </div>
          <Verdict code={code} />
          {!card && drawing && <OnPaper cm={printed(drawing, look, 0.15)} />}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {fields.slice(0, 4)}
          {kind === 'wifi' && (
            <>
              {set.lock !== 'nopass' && <TextField label="Password" example="oat-milk-2027" value={password} most={63} type="url" onChange={setPassword} />}
              <Chips label="Security" value={set.lock} options={LOCKS} onChange={(lock) => update({ lock })} />
            </>
          )}
          {kind === 'chat' && <Chips label="Ready messages" value={words.chat ?? ''} options={HELLOS} onChange={(v) => word('chat', v)} />}
          {kind === 'event' && <Check checked={!!set.moment} onChange={(moment) => update({ moment })} title="People scan it in other time zones">Their calendars then show the hour that it is there at that moment.</Check>}
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          {beside && choice}
          {kind === 'link' && lines}
        </div>
      </div>
      {fields.length > 4 && <div className={`${PAIRS} @md:[&>:last-child:nth-child(odd)]:col-span-2`}>{fields.slice(4)}</div>}
      {!beside && choice}
      {kind !== 'link' && lines && <div className={PAIRS}>{lines}</div>}
      <CardLooks card={!!card} now={{ ink: set.ink, second: set.second, ground: set.ground, paint: (card ?? last).paint }} onPick={({ paint, ...paints }) => { setLast((l) => ({ ...l, paint })); update({ ...paints, ...(card && { card: { ...card, paint } }) }); }} />
      {card && card.size !== 'label' && <Check checked={card.plain} onChange={(plain) => change((_, c) => ({ ...c, plain }))} title={LETTERS[kind] ?? 'The address in letters too'}>For people who cannot scan it.</Check>}
      <Take code={code} password={password}>{card && card.size !== 'slide' ? (run, busy) => <Print code={code} card={card} sign={sign} password={password} printing={printing} onPrinting={setPrinting} run={run} busy={busy} /> : undefined}</Take>
    </div>
  );
}

/** How large a code by itself has to be. A card says it for its own. */
const OnPaper = ({ cm }: { cm: number }) => <p className="text-center text-xs text-muted-foreground">On paper it reads at once from 15 cm away when it is {cm} cm wide, or {(cm / 2.54).toFixed(1)} in.</p>;

function Print({ code: { said, look, shown }, card, sign, password, printing, onPrinting, run, busy }: { code: ReturnType<typeof useCode>; card: Card; sign?: string[]; password: string; printing: Printing; onPrinting: (next: Printing) => void; run: (what: () => Promise<void>, otherwise: string) => void; busy: boolean }) {
  const subject = { set: look, card, password, drawing: shown, own: null, sign }, { c } = useCard(subject), { paper, papers, count, says } = usePaper(subject, c, printing);
  return (
    <div className="flex w-full flex-col items-start gap-3 border-b border-border pb-4">
      <Row label="Paper in the printer"><Chips label="Paper in the printer" value={paper} options={papers} onChange={(next) => onPrinting({ ...printing, paper: next })} /></Row>
      {count > 1 && <Check checked={!printing.one} onChange={(on) => onPrinting({ ...printing, one: !on })} title={`${count} on a page`}>With lines to cut along.</Check>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" className={btn} disabled={busy} onClick={() => run(async () => (await import('./card-files')).printCards({ ...subject, title: `QR code. ${said.says}` }, paper, !printing.one), 'The card could not be printed. Download it instead.')}><Icon name="print" />Print</button>
        <p className="min-w-0 flex-1 basis-60 text-xs text-muted-foreground">{says} The window of the printer saves a PDF too.</p>
      </div>
    </div>
  );
}
