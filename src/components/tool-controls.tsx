'use client';

// Small controls the code tools share: Colour scales, Shadows, Easing.
import { useState, type ReactNode } from 'react';
import { LazyPopover } from '@/components/lazy-popover';
import { Icon } from '@/components/icon';
import { ratioText } from '@/engine/color';
import { ColorPicker } from '@/components/color-picker';
import { copyText } from '@/lib/copy';
import { chip, focusRing } from '@/lib/ui';
import { addRecent, loadRecent } from '@/state/recent';

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[0.8125rem] text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T | null; options: readonly { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Check({ checked, onChange, title, children }: { checked: boolean; onChange: (v: boolean) => void; title: string; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
      <input type="checkbox" className="mt-0.5 size-4 flex-none accent-foreground" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}

/** One colour as a wide button that opens the picker. */
export function ColourField({ label, hex, onChange, disabled }: { label: string; hex: string; onChange: (hex: string) => void; disabled?: boolean }) {
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [open, setOpen] = useState(false);
  return (
    <LazyPopover
      open={open} onOpenChange={(o) => { setOpen(o); setRecent(o ? loadRecent() : addRecent(loadRecent(), hex)); }}
      side="bottom" align="start" className="w-auto rounded-2xl p-3.5" aria-label="Edit colour"
      trigger={{ disabled, className: `flex h-11 items-center gap-2.5 rounded-full bg-muted pr-4 pl-1.5 text-sm hover:bg-accent disabled:pointer-events-none disabled:opacity-40 ${focusRing}`, children: <>
        <span className="size-8 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: hex }} />
        <span>{label}<span className="sr-only"> colour</span></span>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{hex}</span>
      </> }}
    >
      <ColorPicker name={label} hex={hex} recent={recent} onChange={onChange} />
    </LazyPopover>
  );
}

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return <pre tabIndex={0} role="region" aria-label={`${label} code`} className={`max-h-64 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed ${focusRing}`}>{code}</pre>;
}

/** Whether text on something reads, by the lowest contrast it can have. */
export function Reads({ label, ratio, children }: { label: string; ratio: number; children?: ReactNode }) {
  const ok = ratio >= 4.5;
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
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
