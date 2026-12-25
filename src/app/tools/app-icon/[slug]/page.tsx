import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Picture } from '@/components/picture';
import { ICON_PAGES, iconImage, iconPageBySlug } from '@/data/icon-pages';
import { PicturePage } from '@/components/picture-page';
import { filesFor, notesFor } from '@/tools/app-icon/icon';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const TOOL = '/tools/app-icon';
/** Where the name of a file begins, after its folders: on a phone it stands below them, in one piece. */
const nameAt = (path: string) => path.lastIndexOf('/') + 1;

export function generateStaticParams() {
  return ICON_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = iconPageBySlug((await params).slug);
  return p ? pageMetadata({
    path: `${TOOL}/${p.slug}`,
    title: `${p.title}, free`,
    description: p.description,
    image: `/og/icon-${p.slug}.jpg`,
    alt: p.title,
  }) : {};
}

export default async function PlatformIconPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <IconContent params={params} />
      <SiteFooter />
    </>
  );
}

async function IconContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = iconPageBySlug((await params).slug);
  if (!p) notFound();
  const files = [
    ...(p.platform === 'web' ? [{ path: 'web/favicon.ico', size: '16, 32 and 48' }] : []),
    ...filesFor([p.platform]).map((f) => ({ path: f.path, size: `${f.size}×${f.size}` })),
    ...notesFor([p.platform], '').map((f) => ({ path: f.path, size: f.kind })),
  ];
  const faq = [...p.faq, { q: 'Is my logo uploaded?', a: 'No. The icons are drawn in your browser, and your logo never leaves your device.' }];
  return (
    <PicturePage
      tool={{ name: 'Favicon and app icon', href: TOOL }} words={{ use: 'Make your icon', more: 'For other platforms' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      image={iconImage(p.slug)} og={`/og/icon-${p.slug}.jpg`}
      others={ICON_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), image: iconImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Start from another one</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Picture {...iconImage(p.slug, i + 1)} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Files you get</h2>
        <ul className="mt-4 flex max-w-xl flex-col divide-y divide-border text-[0.9375rem]">
          {files.map((f) => <li key={f.path} className="flex justify-between gap-4 py-2.5"><span translate="no" className="min-w-0 font-mono text-sm break-all">{f.path.slice(0, nameAt(f.path))}<span className="inline-block">{f.path.slice(nameAt(f.path))}</span></span><span className="flex-none text-muted-foreground tabular-nums">{f.size}</span></li>)}
        </ul>
      </section>
    </PicturePage>
  );
}
