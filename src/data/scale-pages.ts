// Pages for one use of Colour scales, at /tools/color-scale/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { DEFAULTS, type Settings } from '@/tools/color-scale/settings';
import type { PageCopy } from './page-copy';

export interface ScalePage extends PageCopy { hue: string; looks: { set: Settings }[] }

const scale = (name: string, ...hexes: string[]) => hexes.map((hex) => ({ set: { ...DEFAULTS, colours: [{ hex, name }], grey: false } }));
const scaleSteps = (hue: string) => [
  `Open the ${hue} in the tool and type your own hex code in place of it.`,
  'Leave Keep my colour on to have your exact colour in the scale, at the step nearest to it.',
  'Check each step as text on white and on black.',
  'Download CSS, a Tailwind 4 theme or design tokens. Turn on Export roles for names such as page, ink and primary.',
];

export const SCALE_PAGES: ScalePage[] = [
  {
    slug: 'blue-color-palette', name: 'blue palette', hue: 'blue', title: 'Blue color palette, 50 to 950', looks: scale('blue', '#2563EB', '#0EA5E9', '#1E3A8A', '#3B5BDB'),
    description: 'A blue color palette in eleven steps, 50 to 950, each with its contrast on white. Start from your own blue and copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven blues from almost white to almost black, all of one hue. Blue is the safe choice for links and main buttons, because people already read it as something to press.',
    uses: 'Links, main buttons, focus rings, information messages.', steps: scaleSteps('blue'),
    faq: [
      { q: 'Which blue is right for links?', a: 'Step 600, which is made for 4.5:1 on white, the ratio WCAG AA asks for in normal text. If your own colour took that step and is a little lighter, the tool shows its ratio: use 700 then.' },
      { q: 'Why do my light blues turn purple?', a: 'Mixing blue with white in RGB shifts the hue. These steps keep one hue in OKLCH, so the light ones stay blue.' },
    ],
  },
  {
    slug: 'green-color-palette', name: 'green palette', hue: 'green', title: 'Green color palette, 50 to 950', looks: scale('green', '#16A34A', '#0F766E', '#65A30D', '#34D399'),
    description: 'A green color palette in eleven steps, 50 to 950, with the contrast of each on white. Use your own green, then copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven greens of one hue. Bright greens look strong but are light, so white text on them is often too faint. The scale shows where it starts to read.',
    uses: 'Success messages, money, health and nature brands.', steps: scaleSteps('green'),
    faq: [
      { q: 'Can I put white text on a green button?', a: 'On step 700 or darker, always. On step 600 nearly always: check that the tool shows at least 4.5:1 there. On a brighter green use a very dark green for the text instead.' },
      { q: 'Is green enough to say that something worked?', a: 'No. Many people cannot tell it from red. Add a word or an icon to the colour.' },
    ],
  },
  {
    slug: 'purple-color-palette', name: 'purple palette', hue: 'purple', title: 'Purple color palette, 50 to 950', looks: scale('purple', '#7C3AED', '#A855F7', '#581C87', '#8B7CF6'),
    description: 'A purple color palette in eleven steps, 50 to 950, each made to meet a contrast ratio. Try your own purple and copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven purples of one hue, from a pale lilac to a deep night violet. Purple is dark by nature, so it carries white text well before green or orange do.',
    uses: 'Creative and AI products, music, anything that should not look like a bank.', steps: scaleSteps('purple'),
    faq: [
      { q: 'What goes well with purple?', a: 'A grey with a hint of the same purple, and one warm colour used sparingly. The tool makes the grey for you.' },
      { q: 'Does purple work in dark mode?', a: 'Take the lighter steps for text and links there, 300 or 400, and keep 600 for buttons with white text.' },
    ],
  },
  {
    slug: 'orange-color-palette', name: 'orange palette', hue: 'orange', title: 'Orange color palette, 50 to 950', looks: scale('orange', '#EA580C', '#F59E0B', '#9A3412', '#FB923C'),
    description: 'An orange color palette in eleven steps, 50 to 950, with the contrast of each on white, so text stays readable. Copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven oranges of one hue. The orange people think of is light, and it turns brown as it darkens, so it needs more care with text than any cool colour.',
    uses: 'Food, sport, sales, warnings and small accents.', steps: scaleSteps('orange'),
    faq: [
      { q: 'Why does my dark orange look brown?', a: 'Because brown is dark orange. For text that is fine. To keep the feeling of orange, use a bright step as a surface with dark text on it.' },
      { q: 'White or black text on orange?', a: 'On the bright middle steps, black reads far better. White needs step 600 or darker, at 4.5:1 or more.' },
    ],
  },
  {
    slug: 'gray-color-palette', name: 'gray palette', hue: 'gray', title: 'Gray color palette, 50 to 950', looks: scale('gray', '#6B7280', '#78716C', '#64748B', '#737373'),
    description: 'A gray color palette in eleven steps, 50 to 950: cool, warm or neutral, each with its contrast on white. Copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven greys, cool, warm or without any tint. They make up most of an interface: pages, cards, lines and nearly all of the text.',
    uses: 'Backgrounds, borders, body text, disabled controls.', steps: scaleSteps('gray'),
    faq: [
      { q: 'Cool or warm gray?', a: 'Lean the way your main colour leans: cool with blue and purple, warm with orange and red. A hint is enough.' },
      { q: 'What is the lightest gray for text?', a: 'Step 600 on white, as long as it shows 4.5:1 or more. Placeholders need that too, which is where many forms go wrong.' },
    ],
  },
];

export const scalePageBySlug = (slug: string | null) => SCALE_PAGES.find((p) => p.slug === slug);
