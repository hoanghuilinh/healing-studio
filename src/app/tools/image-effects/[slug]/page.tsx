import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { EFFECT_PAGES, effectImage, effectPageBySlug } from '@/data/effect-pages';
import { TemplatePage } from '@/components/template-page';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/image-effects';

export function generateStaticParams() {
  return EFFECT_PAGES.map((p) => ({ slug: p.slug }));
}

// Every effect page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = effectPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/effect-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function ImageEffectPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <EffectContent params={params} />
      <SiteFooter />
    </>
  );
}

const frame = 'h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]';

async function EffectContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = effectPageBySlug((await params).slug);
  if (!p) notFound();
  const faq = [...p.faq, { q: 'Is my picture uploaded?', a: 'No. The effect is drawn in your browser, and the picture never leaves your device.' }];
  return (
    <TemplatePage
      tool={{ name: 'Image effects', href: TOOL }} words={{ crumb: 'Effects', use: 'Try it on your picture', more: 'More effects' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      image={effectImage(p.slug)} og={`/og/effect-${p.slug}.jpg`}
      others={EFFECT_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title.replace(/ maker$/, ''), image: effectImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Before and after</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[{ src: p.looks[0].picture, label: 'Before' }, { src: effectImage(p.slug).src, label: `After: ${p.looks[0].label.toLowerCase()}` }].map((x) => (
            <figure key={x.label} className="flex flex-col gap-2">
              <Image src={x.src} alt="" width={1200} height={675} sizes="(min-width: 640px) 480px, 100vw" className={frame} />
              <figcaption className="text-sm text-muted-foreground">{x.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">In other looks</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={effectImage(p.slug, i + 1).src} alt="" width={640} height={360} sizes="(min-width: 640px) 320px, 100vw" className={frame} />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </TemplatePage>
  );
}
