// The canvas and the panels for every pair of a palette.
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { ColourField, Group } from '@/components/tool-controls';
import { off } from '@/lib/off';
import { btn, focusRing, iconBtn } from '@/lib/ui';
import { digits, scoreText, type Goal } from './contrast';
import { MAX_COLOURS, type Named } from './link';
import { nearMisses, type Cell, type Tone } from './palette';
import { GoalPicker, HEADING, goalText } from './pair-view';
import { EDGE, Sample } from './parts';

type Rows = (Cell | null)[][];
export interface PaletteProps { tones: Tone[]; rows: Rows; goal: Goal; onOpen: (cell: Cell) => void }

function Name({ tone }: { tone: Tone }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5" title={tone.hex}>
      <span aria-hidden="true" className={`size-3.5 flex-none rounded-full ${EDGE}`} style={{ background: tone.hex }} />
      <span className="truncate font-medium">{tone.name}</span>
    </span>
  );
}

export function PaletteCanvas({ tones, rows, goal, onOpen }: PaletteProps) {
  const pairs = rows.flat().filter((c) => c), good = pairs.filter((c) => c!.ok).length;
  if (tones.length < 2) return (
    <div className="grid min-h-0 flex-1 place-content-center gap-1 rounded-xl border border-dashed border-border p-6 text-center">
      <p className="text-sm font-medium">{tones.length ? 'One color more, and there is a pair to check.' : 'Paste your colors here.'}</p>
      <p className="text-xs text-muted-foreground">A list, CSS variables, a Tailwind theme or design tokens.</p>
    </div>
  );
  return (
    <>
      <p role="status" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{good} of {pairs.length}</strong>
        <span className="text-sm">pairs {goalText(goal)}</span>
      </p>
      <div tabIndex={0} role="region" aria-label="Every pair" className={`min-h-0 flex-1 overflow-auto rounded-xl border border-[rgb(127_127_127/0.35)] ${focusRing}`}>
        <table className="h-full w-full table-fixed border-separate border-spacing-1 text-xs" style={{ minWidth: `${6 + tones.length * 4.25}rem` }}>
          <caption className="sr-only">The contrast of every pair of colors: a row for each text, a column for each background</caption>
          <thead>
            <tr className="h-8">
              <th scope="col" className="sticky top-0 left-0 z-20 w-24 bg-background px-2 text-left font-normal text-muted-foreground">Text, on:</th>
              {tones.map((t, i) => <th key={i} scope="col" className="sticky top-0 z-10 bg-background px-1 text-left"><Name tone={t} /></th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th scope="row" className="sticky left-0 z-10 bg-background px-2 text-left"><Name tone={tones[i]} /></th>
                {row.map((c, k) => (
                  <td key={k} className="h-11">
                    {c && (
                      <button className={`grid size-full place-items-center rounded-md tabular-nums ${focusRing} ${c.ok ? `text-sm font-semibold ${EDGE}` : 'text-muted-foreground hover:bg-muted'}`}
                        style={c.ok ? { color: tones[i].hex, background: tones[k].hex } : undefined} onClick={() => onOpen(c)}
                        aria-label={`${tones[i].name} on ${tones[k].name}, ${digits(c.score, goal.rule)}${goal.rule === 'wcag' ? ' to 1' : ' Lc'}, ${c.ok ? 'passes' : 'fails'}`}>
                        {digits(c.score, goal.rule)}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground max-lg:hidden">The filled ones pass, in the colors of the pair. Press one to see it large, or to change it until it does.</p>
    </>
  );
}

export function PalettePanel({ palette, tones, onPalette, onText }: { palette: Named[]; tones: Tone[]; onPalette: (palette: Named[]) => void; onText: (text: string, pasted: boolean) => boolean }) {
  const [text, setText] = useState('');
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className={HEADING}>Palette</h2>
        {palette.length > 0 && <button className={`rounded px-1 text-xs font-medium underline underline-offset-2 ${focusRing}`} onClick={() => onPalette([])}>Clear</button>}
      </div>
      <div className="flex flex-col gap-2">
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim() && onText(text, false)) setText(''); }}>
          <label className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-muted px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
            <span className="sr-only">Add a color, or paste many</span>
            <input className="w-full min-w-0 bg-transparent font-mono text-sm outline-none" value={text} placeholder="#3B5BFF, navy" spellCheck={false} autoCapitalize="none" autoCorrect="off" autoComplete="off" onChange={(e) => setText(e.target.value)}
              onPaste={(e) => { if (!text && onText(e.clipboardData.getData('text'), true)) e.preventDefault(); }} />
          </label>
          <button className={`${iconBtn} border border-border`} aria-label="Add" title="Add" {...off(!text.trim() || palette.length >= MAX_COLOURS)}><Icon name="plus" /></button>
        </form>
        <p className="text-xs text-muted-foreground">Or paste a list, CSS variables, a Tailwind theme or design tokens: the first {MAX_COLOURS} colors are read out of it.</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {tones.map((t, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
            <ColourField label={t.name} hex={t.hex} onChange={(hex) => onPalette(palette.map((c, k) => (k === i ? { ...c, hex } : c)))} />
            <button className={iconBtn} aria-label={`Remove ${t.name}`} title="Remove" onClick={() => onPalette(palette.filter((_, k) => k !== i))}><Icon name="xmark" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PairRow({ tones, cell, goal, onOpen }: { tones: Tone[]; cell: Cell; goal: Goal; onOpen: (cell: Cell) => void }) {
  const t = tones[cell.text], o = tones[cell.on];
  return (
    <li>
      <button className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted ${focusRing}`} onClick={() => onOpen(cell)}>
        <Sample text={t.hex} on={o.hex} />
        <span className="min-w-0 flex-1 truncate">{t.name} on {o.name}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{scoreText(cell.score, goal.rule)}</span>
      </button>
    </li>
  );
}

export function PaletteGoalPanel({ tones, rows, goal, onGoal, onOpen }: PaletteProps & { onGoal: (goal: Goal) => void }) {
  const near = nearMisses(rows, goal), alone = tones.filter((_, i) => !rows[i].some((c) => c?.ok) && !rows.some((r) => r[i]?.ok));
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Goal</h2>
      <GoalPicker goal={goal} onGoal={onGoal} />
      {near.length > 0 && (
        <Group title="Nearly there">
          <ul className="-mx-2 flex flex-col">{near.map((c) => <PairRow key={`${c.text} ${c.on}`} tones={tones} cell={c} goal={goal} onOpen={onOpen} />)}</ul>
          <p className="text-xs text-muted-foreground">Open one to get the smallest change that passes.</p>
        </Group>
      )}
      {tones.length > 1 && alone.length > 0 && (
        <Group title="Passes with none of the others">
          <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">{alone.map((t, i) => <li key={i} className="max-w-full"><Name tone={t} /></li>)}</ul>
        </Group>
      )}
    </div>
  );
}

export function PartnersPanel({ tones, rows, goal, onOpen }: PaletteProps) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>What goes on what</h2>
      <ul className="flex flex-col gap-3">
        {tones.map((o, k) => {
          const good = rows.map((r) => r[k]).filter((c): c is Cell => !!c?.ok).sort((a, b) => b.score - a.score);
          return (
            <li key={k} className="flex flex-col gap-1.5 text-sm">
              <span className="flex items-center gap-1.5"><span className="text-muted-foreground">On</span><Name tone={o} /></span>
              {good.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {good.map((c) => (
                    <button key={c.text} className={`h-8 rounded-full px-3 text-xs font-semibold ${EDGE} ${focusRing}`} style={{ color: tones[c.text].hex, background: o.hex }} onClick={() => onOpen(c)} aria-label={`${tones[c.text].name} on ${o.name}, ${scoreText(c.score, goal.rule)}`}>
                      <span aria-hidden="true">{tones[c.text].name}</span>
                    </button>
                  ))}
                </span>
              ) : <span className="text-xs text-muted-foreground">None of them {goalText(goal)}.</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Goes back to the palette a pair was opened from, with the colours as they are now. */
export function BackToPalette({ changed, onBack, onPut }: { changed: boolean; onBack: () => void; onPut: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {changed ? <button className={btn} onClick={onPut}><Icon name="check" />Put it in the palette</button> : null}
      <button className={btn} onClick={onBack}>Back to the palette</button>
    </div>
  );
}
