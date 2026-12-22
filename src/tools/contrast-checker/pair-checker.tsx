'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import type { Shows } from '@/data/contrast-pages';
import { btn, focusRing } from '@/lib/ui';
import { ColourInput } from '../color-converter/colour-input';
import { readColour, toHex, type Colour } from '../color-converter/convert';
import { LEVELS, SIGHTS, USES, changesFor, goodFor, hexOf, lcOf, needOf, ratioOf, scoreText, shownOf, type Goal, type Pair } from './contrast';
import { Drawn, EDGE, Pass, Sample, verdict } from './parts';

const lcText = (pair: Pair) => { const { text, on } = shownOf(pair); return scoreText(Math.abs(lcOf(text, on)), 'apca'); };
const ratioText = (pair: Pair) => { const { text, on } = shownOf(pair); return scoreText(ratioOf(text, on), 'wcag'); };
const ROWS = 'flex flex-col gap-2.5 text-sm';
const BLACK = readColour('#000000')!, WHITE = readColour('#FFFFFF')!;

/** The number, large, and what it means. */
function Score({ value, children }: { value: string; children: ReactNode }) {
  return <p role="status" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"><strong className="text-2xl font-semibold tracking-tight tabular-nums">{value}</strong><span className="text-sm">{children}</span></p>;
}

function Wcag({ pair }: { pair: Pair }) {
  const { text, on } = shownOf(pair), ratio = ratioOf(text, on);
  return (
    <>
      <Score value={ratioText(pair)}>{verdict(ratio)}</Score>
      <ul className={ROWS}>
        {USES.map((u) => <li key={u.label} className="flex items-center gap-3"><span className="min-w-0 flex-1">{u.label}</span><span className="text-xs text-muted-foreground tabular-nums">{u.grade}, {u.need}:1</span><Pass ok={ratio >= u.need} /></li>)}
      </ul>
    </>
  );
}

function Apca({ pair }: { pair: Pair }) {
  const { text, on } = shownOf(pair), lc = lcOf(text, on), ratio = ratioOf(text, on);
  return (
    <>
      <Score value={lcText(pair)}>{goodFor(lc)}</Score>
      <p className="flex items-center gap-3 text-sm"><span className="min-w-0 flex-1">WCAG 2, for text</span><span className="text-xs text-muted-foreground tabular-nums">{ratioText(pair)}</span><Pass ok={ratio >= 4.5} /></p>
    </>
  );
}

function Fix({ pair, onCopy }: { pair: Pair; onCopy: (text: string) => void }) {
  const { text, on } = shownOf(pair), ratio = ratioOf(text, on);
  return (
    <>
      <Score value={ratioText(pair)}>{verdict(ratio)}</Score>
      <ul className={ROWS}>
        {LEVELS.map((l) => {
          const goal: Goal = { rule: 'wcag', level: l.id }, ok = ratio >= needOf(goal), change = ok ? null : changesFor(pair, goal).find((c) => c.part === 'text' && c.way !== 'solid');
          const next = change && { ...pair, text: change.colour }, hex = next ? hexOf(shownOf(next).text) : '';
          return (
            <li key={l.id} className="flex min-h-11 items-center gap-3">
              <Sample text={next ? hex : hexOf(text)} on={hexOf(on)} />
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-medium">{l.label}, {l.wcag}:1</span><span className="text-xs text-muted-foreground tabular-nums">{ok ? 'Yours passes' : next ? `${hex}, ${ratioText(next)}` : 'Change the background too'}</span></span>
              {next && <button type="button" className={btn} onClick={() => onCopy(hex)} aria-label={`Copy ${hex}`}><Icon name="copy" />Copy</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Sight({ pair }: { pair: Pair }) {
  const { text, on } = shownOf(pair);
  return (
    <>
      <Score value={ratioText(pair)}>between the two, for people who see every color</Score>
      <ul className={ROWS}>
        {SIGHTS.map((s) => {
          const t = s.as(text), b = s.as(on);
          return (
            <li key={s.label} className="flex items-center gap-3">
              <span aria-hidden="true" className={`grid h-9 w-16 flex-none grid-cols-2 overflow-hidden rounded-lg ${EDGE}`}><span style={{ background: hexOf(t) }} /><span style={{ background: hexOf(b) }} /></span>
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-medium">{s.label}</span><span className="text-xs text-muted-foreground">{s.note.replace('colour', 'color')}</span></span>
              <span className="text-xs tabular-nums">{scoreText(ratioOf(t, b), 'wcag')}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Ink({ on }: { on: Colour }) {
  const both = [{ name: 'Black', pair: { text: BLACK, on } }, { name: 'White', pair: { text: WHITE, on } }].map((b) => { const s = shownOf(b.pair); return { ...b, ratio: ratioOf(s.text, s.on), lc: Math.abs(lcOf(s.text, s.on)) }; });
  const best = (by: 'ratio' | 'lc') => (both[0][by] >= both[1][by] ? 'Black' : 'White');
  return (
    <>
      <Score value={best('ratio')}>{best('ratio') === best('lc') ? 'By WCAG 2 and by APCA' : `By WCAG 2. APCA says ${best('lc').toLowerCase()}`}</Score>
      <ul className={ROWS}>
        {both.map((b) => (
          <li key={b.name} className="flex items-center gap-3">
            <Sample text={hexOf(shownOf(b.pair).text)} on={hexOf(shownOf(b.pair).on)} />
            <span className="flex min-w-0 flex-1 flex-col"><span className="font-medium">{b.name}</span><span className="text-xs text-muted-foreground tabular-nums">{lcText(b.pair)}</span></span>
            <span className="text-xs text-muted-foreground tabular-nums">{ratioText(b.pair)}</span><Pass ok={b.ratio >= 4.5} />
          </li>
        ))}
      </ul>
    </>
  );
}

const LABELS: Record<Shows, [string, string]> = { wcag: ['Text', 'Background'], apca: ['Text', 'Background'], fix: ['Text', 'Background'], sight: ['One color', 'The other'], ink: ['', 'Background'] };

/** Checks two colours, on a page about one question. */
export function PairChecker({ text, on, shows, as }: { text: string; on: string; shows: Shows; as?: 'button' }) {
  const [pair, setPair] = useState<Pair>(() => ({ text: readColour(text)!, on: readColour(on)! }));
  const [said, setSaid] = useState('');
  const seen = shownOf(pair), ink = hexOf(seen.text), paper = hexOf(seen.on);
  const change = (part: keyof Pair) => (c: Colour) => { setPair((p) => ({ ...p, [part]: c })); setSaid(''); };
  const copy = (value: string) => navigator.clipboard.writeText(value).then(() => setSaid(`${value} copied`), () => setSaid('Copy failed. Your browser blocked the clipboard.'));
  const fields = (['text', 'on'] as const).filter((part) => shows !== 'ink' || part === 'on');
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      {shows === 'sight' ? (
        <div aria-hidden="true" data-swatch className={`grid aspect-[5/2] grid-cols-2 overflow-hidden rounded-xl ${EDGE}`}><span style={{ background: ink }} /><span style={{ background: paper }} /></div>
      ) : as === 'button' ? (
        <div aria-hidden="true" data-swatch className={`flex aspect-[5/2] flex-wrap place-content-center items-center gap-4 rounded-xl bg-background px-4 ${EDGE}`}>
          <Drawn say="Get started" className="rounded-full px-6 py-3 text-base font-semibold" style={{ background: paper, color: ink }} />
          <Drawn say="New" className="rounded-md px-2 py-0.5 text-xs font-medium" style={{ background: paper, color: ink }} />
        </div>
      ) : (
        <div aria-hidden="true" data-swatch className={`grid aspect-[5/2] place-content-center gap-1.5 rounded-xl px-4 text-center ${EDGE}`} style={{ background: paper, color: ink }}>
          {(shows === 'ink' ? ['#000000', '#FFFFFF'] : [ink]).map((color) => <Drawn key={color} say="Can everyone read this?" className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl" style={{ color }} />)}
          {shows !== 'ink' && <Drawn say="Most text has about this size." className="text-sm" />}
        </div>
      )}
      <div className={`grid gap-3 ${fields.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {fields.map((part) => {
          const label = as === 'button' ? (part === 'text' ? 'Label' : 'Button') : LABELS[shows][part === 'text' ? 0 : 1];
          return (
            <div key={part} className="flex min-w-0 flex-col gap-1.5">
              <span aria-hidden="true" className="text-sm font-medium">{label}</span>
              <ColourInput label={`${label}, in any format`} value={pair[part]} swatch pick={false} onColour={change(part)} />
            </div>
          );
        })}
      </div>
      {shows === 'wcag' ? <Wcag pair={pair} /> : shows === 'apca' ? <Apca pair={pair} /> : shows === 'fix' ? <Fix pair={pair} onCopy={copy} /> : shows === 'sight' ? <Sight pair={pair} /> : <Ink on={pair.on} />}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {shows !== 'ink' && <a href={`/tools/contrast-checker#text=${encodeURIComponent(toHex(pair.text))}&on=${encodeURIComponent(toHex(pair.on))}${shows === 'apca' ? '&goal=apca-text' : ''}`} className={`rounded-sm text-sm font-medium underline underline-offset-2 ${focusRing}`}>Change this pair in the tool</a>}
        {shows === 'fix' && <span role="status" className="text-xs text-muted-foreground">{said}</span>}
      </div>
    </div>
  );
}
