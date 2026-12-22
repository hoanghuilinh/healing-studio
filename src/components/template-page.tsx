import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/site';

export interface TemplatePageProps {
  /** Words that differ when the page is not about a template. */
  words?: { crumb: string; use: string; more: string };
  /** Sections of its own, between the example and the steps. */
  children?: ReactNode;
  /** The tool the template belongs to. */
  tool: { name: string; href: string };
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
  /** The example: a picture, or something of its own in its place. */
  image?: { src: string; width: number; height: number };
  media?: ReactNode;
  og: string;
  others: { slug: string; title: string; image?: { src: string; width: number; height: number }; media?: ReactNode; /** Fill the frame, for pictures that may be cut. */ cover?: boolean }[];
}

const cta = 'inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/**
 * The page of one template of a tool (/tools/<tool>/<template>): what it makes, an example, the
 * steps and questions, and the tool's other templates. "Use this template" is a plain link: the
 * tool starts in the browser and reads ?template= then.
 */
export function TemplatePage(p: TemplatePageProps) {
  const words = p.words ?? { crumb: 'Templates', use: 'Use this template', more: 'More templates' };
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `Healing Studio: ${p.title}`,
      url: `${siteUrl}${p.tool.href}/${p.slug}`,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: p.description,
      image: `${siteUrl}${p.og}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  return (
    <>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 lg:pt-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          <a href={p.tool.href} className="underline-offset-2 hover:text-foreground hover:underline">{p.tool.name}</a>
          <span aria-hidden="true"> / </span>
          <span>{words.crumb}</span>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
          <div className="flex flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{p.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{p.intro}</p>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Good for:</strong> {p.uses}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a href={`${p.tool.href}?template=${p.slug}`} className={cta}>{words.use}</a>
            </div>
          </div>
          {p.media ?? (p.image && <Image
            src={p.image.src}
            alt={`Example: ${p.title.toLowerCase()} made with Healing Studio`}
            width={p.image.width}
            height={p.image.height}
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            style={{ maxWidth: `calc(70svh * ${p.image.width / p.image.height})` }}
            className="mx-auto h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
          />)}
        </div>

        {p.children}

        <section className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">How to make it</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {p.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {p.faq.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">{words.more}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {p.others.map((o) => (
              <li key={o.slug}>
                <Link href={`${p.tool.href}/${o.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span className="grid aspect-video grid-rows-[100%] place-items-center overflow-hidden rounded-xl bg-muted shadow-[0_0_0_1px_var(--border)]">
                    {o.media ?? (o.image && <Image src={o.image.src} alt="" width={o.image.width} height={o.image.height} sizes="(min-width: 640px) 240px, 50vw" className={o.cover ? 'h-full w-full object-cover' : 'h-full w-auto max-w-full object-contain'} />)}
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
