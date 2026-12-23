// Content for the search pages at /gradients/<slug>: one per style.
import { STYLE_EXAMPLES, type StyleExamples } from './style-examples';
import { FAMILIES, type StyleDef, type StyleId } from './styles';
import { RANG_DIALS } from '../engine/pro/rang';
import { MELT_GROUPS } from '../engine/pro/melt';
import { KASANE_DIALS } from '../engine/pro/kasane';
import { maxColours } from '../state/design';
import { DESCRIPTION_MOST, fitting } from '../lib/seo';
import { isProStyle } from '../engine/pro/load';

interface Copy {
  /** Two or three sentences, unique per style. */
  intro: string;
  /** What people make with it. */
  uses: string;
}

const COPY: Record<StyleId, Copy> = {
  flow: { intro: 'Flow blends your colors like smoke curling through still air. Each ring on the canvas pulls its color into soft, warped currents, so no two layouts look the same.', uses: 'Hero backgrounds, app splash screens and calm desktop wallpapers.' },
  mesh: { intro: 'A mesh gradient paints a soft patch of color around every ring and lets the patches melt together. It is the look of modern product sites and design tools, made in seconds.', uses: 'Landing page heroes, slide backgrounds and social cards.' },
  still: { intro: 'Still is a mesh gradient with a slow twist through its middle and gentle waves along the twist. It feels calm, with a little more movement than a plain mesh.', uses: 'Album covers, presentation title slides and lock screens.' },
  retro: { intro: 'Retro gives you big, soft blobs of color with a film-like vignette around the edges. The darker corners frame the middle, like an old photo print.', uses: 'Posters, podcast art and nostalgic brand moments.' },
  ios: { intro: 'The iOS style is a phone wallpaper look: a diagonal wash of color with two large, soft circles floating over it. Pick two or three colors for the cleanest result.', uses: 'Phone wallpapers, app icons backdrops and onboarding screens.' },
  watercolor: { intro: 'Watercolors lays washes of pigment on paper, one wash per ring, with wet blooms and dry edges. It brings a hand-made warmth that flat gradients cannot.', uses: 'Wedding stationery, book covers and gentle editorial headers.' },
  sky: { intro: 'Sky runs your colors from top to bottom like a horizon, with a soft haze where they meet. Order the colors on the bar and you have a dawn, a dusk or a clear noon.', uses: 'Website backgrounds behind text, weather and travel visuals.' },
  sunrise: { intro: 'Sunrise paints a dawn with brushy, horizontal streaks of color. Tilt and curve the light to move from a flat sea horizon to a rolling hill.', uses: 'Event posters, travel banners and warm hero images.' },
  kasane: { intro: 'Kasane brushes your colors onto paper in layers, each one melting into the next like the sky in a Japanese bokashi woodblock print. Tilt and bow the bands, set how uneven the brush is and how much paper grain shows through, and light the brightest band so it glows into its neighbors.', uses: 'Book and album covers, calm hero backgrounds, posters and prints.' },
  melt: { intro: 'Melt stacks your colors into liquid bands that swell, hang and fuse into each other, with a long glow running from every brighter band into the darker one below. Set how broad the shapes are, how far the seams melt and how high the stack stands, then let it move.', uses: 'Music covers, motion backgrounds, launch and event visuals.' },
  aurora: { intro: 'Aurora draws glowing curtains of light over your darkest color, like the northern lights. Raise the curtains, add waves and turn up the glow for a night sky that moves.', uses: 'Dark mode heroes, gaming pages and night-themed events.' },
  silk: { intro: 'Silk folds your colors into fabric with a soft sheen running across the folds. Change the angle to let the light catch the cloth from another side.', uses: 'Beauty and fashion visuals, luxury product backdrops.' },
  haze: { intro: 'Haze maps cloudy noise onto your colors, like fog lit by colored light. Scale the clouds up for a soft wash or down for a fine, misty texture.', uses: 'Subtle section backgrounds and atmospheric video loops.' },
  linear: { intro: 'The classic straight gradient: your colors in a line at any angle. It exports as exact CSS, so what you see on the canvas is exactly what the browser draws.', uses: 'Buttons, cards, borders and any web background in pure CSS.' },
  stripes: { intro: 'Stripes repeats your colors as bands across the canvas. Change the angle, the number of stripes and how soft each edge is, from crisp to blurred.', uses: 'Retro graphics, packaging patterns and bold banners.' },
  waves: { intro: 'Waves stacks layers of rolling waves down the canvas, each layer a step along your colors. Set the height, length and number of layers for anything from a calm sea to tall dunes.', uses: 'Footers, section dividers and beach or music artwork.' },
  bars: { intro: 'Bars splits your gradient into vertical bars that fade into one another. Add a gap between them for a sharper, more graphic rhythm.', uses: 'Audio and tech visuals, data-themed covers and posters.' },
  columns: { intro: 'Columns rise like a bar chart from the first color, which stays as the backdrop. Shape the arch and spread to tell a little story with height.', uses: 'Finance and analytics pages, report covers and growth themes.' },
  prism: { intro: 'Prism splits light into strips that peak in the middle of the canvas, like a beam through glass. It gives clean, bright energy without any hard shapes.', uses: 'Tech launches, keynote slides and spectrum-themed graphics.' },
  lines: { intro: 'Lines draws two thick tubes snaking across your lightest color, shaded so they look three dimensional. It is bold and playful, with a clear focal shape.', uses: 'Social posts, merchandise prints and lively brand accents.' },
  radial: { intro: 'Radial spreads circles of color out from a center ring you can drag anywhere. It exports as exact CSS, so it is perfect for web backgrounds and spotlights.', uses: 'Spotlight effects, buttons and focus backgrounds behind a product.' },
  conic: { intro: 'Conic sweeps your colors around a center point, like the hands of a clock. Drag the center to move the sweep, and copy it as exact CSS.', uses: 'Color wheels, loaders, pie-like accents and borders.' },
  glow: { intro: 'Glow places orbs of light on your darkest color, one orb per ring. Move the rings to arrange the light, like neon reflected in a dark room.', uses: 'Dark landing pages, night events and AI or crypto products.' },
  pixel: { intro: 'Pixel takes a soft mesh field and breaks it into tiles, like a low resolution screen. Larger tiles feel retro and digital; smaller ones look like a mosaic.', uses: 'Game art, digital culture posts and retro tech themes.' },
  glassy: { intro: 'Glassy lays frosted glass tiles over a soft color field, so each tile blurs and lightens what is behind it. It is the glass look of modern operating systems.', uses: 'App backgrounds, UI mockups and glassmorphism designs.' },
  rings: { intro: 'Rings sends ripples of color out from a center ring, like a stone dropped in water. Move the center to make the ripples spread from any point.', uses: 'Sound and wellness visuals, focus backgrounds and loaders.' },
  blocks: { intro: 'Blocks nests rectangles of color around a center ring, stepping from the outside in. It gives depth with clean, architectural lines.', uses: 'Frames for product shots, tech posters and depth effects.' },
  beehive: { intro: 'Beehive fills the canvas with honeycomb cells, each with a bevelled edge that catches the light. Your colors flow across the cells as a smooth gradient.', uses: 'Science and nature themes, game backgrounds and patterns.' },
  balls: { intro: 'Balls arranges rows of shiny spheres on your darkest color, each one lit and shaded like a real ball. It is a playful, three dimensional texture.', uses: 'Playful brand moments, toy and candy themes, social posts.' },
  forms: { intro: 'Forms sets one big, soft shape on your lightest color, such as an arch, and colors it with your gradient. Move the center to place the shape.', uses: 'Minimal posters, children and wellness brands, simple heroes.' },
  mist: { intro: 'Mist draws ranges of mountains fading into the haze, nearer ridges darker and farther ones lighter. Your colors become the light of the hour, from dawn pink to blue dusk.', uses: 'Outdoor and travel brands, calm wallpapers and book covers.' },
  skyline: { intro: 'Skyline sets a city in silhouette under your gradient, as if the sky is lit at dusk. Bright colors give a sunset; deep ones give a night city.', uses: 'Urban events, property and travel pages, music artwork.' },
  glint: { intro: 'Glint shows sunlight sparkling on water, with the glitter moving across gentle waves. Your colors set the sea, from tropical teal to a silver morning.', uses: 'Summer campaigns, ocean and travel visuals, calm video loops.' },
  rang: { intro: 'Rang shapes light into a form, a lens, drop, drip, wave, ribbon, eye, aura or pull, and lets it glow over its ground. Your colors run from the deep end of the light to the bright end, and every dial, from the angle of the light to how far the ground sinks into night, is yours to set.', uses: 'Album and book covers, dark mode heroes, keynote and launch visuals.' },
};

export interface StylePage extends StyleExamples {
  title: string;
  description: string;
  intro: string;
  uses: string;
  familyLabel: string;
  faq: { q: string; a: string }[];
}

const exactCss = (s: StyleDef) => s.id === 'linear' || s.id === 'radial' || s.id === 'conic';

/** How colours are placed for this style, in one sentence. */
export const placeText = (s: StyleDef) =>
  s.placement === 'spots'
    ? 'Drag the rings on the canvas: each ring is one color and sets where that color sits.'
    : s.placement === 'center'
      ? 'Drag the center ring to move the middle of the pattern, and drag the handles on the color bar to set where each color sits.'
      : s.id === 'kasane'
      ? 'Colors are painted from the top of the sheet to the bottom in list order; drag the lines on the color bar to set how far each one reaches.'
      : s.placement === 'stack'
        ? 'Colors stack in list order, the first as the front band and the last as the ground behind; reorder them to restack the bands.'
        : s.placement === 'bands'
        ? 'Colors run from the deep end of the light to the bright end in list order; drag the lines on the color bar to set how far each one reaches.'
        : 'Drag the handles on the color bar under the canvas to set where each color sits.';

const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Most colours this style takes, in words ("six", "eight", "ten"). */
const maxText = (s: StyleDef) => COUNT[maxColours({ style: s.id })];

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The four steps of "How to make it", true to what the Studio offers for this style. */
export function howToSteps(s: StyleDef): string[] {
  const groups = s.id === 'rang' ? RANG_DIALS.map((g) => g.group) : s.id === 'melt' ? [...MELT_GROUPS] : s.id === 'kasane' ? KASANE_DIALS.map((g) => g.group) : null;
  const tune = groups
    ? `Fine-tune the ${list(groups.map((g) => g.toLowerCase()))} dials, then the Finish: Soften${s.id === 'melt' ? ' and Noise' : ''}.`
    : s.params.length
      ? `Fine-tune ${list(s.params.map((x) => x.label.toLowerCase()))} with the sliders, plus the grain.`
      : 'Fine-tune the grain and color effects with the sliders.';
  return [
    `Open ${s.name} in the Studio. It starts with a palette that suits it.`,
    `Pick a palette or up to ${maxText(s)} colors of your own. ${placeText(s)}`,
    tune,
    isProStyle(s.id)
      ? 'Export a PNG (true 16-bit if you like), JPG, WebP or SVG up to 5K, a video, or the code as CSS, HTML, React or JSON.'
      : 'Export a PNG, JPG, WebP or SVG up to 5K, a video, or the code as CSS, HTML, React or JSON.',
  ];
}

/** The name of a style inside a sentence: "aurora", and "iOS" as it is. */
export const styleWord = (s: StyleDef) => (/^[A-Z][a-z]/.test(s.name) ? s.name.toLowerCase() : s.name);

/** The first sentence about a style, then what you can take away, as far as a search result shows it. */
function descriptionOf(s: StyleDef): string {
  const first = COPY[s.id].intro.split('. ')[0], short = first.slice(0, first.lastIndexOf(','));
  const word = styleWord(s), full = `Free online ${word} gradient maker: export PNG up to 5K, CSS or video.`;
  return fitting(DESCRIPTION_MOST, `${first}. ${full}`, `${first}. Free: export PNG up to 5K, CSS or video.`, `${first}. Free: PNG, CSS or video.`, `${short}. ${full}`);
}

function faqFor(s: StyleDef): StylePage['faq'] {
  const name = styleWord(s), a = /^[aeiou]/i.test(name) ? 'an' : 'a';
  const place = placeText(s);
  return [
    { q: `How do I make ${a} ${name} gradient?`, a: `Open the ${s.name} style in Healing Studio, pick a palette or set up to ${maxText(s)} colors of your own. ${place} Then fine-tune the sliders.` },
    { q: `Can I use the ${name} gradient as CSS?`, a: exactCss(s)
      ? `Yes. ${s.name} exports as exact CSS: the code draws exactly what you see on the canvas.`
      : `Yes, Export gives you CSS that comes close. ${s.name} is drawn with WebGL, so for the exact look export a PNG, JPG or WebP image up to 5K.` },
    { q: `Can the ${name} gradient move?`, a: `Yes. Press play on the canvas to animate it, choose the speed, and export a video in 720p, 1080p, square or phone size.` },
    ...(isProStyle(s.id) ? [{
      q: `Can I export a 16-bit PNG of ${a} ${name} gradient?`,
      a: `Yes. Choose PNG in Export and keep Depth at 16-bit: the file holds 65,536 levels per channel, so long, smooth ramps stay free of banding when you grade or print them. Soften blurs the whole picture${s.id === 'melt' ? ' and Noise adds a film grain' : ''}; both are 8-bit finishes, so set them to 0 for a 16-bit file.`,
    }] : []),
    { q: 'Is it free?', a: 'Yes. Every style, every export size and unlimited saves are free, and the code is open source under the MIT license. No sign-up.' },
  ];
}

export const STYLE_PAGES: StylePage[] = STYLE_EXAMPLES.map((e) => ({
  ...e,
  ...COPY[e.style.id],
  title: `${e.style.name} gradient generator`,
  description: descriptionOf(e.style),
  familyLabel: FAMILIES.find((f) => f.id === e.style.family)!.label,
  faq: faqFor(e.style),
}));

export const pageBySlug = (slug: string) => STYLE_PAGES.find((p) => p.slug === slug);
