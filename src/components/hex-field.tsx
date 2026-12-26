'use client';

// A field for one color on the pages of a tool, light enough for them. The tools have a picker of their own (tool-controls.tsx).
import { useId, useRef, useState } from 'react';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { inLatin } from '@/lib/typed';
import { focusRing } from '@/lib/ui';

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const sixOf = (text: string) => { const m = HEX.exec(inLatin(text).trim())?.[1]; return m ? `#${(m.length === 3 ? [...m].map((c) => c + c).join('') : m).toUpperCase()}` : null; };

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
  const id = useId(), turnRef = useRef(0), fieldRef = useRef<HTMLInputElement>(null), pickerRef = useRef<HTMLInputElement>(null);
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
  const pick = (picked: string) => { setTyped(null); setBad(false); onHex(picked.toUpperCase()); };
  useEarlyText(fieldRef, (text) => void take(text));
  useEarlyText(pickerRef, pick);
  const leave = async () => { const turn = turnRef.current; if (mine !== null && !sixOf(mine) && !await readOther(mine) && turn === turnRef.current) setBad(true); };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className={`flex h-11 min-w-0 items-center gap-2 rounded-full bg-muted pr-3 pl-2 has-[[type=text]:focus-visible]:outline-2 has-[[type=text]:focus-visible]:outline-offset-2 has-[[type=text]:focus-visible]:outline-ring ${bad ? 'shadow-[inset_0_0_0_1.5px_var(--destructive)]' : ''}`}>
        <input
          ref={pickerRef} type="color" autoComplete="off" aria-label={`Pick the ${label}`} value={hex.toLowerCase()} onChange={(e) => pick(e.target.value)}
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
