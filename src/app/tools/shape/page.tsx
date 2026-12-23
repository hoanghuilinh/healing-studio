import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ShapeLoader } from './loader';

const description = 'Free generator for wave dividers, layered backgrounds and blobs in your colors, still or moving. Copy HTML, CSS, Tailwind, React, SVG or PNG.';

export const metadata = pageMetadata({
  path: '/tools/shape',
  title: 'SVG Wave, Blob and Divider Generator',
  description,
  image: '/og/shape-tool.jpg',
  alt: 'A wave between two sections, layered hills and a blob',
});

const STEPS = [
  'Choose what to make: an edge between two sections of a page, a background of many layers, or a blob.',
  'Pick one of the ready shapes, or press Shuffle until one fits.',
  'Set how many parts it has, how uneven it is and how many layers lie behind it. New arrangement keeps all of that and draws it anew.',
  'Give it your colors. A divider takes those of the two sections; a photo can lie behind it, or inside a blob.',
  'Let it move if you like, and copy the code or download the file.',
];

const FAQ = [
  { q: 'How do I put a wave between two sections?', a: 'Copy the HTML, put the element between the two sections, and set its two colors to their backgrounds. Or copy the CSS class and give it to the section itself: then its own background takes the shape, also a gradient or a photo.' },
  { q: 'Why does a wave look squashed on phones?', a: 'Because its height stays the same while its width shrinks to a quarter, so every bend gets four times as steep. The code here makes it lower on small screens, down to 40% of its height.' },
  { q: 'Where does the thin line under my divider come from?', a: 'From rounding: a height of 71.6px ends between two pixels, and what is behind shows through. The code lets the shape reach one pixel over both sections, so there is nothing to see.' },
  { q: 'Can the waves and blobs move?', a: 'Yes. Waves drift sideways with a few lines of CSS, and a blob flows from one shape into the next, as one SVG file or as CSS. No JavaScript, and they stand still for people who ask for less motion.' },
  { q: 'Can I put a photo in a blob?', a: 'Yes. The CSS is a class for the img tag, so you can change the photo whenever you like, and the PNG has your photo cut out with nothing around it. It is read in your browser and never sent anywhere.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function ShapePage() {
  return (
    <ToolPage
      slug="shape" name="waves and blobs" description={description} steps={STEPS} faq={FAQ} examples="One shape at a time"
      about={{
        title: 'About the waves and blobs',
        text: <>
          A straight line is the easiest way to end a section, and the most common one. Here you get waves, arcs, peaks, a slant, steps, drips and torn paper
          that fit your colors, layers for a whole background, and soft round shapes to hold a photo or sit behind something.
        </>,
      }}
    >
      <ShapeLoader />
    </ToolPage>
  );
}
