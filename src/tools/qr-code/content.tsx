'use client';

// What the code says: the kind, its fields, and what comes of them.
import { Check, Chips, CodeBlock, Group } from '@/components/tool-controls';
import { focusRing } from '@/lib/ui';
import type { Drawing } from './drawing';
import { TextField } from './field';
import type { Settings } from './settings';
import { FIELDS, KINDS, LOCKS, type Said } from './words';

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
        {kind === 'event' && <Check checked={!!set.moment} onChange={(moment) => onSet({ moment })} title="People scan it in other time zones">{set.moment ? 'Every calendar shows the hour that it is there at that moment. The times above are those of this device.' : 'Without it nine o\u2019clock is nine o\u2019clock in every calendar, right for people who are where it happens.'}</Check>}
        {kind === 'chat' && <p className="text-xs text-muted-foreground">The message is written but not sent: people can change it first. Healing Studio has nothing to do with WhatsApp.</p>}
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
