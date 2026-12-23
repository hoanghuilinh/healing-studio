'use client';

// What the small makers on the pages of a tool share: colors, a slider, the ready ones, the code and the way
// into the tool. All of it is as the browser has it, so that a page about one question stays light.
import { createContext, use, useId, useRef, useState, type ReactNode } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { saveBlob } from '@/lib/save';
import { toCode } from '@/lib/share';
import { btn, focusRing } from '@/lib/ui';

/**
 * What the tool opens with: the page's own settings, until something is changed there. Each tool makes
 * these three once, in a file of its own: the page around, the settings inside it, and the way into the tool.
 */
export function makingOf<S>(href: string) {
  const Shared = createContext<{ set: S; update: (patch: Partial<S>) => void } | null>(null);
  const useMaking = () => use(Shared)!;
  return {
    useMaking,
    Maker({ start, children }: { start: S; children: ReactNode }) {
      const [set, setSet] = useState(start);
      return <Shared value={{ set, update: (patch) => setSet((s) => ({ ...s, ...patch })) }}>{children}</Shared>;
    },
    /** A plain link: the tool starts in the browser and reads the address then. */
    ToolLink({ className, children }: { className: string; children: ReactNode }) {
      return <a className={className} href={`${href}#s=${toCode(useMaking().set)}`}>{children}</a>;
    },
  };
}

export const card = 'flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4';
export const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const sixOf = (text: string) => { const m = HEX.exec(text.trim())?.[1]; return m ? `#${(m.length === 3 ? [...m].map((c) => c + c).join('') : m).toUpperCase()}` : null; };

/** The other notations are read by what the color converter reads them with. It comes with the first one typed. */
async function readOther(text: string): Promise<string | null> {
  if (text.trim().length < 3) return null;
  try {
    const [{ readAny }, { toHex }] = await Promise.all([import('@/tools/color-converter/settings'), import('@/tools/color-converter/convert')]), found = readAny(text);
    return found && toHex({ ...found.colour, a: 1 });
  } catch { return null; }
}

/** One color: the browser's own picker, and a field that takes hex or any other notation. */
export function Hex({ label, hex, onHex }: { label: string; hex: string; onHex: (hex: string) => void }) {
  const id = useId(), turnRef = useRef(0), fieldRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<{ text: string; of: string } | null>(null), [bad, setBad] = useState(false);
  // What was typed stays for as long as it is the color.
  const mine = typed?.of === hex ? typed.text : null;
  const take = async (text: string) => {
    const turn = ++turnRef.current, six = sixOf(text);
    setBad(false);
    setTyped({ text, of: six ?? hex });
    const next = six ?? await readOther(text);
    if (!next || turn !== turnRef.current) return;
    setTyped({ text, of: next });
    onHex(next);
  };
  useEarlyText(fieldRef, (text) => void take(text));
  const leave = async () => { const turn = turnRef.current; if (mine !== null && !sixOf(mine) && !await readOther(mine) && turn === turnRef.current) setBad(true); };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className={`flex h-11 min-w-0 items-center gap-2 rounded-full bg-muted pr-3 pl-2 has-[[type=text]:focus-visible]:outline-2 has-[[type=text]:focus-visible]:outline-offset-2 has-[[type=text]:focus-visible]:outline-ring ${bad ? 'shadow-[inset_0_0_0_1.5px_var(--destructive)]' : ''}`}>
        <input
          type="color" aria-label={`Pick the ${label}`} value={hex.toLowerCase()} onChange={(e) => { setTyped(null); setBad(false); onHex(e.target.value.toUpperCase()); }}
          className={`size-7 flex-none cursor-pointer appearance-none overflow-clip rounded-full border-0 bg-transparent p-0 shadow-[0_0_0_1px_rgb(127_127_127/0.4)] [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 ${focusRing}`}
        />
        <input
          ref={fieldRef} type="text" aria-label={`${label[0].toUpperCase()}${label.slice(1)}, in any format`} aria-invalid={bad || undefined} aria-describedby={bad ? id : undefined} className="w-full min-w-0 bg-transparent font-mono text-sm outline-none"
          spellCheck={false} autoCapitalize="none" autoCorrect="off" autoComplete="off" value={mine ?? hex} {...selectsAll} onChange={(e) => void take(e.target.value)} onBlur={() => void leave()}
        />
      </div>
      {bad && <p id={id} role="alert" className="px-3 text-xs">This is not a color. Try #3B5BFF, rgb(59 91 255) or royalblue.</p>}
    </div>
  );
}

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

/** A slider for a number. */
export function Range({ label, value, within: [least, most], step = 1, unit = '', onChange }: { label: string; value: number; within: readonly [number, number]; step?: number; unit?: string; onChange: (v: number) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEarlyText(ref, (v) => onChange(Number(v)));
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
      <span className="flex justify-between gap-2"><span>{label}</span><span className="text-foreground tabular-nums">{value}{unit}</span></span>
      <input ref={ref} type="range" aria-label={label} aria-valuetext={`${value}${unit}`} min={least} max={most} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className={`h-6 w-full cursor-pointer accent-foreground ${focusRing}`} />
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

export interface Piece {
  id: string;
  label: string;
  code: string;
  note?: string;
  /** Classes: one long line. */
  wrap?: boolean;
  /** Its name as a file, where somebody may want one. */
  file?: string;
}
/** The code, in each language it comes in. */
export function Output({ pieces, start }: { pieces: Piece[]; start?: string }) {
  const [at, setAt] = useState(start ?? pieces[0].id), piece = pieces.find((p) => p.id === at) ?? pieces[0];
  const [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  const copy = () => navigator.clipboard.writeText(piece.code).then(() => setSaid({ of: piece.code, text: 'Copied' }), () => setSaid({ of: piece.code, text: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {pieces.length > 1 && <Chips label="Language of the code" value={piece.id} options={pieces} onChange={setAt} />}
        <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
          <span role="status" className="text-xs text-muted-foreground">{said?.of === piece.code && said.text}</span>
          <button type="button" className={btn} onClick={copy}><Icon name="copy" />Copy</button>
          {piece.file && <button type="button" className={btn} onClick={() => saveBlob(new Blob([piece.code], { type: 'text/plain' }), piece.file!)}><Icon name="download" />Download</button>}
        </span>
      </div>
      <pre tabIndex={0} role="region" aria-label={`${piece.label} code`} data-code className={`max-h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed ${piece.wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : ''} ${focusRing}`}>{piece.code}</pre>
      {piece.note && <p className="text-xs text-muted-foreground">{piece.note}</p>}
    </div>
  );
}
