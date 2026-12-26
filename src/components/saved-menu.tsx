'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { LazyPopover } from '@/components/lazy-popover';
import { copyText } from '@/lib/copy';
import { off } from '@/lib/off';
import { toastWith } from '@/lib/toast-with';
import { shareLink } from '@/lib/share';
import { btn, focusRing, iconBtn } from '@/lib/ui';
import { MAX_SAVED, readSaved, SAVE_KEYS, writeSaved, type Draft, type Saved } from '@/state/draft';
import { Icon } from './icon';

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** The first Version n that is free and higher than those there are. */
const nextName = (list: Saved[]) => `Version ${Math.max(0, ...list.map((s) => Number(/^Version (\d{1,6})$/.exec(s.name)?.[1] ?? 0))) + 1}`;

/** The versions a person keeps of their work in one tool, on this device, and a link for tools that have one. */
export function SavedMenu({ draft, pictures }: { draft: Draft; pictures?: boolean }) {
  const [list, setList] = useState<Saved[]>([]);
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  // Another tab may have saved something since: always start from what is stored now.
  const change = (edit: (now: Saved[]) => Saved[]) => {
    const next = edit(readSaved(draft));
    if (!writeSaved(draft, next)) { toast('This could not be saved. The storage of your browser is full or turned off.'); return false; }
    setList(next);
    return true;
  };
  const full = list.length >= MAX_SAVED;
  const save = () => {
    const now = readSaved(draft), title = name.trim().slice(0, 60) || nextName(now);
    if (now.length >= MAX_SAVED) { setList(now); return; } // filled up from another tab: the menu now says so
    if (change((all) => [{ id: crypto.randomUUID(), name: title, at: Date.now(), value: draft.value }, ...all])) { setName(''); toast(`${title} saved on this device`); }
  };
  const remove = (s: Saved) => {
    if (change((now) => now.filter((x) => x.id !== s.id))) toastWith(`${s.name} deleted`, 'Undo', () => change((now) => [...now, s].sort((a, b) => b.at - a.at)));
  };
  return (
    <LazyPopover
      open={open} onOpenChange={(o) => { setOpen(o); if (o) setList(readSaved(draft)); }}
      trigger={{ id: 'save', className: iconBtn, 'aria-label': `Save and share (${SAVE_KEYS})`, title: `Save and share (${SAVE_KEYS})`, children: <Icon name="bookmark" /> }}
      align="end" className="w-80 max-w-[calc(100vw-24px)] rounded-2xl" aria-label="Save and share"
    >
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!full) save(); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Name of this version" placeholder={nextName(list)} autoComplete="off"
          className={`h-9 min-w-0 flex-1 rounded-full bg-muted px-3.5 text-sm placeholder:text-muted-foreground ${focusRing}`} />
        <button className={btn} {...off(full)}>Save</button>
      </form>
      {list.length > 0 && (
        <ul aria-label="Saved versions" className="-mx-1 flex max-h-64 flex-col overflow-y-auto px-1">
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-1">
              <button className={`flex min-w-0 flex-1 flex-col rounded-lg px-2 py-1.5 text-left hover:bg-muted ${focusRing}`} onClick={() => { draft.load(s.value); setOpen(false); toast(`${s.name} opened. Undo brings back what you had.`); }}>
                <span className="w-full truncate font-medium">{s.name}</span>
                <span className="text-xs text-muted-foreground">{day(s.at)}</span>
              </button>
              <button className={iconBtn} onClick={() => remove(s)} aria-label={`Delete ${s.name}`} title="Delete"><Icon name="trash" /></button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        {full ? `That is all ${MAX_SAVED}. Delete one to save another.` : `Versions stay in this browser, on this device.${pictures ? ' Your pictures are not kept, only the settings.' : ''}`}
      </p>
      {draft.links && <button className={`${btn} self-start`} onClick={() => copyText(shareLink(draft.value), 'Link copied. It opens this tool with these settings.')}><Icon name="link" />Copy link</button>}
    </LazyPopover>
  );
}
