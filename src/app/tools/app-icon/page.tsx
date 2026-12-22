import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { ICON_PAGES } from '@/data/icon-pages';
import { siteUrl } from '@/lib/site';
import { GRADIENT_TOOL, SiteFooter } from '../../gradients/site-header';
import { AppIconLoader } from './loader';

const description = 'Free favicon and app icon generator: your logo on a gradient, as a squircle, rounded or round icon. Download favicon.ico, web manifest icons, iOS, Android and macOS sizes in one ZIP. Runs in your browser.';

export const metadata: Metadata = {
  title: 'Favicon and app icon generator · Healing Studio',
  description,
  alternates: { canonical: '/tools/app-icon' },
  openGraph: {
    title: 'Favicon and app icon generator · Healing Studio',
    description: 'Your logo on a gradient, as favicon.ico and every iOS, Android, macOS and web icon size. Free, in your browser.',
    url: '/tools/app-icon',
    images: [{ url: '/og/app-icon-tool.jpg', width: 1200, height: 630, alt: 'App icons on gradients' }],
  },
};

const STEPS = [
  'Drop your logo on the page, paste it, or press Choose logo. No logo yet? Type one to three letters.',
  'Pick a gradient or a pattern as the background on the left, then the size and colour of your logo.',
  'Choose the shape for favicons and web icons: squircle, rounded, circle or square. Add a glass sheen if you like.',
  'Press Download all for one ZIP with favicon.ico, web, iOS, Android and macOS icons, plus the HTML to paste in your page.',
];

const FAQ = [
  { q: 'What is in the ZIP?', a: 'favicon.ico (16, 32 and 48 px), icon-192 and icon-512 for the web manifest, apple-touch-icon, a site.webmanifest and the HTML link tags; the 1024 iOS App Store icon; the 512 Play Store icon and Android adaptive icon in layers, with plain launcher icons for each density; and macOS icons from 16 to 1024 on Apple\u2019s grid.' },
  { q: 'Why is the iOS icon square?', a: 'iOS and the Play Store cut the rounded shape themselves. A square, edge to edge icon is what they ask for; the preview shows the shape people will see.' },
  { q: 'Can I use the gradient I made?', a: `Yes. The gradient you last made in the gradient generator (${GRADIENT_TOOL}) is first in the list of backgrounds.` },
  { q: 'Is my logo uploaded?', a: 'No. Everything is drawn in your browser and your logo never leaves your device.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: favicon and app icon generator',
    url: `${siteUrl}/tools/app-icon`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/app-icon-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

// The tool renders in the browser only: the poster picture and its first backgrounds load with the page.
function preloadBackgrounds() {
  preload('/tools/app-icon.webp', { as: 'image', fetchPriority: 'high' });
  for (const b of BACKGROUNDS.slice(0, 2)) if (b.thumb) preload(b.thumb, { as: 'image' });
}

export default function AppIconPage() {
  preloadBackgrounds();
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <AppIconLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the favicon and app icon generator</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Turn a logo into every icon a website or app needs, on a gradient background from the gradient generator.
          One download gives you the favicon, the web manifest icons and the iOS, Android and macOS sizes.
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
        <h3 className="mt-10 text-lg font-semibold tracking-tight">By platform</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {ICON_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/app-icon/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ generator$/, '')}</Link></li>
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
