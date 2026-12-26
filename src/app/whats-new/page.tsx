// What's new: every release, newest first. A release with many changes is told tool by tool.
import { Changes } from '@/components/changes';
import { Breadcrumb, Facts } from '@/components/page-parts';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { CHANGELOG, type Change, type Release } from '@/data/changelog';
import { TOOLS } from '@/data/tools';
import { pageMetadata, wayFacts } from '@/lib/seo';

const WAY = [{ name: "What's new", path: '/whats-new' }];

export const metadata = pageMetadata({
  path: '/whats-new',
  title: "What's new",
  description: 'What changed in Healing Studio, newest first and tool by tool: new design tools, new ways to export, and everything that got better or was fixed.',
  image: '/og.jpg',
  alt: 'Healing Studio over a gradient',
});

interface Part { name: string; href?: string; items: Change[] }

/** Its parts in the order in which the release tells of them, so that its news comes first; the pages around the tools come last. */
function partsOf({ items }: Release): Part[] {
  if (items.every((i) => !i.about)) return [{ name: '', items }];
  // Not undefined for several tools: sort() puts that last, whatever it is told.
  const about = (i: Change) => i.about ?? '', all = [...new Set(items.map(about))].sort((a, b) => Number(a === 'site') - Number(b === 'site'));
  return all.map((one) => {
    const tool = TOOLS.find((t) => t.slug === one);
    return { name: tool?.name ?? (one ? 'Around the tools' : 'Across the tools'), href: tool?.href, items: items.filter((i) => about(i) === one) };
  });
}

const day = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function WhatsNewPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <main className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-6 lg:pt-12">
        <Breadcrumb way={WAY} />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">What&apos;s new</h1>
        <p className="mt-3 text-lg text-muted-foreground">Every change to the studio, newest first.</p>
        <nav aria-label="Releases" className="mt-6 flex flex-wrap gap-2">
          {CHANGELOG.map((r) => (
            <a key={r.version} href={`#v${r.version}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[0.8125rem] font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {r.version} <span className="font-normal text-muted-foreground">{r.title}</span>
            </a>
          ))}
        </nav>
        {CHANGELOG.map((r) => (
          <section key={r.version} id={`v${r.version}`} aria-labelledby={`v${r.version}-title`} className="mt-12 scroll-mt-6 border-t border-border pt-8">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">{r.version}</span>
              <time dateTime={r.date}>{day(r.date)}</time>
            </p>
            <h2 id={`v${r.version}-title`} className="mt-3 text-2xl font-semibold tracking-tight">{r.title}</h2>
            {partsOf(r).map((p) => (
              <div key={p.name} className={p.name ? 'mt-8 grid gap-x-8 gap-y-3 md:grid-cols-[11rem_1fr]' : 'mt-6'}>
                {p.name && (
                  <h3 className="text-[0.9375rem] font-semibold">
                    {p.href ? <a href={p.href} className="rounded-sm underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.name}</a> : p.name}
                  </h3>
                )}
                <div className="text-[0.9375rem] leading-relaxed"><Changes items={p.items} /></div>
              </div>
            ))}
          </section>
        ))}
      </main>
      <SiteFooter />
      <Facts of={[wayFacts(WAY)]} />
    </>
  );
}
