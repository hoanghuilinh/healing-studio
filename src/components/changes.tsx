// What changed in a release, for the What's new page and the gradient tool: what is new first, then what got better.
import type { Change } from '@/data/changelog';

const TAGS = [
  { tag: 'new', label: 'New', cls: 'bg-primary text-neutral-950' },
  { tag: 'improved', label: 'Improved', cls: 'bg-muted text-foreground' },
  { tag: 'removed', label: 'Removed', cls: 'border border-border text-foreground' },
] as const;

/** Takes the text size of where it stands. In a wide place the word stands beside its list, in a narrow one above it. */
export function Changes({ items }: { items: Change[] }) {
  return (
    <div className="@container flex flex-col gap-4">
      {TAGS.map(({ tag, label, cls }) => ({ label, cls, texts: items.filter((i) => i.tag === tag).map((i) => i.text) })).filter((g) => g.texts.length > 0).map((g) => (
        <div key={g.label} className="grid gap-x-4 gap-y-2 @md:grid-cols-[4.75rem_1fr]">
          <p className="@md:pt-px"><span className={`inline-block rounded-full px-2 py-px text-[0.6875rem] leading-[1.125rem] font-semibold ${g.cls}`}>{g.label}</span></p>
          <ul className="flex list-disc flex-col gap-2 pl-4 marker:text-muted-foreground @md:list-none @md:pl-0">
            {g.texts.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}
