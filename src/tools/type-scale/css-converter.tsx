'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { Chips, Group } from '@/components/choices';
import { Icon } from '@/components/icon';
import { NumberField } from '@/components/number-field';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { off } from '@/lib/off';
import { btnPrimary, focusRing } from '@/lib/ui';
import { convertUnits, type Part } from './css-units';

const PARTS: { id: Part; label: string; note: string }[] = [
  { id: 'most', label: 'All but borders', note: 'Borders, corners, shadows and lines of 1px stay in px.' },
  { id: 'text', label: 'Text only', note: 'Font sizes, line heights and letter spacing.' },
  { id: 'all', label: 'Everything', note: 'Every value, borders and shadows as well.' },
];
const EXAMPLE = {
  rem: `.card {
  max-width: 360px;
  padding: 24px 20px;
  border: 1px solid #ddd;
  border-radius: 12px;
  font-size: 18px;
}

@media (min-width: 768px) {
  .card { padding: 32px; }
}
`,
  px: `.card {
  max-width: 22.5rem;
  padding: 1.5rem 1.25rem;
  border: 1px solid #ddd;
  border-radius: 0.75rem;
  font-size: 1.125rem;
}

@media (min-width: 48rem) {
  .card { padding: 2rem; }
}
`,
};
const BOX = `h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre ${focusRing}`;

/** A whole stylesheet from px into rem, or the other way. */
export function CssConverter({ to }: { to: 'rem' | 'px' }) {
  const from = to === 'rem' ? 'px' : 'rem';
  const [text, setText] = useState(EXAMPLE[to]), [root, setRoot] = useState(16), [part, setPart] = useState<Part>('most'), [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  useEarlyText(fieldRef, setText);
  const late = useDeferredValue(text), { text: out, count } = useMemo(() => convertUnits(late, to, root, part), [late, to, root, part]);
  const copy = () => { const all = convertUnits(text, to, root, part).text; navigator.clipboard.writeText(all).then(() => setSaid({ of: all, text: 'Copied' }), () => setSaid({ of: all, text: 'Copy failed. Your browser blocked the clipboard.' })); };
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="css-to-convert" className="text-sm font-medium">Your CSS</label>
          <textarea ref={fieldRef} id="css-to-convert" className={`${BOX} resize-none`} value={text} spellCheck={false} autoCapitalize="none" autoCorrect="off" wrap="off" placeholder={`Paste CSS, SCSS or Less with values in ${from}`}
            {...(text === EXAMPLE[to] && selectsAll)} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-medium">In {to}</p>
          <pre translate="no" tabIndex={0} role="region" aria-label={`Your CSS in ${to}`} className={BOX}>{out}</pre>
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <NumberField label="1rem is" unit="px" value={root} min={6} max={40} onChange={setRoot} />
        {to === 'rem' && <Group title="What goes into rem"><Chips label="What goes into rem" value={part} options={PARTS} onChange={setPart} /></Group>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className={btnPrimary} {...off(!text)} onClick={copy}><Icon name="copy" />Copy the file</button>
        <p role="status" className="min-w-0 flex-1 basis-56 text-xs text-muted-foreground">
          <span className="block">{(said?.of === out && said.text) || `${count} ${count === 1 ? 'value' : 'values'} changed. ${to === 'rem' ? `${PARTS.find((p) => p.id === part)!.note} Media queries stay as they are.` : 'In media queries 1rem is 16px, whatever your page sets.'}`}</span>
        </p>
      </div>
    </div>
  );
}
