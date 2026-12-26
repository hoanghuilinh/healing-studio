'use client';

// Several widths of each picture at once: how wide it gets on the page, which widths that asks for, and the HTML that lets the browser choose.
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { NumberField } from '@/components/number-field';
import { Chips, CodeBlock, copyText, Group } from '@/components/tool-controls';
import { selectsAll } from '@/lib/fields';
import { off } from '@/lib/off';
import { btn } from '@/lib/ui';
import { SHOWN, SIDE } from './settings';
import { readWidths, widthsFor } from './widths';

const PLACES = [0, 1200, 800, 400], NOTE = 'text-xs leading-relaxed text-muted-foreground';

function Widths({ widths, onChange }: { widths: number[]; onChange: (widths: number[]) => void }) {
  const [typed, setTyped] = useState<string | null>(null), settle = () => { const read = typed !== null && readWidths(typed, SIDE); setTyped(null); if (read) onChange(read); };
  return (
    <span className="flex h-11 items-center gap-2 rounded-full bg-muted px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
      <input
        type="text" aria-label="Widths of the files in pixels" autoComplete="off" spellCheck={false} className="w-full min-w-0 bg-transparent font-mono text-sm tabular-nums outline-none" value={typed ?? widths.join(', ')} {...selectsAll}
        onChange={(e) => setTyped(e.target.value)} onBlur={settle} onKeyDown={(e) => { if (e.key === 'Enter') settle(); }}
      />
      <span aria-hidden="true" className="flex-none text-xs text-muted-foreground">px</span>
    </span>
  );
}

/** `html`: for the picture that is looked at, as soon as there is one. `ready`: it goes with the files as they are asked for now. */
export function Several({ widths, shown, html, ready, onChange }: { widths: number[]; shown: number; html?: { code: string; of: string }; ready: boolean; onChange: (to: { widths: number[]; shown: number }) => void }) {
  const place = (at: number) => onChange({ shown: at, widths: widthsFor(at) });
  return (
    <>
      <Group title="How wide it gets on your page">
        <Chips label="How wide it gets on your page" value={String(shown)} options={PLACES.map((p) => ({ id: String(p), label: p ? `${p} px` : 'Full width' }))} onChange={(p) => place(Number(p))} />
        {shown > 0 && <NumberField label="At most" unit="px" value={shown} {...SHOWN} step={10} places={0} onChange={place} />}
      </Group>
      <Group title="Widths of the files">
        <Widths widths={widths} onChange={(next) => onChange({ shown, widths: next })} />
        <p className={NOTE}>Picked for the screens people have, so that each loads little more than it can show. No picture is blown up.</p>
      </Group>
      {html && (
        <Group title="HTML">
          <CodeBlock label="HTML" code={html.code} />
          <button className={`${btn} self-start`} {...off(!ready)} onClick={() => copyText(html.code, `HTML for ${html.of} copied`)}><Icon name="copy" />Copy HTML</button>
          <p className={NOTE}>The ZIP has it for every picture. At the top of a page, write fetchpriority=&quot;high&quot; in place of loading=&quot;lazy&quot;: people wait for that one.</p>
        </Group>
      )}
    </>
  );
}
