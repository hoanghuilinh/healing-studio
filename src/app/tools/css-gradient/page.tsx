import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { CssGradientLoader } from './loader';

const description = 'Free CSS gradient generator for backgrounds, text, borders and photo overlays, with smooth OKLCH blends and a contrast check. Copy CSS, Tailwind or SVG.';

export const metadata = pageMetadata({
  path: '/tools/css-gradient',
  title: 'CSS Gradient Generator for Text and Borders',
  description,
  image: '/og/css-gradient-tool.jpg',
  alt: 'A gradient as a background, in words, around a card and over a photo',
});

const STEPS = [
  'Say what it is for: a background, text, a border, or a shade over a photo. Each has its own preview and its own code.',
  'Pick one of the ready gradients, press Shuffle, or paste CSS or Tailwind classes you already have.',
  'Press on the bar to add a color, pull it to move it, and press it to change it.',
  'Choose what happens between the colors: even steps, a trip round the color wheel, or the classic blend.',
  'See whether words can be read on it, let it be darkened or lightened just enough, and copy the code.',
];

const FAQ = [
  { q: 'Why do some gradients turn gray in the middle?', a: 'Browsers used to mix colors as three numbers for red, green and blue. Halfway between two opposite colors all three are alike, and that is gray. Blending in OKLab or OKLCH goes by what the eye sees, so the middle stays clean.' },
  { q: 'Do OKLCH gradients work in every browser?', a: 'In Chrome and Edge from version 111, Safari from 16.2 and Firefox from 127. The CSS here has a line for older ones too: the same gradient with a few more colors, within a few steps of the original.' },
  { q: 'How do I put a gradient on text in CSS?', a: 'With background-clip: text and color: transparent. The code here adds what most snippets forget: on paper and in high contrast mode there are no backgrounds, and the words would be gone.' },
  { q: 'Can a border have a gradient and rounded corners?', a: 'Not with border-image, which ignores border-radius. This uses two backgrounds, one for the inside and one under the border, or a mask when what is behind should show through.' },
  { q: 'Does it work with Tailwind?', a: 'Yes, with version 4. Up to three colors come as classes such as bg-linear-90/oklch from-[#7c3aed] to-[#f59e0b]. For more colors, soft ends and borders you get a utility class of your own.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function CssGradientPage() {
  return (
    <ToolPage
      slug="css-gradient" name="CSS gradient generator" description={description} steps={STEPS} faq={FAQ} examples="Gradients in CSS"
      about={{
        title: 'About the CSS gradient generator',
        text: <>
          Two colors and a direction are quickly written. The rest is where gradients go wrong: a gray patch in the middle, words nobody can read,
          headings that vanish in print, borders that lose their round corners. This writes the CSS with all of that seen to.
        </>,
      }}
    >
      <CssGradientLoader />
    </ToolPage>
  );
}
