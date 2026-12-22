import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { PALETTE_PAGES, paletteImage, palettePageBySlug } from '@/data/palette-pages';
import { TemplatePage } from '@/components/template-page';
import { nameAll } from '@/lib/colour-names';
import { FORMATS, colourText, toCode } from '@/lib/tokens';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/image-palette';

export function generateStaticParams() {
  return PALETTE_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = palettePageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/palette-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function PaletteFromImagePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <PaletteContent params={params} />
      <SiteFooter />
    </>
  );
}

async function PaletteContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = palettePageBySlug((await params).slug);
  if (!p) notFound();
  const { format, notation } = p.looks[0].set;
  const names = nameAll(p.colours), swatches = p.colours.map((hex, i) => ({ name: names[i], hex }));
  const code = format === 'png' ? null : toCode(swatches, format, notation);
  const faq = [...p.faq, { q: 'Is my picture uploaded?', a: 'No. The colors are read in your browser, and the picture never leaves your device.' }];
  return (
    <TemplatePage
      tool={{ name: 'Image palette', href: TOOL }} words={{ crumb: 'Uses', use: 'Use your own picture', more: 'More palettes' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      image={paletteImage(p.slug)} og={`/og/palette-${p.slug}.jpg`}
      others={PALETTE_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title, image: paletteImage(o.slug) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">The colors of this picture</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {swatches.map((s) => (
            <li key={s.hex} className="flex flex-col gap-1.5">
              <span aria-hidden="true" className="h-16 rounded-xl shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: s.hex }} />
              <span className="text-sm font-medium">{s.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{colourText(s.hex, notation)}</span>
            </li>
          ))}
        </ul>
        {code && <pre tabIndex={0} role="region" aria-label={`${FORMATS.find((f) => f.id === format)!.label} code`} className="mt-6 max-w-2xl overflow-auto rounded-xl bg-muted p-4 font-mono text-[0.8125rem] leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{code}</pre>}
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">From other pictures</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={paletteImage(p.slug, i + 1).src} alt="" width={640} height={480} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </TemplatePage>
  );
}
