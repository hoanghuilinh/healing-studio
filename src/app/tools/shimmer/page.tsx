import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { SHIMMER_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ShimmerLoader } from './loader';

const description = 'Free CSS shimmer generator for skeleton screens, text such as Thinking, and buttons. Set the light, angle and pace for light and dark mode. CSS, Tailwind or an AI guide.';

export const metadata: Metadata = {
  title: 'Shimmer generator: skeleton loading, shimmering text and buttons in CSS · Healing Studio',
  description,
  alternates: { canonical: '/tools/shimmer' },
  openGraph: {
    title: 'Shimmer for skeletons, text and buttons · Healing Studio',
    description: 'A light that passes over skeletons, text or a button, for light and dark mode. CSS or Tailwind. Free, in your browser.',
    url: '/tools/shimmer',
    images: [{ url: '/og/shimmer-tool.jpg', width: 1200, height: 630, alt: 'A skeleton card, the word Thinking and a button, each with a light passing over it' }],
  },
};

const STEPS = [
  'Choose what shimmers: a skeleton, a line of text or a button.',
  'Pick its colour in light and in dark mode, then how bright, how wide and how slanted the light is.',
  'Set how long one pass takes and how long it waits. Pause it at any time to look closely.',
  'Copy the CSS, a Tailwind 4 utility, or a guide for your coding assistant.',
];

const FAQ = [
  { q: 'When should I use a skeleton and not a spinner?', a: 'Use a skeleton when you know the shape of what is coming, such as a list or a card. Use a spinner for short work with no shape, such as saving.' },
  { q: 'Does it respect reduced motion?', a: 'Yes. For people who asked their device for less motion the light does not move, and the shapes, text and button stay visible.' },
  { q: 'Does it need JavaScript?', a: 'No. It is one background and one animation in CSS, with no extra elements in your page.' },
  { q: 'Is it heavy?', a: 'The browser repaints the element while the light moves. That is fine for a screen of skeletons that is soon gone. Take the class off when loading is done.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: shimmer',
    url: `${siteUrl}/tools/shimmer`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/shimmer-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ShimmerPage() {
  preload('/tools/shimmer.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ShimmerLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About shimmer</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          A light that passes over something says: wait, this is alive. On a skeleton it should be faint, on a line of text
          clear, and on a button rare. Each starts from colours and a pace that fit it.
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
          {SHIMMER_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/shimmer/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ in CSS$/, '')}</Link></li>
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
