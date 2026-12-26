import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ShimmerLoader } from './loader';

const description = 'Free CSS shimmer generator for skeleton screens, text such as Thinking, and buttons, for light and dark mode. Export CSS, Tailwind or an AI guide.';

export const metadata = pageMetadata({
  path: '/tools/shimmer',
  title: 'CSS shimmer and skeleton loading generator',
  description,
  image: '/og/shimmer-tool.jpg',
  alt: 'A skeleton card, the word Thinking and a button, each with a light passing over it',
  shared: {
    title: 'Shimmer for skeletons, text and buttons',
    description: 'A light that passes over skeletons, text or a button, for light and dark mode. CSS or Tailwind. Free, in your browser.',
  },
});

const STEPS = [
  'Choose what shimmers: a skeleton, a line of text or a button.',
  'Pick its color in light and in dark mode, then how bright, how wide and how slanted the light is.',
  'Set how long one pass takes and how long it waits. Pause it at any time to look closely.',
  'Copy the CSS, a Tailwind 4 utility, or a guide for your coding assistant.',
];

const FAQ = [
  { q: 'When should I use a skeleton and not a spinner?', a: 'Use a skeleton when you know the shape of what is coming, such as a list or a card. Use a spinner for short work with no shape, such as saving.' },
  { q: 'Does it respect reduced motion?', a: 'Yes. For people who asked their device for less motion the light does not move, and the shapes, text and button stay visible.' },
  { q: 'Does it need JavaScript?', a: 'No. It is one background and one animation in CSS, with no extra elements in your page.' },
  { q: 'Is it heavy?', a: 'The browser repaints the element while the light moves. That is fine for a screen of skeletons that is soon gone. Take the class off when loading is done.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ShimmerPage() {
  return (
    <ToolPage
      slug="shimmer" name="shimmer" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About shimmer',
        text: <>
          A light that passes over something says: wait, this is alive. On a skeleton it should be faint, on a line of text
          clear, and on a button rare. Each starts from colors and a pace that fit it.
        </>,
      }}
    >
      <ShimmerLoader />
    </ToolPage>
  );
}
