import type { Metadata } from 'next';
import { preload } from 'react-dom';
import Link from 'next/link';
import { SHOWCASE_TEMPLATES } from '@/data/showcase-templates';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ShowcaseLoader } from './loader';

const description = 'Free showcase video maker: turn screenshots and designs into a short video with smooth motion, titles and a moving gradient. Export MP4, WebM or GIF in 16:9, square or story. In your browser.';

export const metadata: Metadata = {
  title: 'Showcase video maker: screenshots to video · Healing Studio',
  description,
  alternates: { canonical: '/tools/showcase-video' },
  openGraph: {
    title: 'Showcase video maker: screenshots to video · Healing Studio',
    description: 'Your screenshots and designs as a short video with titles and a moving gradient. MP4, WebM or GIF. Free, in your browser.',
    url: '/tools/showcase-video',
    images: [{ url: '/og/showcase-video-tool.jpg', width: 1200, height: 630, alt: 'A frame of a showcase video on a gradient' }],
  },
};

const STEPS = [
  'Add your screenshots or designs: drop them on the page, paste them, or press Add picture. Until then the video uses samples.',
  'Build the scenes on the left: each has a motion (rise, slow zoom, scroll, tilt or a title card), a picture, a title and a length.',
  'Pick how each scene comes in (fade, slide, zoom or cut), the shape of the video and the moving gradient behind it.',
  'Press Export video for MP4 or WebM at 1920×1080, 1080×1080 or 1080×1920, or a looping GIF for docs and email.',
];

const FAQ = [
  { q: 'What can I make with it?', a: 'Launch videos, product walkthroughs, portfolio reels and short clips of new features: anything that starts as screenshots or designs.' },
  { q: 'Which formats can I export?', a: 'MP4 (H.264 where your browser has it) and WebM at 30 fps, drawn frame by frame so no frame is ever dropped, or a looping GIF at 15 fps for README files, docs and email.' },
  { q: 'How long does exporting take?', a: 'Usually less than the length of the video. Browsers without WebCodecs record in real time instead, which takes as long as the video.' },
  { q: 'Are my pictures uploaded?', a: 'No. Everything is drawn in your browser and your pictures never leave your device. Only the scene settings are kept, on this device.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: showcase video maker',
    url: `${siteUrl}/tools/showcase-video`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/showcase-video-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ShowcaseVideoPage() {
  preload('/tools/showcase-video.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ShowcaseLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the showcase video maker</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Turn screenshots and designs into a short video: each scene moves its picture in its own way, titles
          rise in line by line, and a gradient from the gradient generator moves behind it all.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <h3 className="mt-8 text-lg font-semibold tracking-tight">Templates</h3>
            <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
              {SHOWCASE_TEMPLATES.map((t) => (
                <li key={t.slug}><Link href={`/tools/showcase-video/${t.slug}`} className="underline underline-offset-4">{t.title}</Link></li>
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
