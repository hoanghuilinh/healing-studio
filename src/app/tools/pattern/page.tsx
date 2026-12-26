import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { PatternLoader } from './loader';

const description = 'Free seamless pattern generator: dots, grids, waves, honeycomb, cubes, confetti, grain and paper in your colors. SVG and PNG tiles, CSS or a 4K picture.';

export const metadata = pageMetadata({
  path: '/tools/pattern',
  title: 'Seamless pattern generator: SVG, PNG, CSS',
  description,
  image: '/og/pattern-tool.jpg',
  alt: 'Six seamless patterns in different colors',
  shared: {
    title: 'Seamless pattern generator',
    description: 'Dots, waves, honeycomb, cubes, grain and more in your colors, as an SVG or PNG tile, CSS or a 4K picture. Free, in your browser.',
  },
});

const STEPS = [
  'Pick a pattern or a texture, or press Shuffle.',
  'Choose its color and the background, or leave the background out to lay it over something else.',
  'Set the size of the repeat and how heavy it is. Confetti and textures have a New arrangement button.',
  'Download one tile as SVG or PNG, a whole picture, or copy the CSS.',
];

const FAQ = [
  { q: 'Do the tiles repeat without a seam?', a: 'Yes. Shapes that cross an edge continue on the opposite one, textures use noise that wraps around, and every tile is a whole number of pixels, so no hairlines show.' },
  { q: 'How do I use a pattern in CSS?', a: 'Copy CSS. For patterns the SVG is inside the code, so there is no file to host. For textures, put the PNG tile beside your CSS file.' },
  { q: 'Can I open the patterns in Figma?', a: 'Yes. Import the SVG tile, or use the PNG tile as an image fill set to Tile.' },
  { q: 'Why is there no SVG for grain and paper?', a: 'They are made of thousands of single dots. A PNG tile is far smaller and looks the same in every browser.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function PatternPage() {
  return (
    <ToolPage
      slug="pattern" name="patterns" description={description} steps={STEPS} faq={FAQ} examples="All patterns and textures"
      about={{
        title: 'About the patterns',
        text: <>
          Quiet backgrounds for websites, slides, packaging and social posts. Choose a pattern or a texture, give it your
          colors, and take one tile that repeats for ever.
        </>,
      }}
    >
      <PatternLoader />
    </ToolPage>
  );
}
