import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { STYLE_PAGES, pageBySlug, paletteName, placeText } from '@/data/style-pages';
import { SiteFooter, SiteHeader } from '../site-header';


export function generateStaticParams() {
  return STYLE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = pageBySlug((await params).slug);
  if (!p) return {};
  return {
    title: `${p.title} · Healing Studio`,
    description: p.description,
    alternates: { canonical: `/gradients/${p.slug}` },
    openGraph: {
      type: 'website',
      siteName: 'Healing Studio',
      title: `${p.title} · Healing Studio`,
      description: p.description,
      url: `/gradients/${p.slug}`,
      images: [{ url: `/og/${p.slug}.jpg`, width: 1200, height: 630, alt: `${p.style.name} gradient` }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

// Plain links into the Studio: a full load, so it reads ?style= before it starts.
const studio = (style: string, palette?: string, soften?: number) => `/?style=${style}${palette ? `&palette=${palette}` : ''}${soften ? `&soften=${soften}` : ''}`;

// Every slug is prerendered in full by generateStaticParams, so the content is in the
// first HTML (best for search engines). Only unknown slugs, which 404, would block.
export const instant = false;

export default async function StylePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader />
      <StyleContent params={params} />
      <SiteFooter />
    </>
  );
}

async function StyleContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = pageBySlug((await params).slug);
  if (!p) notFound();
  const s = p.style;
  const related = STYLE_PAGES.filter((o) => o.style.family === s.family && o.slug !== p.slug);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `Healing Studio: ${p.title}`,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: p.description,
      image: `/og/${p.slug}.jpg`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  const cta = 'inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 lg:pt-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          <Link href="/gradients" className="underline-offset-2 hover:text-foreground hover:underline">Gradient styles</Link>
          <span aria-hidden="true"> / </span>
          <span>{p.familyLabel}</span>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
          <div className="flex flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{p.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{p.intro}</p>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Good for:</strong> {p.uses}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a href={studio(s.id, p.heroPalette)} className={cta}>Open {s.name} in the Studio</a>
            </div>
          </div>
          <Image
            src={`/gradients/${p.slug}.webp`}
            alt={`${s.name} gradient in the ${paletteName(p.heroPalette)} palette`}
            width={1600}
            height={900}
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            className="h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
          />
        </div>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">More {s.name.toLowerCase()} gradients</h2>
          <p className="mt-1 text-sm text-muted-foreground">The same style with other palettes{p.variants.some((v) => v.soften) ? ', and one with Soften from the Finish dials' : ''}. Open one to edit every colour.</p>
          <ul className="mt-5 grid gap-5 sm:grid-cols-3">
            {p.variants.map((v) => (
              <li key={v.key}>
                <a href={studio(s.id, v.palette, v.soften)} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Image src={`/gradients/${p.slug}-${v.key}.webp`} alt="" width={640} height={360} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)] transition-transform group-hover:scale-[1.02] motion-reduce:transition-none" />
                  <span className="text-sm font-medium">{s.name} in {paletteName(v.palette)}{v.soften ? ', softened' : ''}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">How to make it</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[15px] leading-relaxed">
              <li>Open {s.name} in the Studio. It starts with a palette that suits it.</li>
              <li>Pick a palette or up to six colours of your own. {placeText(s)}</li>
              <li>Fine-tune {s.params.map((x) => x.label.toLowerCase()).join(', ')} and grain on the right.</li>
              <li>Export a PNG, JPG or WebP up to 5K, a video, or CSS.</li>
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {p.faq.map((f) => (
                <details key={f.q} className="group px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Other {p.familyLabel.toLowerCase()} styles</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((o) => (
              <li key={o.slug}>
                <Link href={`/gradients/${o.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Image src={`/gradients/${o.slug}.webp`} alt="" width={1600} height={900} sizes="(min-width: 640px) 240px, 50vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                  <span className="text-sm font-medium">{o.style.name}</span>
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
