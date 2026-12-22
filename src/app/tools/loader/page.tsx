import type { Metadata } from 'next';
import { preload } from 'react-dom';
import Link from 'next/link';
import { LOADER_PAGES } from '@/data/loader-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { LoaderLoader } from './loader';

const description = 'Free loading spinner generator: 12 loaders in your colour, size and speed. Export an animated SVG, HTML and CSS, a React component or a looping GIF. No script or library needed.';

export const metadata: Metadata = {
  title: 'Loading animation generator: SVG, CSS, React and GIF spinners · Healing Studio',
  description,
  alternates: { canonical: '/tools/loader' },
  openGraph: {
    title: 'Loading spinners as SVG, CSS, React or GIF · Healing Studio',
    description: '12 loaders in your colour, size and speed, as an animated SVG, HTML and CSS, a React component or a looping GIF. Free, in your browser.',
    url: '/tools/loader',
    images: [{ url: '/og/loader-tool.jpg', width: 1200, height: 630, alt: 'Twelve loading animations in a grid' }],
  },
};

const STEPS = [
  'Pick a loader from the list. Each one moves, so you can compare them side by side.',
  'Set its colour, size, weight and speed, and how many parts it has.',
  'See it on white, on black, in a button and in a card.',
  'Download an animated SVG, HTML with CSS, a React component or a GIF that loops exactly.',
];

const FAQ = [
  { q: 'Which format should I use?', a: 'On a website, HTML or React: the loader then takes the text colour around it. In an img tag, SVG. In slides, email and chat, where nothing else moves, GIF.' },
  { q: 'Does it need JavaScript or a library?', a: 'No. The movement is CSS inside the file, so it keeps going even while your page is busy with scripts.' },
  { q: 'What about people who prefer less motion?', a: 'The parts hold still and the loader fades gently instead, by the prefers-reduced-motion setting. It still says that something is happening.' },
  { q: 'When should I show a loader?', a: 'When a wait is likely to pass about half a second. For anything longer than ten seconds, show progress or say what is happening, because an endless loop looks stuck.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: loaders',
    url: `${siteUrl}/tools/loader`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/loader-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function LoaderPage() {
  preload('/tools/loader.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <LoaderLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About loaders</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          A loader says one thing: this is working, stay a moment. Pick one of twelve, set it to match your interface
          and take it as a small file that needs no script.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">All loaders</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LOADER_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/loader/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ generator$/, '')}</Link></li>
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
