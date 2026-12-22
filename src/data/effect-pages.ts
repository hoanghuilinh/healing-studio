// Pages for single picture effects, at /tools/image-effects/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>: the effect, on the same picture until the person adds their own.
import type { Effects } from '@/tools/image-effects/effects';

export interface EffectPage {
  slug: string;
  title: string;
  name: string;
  description: string;
  intro: string;
  uses: string;
  /** Picture (made by the gradient tool, in public/gradients) and settings. The first is the large one. */
  looks: { picture: string; label: string; set: Effects }[];
  steps: string[];
  faq: { q: string; a: string }[];
}

const PLAIN: Effects = { colour: 'none', duo: 'night-pink', palette: 'iridescent', blur: 0, chroma: 0, halftone: 0, grain: 0 };
const look = (picture: 'lines' | 'balls' | 'mist' | 'skyline', label: string, set: Partial<Effects>) => ({ picture: `/gradients/${picture}-gradient.webp`, label, set: { ...PLAIN, ...set } });
const last = 'Download a PNG, JPG or WebP at the size of your picture, up to 6000 pixels, or copy it.';

export const EFFECT_PAGES: EffectPage[] = [
  {
    slug: 'duotone-image', name: 'duotone image', title: 'Duotone image maker',
    description: 'Free duotone image maker: your picture in two colors, one for the shadows and one for the light. Use your own pair, no upload, export as PNG, JPG or WebP.',
    intro: 'A picture in two colours: one takes the place of black, the other of white. Pictures from many sources suddenly look like one set.',
    uses: 'Covers, speaker photos, team pages, posters.',
    looks: [look('lines', 'Night and pink', { colour: 'duotone' }), look('balls', 'Blue and yellow', { colour: 'duotone', duo: 'blue-yellow' }), look('mist', 'Plum and mint', { colour: 'duotone', duo: 'plum-mint' }), look('skyline', 'Navy and peach', { colour: 'duotone', duo: 'navy-peach', grain: 15 })],
    steps: ['Drop your picture on the tool. It stays on your device.', 'Pick a pair of colours under Duotone, or Your own for the colours of your brand.', 'Add a little grain if large areas look flat.', last],
    faq: [
      { q: 'Which pictures work best?', a: 'Ones with clear light and dark parts. A picture that is grey all over turns into one muddy colour, so raise its contrast first.' },
      { q: 'How is it different from a colour overlay?', a: 'An overlay lays one colour over everything. A duotone changes each pixel by how light it is, so shadows and highlights get colours of their own.' },
    ],
  },
  {
    slug: 'halftone-image', name: 'halftone image', title: 'Halftone image maker',
    description: 'Free halftone image maker: turn a picture into printed dots, larger where it is darker. Set the dot size, keep the colors or use two, and export a PNG.',
    intro: 'Your picture as dots on paper, larger where it is darker, as in old newspapers and comics. From afar it is the picture, up close it is a pattern.',
    uses: 'Posters, stickers, music covers, T-shirts.',
    looks: [look('lines', 'In its own colours', { halftone: 45 }), look('skyline', 'Black and white', { colour: 'duotone', duo: 'mono', halftone: 40 }), look('balls', 'Fine dots', { halftone: 18 }), look('lines', 'Large dots in two colours', { colour: 'duotone', duo: 'night-pink', halftone: 75 })],
    steps: ['Drop your picture on the tool. It stays on your device.', 'Turn up Halftone. More means larger dots.', 'For the look of print, choose Black and white under Duotone.', last],
    faq: [
      { q: 'What dot size should I use?', a: 'Small dots keep detail such as faces. Large dots suit simple shapes and pictures that are seen from far away.' },
      { q: 'Will the dots stay sharp in print?', a: 'They grow with the picture, so start from a large one. The export is made of pixels, not vector shapes.' },
    ],
  },
  {
    slug: 'gradient-map', name: 'gradient map', title: 'Gradient map for images',
    description: 'Free gradient map: color a picture from its shadows to its highlights with your own colors or a palette. Runs in your browser, export as PNG, JPG or WebP.',
    intro: 'Every shade of your picture takes a colour from a gradient, from the darkest to the lightest. Like a duotone, with more colours on the way.',
    uses: 'Album art, event visuals, backgrounds with depth.',
    looks: [look('lines', 'Sunset', { colour: 'map', palette: 'sunset' }), look('balls', 'Electric', { colour: 'map', palette: 'electric' }), look('mist', 'Lagoon', { colour: 'map', palette: 'lagoon' }), look('skyline', 'Orchid', { colour: 'map', palette: 'orchid', grain: 12 })],
    steps: ['Drop your picture on the tool. It stays on your device.', 'Choose Gradient map under Colour, then a palette.', 'Try a few: the same picture changes its mood completely.', last],
    faq: [
      { q: 'In which order are the colours used?', a: 'From dark to light. The tool sorts the palette by lightness first, so shadows stay darker than highlights and shapes stay clear.' },
      { q: 'Can I use my own gradient?', a: 'Yes. Choose Your own and set two to six colours, or take the ones of the gradient you last made in the gradient tool.' },
    ],
  },
  {
    slug: 'film-grain', name: 'film grain', title: 'Add film grain to an image',
    description: 'Add film grain to an image for free: soft, even noise that hides banding and makes flat pictures feel printed. In your browser, export as PNG, JPG or WebP.',
    intro: 'Fine, soft noise over the whole picture, as on film. It takes the plastic feel out of renders and hides the stripes in smooth gradients.',
    uses: 'Renders, gradients, pictures from different cameras.',
    looks: [look('mist', 'Medium', { grain: 45 }), look('lines', 'Light', { grain: 22 }), look('skyline', 'Heavy', { grain: 85 }), look('balls', 'On black and white', { colour: 'duotone', duo: 'mono', grain: 50 })],
    steps: ['Drop your picture on the tool. It stays on your device.', 'Set Colour to None if you want to keep your own colours.', 'Turn up Grain, and look at it in full size before you decide.', last],
    faq: [
      { q: 'How much grain is right?', a: 'Less than you think. If you see the grain before you see the picture, take some off. 15 to 30 is plenty for most.' },
      { q: 'Why did my file get so large?', a: 'Noise does not compress. A PNG with grain can be many times larger, so use JPG or WebP for the web.' },
    ],
  },
  {
    slug: 'chromatic-aberration', name: 'chromatic aberration', title: 'Chromatic aberration effect',
    description: 'Free chromatic aberration effect: shift the red and blue of a picture apart for a lens or glitch look. Set how far, then export as PNG, JPG or WebP.',
    intro: 'Red moves one way and blue the other, so edges get coloured fringes, as with a cheap lens or a tired video tape.',
    uses: 'Game and music visuals, glitch art, retro video looks.',
    looks: [look('lines', 'Strong', { chroma: 80 }), look('skyline', 'Light, with grain', { chroma: 30, grain: 25 }), look('balls', 'Strong, with grain', { chroma: 90, grain: 30 }), look('lines', 'On black and white', { colour: 'duotone', duo: 'mono', chroma: 90 })],
    steps: ['Drop your picture on the tool. It stays on your device.', 'Set Colour to None, then turn up Colour split.', 'Add grain for the feel of old video.', last],
    faq: [
      { q: 'Why do I see little of it on my picture?', a: 'The fringes only show at edges, where light meets dark. A soft picture without edges hardly changes.' },
      { q: 'Should I use it on text?', a: 'Not on text people have to read. The fringes blur the letters, and for some people that is tiring or worse.' },
    ],
  },
];

export const effectPageBySlug = (slug: string | null) => EFFECT_PAGES.find((p) => p.slug === slug);

export const effectImage = (slug: string, at = 0) => ({ src: `/tools/effect-${slug}${at ? `-${at + 1}` : ''}.webp`, width: at ? 640 : 1200, height: at ? 360 : 675 });
