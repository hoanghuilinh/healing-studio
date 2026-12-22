import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ICON_PAGES, iconImage, iconPageBySlug } from '@/data/icon-pages';
import { TemplatePage } from '@/components/template-page';
import { ADAPTIVE_FILES, filesFor } from '@/tools/app-icon/icon';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/app-icon';

export function generateStaticParams() {
  return ICON_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = iconPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/icon-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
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
    ...(p.platform === 'android' ? ADAPTIVE_FILES.map((path) => ({ path, size: 'XML' })) : []),
  ];
  const faq = [...p.faq, { q: 'Is my logo uploaded?', a: 'No. The icons are drawn in your browser, and your logo never leaves your device.' }];
  return (
    <TemplatePage
      tool={{ name: 'Favicon and app icon', href: TOOL }} words={{ crumb: 'By platform', use: 'Make your icon', more: 'For other platforms' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      image={iconImage(p.slug)} og={`/og/icon-${p.slug}.jpg`}
      others={ICON_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title.replace(/ generator$/, ''), image: iconImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Start from another one</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={iconImage(p.slug, i + 1).src} alt="" width={480} height={360} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Files you get</h2>
        <ul className="mt-4 flex max-w-xl flex-col divide-y divide-border text-[0.9375rem]">
          {files.map((f) => <li key={f.path} className="flex justify-between gap-4 py-2.5"><span className="min-w-0 font-mono text-sm break-all">{f.path}</span><span className="flex-none text-muted-foreground tabular-nums">{f.size}</span></li>)}
        </ul>
        {p.platform === 'web' && <p className="mt-3 text-[0.9375rem] text-muted-foreground">Also in the ZIP: site.webmanifest and an HTML file with the link tags.</p>}
      </section>
    </TemplatePage>
  );
}
