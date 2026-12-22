import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { EFFECT_PAGES } from '@/data/effect-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ImageEffectsLoader } from './loader';

const description = 'Free image effects in your browser: duotone, gradient map, halftone, grain, colour split and blur on your own pictures. Export PNG, JPG or WebP. Your pictures never leave your device.';

export const metadata: Metadata = {
  title: 'Image effects: duotone, halftone and grain · Healing Studio',
  description,
  alternates: { canonical: '/tools/image-effects' },
  openGraph: {
    title: 'Image effects: duotone, halftone and grain · Healing Studio',
    description: 'Duotone, gradient map, halftone, grain and colour split on your own pictures. Free, in your browser.',
    url: '/tools/image-effects',
    images: [{ url: '/og/image-effects-tool.jpg', width: 1200, height: 630, alt: 'A screenshot in a night and pink duotone' }],
  },
};

const STEPS = [
  'Drop a picture on the page, paste it with Cmd/Ctrl+V, or press Choose picture. Until then, effects show on a sample.',
  'Pick a colour effect: a duotone pair, or a gradient map from one of the palettes. Your own colours work in both.',
  'Add texture: blur, a colour split like an old print, halftone dots and film grain.',
  'Download PNG, JPG or WebP at full size, 2048 or 1080 pixels, or Copy it straight into a post.',
];

const FAQ = [
  { q: 'What is a duotone?', a: 'A picture redrawn in two colours: the dark one for shadows, the light one for highlights. It gives photos and screenshots one look across a brand.' },
  { q: 'What does a gradient map do?', a: 'It maps the picture\u2019s light and dark to the colours of a palette, from its darkest to its lightest colour.' },
  { q: 'Is my picture uploaded?', a: 'No. Every effect is drawn in your browser and your picture never leaves your device.' },
  { q: 'How large can the picture be?', a: 'Up to 40 MB. Exports keep the original size up to 6000 pixels on the longest side, or choose 2048 or 1080.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: image effects',
    url: `${siteUrl}/tools/image-effects`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/image-effects-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ImageEffectsPage() {
  preload('/tools/image-effects.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ImageEffectsLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About image effects</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Give photos and screenshots one look: two-colour duotones, gradient maps from the Healing Studio palettes,
          halftone dots, a printed colour split and film grain. Everything is drawn on your device.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">Single effects</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {EFFECT_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/image-effects/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ maker$/, '')}</Link></li>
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
