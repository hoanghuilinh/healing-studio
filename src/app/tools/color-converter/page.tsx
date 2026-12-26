import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ColorConverterLoader } from './loader';

const description = 'Free color converter: paste HEX, RGB, HSL, OKLCH, Display P3 or a name and copy the rest, or turn every color of a CSS file into OKLCH or HEX at once.';

export const metadata = pageMetadata({
  path: '/tools/color-converter',
  title: 'Color converter: HEX, RGB, HSL, OKLCH, P3',
  description,
  image: '/og/color-converter-tool.jpg',
  alt: 'One blue written as HEX, RGB, HSL and OKLCH',
});

const STEPS = [
  'Paste a color in any notation, or type a name such as royalblue or blue-600. You can paste anywhere on the page.',
  'Press a format to copy it. The Copy button then keeps that format, so the next color takes one paste and one press.',
  'Drag in the chart or move the sliders to make the color lighter, stronger or another hue.',
  'Choose Wide color screens for colors beyond HEX, or Every screen to stay within it.',
  'For a stylesheet or a theme, choose A whole file: paste it, pick a format, look through the changes and download it.',
];

const FAQ = [
  { q: 'What can I paste?', a: 'Hex codes of 3, 4, 6 and 8 digits, rgb(), hsl(), hwb(), oklch(), oklab(), lch(), lab() and color(), names of CSS, colors of Tailwind such as blue-600, SwiftUI and Flutter colors, a whole line such as --brand: #3B5BFF; or bare numbers.' },
  { q: 'Why is my color different as HEX?', a: 'It is stronger than HEX can say. Phones and newer laptops show colors (Display P3) that HEX, RGB and HSL have no numbers for, so those hold what an ordinary screen makes of it.' },
  { q: 'What does it do to a whole file?', a: 'It rewrites every color in the format you choose, also the bare HSL values of older shadcn/ui themes together with the hsl() around them. Comments, links, selectors and everything else stay letter for letter.' },
  { q: 'Is my file sent anywhere?', a: 'No. Your browser does the work on your device, and the file is not kept. Only the last color and your choices are remembered, on this device.' },
  { q: 'Does it do CMYK?', a: 'No. What ink does depends on the paper and the press, so a formula alone would mislead you. Ask your printer for a color profile and convert with that.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function ColorConverterPage() {
  return (
    <ToolPage
      slug="color-converter" name="color converter" description={description} steps={STEPS} faq={FAQ} examples="Conversions"
      about={{
        title: 'About the color converter',
        text: <>
          The same color has many names: a hex code in the design, rgb() in a chart, oklch() in a Tailwind theme, a line of
          Swift in the app. Paste one and have them all, exact to the last digit that a screen can show.
        </>,
      }}
    >
      <ColorConverterLoader />
    </ToolPage>
  );
}
