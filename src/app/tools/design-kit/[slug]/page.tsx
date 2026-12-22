import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { KIT_PAGES, kitImage, kitPageBySlug } from '@/data/kit-pages';
import { TemplatePage } from '@/components/template-page';
import { KIT_FORMATS, kitCode, kitOf } from '@/tools/design-kit/kit';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/design-kit';

export function generateStaticParams() {
  return KIT_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = kitPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/kit-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function DesignKitFilePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <KitContent params={params} />
      <SiteFooter />
    </>
  );
}

const NOTHING = { colour: null, shadow: null, motion: null, loader: null, sound: null, glass: null, shimmer: null };

async function KitContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = kitPageBySlug((await params).slug);
  if (!p) notFound();
  const file = KIT_FORMATS.find((f) => f.id === p.format)!.file, code = kitCode(kitOf(p.looks[0].set, NOTHING), p.format);
  const faq = [...p.faq, { q: 'Is it free?', a: 'Yes, with no sign-up. The file is yours to use in any project, paid work included.' }];
  return (
    <TemplatePage
      tool={{ name: 'Design kit', href: TOOL }} words={{ crumb: 'By file', use: 'Make your own', more: 'Other files' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      image={kitImage(p.slug)} og={`/og/kit-${p.slug}.jpg`}
      others={KIT_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title.replace(/ generator$/, ''), image: kitImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">The file you get</h2>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">{file}, for the kit in the picture.</p>
        <pre tabIndex={0} role="region" aria-label={file} className="mt-4 max-h-[28rem] overflow-auto rounded-xl bg-muted p-4 font-mono text-[0.8125rem] leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{code}</pre>
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Start from another one</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={kitImage(p.slug, i + 1).src} alt="" width={640} height={360} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </TemplatePage>
  );
}
