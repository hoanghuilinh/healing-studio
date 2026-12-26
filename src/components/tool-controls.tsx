'use client';

// Small controls the code tools share: Colour scales, Shadows, Easing.
import { useState } from 'react';
import { LazyPopover } from '@/components/lazy-popover';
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

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return <pre translate="no" tabIndex={0} role="region" aria-label={`${label} code`} className={`max-h-64 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed ${focusRing}`}>{code}</pre>;
}

export { copyText };

export function downloadText(text: BlobPart, file: string, mime: string) {
  saveBlob(new Blob([text], { type: mime }), file);
}
