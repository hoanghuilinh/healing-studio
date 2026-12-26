import { preload } from 'react-dom';
import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { GlassLoader } from './loader';

const description = 'Free glassmorphism generator: frosted glass in CSS for light and dark mode, with a check that text reads on any picture. CSS, Tailwind or an AI guide.';

export const metadata = pageMetadata({
  path: '/tools/glass',
  title: 'Glassmorphism CSS generator: frosted glass',
  description,
  image: '/og/glass-tool.jpg',
  alt: 'A bar and a player made of frosted glass over a gradient',
  shared: {
    title: 'Frosted glass for CSS and Tailwind',
    description: 'Frosted glass for light and dark mode, with a check that text reads on any picture behind it. Free, in your browser.',
  },
});

const STEPS = [
  'Start from a preset, then set fill, blur and edge. Light and dark mode stand one above the other.',
  'Put it over a gradient, over hard black and white stripes, or over a picture of your own.',
  'Look at Text on it: it says whether text reads on anything, and one press sets the fill it needs.',
  'Copy the CSS, a Tailwind 4 utility, or a guide for your coding assistant.',
];

const FAQ = [
  { q: 'Why is my text hard to read on glass?', a: 'The picture behind shows through and changes with every scroll. Blur softens the detail but not the brightness, so only more fill helps. White glass needs a little over half.' },
  { q: 'Which browsers support it?', a: 'All current ones. The export also has a solid surface for browsers without the filter, and for people who asked their device for less transparency.' },
  { q: 'Is frosted glass slow?', a: 'A few surfaces are fine. Many at once, very large blurs, or an animated blur can make phones stutter.' },
  { q: 'Is my picture uploaded?', a: 'No. It is only shown in your browser and is gone when you close the page.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function GlassPage() {
  preload('/gradients/mesh-gradient-sunset.webp', { as: 'image' }); // behind the glass as the tool opens
  return (
    <ToolPage
      slug="glass" name="frosted glass" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About frosted glass',
        text: <>
          Glass looks good over the picture you design with and fails over the one your user uploads. This tool works out the
          worst case, from black to white, and tells you how much fill your text needs.
        </>,
      }}
    >
      <GlassLoader />
    </ToolPage>
  );
}
