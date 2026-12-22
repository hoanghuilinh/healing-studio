'use client';

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { toast } from 'sonner';

type Ui = typeof import('@/components/ui/popover');
const load = (): Promise<Ui> => import('@/components/ui/popover');
const warm = () => { load().catch(() => {}); };

/**
 * A popover whose code comes when it is first needed, so that a tool opens sooner. Until the
 * first press there is a plain button; the code is asked for under the pointer or on focus,
 * and in any case a few seconds after the tool opened.
 */
export function LazyPopover({ trigger, open, onOpenChange, children, ...content }: {
  trigger: ComponentProps<'button'>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
} & Pick<ComponentProps<Ui['PopoverContent']>, 'align' | 'side' | 'className' | 'aria-label'>) {
  const [ui, setUi] = useState<Ui | null>(null);
  useEffect(() => { const t = setTimeout(warm, 4000); return () => clearTimeout(t); }, []);
  if (!ui) {
    const first = () => load().then((m) => { setUi(m); onOpenChange(true); }).catch(() => toast('This could not be loaded. Check your connection and try again.'));
    return <button type="button" {...trigger} aria-haspopup="dialog" aria-expanded={false} onPointerEnter={warm} onFocus={warm} onClick={first} />;
  }
  return (
    <ui.Popover open={open} onOpenChange={onOpenChange}>
      <ui.PopoverTrigger {...trigger} />
      <ui.PopoverContent {...content}>{children}</ui.PopoverContent>
    </ui.Popover>
  );
}
