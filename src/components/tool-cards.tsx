import type { ToolCard } from '@/data/tools';
import { Link } from './link';
import { ACROSS, Picture } from './picture';

const card = 'group flex flex-col overflow-hidden rounded-2xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring';

/** Tool cards for the static pages. Tools are plain links (they start in the browser); /gradients is a Next link. */
export function ToolCards({ tools, priority = false, note }: { tools: ToolCard[]; priority?: boolean; note?: (t: ToolCard) => string | undefined }) {
  return (
    <ul className={`grid gap-5 md:grid-cols-2 print:grid-cols-2 ${tools.length % 4 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`}>
      {tools.map((t, i) => {
        const body = (
          <>
            <Picture src={t.image} width={1600} height={900} first={priority && i === 0} sizes={`(min-width: 1280px) 400px, (min-width: 768px) 48vw, ${ACROSS}`}
              className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
            <span className="flex flex-col gap-1 p-5">
              <span className="text-xl font-semibold tracking-tight">{t.name}</span>
              <span className="text-[0.9375rem] text-muted-foreground">{note?.(t) ?? t.text}</span>
              <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">{t.cta}</span>
            </span>
          </>
        );
        return (
          <li key={t.slug}>
            {t.href.startsWith('/tools/') ? <a href={t.href} className={card}>{body}</a> : <Link href={t.href} className={card}>{body}</Link>}
          </li>
        );
      })}
    </ul>
  );
}
