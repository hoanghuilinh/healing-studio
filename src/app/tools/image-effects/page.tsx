import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ImageEffectsLoader } from './loader';

const description = 'Free image effects: duotone, gradient map, halftone, grain and color split on your own pictures. Export PNG, JPG or WebP. Pictures never leave your device.';

export const metadata = pageMetadata({
  path: '/tools/image-effects',
  title: 'Image effects: duotone, halftone and grain',
  description,
  image: '/og/image-effects-tool.jpg',
  alt: 'A screenshot in a night and pink duotone',
  shared: {
    description: 'Duotone, gradient map, halftone, grain and color split on your own pictures. Free, in your browser.',
  },
});

const STEPS = [
  'Drop a picture on the page, paste it with Cmd/Ctrl+V, or press Choose picture. Until then, effects show on a sample.',
  'Pick a color effect: a duotone pair, or a gradient map from one of the palettes. Your own colors work in both.',
  'Add texture: blur, a color split like an old print, halftone dots and film grain.',
  'Download PNG, JPG or WebP at full size, 2048 or 1080 pixels, or Copy it straight into a post.',
];

const FAQ = [
  { q: 'What is a duotone?', a: 'A picture redrawn in two colors: the dark one for shadows, the light one for highlights. It gives photos and screenshots one look across a brand.' },
  { q: 'What does a gradient map do?', a: 'It maps the picture\u2019s light and dark to the colors of a palette, from its darkest to its lightest color.' },
  { q: 'Is my picture uploaded?', a: 'No. Every effect is drawn in your browser and your picture never leaves your device.' },
  { q: 'How large can the picture be?', a: 'Up to 40 MB. Exports keep the original size up to 6000 pixels on the longest side, or choose 2048 or 1080.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ImageEffectsPage() {
  return (
    <ToolPage
      slug="image-effects" name="image effects" description={description} steps={STEPS} faq={FAQ} examples="Single effects"
      about={{
        title: 'About image effects',
        text: <>
          Give photos and screenshots one look: two-color duotones, gradient maps from the Healing Studio palettes,
          halftone dots, a printed color split and film grain. Everything is drawn on your device.
        </>,
      }}
    >
      <ImageEffectsLoader />
    </ToolPage>
  );
}
