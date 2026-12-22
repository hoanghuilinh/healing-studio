import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { EASING_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { EasingLoader } from './loader';

const description = 'Free CSS easing generator: draw a cubic-bezier or set a spring, and watch it on real menus, dialogs and switches. Export CSS, Tailwind 4, Motion, SwiftUI or an AI guide.';

export const metadata: Metadata = {
  title: 'CSS easing and spring generator: cubic-bezier and linear() · Healing Studio',
  description,
  alternates: { canonical: '/tools/easing' },
  openGraph: {
    title: 'CSS easing and spring generator · Healing Studio',
    description: 'Curves and springs, played on real menus, dialogs and switches. CSS, Tailwind, Motion, SwiftUI or an AI guide. Free, in your browser.',
    url: '/tools/easing',
    images: [{ url: '/og/easing-tool.jpg', width: 1200, height: 630, alt: 'Three easing curves: enter, exit and move' }],
  },
};

const STEPS = [
  'Start from a preset, from Calm to Playful. It sets all three motions.',
  'Pick Enter, Exit or Move, then drag the handles of its curve, or switch to a spring and set the bounce.',
  'Watch the menu, dialog, toast, switch, tabs and list. Slow them down to see the detail.',
  'Download CSS, a Tailwind 4 theme, transitions for Motion, SwiftUI animations or an AI guide.',
];

const FAQ = [
  { q: 'How can CSS play a spring?', a: 'With linear(), which takes a list of points. This tool works out the spring and keeps only the points it needs, so no JavaScript library is required. It works in Chrome and Edge 113, Firefox 112, Safari 17.2 and later.' },
  { q: 'How long should an animation take?', a: 'Most interface motion feels right between 100 and 300 ms. Large things, such as a full-screen sheet, can take longer. Exits should be shorter than entrances.' },
  { q: 'What about people who prefer less motion?', a: 'The CSS export has a prefers-reduced-motion rule that makes every animation end at once. In this tool the samples wait for you to press Play.' },
  { q: 'Which springs does the export use?', a: 'Motion and SwiftUI get a real spring, as stiffness, damping and mass, so it can be interrupted midway. CSS and Tailwind get the same shape as linear().' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: easing',
    url: `${siteUrl}/tools/easing`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/easing-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function EasingPage() {
  preload('/tools/easing.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <EasingLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About easing</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          A whole interface needs only three motions: one for things that appear, one for things that leave and one for
          things that move in place. Set each as a curve or a spring, and see them on parts you know.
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
          {EASING_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/easing/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ in CSS$/, '')}</Link></li>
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
