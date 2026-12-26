import { useMemo, useState, type KeyboardEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { plain } from '@/lib/fields';
import { Icon, type IconName } from './icon';

export interface Command {
  id: string;
  group: string;
  label: string;
  /** Extra words that should find this command. */
  keywords?: string;
  icon?: IconName;
  /** Small picture: a gradient preview or a palette strip. */
  swatch?: string | string[];
  shortcut?: string;
  run: () => void;
}

const match = (c: Command, q: string) => {
  const hay = plain(`${c.label} ${c.group} ${c.keywords ?? ''}`);
  return q.split(/\s+/).every((w) => hay.includes(w));
};

/** Cmd/Ctrl+K: find a style, palette, gallery pick or action and run it. */
export function CommandPalette({ open, onOpenChange, commands }: { open: boolean; onOpenChange: (open: boolean) => void; commands: Command[] }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  // Anew each time it opens. Not as it closes: the list would change once more while it goes.
  const [was, setWas] = useState(open);
  if (open !== was) { setWas(open); if (open) { setQuery(''); setActive(0); } }
  const q = plain(query.trim());
  const shown = useMemo(() => (q ? commands.filter((c) => match(c, q)) : commands), [commands, q]);
  const current = Math.min(active, Math.max(shown.length - 1, 0));
  const groups = useMemo(() => {
    const out: { name: string; id: string; items: { c: Command; i: number }[] }[] = [];
    shown.forEach((c, i) => {
      const last = out[out.length - 1];
      if (last?.name === c.group) last.items.push({ c, i });
      else out.push({ name: c.group, id: c.group.toLowerCase().replace(/[^a-z]+/g, '-'), items: [{ c, i }] });
    });
    return out;
  }, [shown]);

  const run = (c: Command) => { onOpenChange(false); c.run(); };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = shown.length;
      if (!n) return;
      const next = (current + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      setActive(next);
      document.getElementById(`cmd-${shown[next].id}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && shown[current]) {
      e.preventDefault();
      run(shown[current]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent id="cmdk" className="top-[12svh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="sr-only">Search styles, palettes and actions</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <span className="text-muted-foreground"><Icon name="search" /></span>
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKey}
            placeholder="Search styles, palettes, actions"
            aria-label="Search styles, palettes and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
            aria-activedescendant={shown[current] ? `cmd-${shown[current].id}` : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-foreground max-[20rem]:hidden">Esc</kbd>
        </div>
        <span id="cmd-results" hidden>Results</span>
        <div id="cmd-list" role="listbox" aria-labelledby="cmd-results" className="max-h-[min(60svh,27.5rem)] overflow-y-auto p-1.5">
          {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches “{query}”.</p>}
          {groups.map((g) => (
            // Options sit in labelled groups so the listbox only holds groups and options.
            <div key={g.name} role="group" aria-labelledby={`cmd-g-${g.id}`}>
              <div id={`cmd-g-${g.id}`} className="px-2.5 pt-2.5 pb-1 text-xs font-medium text-muted-foreground">{g.name}</div>
              {g.items.map(({ c, i }) => (
                <div
                  key={c.id}
                  id={`cmd-${c.id}`}
                  role="option"
                  aria-selected={i === current}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${i === current ? 'bg-muted' : ''}`}
                  onPointerMove={() => i !== current && setActive(i)}
                  onClick={() => run(c)}
                >
                  {Array.isArray(c.swatch) ? (
                    <span aria-hidden="true" className="flex h-5 w-8 flex-none overflow-hidden rounded">
                      {c.swatch.map((h) => <span key={h} className="flex-1" style={{ background: h }} />)}
                    </span>
                  ) : c.swatch ? (
                    <img src={c.swatch} alt="" className="h-5 w-8 flex-none rounded object-cover" />
                  ) : (
                    <span className="grid w-8 flex-none place-items-center text-muted-foreground"><Icon name={c.icon ?? 'magic-wand'} /></span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  {c.shortcut && <kbd className="rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-foreground">{c.shortcut}</kbd>}
                </div>
              ))}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
