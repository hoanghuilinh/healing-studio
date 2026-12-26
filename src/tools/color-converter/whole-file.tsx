// The canvas and the panels for every colour of a file.
import { useRef } from 'react';
import { Chips, Group } from '@/components/tool-controls';
import { focusRing } from '@/lib/ui';
import { labelOf } from './convert';
import { FILE_NOTATIONS, type Converted, type FileNotation } from './stylesheet';

const HEADING = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
const BOX = `min-h-0 flex-1 resize-none overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre ${focusRing}`;
const LINK = `flex-none rounded px-1 font-medium underline underline-offset-2 ${focusRing}`;
const FILES = '.css,.scss,.sass,.less,.pcss,.json,.js,.mjs,.cjs,.ts,.jsx,.tsx,.vue,.svelte,.astro,.html,.svg,.txt';
const ROWS = 100;

const EXAMPLE = `:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --ring: #3B5BFF;
}

.button {
  color: white;
  background: hsl(var(--primary));
  box-shadow: 0 2px 8px rgba(2, 8, 23, 0.16);
}

.button:hover {
  background: hsl(var(--primary) / 0.9);
}
`;

export function FileCanvas({ text, name, to, result, onText, onOpen }: { text: string; name?: string; to: FileNotation; result: Converted; onText: (text: string) => void; onOpen: (file: File) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-3 md:grid-cols-2 md:grid-rows-1">
      <div className="flex min-h-0 flex-col gap-1.5">
        <div className="flex h-6 items-center justify-between gap-3 text-xs">
          <label htmlFor="your-file" className="min-w-0 truncate text-muted-foreground">{name ?? 'Your file'}</label>
          <span className="flex gap-2">
            <button className={LINK} onClick={() => fileRef.current?.click()}>Open a file</button>
            <button className={LINK} onClick={() => onText(text ? '' : EXAMPLE)}>{text ? 'Clear' : 'Try an example'}</button>
          </span>
          <input ref={fileRef} type="file" accept={FILES} hidden aria-label="A stylesheet" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) onOpen(file); }} />
        </div>
        <textarea id="your-file" className={BOX} value={text} spellCheck={false} autoCapitalize="none" autoCorrect="off" wrap="off" placeholder="Paste your stylesheet here" onChange={(e) => onText(e.target.value)} />
      </div>
      <div className="flex min-h-0 flex-col gap-1.5">
        <p className="flex h-6 items-center text-xs text-muted-foreground">In {labelOf(to)}</p>
        <pre translate="no" tabIndex={0} role="region" aria-label={`Your file in ${labelOf(to)}`} className={BOX}>{result.text}</pre>
      </div>
    </div>
  );
}

export function WritePanel({ to, onTo }: { to: FileNotation; onTo: (to: FileNotation) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Write as</h2>
      <Group title="Every color in"><Chips label="Every color in" value={to} options={FILE_NOTATIONS.map((id) => ({ id, label: labelOf(id) }))} onChange={onTo} /></Group>
      <p className="text-xs text-muted-foreground"><span className="pointer-coarse:hidden">Paste your file, open it, or drop it anywhere on the page. </span>CSS, a Tailwind or shadcn/ui theme, design tokens, a script or an SVG will do. It stays on your device and is not kept.</p>
      <p className="text-xs text-muted-foreground">Comments, links and names such as white stay as they are.</p>
    </div>
  );
}

const many = (n: number) => `${n} ${n === 1 ? 'color' : 'colors'}`;

export function ChangesPanel({ empty, to, result: { changed, left, cut, whole } }: { empty: boolean; to: FileNotation; result: Converted }) {
  const NOTE = 'text-xs text-muted-foreground';
  return (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>Changes</h2>
      <p className="text-sm" role="status">
        <span className="block">{empty ? 'Nothing yet. Paste a stylesheet or open one.' : changed.length ? `${many(changed.length)} changed.` : `Nothing to change. Every color it finds is in ${labelOf(to)} already.`}</span>
      </p>
      {left > 0 && <p className={NOTE}>{many(left)} {left === 1 ? 'is' : 'are'} worked out from variables, and {left === 1 ? 'stays' : 'stay'} as before.</p>}
      {cut > 0 && <p className={NOTE}>{many(cut)} {cut === 1 ? 'is' : 'are'} stronger than {labelOf(to)} can say, and became what {to === 'p3' ? 'a wide color' : 'an ordinary'} screen makes of {cut === 1 ? 'it' : 'them'}.</p>}
      {whole && <p className={NOTE}><code className="font-mono">{whole}</code> held bare values and is a whole color now. In your other files, write <code className="font-mono">var({whole})</code> without a function around it.</p>}
      {changed.length > 0 && (
        <ul className="flex flex-col gap-2.5" aria-label="Changed colors">
          {changed.slice(0, ROWS).map((c) => (
            <li key={c.from} className="flex items-center gap-3 font-mono text-xs">
              <span aria-hidden="true" className="size-7 flex-none rounded-md shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]" style={{ background: c.to }} />
              <span className="flex min-w-0 flex-col break-words"><span translate="no" className="text-muted-foreground">{c.from}</span><span><span className="sr-only">is now </span><span translate="no">{c.to}</span></span></span>
            </li>
          ))}
        </ul>
      )}
      {changed.length > ROWS && <p className={NOTE}>And {changed.length - ROWS} more.</p>}
    </div>
  );
}
