import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { BACKGROUNDS } from '@/lib/backgrounds';
import Link from 'next/link';
import { SCREENSHOT_TEMPLATES } from '@/data/screenshot-templates';
import { siteUrl } from '@/lib/site';
import { GRADIENT_TOOL, SiteFooter } from '../../gradients/site-header';
import { ScreenshotLoader } from './loader';

const description = 'Free screenshot beautifier and social image maker. Put your screenshot on a gradient with a browser or phone frame, or make a share card or banner from your logo and a title. Runs in your browser; your files never leave your device.';

export const metadata: Metadata = {
  title: 'Screenshot studio: screenshots and social images on gradients · Healing Studio',
  description,
  alternates: { canonical: '/tools/screenshot' },
  openGraph: {
    title: 'Screenshot studio · Healing Studio',
    description: 'Your screenshot on a gradient, with a browser or phone frame. Or a share card from your logo and a title. Free, in your browser.',
    url: '/tools/screenshot',
    images: [{ url: '/og/screenshot-tool.jpg', width: 1200, height: 630, alt: 'A screenshot in a browser frame on a gradient' }],
  },
};

const STEPS = [
  'Drop a screenshot on the page, paste it with Cmd/Ctrl+V, or press Choose screenshot.',
  'Pick a gradient background on the left. The gradient you last made in the gradient tool is there too.',
  'Choose a size for Dribbble, X, LinkedIn or a story, then a browser or phone frame, corners and shadow.',
  'Press Download for PNG, JPG or WebP at full size, or Copy to paste it straight into a post.',
];

const FAQ = [
  { q: 'Is my screenshot uploaded anywhere?', a: 'No. The picture is read and drawn in your browser and never leaves your device. Nothing is stored after you close the page, apart from your settings.' },
  { q: 'Can I make a share card or banner?', a: 'Yes. Switch to Social image, add your logo (SVG, PNG or JPG), a title and a line under it. Sizes include the 1200×630 share card, the X header, the LinkedIn cover and the YouTube banner.' },
  { q: 'Which sizes can I export?', a: 'Dribbble 1600×1200, X post 1600×900, LinkedIn post 1200×627, square 1080×1080 and story 1080×1920 for screenshots; share card, X header, LinkedIn cover, YouTube banner and square for social images.' },
  { q: 'Is there a watermark?', a: 'No. You can add a small "Made with Healing Studio" label if you like, but it is off unless you choose it.' },
  { q: 'Is it free?', a: 'Yes, free with no sign-up, and open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: screenshot studio',
    url: `${siteUrl}/tools/screenshot`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/screenshot-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

// The tool renders in the browser only: the poster picture and its first backgrounds load with the page.
function preloadBackgrounds() {
  preload('/tools/screenshot.webp', { as: 'image', fetchPriority: 'high' });
  for (const b of BACKGROUNDS.slice(0, 2)) if (b.thumb) preload(b.thumb, { as: 'image' });
}

export default function ScreenshotPage() {
  preloadBackgrounds();
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ScreenshotLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the screenshot studio</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Make your screenshots ready to post: on a gradient, with rounded corners, a soft shadow and a browser or phone frame.
          Or turn your logo and a title into a share card or a banner. The backgrounds come from the{' '}
          <a className="font-medium text-foreground underline underline-offset-4" href={GRADIENT_TOOL}>gradient generator</a>.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to make one</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <h3 className="mt-8 text-lg font-semibold tracking-tight">Templates</h3>
            <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
              {SCREENSHOT_TEMPLATES.map((t) => (
                <li key={t.slug}><Link href={`/tools/screenshot/${t.slug}`} className="underline underline-offset-4">{t.title}</Link></li>
              ))}
            </ul>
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
      </section>
      <SiteFooter />
      {/* On phones the tool's action bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
