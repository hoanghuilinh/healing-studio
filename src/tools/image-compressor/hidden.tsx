'use client';

// What a picture says beside itself, and what of it stays in the smaller file. What still is in there was looked up in the new file.
import { Icon } from '@/components/icon';
import { Chips, Group } from '@/components/tool-controls';
import type { Fact } from './about';
import type { Shown } from './bench';
import type { Keep } from './notes';
import { meantToStay } from './stays';
import { FACTS } from './words';

const NOTE = 'text-xs leading-relaxed text-muted-foreground';
const KEEPS: { id: string; keep: Keep; label: string; note: string }[] = [
  { id: 'none', keep: false, label: 'Nothing', note: 'Only how the picture is turned, and what its colors mean.' },
  { id: 'date', keep: 'date', label: 'Date and camera', note: 'So that your photos stay in order. The place, names and serial numbers go.' },
  { id: 'all', keep: true, label: 'Everything', note: 'For your archive, or to keep your name in it. Films and second pictures go in any case.' },
];

export function Hidden({ picture: p, keep, onKeep }: { picture?: Shown; keep: Keep; onKeep: (keep: Keep) => void }) {
  const kept = KEEPS.find((k) => k.keep === keep)!, facts = p?.last?.facts ?? [], still = p?.last?.files[0].still ?? [], stays = (f: Fact) => still.some((s) => s.kind === f.kind && s.text === f.text);
  /** Something that was to go is still there. */
  const against = !!p?.done && still.some((f) => !meantToStay(keep, f));
  const groups = [
    { title: 'Taken out', icon: 'check' as const, some: facts.filter((f) => !stays(f)), note: '' },
    { title: 'Still in the smaller file', icon: 'circle-info' as const, some: facts.filter(stays), note: against ? 'This kind of file stays as it is. Save it as another kind, and that is gone too.' : 'Everybody who has the file can read it.' },
  ];
  return (
    <>
      {!p ? <p className={NOTE}>Photos carry more than their picture: often the place, the day and the phone they were taken with. Here you see what is in yours, and it is taken out.</p>
        : !p.last ? <p className={NOTE}>{p.why ? 'This file could not be read.' : 'Reading the file…'}</p>
          : !facts.length ? <p className={NOTE}>{p.file.name} says nothing about where, when or with what it was made.</p>
            : groups.map(({ title, icon, some, note }) => some.length > 0 && (
              <div key={title} className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-2.5">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Icon name={icon} />{title}</h3>
                <dl className="flex flex-col gap-2 text-sm">
                  {some.map((f, i) => <div key={i} className="flex flex-col"><dt className={f.text ? 'text-xs text-muted-foreground' : ''}>{FACTS[f.kind]}</dt>{f.text && <dd className="wrap-anywhere">{f.text}</dd>}</div>)}
                </dl>
                {note && <p className={NOTE}>{note}</p>}
              </div>
            ))}
      <Group title="What stays in it">
        <Chips label="What stays in the file" value={kept.id} options={KEEPS} onChange={(id) => onKeep(KEEPS.find((k) => k.id === id)!.keep)} />
        <p className={NOTE}>{kept.note}</p>
      </Group>
    </>
  );
}
