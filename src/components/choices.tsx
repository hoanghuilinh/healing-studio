// The plain ones of the small controls, for pages that load nothing else: a title over controls, one of several, on or off.
import { useRef, type ReactNode } from 'react';
import { useEarlyText } from '@/lib/fields';
import { chip } from '@/lib/ui';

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
  const ref = useRef<HTMLInputElement>(null);
  useEarlyText(ref, () => { const on = ref.current!.checked; if (on !== checked) onChange(on); });
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
      <input ref={ref} type="checkbox" autoComplete="off" className="mt-0.5 size-4 flex-none accent-foreground" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}
