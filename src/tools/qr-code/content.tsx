'use client';

// What the code says: the kind, its fields, and what comes of them.
import { Check, Chips, CodeBlock, Group } from '@/components/tool-controls';
import { focusRing } from '@/lib/ui';
import { selectsAll } from '@/lib/fields';
import type { Drawing } from './drawing';
import type { Settings } from './settings';
import { FIELDS, KINDS, LOCKS, MOST, type Field, type Said } from './words';

const line = `h-10 w-full min-w-0 rounded-full bg-muted px-4 text-sm placeholder:text-muted-foreground ${focusRing}`;
/** The keyboard a phone shows, and whether it capitalises. */
const KEYS: Partial<Record<NonNullable<Field['type']>, 'url' | 'email' | 'tel'>> = { url: 'url', email: 'email', tel: 'tel' };

export function TextField({ label, example, value, lines, most = MOST, type, whole, onChange }: { label: string; example: string; value: string; lines?: boolean; most?: number; type?: Field['type']; whole?: boolean; onChange: (v: string) => void }) {
  const same = { value, maxLength: most, placeholder: example, onChange: (e: { target: { value: string } }) => onChange(e.target.value), ...(whole && selectsAll) }, plain = type && KEYS[type];
  return (
    <label className="flex flex-col gap-1.5 text-[0.8125rem]">
      <span className="text-muted-foreground">{label}</span>
      {lines ? <textarea className={`h-24 w-full resize-y rounded-xl bg-muted p-3 text-sm placeholder:text-muted-foreground ${focusRing}`} {...same} />
        : <input className={line} type={type === 'datetime-local' ? type : 'text'} inputMode={plain} autoComplete="off" autoCapitalize={plain ? 'none' : undefined} autoCorrect={plain ? 'off' : undefined} spellCheck={plain ? false : undefined} {...same} />}
    </label>
  );
}

export function Content({ set, said, drawing, password, onPassword, onSet }: { set: Settings; said: Said; drawing: Drawing | null; password: string; onPassword: (v: string) => void; onSet: (patch: Partial<Settings>) => void }) {
  const { kind, words } = set, word = (id: string, v: string) => onSet({ words: { ...words, [id]: v } });
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Content</h2>
      <Chips label="Kind of content" value={kind} options={KINDS} onChange={(k) => onSet({ kind: k })} />
      <div key={kind} className="flex flex-col gap-3.5">
        {FIELDS[kind].map((f) => <TextField key={f.id} label={f.label} example={f.example} value={words[f.id] ?? ''} most={f.most} type={f.type} lines={f.type === 'lines'} whole={kind === 'link'} onChange={(v) => word(f.id, v)} />)}
        {kind === 'wifi' && (
          <>
            {set.lock !== 'nopass' && (
              <div className="flex flex-col gap-2">
                <TextField label="Password" example="oat-milk-2027" value={password} most={63} type="url" onChange={onPassword} />
                <p className="text-xs text-muted-foreground">It goes into the code and nowhere else: this browser does not keep it, and a link you share leaves it out. Whoever scans the code can read it.</p>
              </div>
            )}
            <Group title="Security"><Chips label="Security" value={set.lock} options={LOCKS} onChange={(lock) => onSet({ lock })} /></Group>
            <Check checked={set.hidden} onChange={(hidden) => onSet({ hidden })} title="A hidden network">It does not show its name. Not every phone joins such a network from a code.</Check>
          </>
        )}
        {kind === 'event' && <p className="text-xs text-muted-foreground">The times are those of the place: nine o&rsquo;clock there is nine o&rsquo;clock in every calendar.</p>}
        {kind === 'contact' && <p className="text-xs text-muted-foreground">Fill in what matters. Each line makes the squares smaller.</p>}
      </div>
      {drawing && (
        <details className="text-xs">
          <summary className={`cursor-pointer rounded text-muted-foreground ${focusRing}`}>What is in the code</summary>
          <div className="mt-2.5 flex flex-col gap-2.5">
            <CodeBlock label="Text in the code" code={said.text} />
            <p className="text-muted-foreground">This and nothing else. It goes to no other address first, nobody counts who scans it, and it works for as long as {kind === 'link' ? 'your page does' : 'it is there'}.</p>
          </div>
        </details>
      )}
    </div>
  );
}
