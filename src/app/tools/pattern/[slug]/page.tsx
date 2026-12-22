import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { PATTERN_PAGES, patternImage, patternPageBySlug } from '@/data/pattern-pages';
import { TemplatePage } from '@/components/template-page';
import { patternById, tileUrl } from '@/tools/pattern/pattern';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/pattern';

export function generateStaticParams() {
  return PATTERN_PAGES.map((p) => ({ slug: p.slug }));
}

// Every pattern page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = patternPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}: ${p.texture ? 'PNG' : 'SVG, PNG and CSS'} · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/pattern-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function PatternTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <PatternContent params={params} />
      <SiteFooter />
    </>
  );
}

async function PatternContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = patternPageBySlug((await params).slug);
  if (!p) notFound();
  const def = patternById(p.id);
  const name = p.title.replace(/ generator$/, '');
  const [ink, ground] = p.looks[0];
  // Textures are drawn dot by dot in the browser: there is no code to show for them.
  const tile = p.texture ? null : tileUrl({ id: p.id, ink, ground, clear: false, size: def.size, weight: def.weight, seed: 1 });
  const steps = [
    `Open the ${name.toLowerCase()} in the tool, or start from one of the colours above.`,
    `Choose the ${p.texture ? 'texture' : 'pattern'} colour and the background, or leave the background out to lay it over something else.`,
    `Set the size of the repeat and ${p.texture ? 'how strong it is' : 'how heavy the shapes are'}.`,
    p.texture ? 'Download the PNG tile, or a whole picture up to 3840×2160.' : 'Download the tile as SVG or PNG, a whole picture up to 3840×2160, or copy the CSS.',
  ];
  const faq = [
    p.tip,
    { q: 'Does it repeat without a seam?', a: 'Yes. What leaves one side of the tile comes back in on the other, and every tile is a whole number of pixels, so no hairlines show.' },
    { q: 'Can I use it in commercial work?', a: 'Yes. What you make is yours, with no watermark and no credit to give.' },
  ];
  return (
    <TemplatePage
      tool={{ name: 'Patterns', href: TOOL }} words={{ crumb: 'Patterns and textures', use: `Edit this ${p.texture ? 'texture' : 'pattern'}`, more: 'More patterns and textures' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={steps}
      image={patternImage(p.slug)} og={`/og/pattern-${p.slug}.jpg`}
      others={othersOf(p.slug).map((o) => ({ cover: true, slug: o.slug, title: o.title.replace(/ generator$/, ''), image: patternImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">In other colours</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map(([a, b], i) => (
            <li key={a + b}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={patternImage(p.slug, i + 1).src} alt="" width={640} height={480} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{a} on {b}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      {tile && (
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">CSS for this {name.toLowerCase()}</h2>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">Paste it into your stylesheet. The picture is inside the code, so there is no file to host.</p>
          <pre tabIndex={0} role="region" aria-label="CSS code" className="mt-4 max-h-64 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {`background: url("${tile.url}") 0 0 / ${tile.w}px ${tile.h}px;`}
          </pre>
        </section>
      )}
    </TemplatePage>
  );
}

/** The next four in the list, so that together the pages link to all of them. */
function othersOf(slug: string) {
  const at = PATTERN_PAGES.findIndex((p) => p.slug === slug);
  return [1, 2, 3, 4].map((k) => PATTERN_PAGES[(at + k) % PATTERN_PAGES.length]);
}
