// What the scale looks like in use: every size in a list, and three pages set in it.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { focusRing, iconBtn } from '@/lib/ui';
import { pxText, rem, type Role, type Step } from './scale';

/** How a size looks at the width on show, in the font of running text or of headings. */
export type Look = (step: number, kind?: 'text' | 'heading') => CSSProperties;

export function SizesView({ steps, sizeOf, look, words, onCopy }: { steps: Step[]; sizeOf: (x: Step) => number; look: Look; words: string; onCopy: (x: Step) => void }) {
  return (
    <ul aria-label="Every size" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-card">
      {steps.map((x) => (
        <li key={x.step} className="flex items-center gap-x-4 border-b border-border px-3 py-2.5 last:border-b-0 max-sm:flex-wrap sm:px-4">
          <div className="flex w-28 flex-none flex-col max-sm:w-auto max-sm:flex-1 max-sm:flex-row max-sm:items-baseline max-sm:gap-2">
            <span translate="no" className="font-mono text-xs">{x.name}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{pxText(sizeOf(x))}px, {rem(sizeOf(x))}</span>
          </div>
          <button className={`${iconBtn} sm:order-last`} onClick={() => onCopy(x)} aria-label={`Copy the value of ${x.name}`} title="Copy its value"><Icon name="copy" /></button>
          {/* In rem, as in the CSS: larger text set in the browser makes these larger too. */}
          <p dir="auto" className="min-w-0 flex-1 overflow-hidden py-[0.08em] text-ellipsis whitespace-nowrap max-sm:basis-full" style={{ ...look(x.step, x.step > 1 ? 'heading' : 'text'), fontSize: rem(sizeOf(x)) }}>{words || 'Aa'}</p>
        </li>
      ))}
    </ul>
  );
}

/** A page this wide, made to fit where it is shown. */
export function Frame({ width, label, children }: { width: number; label: string; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const box = boxRef.current!, see = () => setRoom(box.clientWidth);
    see();
    const seen = new ResizeObserver(see);
    seen.observe(box);
    return () => seen.disconnect();
  }, []);
  return (
    // The scrollbar is always there: coming and going, it would change the room and so the size of the page.
    <div ref={boxRef} tabIndex={0} role="region" aria-label={label} className={`min-h-0 flex-1 overflow-x-hidden overflow-y-scroll rounded-xl border border-border bg-muted ${focusRing}`}>
      {room > 0 && <div data-page className="mx-auto min-h-full bg-card text-foreground" style={{ width, zoom: Math.min(1, room / width) }}>{children}</div>}
    </div>
  );
}

interface PageProps { width: number; look: Look; roles: Record<Role, number> }
const quiet = 'text-muted-foreground';

export function ArticlePage({ width, look, roles: r }: PageProps) {
  const p = <T extends string>(text: T) => <p style={look(r.body)}>{text}</p>;
  return (
    <div className="mx-auto flex flex-col" style={{ maxWidth: '44em', padding: width < 640 ? '32px 20px 48px' : '72px 40px 96px', gap: '1.1em', ...look(r.body) }}>
      <p className={quiet} style={look(r.small)}>Notes on design, 6 minutes</p>
      <p className="text-balance" style={look(r.h1, 'heading')}>Good type goes unnoticed</p>
      <p className={quiet} style={look(r.lead)}>Nobody closes a page because its sizes belong together. They only stay a little longer, and could not tell you why.</p>
      {p('Look at a page you like and squint until the words are gone. What is left is a rhythm: a few sizes, each a clear step from the next, and a lot of calm between them. That is all a type scale is.')}
      <p style={{ ...look(r.h2, 'heading'), marginTop: '0.6em' }}>Start with the words people read</p>
      {p('Running text comes first, because it is most of the page. Choose a size that can be read at arm’s length on a phone, and give it lines of 45 to 75 letters. Every other size follows from that one.')}
      <p style={{ ...look(r.h3, 'heading'), marginTop: '0.4em' }}>Then make each step count</p>
      {p('A title that is one pixel larger looks like a mistake. A title that is one step larger looks like a title. When two sizes are hard to tell apart, one of them can go.')}
      <p className="border-l-4 border-foreground" style={{ ...look(roomy(r), 'heading'), paddingLeft: '0.8em', margin: '0.4em 0' }}>Fewer sizes, further apart.</p>
      {p('On a wide screen people sit further away and there is more room, so titles may grow. On a phone they must not: a word that does not fit the line is worse than a title that is a little small.')}
      <p className={quiet} style={look(r.caption)}>Set in your own sizes. Change one and read this again.</p>
    </div>
  );
}
/** For a quote: the size over a section title, where there is one. */
const roomy = (r: Record<Role, number>) => Math.min(r.display, r.h2 + (r.h2 < r.h1 ? 1 : 0));

const button = 'inline-flex flex-none items-center rounded-full whitespace-nowrap';
export function LandingPage({ width, look, roles: r }: PageProps) {
  const narrow = width < 760, side = narrow ? 20 : 64;
  return (
    <div style={{ padding: `0 ${side}px 72px` }}>
      <div className="flex items-center justify-between gap-6" style={{ ...look(r.small), padding: '20px 0' }}>
        <span style={{ fontWeight: 650 }}>Northwind</span>
        {!narrow && <span className={`flex gap-6 ${quiet}`}><span>Product</span><span>Pricing</span><span>Journal</span></span>}
        <span className={`${button} bg-foreground text-background`} style={{ padding: '0.5em 1em', fontWeight: 550 }}>Sign up</span>
      </div>
      <div className="flex flex-col items-start" style={{ gap: '1.5em', padding: narrow ? '40px 0 56px' : '88px 0 104px', maxWidth: '62em' }}>
        <p className="text-balance" style={look(r.display, 'heading')}>Plan the week in one quiet place</p>
        <p className={quiet} style={{ ...look(r.lead), maxWidth: '36em' }}>Your notes, tasks and calendar on one page. It opens in a second, works on the train, and never asks for your attention.</p>
        <span className="flex flex-wrap gap-3" style={look(r.body)}>
          <span className={`${button} bg-foreground text-background`} style={{ padding: '0.7em 1.3em', fontWeight: 600 }}>Try it free</span>
          <span className={`${button} border border-border`} style={{ padding: '0.7em 1.3em', fontWeight: 600 }}>See how it works</span>
        </span>
      </div>
      <p className="text-balance" style={{ ...look(r.h1, 'heading'), marginBottom: '0.8em' }}>Less to look at, more done</p>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${narrow ? 1 : 3}, minmax(0, 1fr))`, gap: narrow ? 28 : 40 }}>
        {[['Everything on one page', 'Monday to Sunday side by side, with the notes that belong to each day.'], ['Quick to write down', 'One key opens a line. Type “Friday 3pm” and it lands where it should.'], ['Yours, offline too', 'It keeps working without a connection and catches up when you are back.']].map(([title, text]) => (
          <div key={title} className="flex flex-col" style={{ gap: '0.5em', ...look(r.body) }}>
            <p style={look(r.h3, 'heading')}>{title}</p>
            <p className={quiet} style={look(r.body)}>{text}</p>
          </div>
        ))}
      </div>
      <div className="grid border-t border-border" style={{ gridTemplateColumns: `repeat(${narrow ? 1 : 3}, minmax(0, 1fr))`, gap: narrow ? 20 : 40, marginTop: 56, paddingTop: 40 }}>
        {[['48,000', 'weeks planned so far'], ['0.9 s', 'to open on an old phone'], ['4.8', 'out of 5, from 2,100 people']].map(([number, text]) => (
          <div key={number}><p className="tabular-nums" style={look(r.h1, 'heading')}>{number}</p><p className={quiet} style={look(r.small)}>{text}</p></div>
        ))}
      </div>
    </div>
  );
}

const ROWS = [['Garden furniture', 'Today', '−$240.00'], ['Refund, Lisbon train', 'Yesterday', '+$38.50'], ['Coffee beans', 'Tuesday', '−$17.20'], ['Rent, December', '1 December', '−$1,150.00']];
export function AppPage({ width, look, roles: r }: PageProps) {
  const narrow = width < 760, card = 'rounded-2xl border border-border bg-background';
  return (
    <div className="flex flex-col" style={{ padding: narrow ? '20px 16px 40px' : '36px 40px 56px', gap: 20 }}>
      <div className="flex items-center justify-between gap-4">
        <p style={look(r.h2, 'heading')}>Good morning, Sam</p>
        <span className={`${button} bg-foreground text-background`} style={{ ...look(r.small), padding: '0.55em 1.1em', fontWeight: 600 }}>Send money</span>
      </div>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${narrow ? 1 : 3}, minmax(0, 1fr))`, gap: 16 }}>
        {[['Balance', '$4,218.60', 'Up $312 this month'], ['Spent in December', '$1,407.20', '$180 less than November'], ['Saved for Japan', '$2,950', '59% of $5,000']].slice(0, narrow ? 2 : 3).map(([label, number, note]) => (
          <div key={label} className={card} style={{ padding: 20 }}>
            <p className={quiet} style={look(r.small)}>{label}</p>
            <p className="tabular-nums" style={{ ...look(r.h2 + (r.h2 < r.display ? 1 : 0), 'heading'), margin: '0.15em 0' }}>{number}</p>
            <p className={quiet} style={look(r.caption)}>{note}</p>
          </div>
        ))}
      </div>
      <div className={card} style={{ padding: '20px 20px 8px' }}>
        <p style={{ ...look(r.h4, 'heading'), marginBottom: '0.6em' }}>Latest</p>
        {ROWS.map(([title, when, amount]) => (
          <div key={title} className="flex items-baseline justify-between gap-4 border-t border-border" style={{ padding: '12px 0' }}>
            <span className="min-w-0"><span className="block" style={look(r.body)}>{title}</span><span className={`block ${quiet}`} style={look(r.small)}>{when}</span></span>
            <span className="tabular-nums" style={look(r.body)}>{amount}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col" style={{ gap: 6 }}>
        <span style={{ ...look(r.small), fontWeight: 550 }}>Find a payment</span>
        <span className={`rounded-xl border border-border ${quiet}`} style={{ ...look(r.body), padding: '0.65em 0.9em' }}>Name, amount or date</span>
      </div>
    </div>
  );
}
