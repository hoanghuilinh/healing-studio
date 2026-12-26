import { ToolPage } from '@/components/tool-page';
import { GUIDES } from '@/tools/logo-grid/grid';
import { pageMetadata } from '@/lib/seo';
import { LogoGridLoader } from './loader';

const description = 'Free logo grid generator: golden ratio circles, a golden spiral, square grids, diagonals and icon keylines over your logo. Export a vector SVG or a PNG.';

export const metadata = pageMetadata({
  path: '/tools/logo-grid',
  title: 'Logo grid generator: golden ratio circles',
  description,
  image: '/og/logo-grid-tool.jpg',
  alt: 'A logo on golden ratio construction circles',
  shared: {
    title: 'Logo grid generator',
    description: 'Golden circles, a golden spiral, grids and keylines over your logo. Export SVG or PNG. Free, in your browser.',
  },
});

const STEPS = [
  'Drop your logo on the page, paste it with Cmd/Ctrl+V, or press Choose logo. SVG works best.',
  'Tick the guides you want: golden circles, the golden spiral, a square grid, diagonals, icon keylines or thirds.',
  'Set the line color, weight and opacity, and the size of your logo on the grid.',
  'Download an SVG with every guide as a vector, or a PNG up to 4096 pixels.',
];

const FAQ = [
  { q: 'What is a logo grid?', a: 'A set of construction lines, often circles sized by the golden ratio, that shows how a logo is built. Designers use it to refine a mark and to present it in a case study.' },
  { q: 'Can I paste my logo from Figma?', a: 'Yes. Right-click it in Figma, choose Copy/Paste as, then Copy as SVG, and press Cmd/Ctrl+V here. The code that an icon site copies for you works the same way.' },
  { q: 'Can I edit the grid in Figma or Illustrator?', a: 'Yes. The SVG keeps every circle and line as a vector, and an SVG logo as the shapes it is made of, so you can move, recolor or delete parts.' },
  { q: 'Is my logo uploaded?', a: 'No. It is read and drawn in your browser and never leaves your device. SVG files are cleaned of scripts and outside links first.' },
  { q: 'What are icon keylines?', a: 'Shapes that keep app icons balanced: a circle, a square and portrait and landscape rectangles inside a padded square. Fit your icon\u2019s main form to one of them.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function LogoGridPage() {
  return (
    <ToolPage
      slug="logo-grid" name="logo grid generator" description={description} steps={STEPS} faq={FAQ} examples="Single guides"
      about={{
        title: 'About the logo grid generator', how: 'How to make one',
        text: <>
          Put your logo on a construction grid to check its proportions or to show how it was built.
          The guides: {GUIDES.map((g) => g.label.toLowerCase()).join(', ')}.
        </>,
      }}
    >
      <LogoGridLoader />
    </ToolPage>
  );
}
