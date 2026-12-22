import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { SOUND_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { UiSoundsLoader } from './loader';

const description = 'Free UI sound generator: 11 matching interface sounds, from tap to success and error, in 5 characters. Download WAV files or a small script that plays them with no audio files.';

export const metadata: Metadata = {
  title: 'UI sound generator: taps, toggles, success and error sounds · Healing Studio',
  description,
  alternates: { canonical: '/tools/ui-sounds' },
  openGraph: {
    title: 'UI sounds made in your browser · Healing Studio',
    description: '11 matching interface sounds in 5 characters, as WAV files or a small script with no audio files. Free, in your browser.',
    url: '/tools/ui-sounds',
    images: [{ url: '/og/ui-sounds-tool.jpg', width: 1200, height: 630, alt: 'The outlines of interface sounds, from tap to notify' }],
  },
};

const STEPS = [
  'Click a sound to hear it. Browsers stay silent until you click, so nothing plays by itself.',
  'Choose what the sounds are made of, from Soft to Arcade, and set pitch, length and volume for the whole set.',
  'Move single sounds higher or lower, leave out the ones you do not need, and play one six times in a row to see if it annoys.',
  'Download all: a WAV for each sound, a small script that makes them in the browser, and a guide for your coding assistant.',
];

const FAQ = [
  { q: 'Can I use the sounds in my product?', a: 'Yes, in personal and commercial work, with no credit needed. They are made from arithmetic in your browser, not taken from a library.' },
  { q: 'WAV files or the script?', a: 'On a website the script is smaller: a few kilobytes for every sound, with nothing to load. For iOS, Android, games and video, use the WAV files.' },
  { q: 'When should an interface make a sound?', a: 'In answer to something the person did, or for news they asked to hear about. Never on page load or on hover, and always with a way to turn it off.' },
  { q: 'Why do I hear nothing?', a: 'Check that your device is not muted. On an iPhone, the silent switch also silences websites. Small phone speakers hardly play low notes, so raise the pitch if a sound is too quiet there.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: ui sounds',
    url: `${siteUrl}/tools/ui-sounds`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/ui-sounds-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function UiSoundsPage() {
  preload('/tools/ui-sounds.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <UiSoundsLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About UI sounds</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Good interface sounds are short, quiet and clearly one family. These eleven share one voice and one pitch, so
          changing the character changes them all together.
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
          {SOUND_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/ui-sounds/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/, 50 to 950$/, '')}</Link></li>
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
