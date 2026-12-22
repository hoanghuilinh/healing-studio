// Pages for one use of the image palette, at /tools/image-palette/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>: that picture and those settings, until the person adds their own.
import type { Settings } from '@/tools/image-palette/settings';

export interface PalettePage {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  /** Picture in public/ and settings. The first is the large one. */
  looks: { picture: string; label: string; set: Settings }[];
  /** What the tool takes from the first look, for the code on the page (a test compares the two). */
  colours: string[];
  steps: string[];
  faq: { q: string; a: string }[];
}

const LAKE = '/tools/sample-landscape.svg';
const made = (name: string) => `/gradients/${name}-gradient.webp`;
const look = (picture: string, label: string, set: Partial<Settings>) => ({ picture, label, set: { count: 6, look: 'main', order: 'used', format: 'css', notation: 'hex', ...set } as Settings });
const add = 'Drop a picture on the page, paste it, or press Choose picture.';

export const PALETTE_PAGES: PalettePage[] = [
  {
    slug: 'tailwind-colors-from-image', title: 'Tailwind colors from an image',
    description: 'Free tool that turns the colors of any picture into a Tailwind 4 theme: bg-, text- and border- classes with readable names, in hex or OKLCH. No upload.',
    intro: 'A Tailwind 4 theme made from a picture. Each color gets a name you can say out loud, so you write bg- and that name instead of a hex code.',
    uses: 'Landing pages, prototypes, matching a photo.',
    looks: [look(LAKE, 'Sunset lake', { format: 'tailwind' }), look(made('waves'), 'Waves', { format: 'tailwind', count: 5 }), look(made('mesh'), 'Mesh, in OKLCH', { format: 'tailwind', notation: 'oklch' }), look(made('watercolors'), 'Watercolors, light to dark', { format: 'tailwind', order: 'light' })],
    colours: ['#8F70A5', '#4F578F', '#F3AF9D', '#C8849D', '#1F6B5C', '#123F42'],
    steps: [add, 'Choose how many colors you want, from 3 to 8.', 'Drag a ring to take a color from another spot.', 'Choose Tailwind under Export and paste the code into your main CSS file, without its first line if you already import Tailwind.'],
    faq: [
      { q: 'Does it work with Tailwind 3?', a: 'The file is for Tailwind 4, which reads its theme from CSS. For version 3, copy the hex codes into theme.extend.colors in your config.' },
      { q: 'How do I get shades from 50 to 950?', a: 'Press Make colour scales in the tool. Each color, up to six, becomes eleven steps with contrast checked.' },
    ],
  },
  {
    slug: 'css-variables-from-image', title: 'CSS color variables from an image',
    description: 'Free tool that reads the colors of any picture and writes them as CSS custom properties, named and ready to paste, in hex or OKLCH. Nothing is uploaded.',
    intro: 'The colors of a picture as CSS custom properties, each with a name instead of a number. Paste them once and use them everywhere with var().',
    uses: 'Websites without a framework, themes, blog posts.',
    looks: [look(made('skyline'), 'Skyline', { count: 5, order: 'light' }), look(LAKE, 'Sunset lake, in OKLCH', { notation: 'oklch' }), look(made('silk'), 'Silk', { count: 4 }), look(made('aurora'), 'Aurora, vivid', { look: 'vivid', count: 5 })],
    colours: ['#FDD592', '#FD9146', '#E35A49', '#C6224E', '#440830'],
    steps: [add, 'Choose Main for the colors that cover the picture, or Vivid for its bright details.', 'Order them from light to dark if you use them for text and backgrounds.', 'Choose CSS under Export, and copy or download the file.'],
    faq: [
      { q: 'Hex or OKLCH?', a: 'Hex works everywhere. OKLCH is easier to change by hand, because its first number is how light the color looks. Every current browser reads it.' },
      { q: 'Can I rename the variables?', a: 'Yes, in your own file. The names come from the color itself, so two pictures may give you the same one.' },
    ],
  },
  {
    slug: 'logo-color-extractor', title: 'Logo color extractor',
    description: 'Free logo color extractor: the colors of a logo from an SVG or PNG, each read from a real pixel, as hex, CSS, Tailwind or design tokens. Transparent parts are left out. No upload.',
    intro: 'The colors of a logo, taken from real pixels of it. The see-through part does not count, and neither do the in-between tones along its edges.',
    uses: 'Brand guidelines, handover, matching a client.',
    looks: [look('/tools/sample-logo.svg', 'A logo with a gradient', { count: 4 }), look('/tools/sample-logo.svg', 'As design tokens', { count: 4, format: 'tokens' }), look(made('forms'), 'A soft rainbow', { count: 5 }), look(made('blocks'), 'Squares, light to dark', { count: 5, order: 'light' })],
    colours: ['#E08997', '#EDC3CB', '#A1688E', '#555696'],
    steps: ['Drop the logo on the page, as an SVG if you have one.', 'Ask for a few more colors than you see in the logo. A flat logo with two gives you two.', 'Point a ring at a flat area, away from soft edges.', 'Click a color to copy it, or export them all.'],
    faq: [
      { q: 'Are these the exact brand colors?', a: 'From an SVG or a PNG, very nearly: each one is read from the picture itself. A JPG shifts colors a little when it is saved, so ask for the original file or the brand guide.' },
      { q: 'Does it give Pantone or CMYK?', a: 'No, only screen colors. Print values depend on the paper and the printer, so take those from the brand guide.' },
    ],
  },
  {
    slug: 'muted-color-palette', title: 'Muted color palette from a photo',
    description: 'Free muted color palette maker: the quiet tones of your own photo, such as greys, earths and pastels, as CSS, Tailwind, SVG or a card to post. No upload.',
    intro: 'The quiet tones of a photo: its greys, its earths, its pastels. They sit well behind text, where the brightest color of the picture would shout.',
    uses: 'Backgrounds, interiors, mood boards, calm interfaces.',
    looks: [look('/gradients/watercolors-gradient-mint.webp', 'Mint watercolors', { look: 'muted', count: 5, format: 'png' }), look(LAKE, 'Sunset lake', { look: 'muted', count: 5, format: 'png' }), look(made('silk'), 'Silk', { look: 'muted', count: 4, format: 'png' }), look(made('sky'), 'Sky, light to dark', { look: 'muted', order: 'light', format: 'png' })],
    colours: ['#F7FBFA', '#A7D3E3', '#64A6A4', '#B5F1DB', '#D9ECF1'],
    steps: [add, 'Choose Muted under Look.', 'Move a ring to a shadow or a wall if a tone is still too strong.', 'Choose PNG for a card with the photo and its colors, or CSS for your site.'],
    faq: [
      { q: 'What makes a color muted?', a: 'Low chroma: it is closer to grey than a pure color is. Light muted colors are what we call pastels, dark ones look like earth or slate.' },
      { q: 'Can I use them for text?', a: 'The dark ones on a light background often work. Check the pair first: Make colour scales in the tool shows the contrast of every step.' },
    ],
  },
];

export const palettePageBySlug = (slug: string | null) => PALETTE_PAGES.find((p) => p.slug === slug);
export const paletteImage = (slug: string, at = 0) => ({ src: `/tools/palette-${slug}${at ? `-${at + 1}` : ''}.webp`, width: at ? 640 : 1200, height: at ? 480 : 900 });
