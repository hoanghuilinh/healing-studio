'use client';

// What the small makers on the pages of a tool share: a slider, the ready ones, and the way into the tool.
// All of it is as the browser has it, so that a page about one question stays light. A field for a color
// (hex-field.tsx) and the code that comes out (code-output.tsx) are files of their own: not every page has them.
import { createContext, use, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useEarlyText } from '@/lib/fields';
import { toCode } from '@/lib/share';
import { focusRing } from '@/lib/ui';

/**
 * What the tool opens with: the page's own settings, until something is changed there. Each tool makes
 * these three once, in a file of its own: the page around, the settings inside it, and the way into the tool.
 */
export function makingOf<S>(href: string) {
  /** What changes, or what makes it of the settings there are by then: for a part of a part, as two fields may speak up at once. */
  type Change = Partial<S> | ((now: S) => Partial<S>);
  const Shared = createContext<{ set: S; update: (change: Change) => void } | null>(null);
  const useMaking = () => use(Shared)!;
  return {
    useMaking,
    Maker({ start, children }: { start: S; children: ReactNode }) {
      const [set, setSet] = useState(start);
      return <Shared value={{ set, update: (change) => setSet((s) => ({ ...s, ...(typeof change === 'function' ? change(s) : change) })) }}>{children}</Shared>;
    },
    /** A plain link: the tool starts in the browser and reads the address then. `onOpen`: for what goes along another way. */
    ToolLink({ className, onOpen, children }: { className: string; onOpen?: (e: MouseEvent<HTMLAnchorElement>) => void; children: ReactNode }) {
      return <a className={className} href={`${href}#s=${toCode(useMaking().set)}`} onClick={onOpen}>{children}</a>;
    },
  };
}

export const card = 'flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4';
export const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';

/** The ready ones of a page, each with a small picture of it. */
export function Looks<T>({ label, looks, on, draw, onPick, columns = 'grid-cols-4', shape = 'h-9' }: {
  label: string;
  looks: { name: string; set: T }[];
  /** Whether it is the one shown. */
  on: (set: T) => boolean;
  draw: (set: T, i: number) => ReactNode;
  onPick: (set: T) => void;
  columns?: string;
  shape?: string;
}) {
  return (
    <ul className={`grid gap-2 ${columns}`} aria-label={label}>
      {looks.map((l, i) => {
        const chosen = on(l.set);
        return (
          <li key={l.name} className="min-w-0">
            <button type="button" aria-pressed={chosen} onClick={() => onPick(l.set)} className={`flex w-full flex-col gap-1 rounded-lg text-left ${focusRing}`}>
              <span className={`relative w-full overflow-clip rounded-lg ${shape} ${chosen ? 'outline-2 outline-offset-2 outline-foreground' : ''}`}>{draw(l.set, i)}{!chosen && <span className={`absolute inset-0 rounded-lg ${ring}`} />}</span>
              <span className="mt-0.5 w-full text-xs leading-tight wrap-break-word">{l.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A slider for a number. `words`: what it says in place of the number and its unit. */
export function Range({ label, value, within: [least, most], step = 1, unit = '', words = `${value}${unit}`, onChange }: { label: string; value: number; within: readonly [number, number]; step?: number; unit?: string; words?: string; onChange: (v: number) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEarlyText(ref, (v) => onChange(Number(v)));
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
      <span className="flex justify-between gap-2"><span>{label}</span><span className="text-foreground tabular-nums">{words}</span></span>
      <input ref={ref} type="range" autoComplete="off" aria-label={label} aria-valuetext={words} min={least} max={most} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className={`h-6 w-full cursor-pointer accent-foreground ${focusRing}`} />
    </label>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span aria-hidden="true" className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
