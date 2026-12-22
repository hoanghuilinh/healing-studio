import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { GUIDES } from '@/tools/logo-grid/grid';
import { GRID_PAGES } from '@/data/grid-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { LogoGridLoader } from './loader';

const description = 'Free logo grid generator: golden ratio circles, a golden spiral, square grids, diagonals and app icon keylines over your logo. Export a vector SVG or a PNG. Runs in your browser.';

export const metadata: Metadata = {
  title: 'Logo grid generator: golden ratio and construction grids · Healing Studio',
  description,
  alternates: { canonical: '/tools/logo-grid' },
  openGraph: {
    title: 'Logo grid generator · Healing Studio',
    description: 'Golden circles, a golden spiral, grids and keylines over your logo. Export SVG or PNG. Free, in your browser.',
    url: '/tools/logo-grid',
    images: [{ url: '/og/logo-grid-tool.jpg', width: 1200, height: 630, alt: 'A logo on golden ratio construction circles' }],
  },
};

const STEPS = [
  'Drop your logo on the page, paste it with Cmd/Ctrl+V, or press Choose logo. SVG works best.',
  'Tick the guides you want: golden circles, the golden spiral, a square grid, diagonals, icon keylines or thirds.',
  'Set the line colour, weight and opacity, and the size of your logo on the grid.',
  'Download an SVG with every guide as a vector, or a PNG up to 4096 pixels.',
];

const FAQ = [
  { q: 'What is a logo grid?', a: 'A set of construction lines, often circles sized by the golden ratio, that shows how a logo is built. Designers use it to refine a mark and to present it in a case study.' },
  { q: 'Can I edit the grid in Figma or Illustrator?', a: 'Yes. The SVG keeps every circle and line as a vector, with your logo placed inside, so you can move, recolour or delete parts.' },
  { q: 'Is my logo uploaded?', a: 'No. It is read and drawn in your browser and never leaves your device. SVG files are cleaned of scripts and outside links first.' },
  { q: 'What are icon keylines?', a: 'Shapes that keep app icons balanced: a circle, a square and portrait and landscape rectangles inside a padded square. Fit your icon\u2019s main form to one of them.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: logo grid generator',
    url: `${siteUrl}/tools/logo-grid`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/logo-grid-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function LogoGridPage() {
  preload('/tools/logo-grid.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <LogoGridLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the logo grid generator</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Put your logo on a construction grid to check its proportions or to show how it was built.
          The guides: {GUIDES.map((g) => g.label.toLowerCase()).join(', ')}.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to make one</h3>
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">Single guides</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {GRID_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/logo-grid/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title}</Link></li>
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
