// The newest release, in the popover "New" of the gradient tool. It comes when that is opened: the list grows with every change.
import { LATEST } from '@/data/changelog';
import { focusRing } from '@/lib/ui';
import { Changes } from './changes';

export function NewsList() {
  return (
    <article className="flex flex-col gap-2">
      <header className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">{LATEST.version}</span>
        <time dateTime={LATEST.date}>{new Date(`${LATEST.date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
      </header>
      <h3 className="text-sm font-semibold">{LATEST.title}</h3>
      <div className="text-[0.8125rem] leading-snug"><Changes items={LATEST.items.filter((i) => i.tag === 'new')} /></div>
      <a href="/whats-new" target="_blank" className={`mt-1 self-start rounded-sm text-[0.8125rem] font-medium underline underline-offset-2 ${focusRing}`}>Every change, by tool</a>
    </article>
  );
}
