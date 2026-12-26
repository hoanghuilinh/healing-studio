import { preload } from 'react-dom';
import { ToolPage } from '@/components/tool-page';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { pageMetadata } from '@/lib/seo';
import { GRADIENT_TOOL } from '@/components/site-header';
import { ScreenshotLoader } from './loader';

const description = 'Free screenshot beautifier: your screenshot on a gradient in a browser or phone frame, or a share card from your logo and a title. Nothing is uploaded.';

export const metadata = pageMetadata({
  path: '/tools/screenshot',
  title: 'Screenshot beautifier, social image maker',
  description,
  image: '/og/screenshot-tool.jpg',
  alt: 'A screenshot in a browser frame on a gradient',
  shared: {
    title: 'Screenshot studio',
    description: 'Your screenshot on a gradient, with a browser or phone frame. Or a share card from your logo and a title. Free, in your browser.',
  },
});

const STEPS = [
  'Drop a screenshot on the page, paste it with Cmd/Ctrl+V, or press Choose screenshot.',
  'Pick a gradient background. The gradient you last made in the gradient tool is there too.',
  'Choose a size for Dribbble, X, LinkedIn, Product Hunt or a story, then a browser or phone frame, corners and shadow.',
  'Press Download for PNG, JPG or WebP at full size, or Copy to paste it straight into a post.',
];

const FAQ = [
  { q: 'Is my screenshot uploaded anywhere?', a: 'No. The picture is read and drawn in your browser and never leaves your device. Nothing is stored after you close the page, apart from your settings.' },
  { q: 'Does it work with a screenshot of a whole page?', a: 'Yes. The frame shows one screen of it, like a browser or a phone would: scroll down to the part you want, or switch to the whole page.' },
  { q: 'Can I make a share card or banner?', a: 'Yes. Switch to Social image, add your logo (SVG, PNG or JPG), a title and a line under it. Sizes include the 1200×630 share card, the X header, the LinkedIn cover and the YouTube banner.' },
  { q: 'Which sizes can I export?', a: 'Dribbble 1600×1200, X post 1600×900, LinkedIn post 1200×627, Product Hunt 1270×760, square 1080×1080 and story 1080×1920 for screenshots; share card, X header, LinkedIn cover, YouTube banner and square for social images.' },
  { q: 'Is there a watermark?', a: 'No. You can add a small "Made with Healing Studio" label if you like, but it is off unless you choose it.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ScreenshotPage() {
  // Its first backgrounds load with the page.
  for (const b of BACKGROUNDS.slice(0, 2)) if (b.thumb) preload(b.thumb, { as: 'image' });
  return (
    <ToolPage
      slug="screenshot" name="screenshot studio" description={description} steps={STEPS} faq={FAQ} examples="Templates"
      about={{
        title: 'About the screenshot studio', how: 'How to make one',
        text: <>
          Make your screenshots ready to post: on a gradient, with rounded corners, a soft shadow and a browser or phone frame.
          Or turn your logo and a title into a share card or a banner. The backgrounds come from the{' '}
          <a className="font-medium text-foreground underline underline-offset-4" href={GRADIENT_TOOL}>gradient generator</a>.
        </>,
      }}
    >
      <ScreenshotLoader />
    </ToolPage>
  );
}
