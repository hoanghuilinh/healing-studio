import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { GLASS_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { GlassLoader } from './loader';

const description = 'Free glassmorphism generator: frosted glass in CSS with blur, colour and edge, for light and dark mode. It checks that text reads on any picture. CSS, Tailwind or an AI guide.';

export const metadata: Metadata = {
  title: 'Glassmorphism generator: frosted glass in CSS that stays readable · Healing Studio',
  description,
  alternates: { canonical: '/tools/glass' },
  openGraph: {
    title: 'Frosted glass for CSS and Tailwind · Healing Studio',
    description: 'Frosted glass for light and dark mode, with a check that text reads on any picture behind it. Free, in your browser.',
    url: '/tools/glass',
    images: [{ url: '/og/glass-tool.jpg', width: 1200, height: 630, alt: 'A bar and a player made of frosted glass over a gradient' }],
  },
};

const STEPS = [
  'Start from a preset, then set fill, blur and edge. Light and dark mode stand one above the other.',
  'Put it over a gradient, over hard black and white stripes, or over a picture of your own.',
  'Look at Text on it: it says whether text reads on anything, and one click sets the fill it needs.',
  'Copy the CSS, a Tailwind 4 utility, or a guide for your coding assistant.',
];

const FAQ = [
  { q: 'Why is my text hard to read on glass?', a: 'The picture behind shows through and changes with every scroll. Blur softens the detail but not the brightness, so only more fill helps. White glass needs a little over half.' },
  { q: 'Which browsers support it?', a: 'All current ones. The export also has a solid surface for browsers without the filter, and for people who asked their device for less transparency.' },
  { q: 'Is frosted glass slow?', a: 'A few surfaces are fine. Many at once, very large blurs, or an animated blur can make phones stutter.' },
  { q: 'Is my picture uploaded?', a: 'No. It is only shown in your browser and is gone when you close the page.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: frosted glass',
    url: `${siteUrl}/tools/glass`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/glass-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function GlassPage() {
  preload('/gradients/mesh-gradient-sunset.webp', { as: 'image' }); // behind the glass as the tool opens
  preload('/tools/glass.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <GlassLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About frosted glass</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Glass looks good over the picture you design with and fails over the one your user uploads. This tool works out the
          worst case, from black to white, and tells you how much fill your text needs.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">Examples</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {GLASS_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/glass/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ in CSS$/, '')}</Link></li>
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
