import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ColorScaleLoader } from './loader';

const description = 'Free color scale generator: a brand color in eleven steps, 50 to 950, each made to meet a WCAG contrast ratio. CSS variables, Tailwind or design tokens.';

export const metadata = pageMetadata({
  path: '/tools/color-scale',
  title: 'Color scale generator with WCAG contrast',
  description,
  image: '/og/color-scale-tool.jpg',
  alt: 'Three color scales from 50 to 950',
  shared: {
    description: 'A brand color in eleven steps, 50 to 950, each made to meet a contrast ratio. CSS, Tailwind and design tokens. Free, in your browser.',
  },
});

const STEPS = [
  'Pick your brand color, or paste its hex code. Add up to six colors, and a gray tinted to match the first.',
  'Keep my color puts your exact color at the step nearest to it. Turn it off to have every step meet its ratio.',
  'Choose a scale and check each step as text on white, on black, or on the lightest and darkest step.',
  'Open Roles to see which step does which job, such as page, ink, line or primary, in light and in dark. Turn on Export roles to have them in your file.',
  'Download CSS, a Tailwind theme, design tokens or SVG. Press any step to copy it.',
];

const FAQ = [
  { q: 'What do the steps promise?', a: 'On white, 500 and darker reach 3:1 (large text and icons), 600 and darker 4.5:1 (WCAG AA text), and 700 and darker 7:1 (AAA), whatever the hue. Your own color, if you keep it exact, may differ: its real ratio is shown.' },
  { q: 'Why does the same step look equally dark in every color?', a: 'Each step is solved for its contrast ratio, not for a fixed lightness, so blue 600 and yellow 600 can swap places without breaking legibility.' },
  { q: 'Does it work with Tailwind?', a: 'Yes. The Tailwind export is a version 4 theme, so classes such as bg-blue-600 and text-blue-700 use your colors.' },
  { q: 'What are roles?', a: 'Names for the job a color does: page, surface, ink, line, primary, danger and so on. Each one points to a step in light and another in dark, and is checked against what it sits on, so your code never picks a step by hand.' },
  { q: 'What is OKLCH?', a: 'A way to write colors by lightness, chroma and hue as people see them. Steps keep one hue in OKLCH, so a blue does not turn purple as it gets lighter.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ColorScalePage() {
  return (
    <ToolPage
      slug="color-scale" name="color scales" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About color scales',
        text: <>
          A design system needs more than one brand color: it needs light tints for backgrounds, strong steps for buttons
          and dark ones for text. This tool makes all eleven from one color, and makes sure people can read them.
        </>,
      }}
    >
      <ColorScaleLoader />
    </ToolPage>
  );
}
