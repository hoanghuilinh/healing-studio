// The view for sizes people have already: their file, and where each of its sizes falls on the scale.
import { useRef } from 'react';
import { Icon } from '@/components/icon';
import { btn, focusRing } from '@/lib/ui';
import { pxText, ratioName, type Step } from './scale';
import { EXAMPLE, nearestStep, type Fit, type Reading } from './stylesheet';

export const FILES = '.css,.scss,.sass,.less,.pcss,.styl,.js,.mjs,.cjs,.ts,.jsx,.tsx,.vue,.svelte,.astro,.html,.json,.txt';
const LINK = `flex-none rounded px-1 font-medium underline underline-offset-2 ${focusRing}`;

const many = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

interface FileViewProps {
  text: string;
  name?: string;
  steps: Step[];
  /** Each size has a smaller one for phones: the file is held against those for a large screen. */
  fluid: boolean;
  reading: Reading;
  /** The scale nearest to the sizes, and whether it is the one on show. */
  fit: Fit | null;
  isFit: boolean;
  onText: (text: string) => void;
  onOpen: (file: File) => void;
  onFit: () => void;
}

export function FileView({ text, name, steps, fluid, reading, fit, isFit, onText, onOpen, onFit }: FileViewProps) {
  const fileRef = useRef<HTMLInputElement>(null), { sizes, left } = reading;
  const rows = steps.map((x) => ({ x, yours: sizes.filter((s) => nearestStep(steps, s.px) === x) })), used = rows.filter((r) => r.yours.length).length;
  const [far] = sizes.map((s) => ({ s, to: nearestStep(steps, s.px).large })).sort((a, b) => Math.abs(Math.log(b.to / b.s.px)) - Math.abs(Math.log(a.to / a.s.px)));
  const ratio = fit && ratioName(fit.ratio);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 max-md:auto-rows-min max-md:overflow-y-auto md:grid-cols-2">
      <div className="flex min-h-0 flex-col gap-1.5">
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 text-xs">
          <label htmlFor="your-css" className="min-w-0 truncate text-muted-foreground">{name ?? 'Your CSS'}</label>
          <span className="flex gap-2">
            <button className={LINK} onClick={() => fileRef.current?.click()}>Open a file</button>
            <button className={LINK} onClick={() => onText(text ? '' : EXAMPLE)}>{text ? 'Clear' : 'Try an example'}</button>
          </span>
          <input ref={fileRef} type="file" accept={FILES} hidden aria-label="A stylesheet" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) onOpen(file); }} />
        </div>
        <textarea id="your-css" className={`min-h-0 flex-1 resize-none overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre max-md:min-h-24 ${focusRing}`} value={text} spellCheck={false} autoCapitalize="none" autoCorrect="off" wrap="off"
          placeholder="Paste your stylesheet here" onChange={(e) => onText(e.target.value)} />
      </div>
      <div tabIndex={0} role="region" aria-label="Your sizes" className={`flex min-h-0 flex-col gap-3 rounded md:overflow-y-auto ${focusRing}`}>
        <div role="status" className="flex flex-col gap-1 text-sm">
          {!text ? (
            <>
              <p className="font-medium">See the sizes you have now</p>
              <p className="text-muted-foreground">Every size of text in your file, where it falls on this scale, and the same file with the sizes of the scale. A stylesheet, a component with Tailwind classes, a theme or design tokens will do.</p>
              <p className="text-xs text-muted-foreground"><span className="pointer-coarse:hidden">Paste it, open it, or drop it anywhere on the page. </span>The file stays on your device and is not kept.</p>
            </>
          ) : !sizes.length ? <p>There is no size of text in it that holds everywhere.</p> : (
            <>
              <p className="font-medium">{many(sizes.length, 'size')} in your file, {used} on this scale</p>
              <p className="text-xs text-muted-foreground">
                {Math.abs(far.to - far.s.px) < 0.05 ? 'None of them changes.' : `The largest change${fluid ? ', on a large screen,' : ''} is from ${pxText(far.s.px)}px to ${pxText(far.to)}px.`}
                {left > 0 && ` ${left} more ${left === 1 ? 'goes' : 'go'} by the text around ${left === 1 ? 'it' : 'them'} or by the screen, and ${left === 1 ? 'stays as it is' : 'stay as they are'}.`}
              </p>
            </>
          )}
        </div>
        {fit && (isFit ? <p className="flex items-center gap-2 text-sm"><Icon name="check" />This is the scale nearest to your sizes.</p> : (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-muted p-3 text-sm">
            <p><span className="block text-xs text-muted-foreground">Nearest to yours</span>{fit.base}px × {fit.ratio}{ratio && `, ${ratio}`}</p>
            <button className={btn} onClick={onFit}>Use this scale</button>
          </div>
        ))}
        {sizes.length > 0 && (
          <table className="w-full text-sm" aria-label="Your sizes on the scale">
            <thead><tr className="text-left text-xs text-muted-foreground"><th scope="col" className="w-28 pb-1.5 font-normal">On the scale</th><th scope="col" className="pb-1.5 font-normal">In your file</th></tr></thead>
            <tbody>
              {rows.map(({ x, yours }) => (
                <tr key={x.step} className="border-t border-border align-top">
                  <th scope="row" className="py-2 pr-3 text-left font-normal whitespace-nowrap"><span translate="no" className="inline-block w-10 font-mono text-xs">{x.name}</span> <span className="tabular-nums">{pxText(x.large)}px</span></th>
                  <td className="py-2">
                    {yours.length ? (
                      <ul className="flex flex-wrap gap-x-4 gap-y-1">
                        {yours.map((s) => <li key={s.px} className="tabular-nums">{pxText(s.px)}px <span className="text-xs text-muted-foreground"><span aria-hidden="true">×</span><span className="sr-only">, times used: </span>{s.uses}</span></li>)}
                      </ul>
                    ) : <span className="text-xs text-muted-foreground">Not used</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
