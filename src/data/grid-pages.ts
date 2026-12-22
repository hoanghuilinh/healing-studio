// Pages for one kind of construction guide, at /tools/logo-grid/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>, which sets the guides.
import type { GridSettings } from '@/tools/logo-grid/grid';

export interface GridPage {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  looks: { label: string; set: GridSettings }[];
  steps: string[];
  faq: { q: string; a: string }[];
}

const look = (label: string, guides: GridSettings['guides'], patch: Partial<GridSettings> = {}) => ({ label, set: { guides, divisions: 8, colour: 'pink', weight: 30, opacity: 80, paper: 'light', logoSize: 60, logoOpacity: 100, ...patch } as GridSettings });
const add = 'Add your logo as an SVG or PNG. It stays on your device.';
const last = 'Download an SVG with every guide as a vector, or a PNG up to 4096 pixels.';

export const GRID_PAGES: GridPage[] = [
  {
    slug: 'golden-ratio-logo', title: 'Golden ratio logo grid',
    description: 'Free golden ratio logo grid: circles that shrink by 1.618, laid over your own logo. Export a vector SVG for Figma or Illustrator, or a PNG. No upload.',
    intro: 'Circles in which each one is 1.618 times smaller than the last, laid over your logo. It shows at a glance which curves share a proportion.',
    uses: 'Logo presentations, case studies, checking curves.',
    looks: [look('Golden circles and diagonals', ['golden', 'diagonals']), look('Only the circles', ['golden'], { colour: 'blue' }), look('On dark', ['golden', 'diagonals'], { paper: 'dark', colour: 'white', opacity: 60 }), look('With a spiral', ['golden', 'spiral'], { colour: 'ink', opacity: 55 })],
    steps: [add, 'Turn on Golden circles, and Diagonals to find the centre.', 'Change the size of the logo until its main curve meets a ring.', last],
    faq: [
      { q: 'Does a logo have to follow the golden ratio?', a: 'No. Many good logos do not, and a grid drawn afterwards does not make a weak one better. It helps you to keep curves and gaps related to each other.' },
      { q: 'What is the golden ratio?', a: 'About 1.618. Two lengths are in that ratio when the longer one relates to the shorter as both together relate to the longer.' },
    ],
  },
  {
    slug: 'golden-spiral-logo', title: 'Golden spiral overlay',
    description: 'Free golden spiral overlay for logos and icons: golden rectangles with their spiral on top of your own picture. Export a vector SVG or a PNG. No upload.',
    intro: 'A golden rectangle cut into squares again and again, with the spiral that runs through them. Lay it over a logo to see where its weight sits.',
    uses: 'Case studies, posters about design, teaching.',
    looks: [look('Spiral', ['spiral'], { weight: 40 }), look('Spiral and thirds', ['spiral', 'thirds'], { colour: 'blue' }), look('On dark', ['spiral'], { paper: 'dark', colour: 'white', weight: 40 }), look('Spiral and centre lines', ['spiral', 'diagonals'], { colour: 'ink', opacity: 60 })],
    steps: [add, 'Turn on Golden spiral.', 'Turn Logo opacity down a little, so the lines stand out.', last],
    faq: [
      { q: 'Is it the same as the Fibonacci spiral?', a: 'Nearly. The Fibonacci one uses squares of 1, 1, 2, 3, 5 and so on, which come closer to the golden ratio as they grow. By eye you cannot tell them apart.' },
      { q: 'Can I turn or mirror it?', a: 'Not in the tool. Export the SVG and flip the guides in Figma or Illustrator, where each one is its own shape.' },
    ],
  },
  {
    slug: 'app-icon-grid', title: 'App icon grid',
    description: 'Free app icon grid: keylines for circle, square, tall and wide shapes over your own icon, so a whole set looks the same size. Export SVG or PNG.',
    intro: 'Keylines for the four basic shapes of an icon: a circle, a square, a tall and a wide rectangle. Icons that follow them look equally large side by side.',
    uses: 'App icons, icon sets, checking size and balance.',
    looks: [look('Icon keylines', ['keylines']), look('Keylines and square grid', ['keylines', 'square'], { divisions: 16, colour: 'blue', opacity: 55 }), look('On dark', ['keylines'], { paper: 'dark', colour: 'white' }), look('Keylines and circles', ['keylines', 'circles'], { colour: 'ink', opacity: 55 })],
    steps: [add, 'Turn on Icon keylines.', 'Fit a round icon to the circle, a square one to the square, a tall or wide one to its rectangle.', last],
    faq: [
      { q: 'Why is the square smaller than the circle?', a: 'A square fills its corners, so at the same width it looks larger than a circle. The keylines even that out.' },
      { q: 'Is this the grid of Apple or Google?', a: 'It is in the same spirit, but not a copy of either. For a final icon, check it against the template of the platform too.' },
    ],
  },
  {
    slug: 'square-grid-logo', title: 'Square grid for logos',
    description: 'Free square grid overlay for logos: 2 to 24 rows over your own mark, to line up edges and even out gaps. Export a vector SVG or a PNG. No upload.',
    intro: 'Even rows and columns over your logo. The simplest guide of all, and the one that finds the most mistakes: edges that nearly line up, gaps that are nearly equal.',
    uses: 'Geometric logos, letter marks, pixel icons.',
    looks: [look('8 by 8', ['square'], { colour: 'blue' }), look('16 by 16', ['square'], { divisions: 16, opacity: 60 }), look('On dark', ['square', 'diagonals'], { paper: 'dark', colour: 'white', opacity: 55 }), look('With circles', ['square', 'circles'], { colour: 'ink', opacity: 50 })],
    steps: [add, 'Turn on Square grid and choose how many divisions.', 'Look for edges that sit just beside a line, and move them onto it in your drawing app.', last],
    faq: [
      { q: 'How many divisions should I use?', a: 'Eight for a simple mark, sixteen for one with detail. For an icon, use its size in pixels, such as 24, so that each square is one pixel.' },
      { q: 'Should every edge sit on a line?', a: 'No. Round and pointed shapes should reach a little past the line, or they look too small.' },
    ],
  },
];

export const gridPageBySlug = (slug: string | null) => GRID_PAGES.find((p) => p.slug === slug);
