import type { Metadata } from 'next';
import { preload } from 'react-dom';
import Link from 'next/link';
import { STYLES } from '@/data/styles';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { StudioLoader } from './studio-loader';

const description = 'Free, open source gradient generator. Pick from 34 styles such as mesh, aurora, waves and grain, set your colours, then export PNG up to 5K (16-bit for Pro styles), SVG, CSS or video.';

export const metadata: Metadata = {
  title: 'Gradient generator · Healing Studio',
  description,
  alternates: { canonical: '/tools/gradient' },
  openGraph: {
    title: 'Gradient generator · Healing Studio',
    description: '34 styles, from mesh and aurora to waves and grain. Export PNG up to 5K, CSS or video. Free and open source.',
    url: '/tools/gradient',
    images: [{ url: '/og/gradient-tool.jpg', width: 1200, height: 630, alt: 'Gradient generator over a violet aurora gradient' }],
  },
};

const STEPS = [
  'Pick a style on the left: soft blends, lines, shapes or whole scenes.',
  'Choose a palette, or click a colour to edit it. Drag the rings on the canvas to move each colour.',
  'Shape the picture with the sliders on the right, then press Space to see it move.',
  'Press Export: PNG, JPG or WebP up to 5K, SVG, CSS, HTML, React, JSON or a looping video.',
];

const FAQ = [
  { q: 'Is the gradient generator free?', a: 'Yes. Every style and every export size is free, with no sign-up and no watermark. The code is open source under the MIT licence.' },
  { q: 'Do my colours or files leave my device?', a: 'No. Everything is drawn in your browser with WebGL. Your saved gradients stay in this browser only.' },
  { q: 'Can I use the gradients in commercial work?', a: 'Yes. What you export is yours to use in any project, paid or not.' },
  { q: 'What is a 16-bit PNG and when do I need one?', a: 'Rang, Melt and Kasane can export PNG with 16 bits per channel. Smooth ramps then stay free of banding when you edit the file in Photoshop or Figma.' },
  { q: 'Can I get the gradient as code?', a: 'Yes. The Code tab gives CSS to copy, plus a ready HTML page, a React component and JSON with every colour and dial.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: gradient generator',
    url: `${siteUrl}/tools/gradient`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/gradient-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function GradientTool() {
  preload('/gradients/flow-gradient.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      <StudioLoader />
      {/* Plain text for people who scroll and for search engines, which see only the poster. */}
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the gradient generator</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Healing Studio makes gradient backgrounds for websites, slides, wallpapers and social posts. Choose from {STYLES.length} styles,
          from mesh and aurora to waves, grain and the Pro styles Rang, Melt and Kasane. It is free, runs in your browser and needs no account.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to make a gradient</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <p className="mt-6 text-[0.9375rem]">
              <Link href="/gradients" className="font-semibold underline underline-offset-4">Browse all {STYLES.length} styles</Link>
              <span className="text-muted-foreground"> with examples and tips.</span>
            </p>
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
      {/* On phones the studio's Save, Share and Export bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
