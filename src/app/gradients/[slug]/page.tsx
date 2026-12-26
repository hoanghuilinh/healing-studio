import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Link } from '@/components/link';
import { Breadcrumb, Facts, Questions } from '@/components/page-parts';
import { ACROSS, Picture } from '@/components/picture';
import { paletteName } from '@/data/style-examples';
import { STYLE_PAGES, howToSteps, pageBySlug, styleWord } from '@/data/style-pages';
import { appFacts, faqFacts, pageMetadata, shortTitle, wayFacts } from '@/lib/seo';
import { GRADIENT_TOOL, SiteFooter, SiteHeader } from '@/components/site-header';


export function generateStaticParams() {
  return STYLE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = pageBySlug((await params).slug);
  return p ? pageMetadata({
    path: `/gradients/${p.slug}`,
    title: p.title,
    description: p.description,
    image: `/og/${p.slug}.jpg`,
    alt: `${p.style.name} gradient`,
  }) : {};
}

// Plain links into the Studio: a full load, so it reads ?style= before it starts.
const studio = (style: string, palette?: string, soften?: number) => `${GRADIENT_TOOL}?style=${style}${palette ? `&palette=${palette}` : ''}${soften ? `&soften=${soften}` : ''}`;

/** Styles that CSS can draw by itself. */
const PLAIN_CSS = new Set<string>(['linear', 'radial', 'conic']);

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

  const path = `/gradients/${p.slug}`, way = [{ name: 'Gradient styles', path: '/gradients' }, { name: shortTitle(p.title), path }];
  const cta = 'inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 lg:pt-12">
        <Breadcrumb way={way} />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
          <div className="flex flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{p.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{p.intro}</p>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Good for:</strong> {p.uses}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a href={studio(s.id, p.heroPalette)} className={cta}>Open {s.name} in the Studio</a>
            </div>
            {PLAIN_CSS.has(s.id) && <p className="text-sm text-muted-foreground">Only need the code? <Link href="/tools/css-gradient" className="rounded-sm text-foreground underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">CSS gradient</Link> writes it for backgrounds, text, borders and photos.</p>}
          </div>
          <Picture
            src={`/gradients/${p.slug}.webp`}
            alt={`${s.name} gradient in the ${paletteName(p.heroPalette)} palette`}
            width={1600}
            height={900}
            first
            sizes={`(min-width: 1024px) 600px, ${ACROSS}`}
            className="h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
          />
        </div>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">More {styleWord(s)} gradients</h2>
          <p className="mt-1 text-sm text-muted-foreground">The same style with other palettes{p.variants.some((v) => v.soften) ? ', and one with Soften from the Finish dials' : ''}. Open one to edit every color.</p>
          <ul className="mt-5 grid gap-5 sm:grid-cols-3">
            {p.variants.map((v) => (
              <li key={v.key}>
                <a href={studio(s.id, v.palette, v.soften)} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Picture src={`/gradients/${p.slug}-${v.key}.webp`} width={640} height={360} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)] transition-transform group-hover:scale-[1.02] motion-reduce:transition-none" />
                  <span className="text-sm font-medium">{s.name} in {paletteName(v.palette)}{v.soften ? ', softened' : ''}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">How to make it</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {howToSteps(s).map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <Questions faq={p.faq} />
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Other {p.familyLabel.toLowerCase().replace(/s$/, '')} styles</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((o) => (
              <li key={o.slug}>
                <Link href={`/gradients/${o.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Picture src={`/gradients/${o.slug}.webp`} width={1600} height={900} sizes="(min-width: 640px) 240px, 50vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                  <span className="text-sm font-medium">{o.style.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Facts of={[appFacts({ name: p.title, path, description: p.description, image: `/og/${p.slug}.jpg` }), wayFacts(way), faqFacts(p.faq)]} />
    </>
  );
}
