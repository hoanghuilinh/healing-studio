import type { Metadata } from 'next';
import { preload } from 'react-dom';
import Link from 'next/link';
import { PATTERN_PAGES } from '@/data/pattern-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { PatternLoader } from './loader';

const description = 'Free seamless pattern generator: dots, grids, waves, honeycomb, cubes, confetti, grain and paper in your colors. Export SVG and PNG tiles, CSS or a 4K picture.';

export const metadata: Metadata = {
  title: 'Seamless pattern generator: SVG, PNG and CSS · Healing Studio',
  description,
  alternates: { canonical: '/tools/pattern' },
  openGraph: {
    title: 'Seamless pattern generator · Healing Studio',
    description: 'Dots, waves, honeycomb, cubes, grain and more in your colours, as an SVG or PNG tile, CSS or a 4K picture. Free, in your browser.',
    url: '/tools/pattern',
    images: [{ url: '/og/pattern-tool.jpg', width: 1200, height: 630, alt: 'Six seamless patterns in different colours' }],
  },
};

const STEPS = [
  'Pick a pattern or a texture, or press Shuffle.',
  'Choose its colour and the background, or leave the background out to lay it over something else.',
  'Set the size of the repeat and how heavy it is. Confetti and textures have a New arrangement button.',
  'Download one tile as SVG or PNG, a whole picture, or copy the CSS.',
];

const FAQ = [
  { q: 'Do the tiles repeat without a seam?', a: 'Yes. Shapes that cross an edge continue on the opposite one, textures use noise that wraps around, and every tile is a whole number of pixels, so no hairlines show.' },
  { q: 'How do I use a pattern in CSS?', a: 'Copy CSS. For patterns the SVG is inside the code, so there is no file to host. For textures, put the PNG tile beside your CSS file.' },
  { q: 'Can I open the patterns in Figma?', a: 'Yes. Import the SVG tile, or use the PNG tile as an image fill set to Tile.' },
  { q: 'Why is there no SVG for grain and paper?', a: 'They are made of thousands of single dots. A PNG tile is far smaller and looks the same in every browser.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: patterns',
    url: `${siteUrl}/tools/pattern`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/pattern-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function PatternPage() {
  preload('/tools/pattern.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <PatternLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the patterns</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Quiet backgrounds for websites, slides, packaging and social posts. Choose a pattern or a texture, give it your
          colours, and take one tile that repeats for ever.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Questions</h3>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {FAQ.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
        <h3 className="mt-10 text-lg font-semibold tracking-tight">All patterns and textures</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {PATTERN_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/pattern/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ generator$/, '')}</Link></li>
          ))}
        </ul>
      </section>
      <SiteFooter />
      {/* On phones the tool's action bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
