'use client';

// What the makers on the pages share: colors, ready gradients, the code and the way into the tool. All
// of it is as the browser has it, so that a page about one question stays light.
import { createContext, use, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { toCode } from '@/lib/share';
import { btn, focusRing } from '@/lib/ui';
import type { Gradient } from './gradient';
import type { Ready } from './ready';
import type { Settings } from './settings';

/** What the tool opens with: the page's own, until something is changed on it. */
interface Making { set: Settings; update: (patch: Partial<Settings>) => void }
const Shared = createContext<Making | null>(null);
export const useMaking = () => use(Shared)!;
export function Maker({ start, children }: { start: Settings; children: ReactNode }) {
  const [set, setSet] = useState(start);
  return <Shared value={{ set, update: (patch) => setSet((s) => ({ ...s, ...patch })) }}>{children}</Shared>;
}
/** A plain link: the tool starts in the browser and reads the address then. */
export function ToolLink({ className, children }: { className: string; children: ReactNode }) {
  return <a className={className} href={`/tools/css-gradient#s=${toCode(useMaking().set)}`}>{children}</a>;
}

export const card = 'flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4';
export const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const sixOf = (text: string) => { const m = HEX.exec(text.trim())?.[1]; return m ? `#${(m.length === 3 ? [...m].map((c) => c + c).join('') : m).toUpperCase()}` : null; };

/** The other notations are read by what the color converter reads them with. It comes with the first one typed. */
async function readOther(text: string): Promise<string | null> {
  if (text.trim().length < 3) return null;
  try {
    const [{ readAny }, { toHex }] = await Promise.all([import('../color-converter/settings'), import('../color-converter/convert')]), found = readAny(text);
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

/** The colors of a gradient, each to change. */
export function Colours({ g, onChange }: { g: Gradient; onChange: (g: Gradient) => void }) {
  const names = g.stops.length > 2 ? ['first color', 'middle color', 'last color'] : ['first color', 'last color'];
  return (
    <div className={`grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 ${g.stops.length > 2 ? 'sm:grid-cols-3' : ''}`}>
      {g.stops.slice(0, 3).map((s, i) => <Hex key={i} label={names[i]} hex={s.hex} onHex={(hex) => onChange({ ...g, stops: g.stops.map((x, k) => (k === i ? { ...x, hex } : x)) })} />)}
    </div>
  );
}

/** The ready gradients of a page. `draw` is what one looks like in small. */
export function Looks({ looks, on, draw, onPick }: { looks: Ready[]; on: Gradient; draw: (g: Gradient) => CSSProperties; onPick: (g: Gradient) => void }) {
  return (
    <ul className="grid grid-cols-4 gap-2" aria-label="Ready gradients">
      {looks.map((l) => {
        const chosen = JSON.stringify(l.set) === JSON.stringify(on);
        return (
          <li key={l.name} className="min-w-0">
            <button type="button" aria-pressed={chosen} onClick={() => onPick(l.set)} className={`flex w-full flex-col gap-1 rounded-lg text-left ${focusRing}`}>
              <span className={`h-9 w-full rounded-lg ${chosen ? 'outline-2 outline-offset-2 outline-foreground' : ring}`} style={draw(l.set)} />
              <span className="mt-0.5 w-full text-xs leading-tight wrap-break-word">{l.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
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

export interface Piece { id: string; label: string; code: string; note?: string; /** Classes: one long line. */ wrap?: boolean }
/** The code, in each language it comes in. */
export function Output({ pieces, start }: { pieces: Piece[]; start?: string }) {
  const [at, setAt] = useState(start ?? pieces[0].id), piece = pieces.find((p) => p.id === at) ?? pieces[0];
  const [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  const copy = () => navigator.clipboard.writeText(piece.code).then(() => setSaid({ of: piece.code, text: 'Copied' }), () => setSaid({ of: piece.code, text: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {pieces.length > 1 && <Chips label="Language of the code" value={piece.id} options={pieces} onChange={setAt} />}
        <span className="ml-auto flex min-w-0 items-center gap-2">
          <span role="status" className="text-xs text-muted-foreground">{said?.of === piece.code && said.text}</span>
          <button type="button" className={btn} onClick={copy}><Icon name="copy" />Copy</button>
        </span>
      </div>
      <pre tabIndex={0} role="region" aria-label={`${piece.label} code`} data-code className={`max-h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed ${piece.wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : ''} ${focusRing}`}>{piece.code}</pre>
      {piece.note && <p className="text-xs text-muted-foreground">{piece.note}</p>}
    </div>
  );
}
