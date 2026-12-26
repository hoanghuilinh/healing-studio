import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { TypeScaleLoader } from './loader';

const description = 'Free type scale generator for fluid typography. Pick a size and a ratio, see it on real pages in your own font, and copy clamp() CSS or a Tailwind theme.';

export const metadata = pageMetadata({
  path: '/tools/type-scale',
  title: 'Type scale generator for fluid typography',
  description,
  image: '/og/type-scale-tool.jpg',
  alt: 'The sizes of a type scale, from small print to a large title',
});

const STEPS = [
  'Choose where to start: a website, an app, an article or a landing page.',
  'Set the size of running text and the ratio, once for a phone and once for a large screen.',
  'Look at the sizes in an article, a landing page and an app, and drag the slider to see them on any screen between.',
  'Put in your own font, by its name or from its file, and set line heights and letter spacing.',
  'Read what the check says about zooming, small text and long words, then copy the CSS, the Tailwind theme, the tokens or the guide, or save the scale as a picture.',
];

const FAQ = [
  { q: 'What is a type scale?', a: 'A short list of text sizes that belong together. Each is the one before times the same number, the ratio, so every step looks like a step. Pages with six or eight sizes from one scale look calmer than pages with twenty.' },
  { q: 'Which ratio should I take?', a: 'Between 1.125 and 1.2 for apps and dense pages, where titles sit close to their text. Between 1.2 and 1.333 for websites and articles. Larger ones, such as the golden ratio, only suit pages with few words and big titles.' },
  { q: 'What does fluid mean?', a: 'The sizes grow evenly with the width of the screen, between a smallest and a largest value. CSS does it with clamp(), so there are no media queries for text and no jumps.' },
  { q: 'Can people still zoom in?', a: 'Not always, and that is the trap of fluid text. If a size grows to more than two and a half times its smallest value, zooming in no longer makes it twice as large, which WCAG 1.4.4 asks for. The check here tells you.' },
  { q: 'Can I use my own font?', a: 'Yes. Type the name of a font that is on your device, or open a TTF, OTF, WOFF or WOFF2 file. The file is read in your browser and never sent anywhere.' },
  { q: 'Can it start from the sizes my site has?', a: 'Yes. Open Your CSS and paste a stylesheet, a component with Tailwind classes or design tokens. You see every size in it, the scale that comes nearest, and your own file with the sizes of that scale.' },
  { q: 'Can I show the scale to others?', a: 'Yes. Under Export, choose Picture: every size with its name and your words in your font, light or dark. Copy it straight into a document or a chat, or save it as a PNG, or as an SVG whose text can still be changed.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function TypeScalePage() {
  return (
    <ToolPage
      slug="type-scale" name="type scale generator" description={description} steps={STEPS} faq={FAQ} examples="Type scales and calculators"
      about={{
        title: 'About the type scale',
        text: <>
          Most of a page is text, and most of how a page feels is its sizes. This makes one set of them from two numbers for a phone and two for a large screen,
          shows it on real pages in your own font, and writes the CSS that moves between the two by itself. The design kit takes it from here, next to your colors and shadows.
        </>,
      }}
    >
      <TypeScaleLoader />
    </ToolPage>
  );
}
