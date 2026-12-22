import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { PALETTE_PAGES } from '@/data/palette-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ImagePaletteLoader } from './loader';

const description = 'Free colour palette generator: take the colours of any picture and export them as CSS variables, a Tailwind theme, design tokens, SVG or PNG. In your browser, nothing is uploaded.';

export const metadata: Metadata = {
  title: 'Colour palette from an image: CSS, Tailwind and tokens · Healing Studio',
  description,
  alternates: { canonical: '/tools/image-palette' },
  openGraph: {
    title: 'Colour palette from an image · Healing Studio',
    description: 'The colours of any picture as CSS, a Tailwind theme, design tokens or a gradient. Free, in your browser.',
    url: '/tools/image-palette',
    images: [{ url: '/og/image-palette-tool.jpg', width: 1200, height: 630, alt: 'A lake at sunset above a palette of its colours' }],
  },
};

const STEPS = [
  'Drop a picture on the page, paste it with Cmd/Ctrl+V, or press Choose picture. A logo or a screenshot works too.',
  'Choose 3 to 8 colours and a look: Main for what covers the picture, Vivid for its brightest details, Muted for its quiet tones.',
  'Drag a ring on the picture to take a colour from another spot. Click a colour in the list to copy it.',
  'Download CSS, a Tailwind theme, design tokens, SVG or a PNG card, or open the colours as a gradient.',
];

const FAQ = [
  { q: 'How are the colours chosen?', a: 'Pixels that look alike are grouped in OKLab, a colour space built around how people see, and each group is shown by a real pixel of your picture. The same picture always gives the same palette.' },
  { q: 'Is my picture uploaded?', a: 'No. The colours are read in your browser and your picture never leaves your device.' },
  { q: 'Which token format is it?', a: 'JSON in the Design Tokens Community Group format, with every colour as sRGB components and a hex value. There are also CSS variables and a Tailwind 4 theme, in hex or OKLCH.' },
  { q: 'Why did I get fewer colours than I asked for?', a: 'The picture does not have that many clearly different colours. A two-colour logo gives two, not two and four near copies.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: image palette',
    url: `${siteUrl}/tools/image-palette`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/image-palette-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ImagePalettePage() {
  preload('/tools/image-palette.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ImagePaletteLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the image palette</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Find the colours of a photo, a logo or a screenshot, and put them to work: in code, in a design tool or as a
          gradient. Each colour is a real pixel you can see and move. Everything happens on your device.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">What people use it for</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {PALETTE_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/image-palette/${p.slug}`} className="inline-flex min-h-9 items-center rounded-full bg-muted px-3.5 py-1.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title}</Link></li>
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
