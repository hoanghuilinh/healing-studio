import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SCREENSHOT_TEMPLATES, templateBySlug } from '@/data/screenshot-templates';
import { sizeOf, defaultShot } from '@/tools/screenshot/compose';
import { siteUrl } from '@/lib/site';
import { SCREENSHOT_TOOL, SiteFooter, SiteHeader } from '../../../gradients/site-header';

// Every template is prerendered by generateStaticParams; unknown ones 404 in src/proxy.ts.
export const instant = false;

export function generateStaticParams() {
  return SCREENSHOT_TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = templateBySlug((await params).slug);
  if (!t) return {};
  return {
    title: `${t.title} · Healing Studio`,
    description: t.description,
    alternates: { canonical: `${SCREENSHOT_TOOL}/${t.slug}` },
    openGraph: {
      type: 'website',
      siteName: 'Healing Studio',
      title: `${t.title} · Healing Studio`,
      description: t.description,
      url: `${SCREENSHOT_TOOL}/${t.slug}`,
      images: [{ url: `/og/screenshot-${t.slug}.jpg`, width: 1200, height: 630, alt: t.title }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

/** A plain link into the tool: a full load, so it reads ?template= when it starts. */
const open = (slug: string) => `${SCREENSHOT_TOOL}?template=${slug}`;

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader current="screenshot" />
      <TemplateContent params={params} />
      <SiteFooter />
    </>
  );
}

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = templateBySlug((await params).slug);
  if (!t) notFound();
  const size = sizeOf({ ...defaultShot(), ...t.shot });
  const others = SCREENSHOT_TEMPLATES.filter((o) => o.slug !== t.slug);
  const steps = [
    `Open the template. It is set to ${size.label} (${size.w}×${size.h})${t.shot.mode === 'screenshot' ? `${t.shot.frame === 'phone' ? ' with a phone frame' : t.shot.frame === 'browser' ? ' with a browser frame' : ''}` : ''}.`,
    t.sample === 'screenshot'
      ? 'Drop your screenshot on the page, paste it with Cmd/Ctrl+V, or press Choose screenshot.'
      : 'Type your title and the line under it, then add your logo if you like (SVG, PNG, JPG or WebP).',
    'Pick a gradient on the left, or the one you made in the gradient generator.',
    'Press Download for PNG, JPG or WebP, or Copy to paste it straight into a post.',
  ];
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `Healing Studio: ${t.title}`,
      url: `${siteUrl}${SCREENSHOT_TOOL}/${t.slug}`,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: t.description,
      image: `${siteUrl}/og/screenshot-${t.slug}.jpg`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: t.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  const cta = 'inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 lg:pt-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          <a href={SCREENSHOT_TOOL} className="underline-offset-2 hover:text-foreground hover:underline">Screenshot studio</a>
          <span aria-hidden="true"> / </span>
          <span>Templates</span>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
          <div className="flex flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{t.intro}</p>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Good for:</strong> {t.uses}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a href={open(t.slug)} className={cta}>Use this template</a>
            </div>
          </div>
          <Image
            src={`/tools/screenshot-${t.slug}.webp`}
            alt={`Example: ${t.title.toLowerCase()} made with Healing Studio`}
            width={size.w}
            height={size.h}
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            className="mx-auto h-auto max-h-[70svh] w-auto rounded-2xl shadow-[0_0_0_1px_var(--border)]"
          />
        </div>

        <section className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">How to make it</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[15px] leading-relaxed">
              {steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {t.faq.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">More templates</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`${SCREENSHOT_TOOL}/${o.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span className="grid aspect-video place-items-center overflow-hidden rounded-xl bg-muted shadow-[0_0_0_1px_var(--border)]">
                    <Image src={`/tools/screenshot-${o.slug}.webp`} alt="" width={sizeOf({ ...defaultShot(), ...o.shot }).w} height={sizeOf({ ...defaultShot(), ...o.shot }).h} sizes="(min-width: 640px) 240px, 50vw" className="h-full w-auto max-w-full object-contain" />
                  </span>
                  <span className="text-sm font-medium">{o.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
