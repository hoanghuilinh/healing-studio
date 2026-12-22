import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { LOGO_INTRO_PAGES } from '@/data/logo-intro-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { LogoIntroLoader } from './loader';

const description = 'Free logo intro maker: your logo animated into a short intro or outro with its name, on a moving gradient. Pop, wipe, shine, focus or spin. Export MP4, WebM or GIF. In your browser.';

export const metadata: Metadata = {
  title: 'Logo intro maker: animate your logo · Healing Studio',
  description,
  alternates: { canonical: '/tools/logo-intro' },
  openGraph: {
    title: 'Logo intro maker: animate your logo · Healing Studio',
    description: 'Your logo drawn, popped or spun into a short intro, with its name on a moving gradient. Free, in your browser.',
    url: '/tools/logo-intro',
    images: [{ url: '/og/logo-intro-tool.jpg', width: 1200, height: 630, alt: 'A logo and its name on a gradient' }],
  },
};

const STEPS = [
  'Add your logo: drop it on the page, paste it, or press Add logo. SVG works best; until then a sample logo plays.',
  'Pick how it comes in: Draw, Pop, Wipe, Shine, Focus or Spin, and type your name and a line to rise in under it.',
  'Add an end card with your web address, choose the gradient behind it and the shape: 16:9, square or story.',
  'Press Export video for MP4, WebM or a looping GIF, ready for the start or end of your videos.',
];

const FAQ = [
  { q: 'What is a logo intro for?', a: 'The first or last seconds of a video: YouTube intros and outros, product demos, social clips and presentation openers.' },
  { q: 'Which file should my logo be?', a: 'SVG keeps it sharp at any size. PNG with a transparent background works too. Files are cleaned and never leave your device.' },
  { q: 'Can I use it as a video for the start of my YouTube videos?', a: 'Yes. Export MP4 at 1920×1080 and put it at the start of your edit in any video editor.' },
  { q: 'How long should it be?', a: 'Two to four seconds: long enough to read the name, short enough that nobody skips it.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: logo intro maker',
    url: `${siteUrl}/tools/logo-intro`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/logo-intro-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function LogoIntroPage() {
  preload('/tools/logo-intro.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <LogoIntroLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the logo intro maker</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Turn a logo into a few seconds of motion for the start or end of a video: it pops, wipes, shines, focuses or
          spins into place, its name rises in under it, and a gradient from the gradient generator moves behind it.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">Start from a template</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LOGO_INTRO_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/logo-intro/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ maker$/, '')}</Link></li>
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
