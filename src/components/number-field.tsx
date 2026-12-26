import { useRef, useState } from 'react';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { inLatin } from '@/lib/typed';

/** "1,5", " 24px" and "1.200,5" as numbers, and "١٦" too. */
export function readNumber(text: string): number | null {
  const plain = inLatin(text).replace(/[\s']/g, ''), last = Math.max(plain.lastIndexOf(','), plain.lastIndexOf('.'));
  // The last of the two marks is the decimal one, unless it comes up more than once.
  const mark = plain[last], one = plain.split(mark).length === 2;
  const v = Number.parseFloat(last < 0 ? plain : one ? `${plain.slice(0, last).replace(/[.,]/g, '')}.${plain.slice(last + 1)}` : plain.replace(/[.,]/g, ''));
  return Number.isFinite(v) ? v : null;
}

/**
 * One number, in a round field with its unit. What is typed stays as it was typed for as long as it is
 * the value; a comma may be the decimal mark, and the arrow keys step (with Shift, ten times as far).
 */
export function NumberField({ label, unit, value, min, max, step = 1, places = 4, bare, onChange }: { label: string; unit?: string; value: number; min: number; max: number; step?: number; places?: number; /** In a row that says what it is: its label is only read out. */ bare?: boolean; onChange: (v: number) => void }) {
  const fieldRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<{ text: string; of: number } | null>(null);
  const now = Number(value.toFixed(places)), short = (v: number) => String(+v.toFixed(places)), written = typed && typed.of === value ? typed.text : short(value);
  const within = (v: number) => Math.min(max, Math.max(min, v));
  const take = (text: string) => {
    const v = readNumber(text), good = v !== null && v === within(v);
    setTyped({ text, of: good ? v : value });
    if (good) onChange(v);
  };
  useEarlyText(fieldRef, take);
  const settle = () => { const v = typed && readNumber(typed.text); setTyped(null); if (v !== null && v !== within(v)) onChange(within(v)); };
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm">
      <span className={bare ? 'sr-only' : 'font-medium'}>{label}</span>
      <span className={`flex h-11 items-center gap-2 rounded-full bg-muted ${bare ? 'px-3' : 'px-4'} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring`}>
        <input ref={fieldRef} className="w-full min-w-0 bg-transparent font-mono text-sm tabular-nums outline-none" type="text" inputMode="decimal" autoComplete="off" value={written} {...selectsAll} onBlur={settle}
          role="spinbutton" aria-valuenow={now} aria-valuemin={min} aria-valuemax={max} aria-valuetext={`${short(value)}${unit ? ` ${unit}` : ''}`}
          onChange={(e) => take(e.target.value)}
          onKeyDown={(e) => {
            const way = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
            if (e.key === 'Enter') settle();
            if (!way) return;
            e.preventDefault();
            setTyped(null);
            onChange(within(+(value + way * step * (e.shiftKey ? 10 : 1)).toFixed(places)));
          }} />
        {unit && <span aria-hidden="true" className="flex-none text-xs text-muted-foreground">{unit}</span>}
      </span>
    </label>
  );
}
