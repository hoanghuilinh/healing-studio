'use client';

// Small controls the code tools share: Colour scales, Shadows, Easing.
import { useState, type ReactNode } from 'react';
import { LazyPopover } from '@/components/lazy-popover';
import { Icon } from '@/components/icon';
import { ratioText } from '@/engine/color';
import { copyText } from '@/lib/copy';
import { saveBlob } from '@/lib/save';
import { focusRing } from '@/lib/ui';
import { addRecent, loadRecent } from '@/state/recent';

export { Check, Chips, Group } from './choices';

/** For a LazyPopover that holds the colour picker. */
export const picker = () => import('@/components/color-picker');

/** One colour as a wide button that opens the picker. */
export function ColourField({ label, hex, onChange, disabled }: { label: string; hex: string; onChange: (hex: string) => void; disabled?: boolean }) {
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [open, setOpen] = useState(false);
  return (
    <LazyPopover
      bring={picker} open={open} onOpenChange={(o) => { setOpen(o); setRecent(o ? loadRecent() : addRecent(loadRecent(), hex)); }}
      side="bottom" align="start" className="w-auto rounded-2xl p-3.5" aria-label="Edit color"
      trigger={{ disabled, className: `flex h-11 items-center gap-2.5 rounded-full bg-muted pr-4 pl-1.5 text-sm hover:bg-accent disabled:pointer-events-none disabled:opacity-40 ${focusRing}`, children: <>
        <span className="size-8 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: hex }} />
        <span>{label}<span className="sr-only"> color</span></span>
        <span translate="no" className="ml-auto font-mono text-xs text-muted-foreground">{hex}</span>
      </> }}
    >
      {({ ColorPicker }) => <ColorPicker name={label} hex={hex} recent={recent} onChange={onChange} />}
    </LazyPopover>
  );
}

/** What the design kit does with something of this tool. `query` is what it opens with. */
export function ToKit({ query, children }: { query?: string; children: ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">
      {/* A plain link: the tool there reads this one's draft as it opens. */}
      <a href={`/tools/design-kit${query ? `?${query}` : ''}`} className={`rounded text-foreground underline underline-offset-2 ${focusRing}`}>Design kit</a> {children}
    </p>
  );
}

/** Under Export, in the tools whose work the design kit takes. */
export function InKit({ part, what, rest = 'colors, type, shadows and motion' }: { part?: string; what: string; rest?: string }) {
  return <ToKit query={part && `yours=${part}`}>puts {what} in one file with your {rest}.</ToKit>;
}

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return <pre translate="no" tabIndex={0} role="region" aria-label={`${label} code`} className={`max-h-64 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed ${focusRing}`}>{code}</pre>;
}

/** Whether text on something reads, by the lowest contrast it can have. Large words need 3. */
export function Reads({ label, ratio, need = 4.5, children }: { label: string; ratio: number; need?: number; children?: ReactNode }) {
  const ok = ratio >= need;
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="mt-0.5"><Icon name={ok ? 'check' : 'xmark'} /></span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p><span className="font-medium">{label}: {ok ? 'reads' : 'may not read'}</span> <span className="text-muted-foreground tabular-nums">{ratioText(ratio)} at worst</span></p>
        {!ok && children}
      </div>
    </div>
  );
}

export { copyText };

export function downloadText(text: BlobPart, file: string, mime: string) {
  saveBlob(new Blob([text], { type: mime }), file);
}
