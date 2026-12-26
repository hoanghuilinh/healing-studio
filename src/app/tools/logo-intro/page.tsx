import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { LogoIntroLoader } from './loader';

const description = 'Free logo intro maker: your logo and its name in a short animated intro or outro, on a moving gradient. Export MP4, WebM or GIF, with no watermark.';

export const metadata = pageMetadata({
  path: '/tools/logo-intro',
  title: 'Logo intro maker: animate your logo',
  description,
  image: '/og/logo-intro-tool.jpg',
  alt: 'A logo and its name on a gradient',
  shared: {
    description: 'Your logo drawn, popped or spun into a short intro, with its name on a moving gradient. Free, in your browser.',
  },
});

const STEPS = [
  'Add your logo: drop it on the page, paste it, or press Add logo. SVG works best; until then a sample logo plays.',
  'Pick how it comes in: Draw, Pop, Wipe, Shine, Focus or Spin, and type your name and a line to rise in under it.',
  'Add an end card with your web address, choose the gradient behind it and the shape: 16:9, square or story.',
  'Press Export video for MP4, WebM or a looping GIF, ready for the start or end of your videos.',
];

const FAQ = [
  { q: 'What is a logo intro for?', a: 'The first or last seconds of a video: YouTube intros and outros, product demos, social clips and presentation openers.' },
  { q: 'Which file should my logo be?', a: 'SVG keeps it sharp at any size, as a file or pasted as code (Copy as SVG in Figma). PNG with a transparent background works too. Files are cleaned and never leave your device.' },
  { q: 'Can I use it as a video for the start of my YouTube videos?', a: 'Yes. Export MP4 at 1920×1080 and put it at the start of your edit in any video editor.' },
  { q: 'How long should it be?', a: 'Two to four seconds: long enough to read the name, short enough that nobody skips it.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function LogoIntroPage() {
  return (
    <ToolPage
      slug="logo-intro" name="logo intro maker" description={description} steps={STEPS} faq={FAQ} examples="Start from a template"
      about={{
        title: 'About the logo intro maker',
        text: <>
          Turn a logo into a few seconds of motion for the start or end of a video: it pops, wipes, shines, focuses or
          spins into place, its name rises in under it, and a gradient from the gradient generator moves behind it.
        </>,
      }}
    >
      <LogoIntroLoader />
    </ToolPage>
  );
}
