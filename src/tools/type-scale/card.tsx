'use client';

// The frame of the small calculators on the pages about type, and the line that says the result.
import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { btnPrimary } from '@/lib/ui';

/** `sample`: what the result looks like, at the top. */
export function Card({ sample, children }: { sample: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div aria-hidden="true" className="flex h-36 items-center overflow-hidden rounded-xl bg-muted px-5">{sample}</div>
      {children}
    </div>
  );
}

/** `code` is copied as it stands. `note` stands below it until something was copied. */
export function Result({ label, code, note }: { label: string; code: string; note?: ReactNode }) {
  const [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  const copy = () => navigator.clipboard.writeText(code).then(() => setSaid({ of: code, text: 'Copied' }), () => setSaid({ of: code, text: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {/* No name, and a block inside: else Orca passes over the words when it reads the page. */}
        <output translate="no" className="min-w-0 flex-1 basis-52 rounded-2xl bg-muted px-4 py-3 font-mono text-sm break-words whitespace-pre-line select-all pointer-coarse:text-base"><span className="block">{code}</span></output>
        <button type="button" className={btnPrimary} onClick={copy}><Icon name="copy" />Copy</button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground"><span className="block">{(said?.of === code && said.text) || note}</span></p>
    </div>
  );
}
