// Lines that a few of the code tools have under what they make. Not with the other controls: the tools without them would carry them along.
import type { ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { ratioText } from '@/engine/color';
import { focusRing } from '@/lib/ui';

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
