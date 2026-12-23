'use client';

import { useCallback, useEffect, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { toast } from 'sonner';

type Ui = typeof import('@/components/ui/popover');
const popover = (): Promise<Ui> => import('@/components/ui/popover');
/** The button pressed last: a slow connection must not open them all at once. */
let latest: HTMLElement | null = null;

/**
 * A popover whose code comes when it is first needed, so that a tool opens sooner. Until the
 * first press there is a plain button; the code is asked for under the pointer or on focus,
 * and in any case a few seconds after the tool opened.
 */
export function LazyPopover<More>({ trigger, open, onOpenChange, bring, children, ...content }: {
  trigger: ComponentProps<'button'>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Code that only the content needs: it comes along, and the content is made from it. Always the same function. */
  bring?: () => Promise<More>;
  children: ReactNode | ((more: More) => ReactNode);
} & Pick<ComponentProps<Ui['PopoverContent']>, 'align' | 'side' | 'className' | 'aria-label'>) {
  const [ready, setReady] = useState<{ ui: Ui; more?: More } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const [ui, more] = await Promise.all([popover(), bring?.()]); return { ui, more }; }, [bring]);
  const warm = useCallback(() => { load().catch(() => {}); }, [load]);
  useEffect(() => { const t = setTimeout(warm, 4000); return () => clearTimeout(t); }, [warm]);
  // An address can open it too, without a press.
  const early = open && !ready;
  useEffect(() => { if (early) load().then(setReady, () => {}); }, [early, load]);
  if (!ready) {
    const first = async (e: MouseEvent<HTMLButtonElement>) => {
      const button = latest = e.currentTarget;
      setBusy(true);
      try {
        const m = await load();
        // Safari leaves the focus on the page when a button is pressed.
        const here = document.activeElement === button || document.activeElement === document.body;
        if (latest === button && button.isConnected && here) { setReady(m); onOpenChange(true); }
      } catch {
        toast('This could not be loaded. Check your connection and try again.');
      }
      setBusy(false);
    };
    return <button type="button" {...trigger} className={`${trigger.className} aria-busy:animate-pulse aria-busy:cursor-progress`} aria-busy={busy || undefined} aria-haspopup="dialog" aria-expanded={false} onPointerEnter={warm} onFocus={warm} onClick={first} />;
  }
  const { ui, more } = ready;
  return (
    <ui.Popover open={open} onOpenChange={onOpenChange}>
      <ui.PopoverTrigger {...trigger} />
      <ui.PopoverContent {...content}>{typeof children === 'function' ? children(more as More) : children}</ui.PopoverContent>
    </ui.Popover>
  );
}
