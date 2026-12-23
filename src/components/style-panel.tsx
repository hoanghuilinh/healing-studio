import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FAMILIES, STYLES, defaultParams, type Family, type StyleDef, type StyleId } from '@/data/styles';
import type { Design } from '@/state/design';
import { LivePreview, reducedMotion } from './live-preview';
import { plain } from '@/lib/fields';
import { chip, focusRing } from '@/lib/ui';

interface Props {
  /** Current design: a pointed-at card plays this design in its style. */
  design: Design;
  value: StyleId;
  thumbs: Partial<Record<StyleId, string>>;
  onPick: (id: StyleId) => void;
}

export function StylePanel({ design, value, thumbs, onPick }: Props) {
  const [family, setFamily] = useState<Family | 'all'>('all');
  const [live, setLive] = useState<StyleId | null>(null);
  // Only restart the preview when the card or the colours change, not on every slider move.
  const coloursKey = JSON.stringify(design.colours);
  const liveDesign = useMemo(
    () => (live ? { ...design, style: live, params: { [live]: defaultParams(live) }, grain: 0.08 } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [live, coloursKey, design.seed],
  );
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const groups = FAMILIES.filter((f) => family === 'all' || f.id === family)
    .map((f) => ({ ...f, styles: STYLES.filter((s) => s.family === f.id && (!q || plain(`${s.name} ${s.hint}`).includes(q))) }))
    .filter((g) => g.styles.length);

  // The style is chosen elsewhere too: the gallery, a link, Shuffle, Undo. On a large screen, where this
  // panel scrolls on its own, the list goes to it when it is out of sight.
  const chosenRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const chosen = chosenRef.current, panel = chosen?.closest('aside');
    if (!chosen || !panel || panel.scrollHeight <= panel.clientHeight) return;
    const card = chosen.getBoundingClientRect(), box = panel.getBoundingClientRect();
    if (card.bottom <= box.top || card.top >= box.bottom) panel.scrollTop += card.top - box.top - (box.height - card.height) / 2;
  }, [value]);

  const card = (s: StyleDef) => {
    const on = value === s.id;
    return (
      <button
        key={s.id}
        ref={on ? chosenRef : undefined}
        className={`style-card group flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`}
        onClick={() => onPick(s.id)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setLive(s.id)}
        onPointerLeave={() => setLive((cur) => (cur === s.id ? null : cur))}
        aria-pressed={on}
        title={s.hint}
      >
        <span
          className={`relative block aspect-[3/2] w-full overflow-hidden rounded-[10px] bg-muted ${on ? 'ring-2 ring-foreground ring-offset-2 ring-offset-card' : 'group-hover:ring-1 group-hover:ring-border'}`}
        >
          {thumbs[s.id] ? <img src={thumbs[s.id]} alt="" draggable={false} className="block size-full object-cover" /> : null}
          {live === s.id && liveDesign && !reducedMotion() && <LivePreview design={liveDesign} />}
        </span>
        <span className={`style-name text-[0.8125rem] ${on ? 'font-semibold' : ''}`}>{s.name}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between max-lg:sr-only">
        <h2 className="text-[0.8125rem] font-semibold">Style</h2>
        <span className="text-xs text-muted-foreground">{STYLES.length}</span>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find a style"
        aria-label="Find a style"
        className={`h-9 w-full rounded-full bg-muted px-3.5 text-[0.8125rem] placeholder:text-muted-foreground ${focusRing}`}
      />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter styles">
        {[{ id: 'all' as const, label: 'All', hint: 'Every style' }, ...FAMILIES].map((f) => (
          <button key={f.id} aria-pressed={family === f.id} className={chip(family === f.id)} onClick={() => setFamily(f.id)} title={f.hint}>
            {f.label}
          </button>
        ))}
      </div>
      {groups.map((g) => (
        <div className="flex flex-col gap-2.5" key={g.id}>
          <h3 className="text-xs">
            <span className="font-semibold">{g.label}</span> <span className="font-normal text-muted-foreground">{g.hint}</span>
          </h3>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 sm:grid-cols-3 lg:grid-cols-2">{g.styles.map(card)}</div>
        </div>
      ))}
      {!groups.length && <p className="text-sm text-muted-foreground">No style matches “{query}”.</p>}
    </div>
  );
}
