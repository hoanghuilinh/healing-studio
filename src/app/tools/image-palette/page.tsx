import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ImagePaletteLoader } from './loader';

const description = 'Free color palette generator: the colors of any picture as CSS variables, a Tailwind theme, design tokens, SVG or PNG. In your browser, nothing is uploaded.';

export const metadata = pageMetadata({
  path: '/tools/image-palette',
  title: 'Color palette generator from any image',
  description,
  image: '/og/image-palette-tool.jpg',
  alt: 'A lake at sunset above a palette of its colors',
  shared: {
    title: 'Color palette from an image',
    description: 'The colors of any picture as CSS, a Tailwind theme, design tokens or a gradient. Free, in your browser.',
  },
});

const STEPS = [
  'Drop a picture on the page, paste it with Cmd/Ctrl+V, or press Choose picture. A logo or a screenshot works too.',
  'Choose 3 to 8 colors and a look: Main for what covers the picture, Vivid for its brightest details, Muted for its quiet tones.',
  'Drag a ring on the picture to take a color from another spot. Press a color in the list to copy it.',
  'Download CSS, a Tailwind theme, design tokens, SVG or a PNG card, or open the colors as a gradient.',
];

const FAQ = [
  { q: 'How are the colors chosen?', a: 'Pixels that look alike are grouped in OKLab, a color space built around how people see, and each group is shown by a real pixel of your picture. The same picture always gives the same palette.' },
  { q: 'Is my picture uploaded?', a: 'No. The colors are read in your browser and your picture never leaves your device.' },
  { q: 'Which token format is it?', a: 'JSON in the Design Tokens Community Group format, with every color as sRGB components and a hex value. There are also CSS variables and a Tailwind 4 theme, in hex or OKLCH.' },
  { q: 'Why did I get fewer colors than I asked for?', a: 'The picture does not have that many clearly different colors. A two-color logo gives two, not two and four near copies.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ImagePalettePage() {
  return (
    <ToolPage
      slug="image-palette" name="image palette" description={description} steps={STEPS} faq={FAQ} examples="What people use it for"
      about={{
        title: 'About the image palette',
        text: <>
          Find the colors of a photo, a logo or a screenshot, and put them to work: in code, in a design tool or as a
          gradient. Each color is a real pixel you can see and move. Everything happens on your device.
        </>,
      }}
    >
      <ImagePaletteLoader />
    </ToolPage>
  );
}
