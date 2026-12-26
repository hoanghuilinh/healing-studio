// The canvas and the panels for two colours.
import { useCallback, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { RecentColours } from '@/components/colour-parts';
import { Chips, Group } from '@/components/tool-controls';
import { focusRing, iconBtn } from '@/lib/ui';
import { Chart } from '../color-converter/chart';
import { ColourInput } from '../color-converter/colour-input';
import { readColour, toHex, within, write, type Colour } from '../color-converter/convert';
import { ColourSliders } from '../color-converter/sliders';
import { LEVELS, RULES, SIGHTS, USES, changesFor, hexOf, lcOf, passes, ratioOf, roomFor, scoreOf, scoreText, shownOf, goodFor, type Change, type Goal, type Pair, type Part, type Rgb } from './contrast';
import { Drawn, EDGE, Pass, Sample, verdict } from './parts';
import type { Settings } from './settings';

export const HEADING = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
const ROW = `flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted ${focusRing}`;
const PARTS: { id: Part; label: string }[] = [{ id: 'text', label: 'Text' }, { id: 'on', label: 'Background' }];

export interface PairProps {
  set: Settings;
  /** One of the two is another colour now. */
  onPart: (part: Part, c: Colour) => void;
  /** It is settled on. */
  onDone: (c: Colour) => void;
}

export function PairCanvas({ set, onPart, onDone, onSwap }: PairProps & { onSwap: () => void }) {
  const { text, on } = shownOf(set), ratio = ratioOf(text, on), lc = lcOf(text, on), ink = hexOf(text), paper = hexOf(on);
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 sm:gap-2">
        {PARTS.map((p, i) => (
          <div key={p.id} className={`flex flex-col gap-1 ${i ? 'order-3' : 'order-1'}`}>
            <span aria-hidden="true" className="px-1 text-xs text-muted-foreground">{p.label}</span>
            <ColourInput label={`${p.label} color, in any format`} value={set[p.id]} shown={within(set[p.id], 'srgb')} swatch onColour={(c) => onPart(p.id, c)} onDone={onDone} />
          </div>
        ))}
        <button className={`${iconBtn} order-2 mb-1`} onClick={onSwap} aria-label="Swap the two colors" title="Swap the two colors"><Icon name="swap" /></button>
      </div>
      <p role="status" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{scoreText(ratio, 'wcag')}</strong>
        <span className="text-sm">{verdict(ratio)}</span>
        <span className="ml-auto text-sm text-muted-foreground max-sm:hidden side:hidden">APCA {scoreText(Math.abs(lc), 'apca')}</span>
      </p>
      {/* As much of a page as there is room for. */}
      <div role="img" aria-label={`Text, a button and an icon in ${ink} on ${paper}`} className={`flex min-h-0 flex-1 flex-col justify-center-safe overflow-hidden rounded-xl [container-type:size] ${EDGE}`} style={{ background: paper, color: ink }}>
        <div aria-hidden="true" className="flex flex-col gap-2 px-5 py-3 sm:gap-4 lg:px-10 [@container_(max-height:3.5rem)]:py-0">
          <Drawn say="Can everyone read this?" className="text-2xl leading-tight font-semibold tracking-tight lg:text-4xl" />
          <Drawn say="Most text has about this size. Look at it on a phone outside, or with the screen turned down, where weak colors give up first." className="max-w-prose text-sm leading-relaxed lg:text-base [@container_(max-height:8.5rem)]:hidden" />
          <Drawn say="Small print, such as a caption or a price note, is the hardest of all." className="text-xs [@container_(max-height:16rem)]:hidden" />
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold [@container_(max-height:13rem)]:hidden">
            <Drawn say="Get started" className="rounded-full px-4 py-2" style={{ background: ink, color: paper }} />
            <Drawn say="Read more" className="rounded-full border-[1.5px] px-4 py-2" style={{ borderColor: ink }} />
            <Icon name="search" size={22} /><Icon name="bookmark" size={22} />
          </div>
        </div>
      </div>
    </>
  );
}

export function ResultPanel({ set }: { set: Settings }) {
  const { text, on } = shownOf(set), ratio = ratioOf(text, on), lc = lcOf(text, on);
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Result</h2>
      <Group title="WCAG 2.2">
        <ul className="flex flex-col gap-2.5">
          {USES.map((u) => (
            <li key={u.label} className="flex items-center gap-3 text-sm">
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-medium">{u.label}</span><span className="text-xs text-muted-foreground">{u.note}</span></span>
              <span className="text-xs text-muted-foreground tabular-nums">{u.need}:1</span>
              <Pass ok={ratio >= u.need} />
            </li>
          ))}
        </ul>
      </Group>
      <Group title="APCA">
        <p className="text-sm"><strong className="font-semibold tabular-nums">{scoreText(Math.abs(lc), 'apca')}</strong>{lc < 0 ? ', light on dark' : lc > 0 ? ', dark on light' : ''}</p>
        <p className="text-sm">{goodFor(lc)}</p>
        <p className="text-xs text-muted-foreground">A newer way to count, closer to what people see. No law asks for it yet.</p>
      </Group>
    </div>
  );
}

const WORDS: Record<Part, Record<Change['way'], string>> = {
  text: { lighter: 'Lighter text', darker: 'Darker text', solid: 'More solid text' },
  on: { lighter: 'Lighter background', darker: 'Darker background', solid: '' },
};
export const needText = (goal: Goal, level = goal.level) => { const l = LEVELS.find((x) => x.id === level)!; return goal.rule === 'wcag' ? `${l.wcag}:1` : `Lc ${l.apca}`; };

/** After "pairs" or "none of them": what they do. */
export const goalText = (goal: Goal) => `reach ${needText(goal)}, for ${{ large: 'large text', text: 'text', strict: 'the strictest rule' }[goal.level]}`;

/** Which rule, and how strict. */
export function GoalPicker({ goal, onGoal }: { goal: Goal; onGoal: (goal: Goal) => void }) {
  return (
    <div className="flex flex-col gap-2.5">
      <Chips label="Rule" value={goal.rule} options={RULES} onChange={(rule) => onGoal({ ...goal, rule })} />
      <Chips label="Goal" value={goal.level} options={LEVELS.map((l) => ({ id: l.id, label: `${l.label} ${needText(goal, l.id)}` }))} onChange={(level) => onGoal({ ...goal, level })} />
    </div>
  );
}

function Offer({ pair, title, note, onUse }: { pair: Pair; title: string; note: ReactNode; onUse: () => void }) {
  const { text, on } = shownOf(pair);
  return (
    <li>
      <button className={ROW} onClick={onUse}>
        <Sample text={hexOf(text)} on={hexOf(on)} />
        <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm font-medium">{title}</span><span className="text-xs text-muted-foreground">{note}</span></span>
        <span className="text-xs font-medium">Use</span>
      </button>
    </li>
  );
}

export function FixPanel({ set, onGoal, onPart }: Pick<PairProps, 'set' | 'onPart'> & { onGoal: (goal: Goal) => void }) {
  const { goal } = set, ok = passes(set, goal), changes = ok ? [] : changesFor(set, goal);
  const score = (pair: Pair) => { const s = shownOf(pair); return scoreText(scoreOf(s.text, s.on, goal.rule), goal.rule); };
  const rooms = ok ? PARTS.map((p) => ({ ...p, colour: roomFor(set, p.id, goal) })).filter((p) => toHex(p.colour) !== toHex(set[p.id])) : [];
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Make it pass</h2>
      <GoalPicker goal={goal} onGoal={onGoal} />
      {ok && !rooms.length ? <p className="text-sm">It passes, with nothing to spare.</p> : ok ? (
        <Group title="It passes. How far each color can go">
          <ul className="-mx-2 flex flex-col">
            {rooms.map((p) => { const pair: Pair = { text: set.text, on: set.on, [p.id]: p.colour }; return <Offer key={p.id} pair={pair} title={`${p.label} up to ${toHex({ ...p.colour, a: 1 })}`} note={score(pair)} onUse={() => onPart(p.id, p.colour)} />; })}
          </ul>
        </Group>
      ) : changes.length ? (
        <Group title="Smallest change first">
          <ul className="-mx-2 flex flex-col">
            {changes.map((c) => {
              const pair: Pair = { text: set.text, on: set.on, [c.part]: c.colour };
              return <Offer key={`${c.part} ${c.way}`} pair={pair} title={WORDS[c.part][c.way]} note={`${c.way === 'solid' ? `Opacity ${Math.round(c.colour.a * 100)}%` : toHex({ ...c.colour, a: 1 })}, ${score(pair)}`} onUse={() => onPart(c.part, c.colour)} />;
            })}
          </ul>
          <p className="text-xs text-muted-foreground">Each keeps the hue and changes one color only.</p>
        </Group>
      ) : <p className="text-sm">Changing one of the two is not enough here. Move them apart: one lighter, the other darker.</p>}
    </div>
  );
}

export function ColoursPanel({ set, part, onChoose, recent, onPart }: Pick<PairProps, 'set' | 'onPart'> & { part: Part; onChoose: (part: Part) => void; recent: string[] }) {
  const { goal } = set, own = set[part], colour = within(own, 'srgb'), other = part === 'text' ? set.on : set.text, alpha = own.a;
  // Only what the line depends on: moving the point about does not draw the chart anew.
  const holds = useCallback((c: Colour) => passes(part === 'text' ? { text: { ...c, a: alpha }, on: other } : { text: other, on: { ...c, a: alpha } }, goal), [part, other, alpha, goal]);
  const move = (change: Partial<Colour>) => onPart(part, { ...own, ...change });
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={HEADING}>Change</h2>
        <Chips label="Change" value={part} options={PARTS} onChange={onChoose} />
      </div>
      <figure className="flex flex-col gap-2">
        <div className="flex h-44 rounded-lg border border-border p-2"><Chart colour={colour} limit="srgb" css={write({ ...colour, a: 1 }, 'oklch')} holds={holds} onChange={move} /></div>
        <figcaption className="text-xs text-muted-foreground">Up is lighter, right is stronger. Pale colors do not reach {needText(goal)}.</figcaption>
      </figure>
      <ColourSliders colour={colour} limit="srgb" opacity={part === 'text'} onMove={move} />
      <RecentColours recent={recent} onPick={(hex) => onPart(part, readColour(hex)!)} />
    </div>
  );
}

export function SightPanel({ set }: { set: Settings }) {
  const { text, on } = shownOf(set), { rule } = set.goal, score = (a: Rgb, b: Rgb) => scoreText(scoreOf(a, b, rule), rule);
  return (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>Color blindness</h2>
      <ul className="flex flex-col gap-2.5">
        {SIGHTS.map((s) => {
          const t = s.as(text), b = s.as(on);
          return (
            <li key={s.label} className="flex items-center gap-3 text-sm">
              <Sample text={hexOf(t)} on={hexOf(b)} />
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-medium">{s.label}</span><span className="text-xs text-muted-foreground">{s.note}</span></span>
              <span className="text-xs tabular-nums">{score(t, b)}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">The contrast that is left when some colors cannot be seen. Do not let color alone say something either.</p>
    </div>
  );
}

/** The result in words, to paste into a ticket or a review. */
export function reportOf(set: Pair): string {
  const { text, on } = shownOf(set), ratio = ratioOf(text, on), lc = lcOf(text, on), good = USES.filter((u) => ratio >= u.need).map((u) => `${u.label.toLowerCase()} (${u.grade})`);
  return [
    `Text ${toHex(set.text)} on ${toHex(set.on)}`,
    `WCAG 2.2: ${scoreText(ratio, 'wcag')}. ${good.length ? `Passes for ${good.join(', ')}.` : 'Passes for nothing.'}`,
    `APCA: ${scoreText(Math.abs(lc), 'apca')}. ${goodFor(lc)}`,
  ].join('\n');
}
