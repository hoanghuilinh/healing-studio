'use client';

// One code that was read: what it does, what stands in it, what to look at first, and what to do with it.
import { Fragment, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { passText } from '@/lib/pass-text';
import { toCode } from '@/lib/share';
import { btn, focusRing } from '@/lib/ui';
import type { Scanned } from './scan';
import { DEFAULTS } from './settings';

/** A long address breaks where one of its parts ends, not in the middle of a word. */
const inParts = (value: string) => value.split(/(?<=[/.?&@])/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>);
const small = `inline-grid size-7 flex-none place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${focusRing}`;

/** `top` stands above what it says, and tells how it was found. `instead`: below that, in place of the way to make it again. */
export function FoundCode({ code: { text, meaning: { name, says, rows, notes, href, again }, size, level, wrong, repairs, inverted, gone, part, least }, number, top, instead }: { code: Scanned; number?: number; top?: ReactNode; instead?: ReactNode }) {
  const [open, setOpen] = useState(false), [told, setTold] = useState<{ of: string; says: string } | null>(null);
  const copy = (what: string, value: string) => navigator.clipboard.writeText(value).then(() => setTold({ of: what, says: `${what} copied` }), () => setTold({ of: '', says: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <li className={`@container flex min-w-0 flex-col gap-3 ${top && !number ? '' : 'rounded-xl border border-border p-3 sm:p-4'}`}>
      {top}
      <div className="flex min-w-0 items-start gap-2.5">
        {number && <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-[#2F5BFF] text-xs font-semibold text-white forced-color-adjust-none">{number}</span>}
        <div className="flex min-w-0 flex-col">
          <h3 className="font-semibold tracking-tight wrap-anywhere">{number && <span className="sr-only">{`Code ${number}: `}</span>}{says}</h3>
          <p className="text-xs text-muted-foreground">{name}</p>
        </div>
      </div>
      <dl className="flex flex-col gap-1.5 text-sm">
        {rows.map(({ label, value, hidden, strong }) => (
          <div key={label} className="flex items-start gap-3">
            <dt className="w-24 flex-none pt-0.5 text-muted-foreground">{label}</dt>
            <dd className="flex min-w-0 flex-1 items-start justify-between gap-2">
              {hidden && !open ? <button type="button" className={`${btn} h-7 px-3 text-xs`} onClick={() => setOpen(true)}>Show it</button> : (
                <>
                  <span className="max-h-40 min-w-0 overflow-y-auto pt-0.5 whitespace-pre-wrap wrap-anywhere">{strong ? <>{inParts(value.slice(0, -strong.length))}<strong className="inline-block max-w-full font-semibold">{strong}</strong></> : inParts(value)}</span>
                  <button type="button" className={small} aria-label={`Copy: ${label}`} onClick={() => copy(label, value)}><Icon name={told?.of === label ? 'check' : 'copy'} size={14} /></button>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {notes.map((note) => <p key={note} className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed"><span className="mt-1"><Icon name="circle-info" size={14} /></span>{note}</p>)}
      <div className="flex flex-wrap items-center gap-2">
        {href && <a className={btn} href={href} target="_blank" rel="noopener noreferrer nofollow"><Icon name="link" />Open link</a>}
        <button type="button" className={btn} onClick={() => copy('All of it', text)}><Icon name="copy" />Copy all</button>
        {again && !instead && <a className={btn} href={`/tools/qr-code#s=${toCode({ ...DEFAULTS, ...again.words })}`} onClick={() => { if (again.password) passText(`wifi:${again.password}`); }}><Icon name="magic-wand" />Make it again</a>}
        <span role="status" className="text-xs text-muted-foreground empty:hidden">{told?.says}</span>
      </div>
      {instead}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {`${size} × ${size} squares, repair level ${level}. ${!wrong ? 'Nothing had to be repaired.' : wrong > repairs ? `${wrong} of its pieces are gone. It can repair ${repairs}, and up to twice as many when it is plain which ones are gone.` : `${wrong} of its pieces had to be repaired; it can repair ${repairs}.`}`}
        {gone !== undefined && !top && ' One of its corner squares could not be made out, and most other scanners give up then.'}
        {part && ` It is part ${part.at} of ${part.of}: the text goes on in the others.`}
        {inverted && ' Its squares are light on dark, which half of the scanners we tried do not read.'}
        {least && ` Made here, the same text takes ${least} × ${least}: larger squares, which are read from further away.`}
      </p>
    </li>
  );
}
