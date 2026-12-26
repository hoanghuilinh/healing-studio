import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ContrastCheckerLoader } from './loader';

const description = 'Free color contrast checker for WCAG 2.2 and APCA. It finds the nearest color that passes, checks a whole palette at once, and text on a picture.';

export const metadata = pageMetadata({
  path: '/tools/contrast-checker',
  title: 'Color contrast checker: WCAG and APCA',
  description,
  image: '/og/contrast-checker-tool.jpg',
  alt: 'Text in one color on another, with its contrast ratio and what it passes for',
});

const STEPS = [
  'Paste the color of the text and the color behind it, in any notation. HEX, RGB, HSL and OKLCH all work, and so do names.',
  'Read the result: the ratio, what WCAG 2.2 allows with it, and what APCA makes of it.',
  'If it fails, press one of the offers under Make it pass. The first is the smallest change that is enough.',
  'Choose A palette to see every pair of your colors at once, and which ones may carry text.',
  'Choose On a picture to put words on a photo, see where they cannot be read, and get the layer that helps.',
];

const FAQ = [
  { q: 'What contrast do I need?', a: 'WCAG 2.2 asks for 4.5:1 for text, and 3:1 for large text (from 24px, or 19px in bold), icons and the borders of controls. That is level AA, which most laws mean. Level AAA asks for 7:1.' },
  { q: 'What is APCA?', a: 'A newer way to count, made for screens. It tells dark on light from light on dark and gives a number, Lc, from 0 to about 106. It is a candidate for WCAG 3, and no law asks for it yet: use it to choose well, and WCAG 2 to prove it.' },
  { q: 'Why does 4.49:1 fail?', a: 'The rule says at least 4.5, and rounding up is not allowed. The checker rounds down, so a ratio that looks like a pass always is one.' },
  { q: 'How does it find a color that passes?', a: 'It keeps the hue and moves only the lightness, as little as needed, in OKLCH. The color stays the one of your brand, a little lighter or darker.' },
  { q: 'Can I check text on a photo?', a: 'Yes. It counts every pixel behind the words, marks the ones where they cannot be read, and works out the weakest layer of black or white that is enough. The photo stays on your device.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function ContrastCheckerPage() {
  return (
    <ToolPage
      slug="contrast-checker" name="contrast checker" description={description} steps={STEPS} faq={FAQ} examples="Checks"
      about={{
        title: 'About the contrast checker',
        text: <>
          One person in twelve sees colors differently, and everyone reads a phone in the sun. Contrast is what is left then.
          This checks two colors, a palette or a photo, and does not stop at Fail: it offers the nearest color that passes.
        </>,
      }}
    >
      <ContrastCheckerLoader />
    </ToolPage>
  );
}
