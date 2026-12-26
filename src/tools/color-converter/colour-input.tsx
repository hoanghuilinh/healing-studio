import { useId, useRef, useState } from 'react';
import { EyeDropperButton } from '@/components/colour-parts';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { same } from '@/state/history';
import { fits, labelOf, write, type Colour, type Notation } from './convert';
import { readAny } from './settings';

/**
 * Takes a colour in any notation. What is typed stays as it is for as long as it is the colour;
 * once that changes somewhere else, the field shows it in the notation used last.
 */
export function ColourInput({ label, value, shown = value, start = 'hex', commas, strong, swatch, onColour, onDone, onFile, pick = true }: {
  label: string;
  value: Colour;
  /** The colour to write out, where it is not quite the chosen one. */
  shown?: Colour;
  start?: Notation;
  commas?: boolean;
  /** What to say when the typed colour is stronger than any screen can show. */
  strong?: string;
  /** Shows the colour in front, in place of the name of its notation. */
  swatch?: boolean;
  onColour: (colour: Colour) => void;
  /** The colour is settled on: the field was left, or it was picked from the screen. */
  onDone?: (colour: Colour) => void;
  /** Text that is not one colour was pasted: true when it was taken care of. */
  onFile?: (text: string) => boolean;
  pick?: boolean;
}) {
  const id = useId(), fieldRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<{ text: string; of: Colour } | null>(null);
  const [as, setAs] = useState(start);
  const [bad, setBad] = useState(false);
  const mine = typed && same(typed.of, value) ? typed.text : null, found = mine === null ? null : readAny(mine);
  // The notations without words for a strong colour leave it to one that has them.
  const out = !fits(shown) && ['hex', 'rgb', 'hsl', 'hwb', 'hsb'].includes(as) ? 'oklch' : as;
  const written = mine ?? write(shown, out, commas);
  // What it was read as, unless it says so itself: rgb(…) needs no label, and all the room.
  const read = swatch || written.includes('(') ? '' : mine === null ? labelOf(out) : found && (found.as ? labelOf(found.as) : 'Name');

  const take = (text: string) => {
    const next = readAny(text);
    setBad(false);
    if (next?.as) setAs(next.as);
    setTyped({ text, of: next?.colour ?? value });
    if (next) onColour(next.colour);
  };
  useEarlyText(fieldRef, take);
  const leave = () => {
    if (found) onDone?.(found.colour);
    else if (mine?.trim()) setBad(true);
    else setTyped(null);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <label className={`flex h-11 min-w-0 flex-1 items-center rounded-full bg-muted ${swatch ? 'gap-2.5 pr-3 pl-2.5' : 'gap-3 px-4'} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${bad ? 'shadow-[inset_0_0_0_1.5px_var(--destructive)]' : ''}`}>
          <span className="sr-only">{label}</span>
          {swatch && <span aria-hidden="true" className="size-6 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: write(shown, 'oklch') }} />}
          <input ref={fieldRef} className="w-full min-w-0 bg-transparent font-mono text-sm outline-none" spellCheck={false} autoCapitalize="none" autoCorrect="off" autoComplete="off"
            value={written} aria-invalid={bad || undefined} aria-describedby={bad ? id : undefined}
            {...selectsAll} onBlur={leave}
            onKeyDown={(e) => { if (e.key === 'Enter') leave(); }}
            onChange={(e) => take(e.target.value)}
            onPaste={(e) => { const text = e.clipboardData.getData('text'); if (onFile && !readAny(text) && onFile(text)) e.preventDefault(); }} />
          {read && <span aria-hidden="true" className="flex-none text-xs text-muted-foreground">{read}</span>}
        </label>
        {/* Two such fields beside each other need the room on a phone, where no browser has this button anyway. */}
        {pick && <span className={swatch ? 'contents max-sm:hidden side:hidden' : 'contents'}><EyeDropperButton onPick={(hex) => { take(hex); onDone?.(readAny(hex)!.colour); }} /></span>}
      </div>
      {bad && <p id={id} role="alert" className="px-4 text-xs">This is not a color. Try #3B5BFF, hsl(230 100% 62%), royalblue or blue-600.</p>}
      {strong && found && !fits(found.colour, 'p3') && <p role="status" className="px-4 text-xs text-muted-foreground"><span className="block">{strong}</span></p>}
    </div>
  );
}
