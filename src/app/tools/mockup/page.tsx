import type { Metadata } from 'next';
import { preload } from 'react-dom';
import Link from 'next/link';
import { MOCKUP_TEMPLATES } from '@/data/mockup-templates';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { MockupLoader } from './loader';

const description = 'Free mockup generator: put your screenshots and designs on a phone, laptop, tablet, poster or business card, tilted in 3D on a gradient. Export PNG up to 2000 px. In your browser.';

export const metadata: Metadata = {
  title: 'Mockup generator: phone, laptop and poster mockups · Healing Studio',
  description,
  alternates: { canonical: '/tools/mockup' },
  openGraph: {
    title: 'Mockup generator: phone, laptop and poster mockups · Healing Studio',
    description: 'Your designs on a phone, laptop, tablet, poster or business card, tilted in real 3D on a gradient. Free, in your browser.',
    url: '/tools/mockup',
    images: [{ url: '/og/mockup-tool.jpg', width: 1200, height: 630, alt: 'A laptop and a phone in 3D on a gradient' }],
  },
};

const STEPS = [
  'Pick a scene on the left: a phone, two phones, a laptop, a tablet, a poster, business cards or a browser window.',
  'Add your screenshots or designs: drop them on the page, paste them, or press Add picture. Each device shows the next one.',
  'Turn, tilt and spin the devices in 3D, set the depth and the shadow, and choose the device colour and the gradient behind.',
  'Download PNG, JPG or WebP, copy it, or send it to the showcase video maker.',
];

const FAQ = [
  { q: 'Can I use these mockups in my portfolio or for clients?', a: 'Yes. The devices are drawn by Healing Studio, not photographed, so there is no photo licence to check and no credit to give.' },
  { q: 'Which screenshots fit best?', a: 'Phone screenshots for the phone and tablet scenes, desktop screenshots for the laptop and browser. Pictures are cropped to fill the screen from the top.' },
  { q: 'Are my designs uploaded?', a: 'No. Everything is drawn in your browser and your pictures never leave your device.' },
  { q: 'How large is the export?', a: 'Up to 2000 by 1500 pixels for 4:3, with 16:9, square and 4:5 for posts.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: mockup generator',
    url: `${siteUrl}/tools/mockup`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/mockup-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function MockupPage() {
  preload('/tools/mockup.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <MockupLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the mockup studio</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Show your work the way people will see it: on a phone, a laptop, a tablet, a framed poster or business cards,
          turned and tilted in real 3D perspective with a soft shadow, on a gradient from the gradient generator.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <h3 className="mt-8 text-lg font-semibold tracking-tight">Scenes</h3>
            <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
              {MOCKUP_TEMPLATES.map((t) => (
                <li key={t.slug}><Link href={`/tools/mockup/${t.slug}`} className="underline underline-offset-4">{t.title}</Link></li>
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
