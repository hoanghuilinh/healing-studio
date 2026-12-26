'use client';

// One line or more to type in. The pages under the tool have it too, so nothing heavy comes along.
import { useRef } from 'react';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { focusRing } from '@/lib/ui';
import { MOST, type Field } from './words';

const line = `h-10 w-full min-w-0 rounded-full bg-muted px-4 text-sm placeholder:text-muted-foreground ${focusRing}`;
/** The keyboard a phone shows, and whether it capitalises. */
const KEYS: Partial<Record<NonNullable<Field['type']>, 'url' | 'email' | 'tel'>> = { url: 'url', email: 'email', tel: 'tel' };

export function TextField({ label, example, value, most = MOST, type, own, whole, onChange }: Omit<Field, 'id'> & { value: string; whole?: boolean; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null), areaRef = useRef<HTMLTextAreaElement>(null), plain = type && KEYS[type], lines = type === 'lines';
  useEarlyText(lines ? areaRef : inputRef, onChange);
  const same = { value, maxLength: most, placeholder: example, onChange: (e: { target: { value: string } }) => onChange(e.target.value), ...(whole && selectsAll) };
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[0.8125rem]">
      <span className="text-muted-foreground">{label}</span>
      {lines ? <textarea ref={areaRef} className={`h-24 w-full resize-y rounded-xl bg-muted p-3 text-sm placeholder:text-muted-foreground ${focusRing}`} {...same} />
        : <input ref={inputRef} className={line} type={type === 'datetime-local' ? type : 'text'} inputMode={plain} autoComplete={own ?? (plain && plain !== 'url' ? plain : 'off')} autoCapitalize={plain ? 'none' : undefined} autoCorrect={plain ? 'off' : undefined} spellCheck={plain ? false : undefined} {...same} />}
    </label>
  );
}
