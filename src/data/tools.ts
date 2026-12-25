// Every tool, once: the home page, the collection pages and the JSON-LD lists read from here.
import { STYLES } from './styles';

export type ToolSlug = 'gradient' | 'screenshot' | 'logo-grid' | 'app-icon' | 'image-effects' | 'image-compressor' | 'transparent-background' | 'image-palette' | 'color-scale' | 'color-converter' | 'contrast-checker' | 'type-scale' | 'wallpaper' | 'pattern' | 'css-gradient' | 'shape' | 'shadow' | 'easing' | 'shimmer' | 'glass' | 'ui-sounds' | 'loader' | 'design-kit' | 'showcase-video' | 'logo-intro' | 'mockup' | 'qr-code' | 'styles';

export type ToolGroup = 'gradients' | 'pictures' | 'colour' | 'interface' | 'brand' | 'video';

/** The groups on the home page, in order. */
export const TOOL_GROUPS: { id: ToolGroup; title: string }[] = [
  { id: 'gradients', title: 'Gradients and backgrounds' },
  { id: 'pictures', title: 'Screenshots and pictures' },
  { id: 'colour', title: 'Color' },
  { id: 'interface', title: 'Interface and motion' },
  { id: 'brand', title: 'Logo, icons and QR codes' },
  { id: 'video', title: 'Video' },
];

export interface ToolCard {
  slug: ToolSlug;
  group: ToolGroup;
  name: string;
  href: string;
  image: string;
  text: string;
  cta: string;
  /** Other words people search for, not shown. */
  find: string;
}

export const TOOLS: ToolCard[] = [
  { slug: 'gradient', group: 'gradients', name: 'Gradient generator', href: '/tools/gradient', image: '/gradients/aurora-gradient.webp', cta: 'Open the gradient generator',
    find: 'background mesh aurora blur css generator',
    text: `${STYLES.length} styles, from mesh and aurora to Rang and Melt. Export PNG up to 5K (true 16-bit for Pro styles), SVG, CSS, HTML, React or video.` },
  { slug: 'screenshot', group: 'pictures', name: 'Screenshot studio', href: '/tools/screenshot', image: '/tools/screenshot.webp', cta: 'Open the screenshot studio',
    find: 'browser frame iphone social card banner og image dribbble',
    text: 'Your screenshot on a gradient with a browser or phone frame, or a share card and banner from your logo and a title.' },
  { slug: 'transparent-background', group: 'brand', name: 'Transparent background', href: '/tools/transparent-background', image: '/tools/transparent-background.webp', cta: 'Open transparent background',
    find: 'remove background remover eraser png logo signature sign stamp cut out cutout white see-through clear alpha checkerboard',
    text: 'Takes the white out from behind a logo, a drawing or a signature, with clean edges and no light rim. PNG, in color, black or white.' },
  { slug: 'logo-grid', group: 'brand', name: 'Logo grid', href: '/tools/logo-grid', image: '/tools/logo-grid.webp', cta: 'Open the logo grid',
    find: 'golden ratio construction guides keylines',
    text: 'Golden circles, a golden spiral, grids and icon keylines over your logo. Export a vector SVG or a PNG.' },
  { slug: 'app-icon', group: 'brand', name: 'Favicon and app icon', href: '/tools/app-icon', image: '/tools/app-icon.webp', cta: 'Open the icon maker',
    find: 'ico ios android macos pwa launcher logo',
    text: 'Your logo on a gradient, as favicon.ico and every web, iOS, Android and macOS icon size, in one ZIP.' },
  { slug: 'qr-code', group: 'brand', name: 'QR codes', href: '/tools/qr-code', image: '/tools/qr-code.webp', cta: 'Open QR codes',
    find: 'qr code generator logo wifi vcard contact link scan barcode menu print svg transparent dots rounded card label sticker table sign poster',
    text: 'For a link, Wi-Fi, a contact or an event, in your colors with your logo, alone or on a card to print. Tells you what would keep it from being read.' },
  { slug: 'image-effects', group: 'pictures', name: 'Image effects', href: '/tools/image-effects', image: '/tools/image-effects.webp', cta: 'Open image effects',
    find: 'filter photo duotone halftone noise dither',
    text: 'Duotone, gradient map, halftone, grain and color split on your own pictures. Export PNG, JPG or WebP.' },
  { slug: 'image-compressor', group: 'pictures', name: 'Image compressor', href: '/tools/image-compressor', image: '/tools/image-compressor.webp', cta: 'Open the image compressor',
    find: 'compress reduce size smaller shrink optimize kb mb jpg jpeg png webp avif heic svg convert converter resize srcset responsive exif metadata gps remove bulk photo lossless',
    text: 'Each picture as small as it gets before you would see it. JPG, PNG and WebP, many at once, down to a file size if you need one.' },
  { slug: 'image-palette', group: 'colour', name: 'Image palette', href: '/tools/image-palette', image: '/tools/image-palette.webp', cta: 'Open the image palette',
    find: 'extract photo picker swatches tailwind theme',
    text: 'The colors of any picture as CSS, a Tailwind theme, design tokens or a gradient. Drag a ring to take another color.' },
  { slug: 'color-scale', group: 'colour', name: 'Color scales', href: '/tools/color-scale', image: '/tools/color-scale.webp', cta: 'Open color scales',
    find: 'palette shades tints wcag contrast accessible tokens dark mode roles',
    text: 'Your brand color in eleven steps, 50 to 950, each made to meet a contrast ratio. Export CSS, Tailwind or design tokens.' },
  { slug: 'color-converter', group: 'colour', name: 'Color converter', href: '/tools/color-converter', image: '/tools/color-converter.webp', cta: 'Open the color converter',
    find: 'hex rgb hsl oklch oklab lch lab p3 swiftui flutter tailwind css theme picker',
    text: 'Paste a color in any notation and copy it in twelve others, or turn every color of a stylesheet into OKLCH, HEX, RGB or HSL.' },
  { slug: 'contrast-checker', group: 'colour', name: 'Contrast checker', href: '/tools/contrast-checker', image: '/tools/contrast-checker.webp', cta: 'Open the contrast checker',
    find: 'wcag apca accessibility a11y aa aaa ratio readable legible color blind text on image',
    text: 'Can people read it? Check two colors, a whole palette or text on a photo, and get the nearest color that passes.' },
  { slug: 'wallpaper', group: 'gradients', name: 'Wallpapers', href: '/tools/wallpaper', image: '/tools/wallpaper.webp', cta: 'Open wallpapers',
    find: 'background iphone desktop lock screen',
    text: 'One gradient as a matching set for your phone, tablet and computer, each drawn at its exact size. JPG or PNG, in one ZIP.' },
  { slug: 'pattern', group: 'gradients', name: 'Patterns', href: '/tools/pattern', image: '/tools/pattern.webp', cta: 'Open patterns',
    find: 'texture background seamless tile svg noise grain',
    text: 'Dots, waves, honeycomb, cubes, grain and paper in your colors, repeating without a seam. SVG, PNG or CSS.' },
  { slug: 'css-gradient', group: 'gradients', name: 'CSS gradient', href: '/tools/css-gradient', image: '/tools/css-gradient.webp', cta: 'Open CSS gradient',
    find: 'linear radial conic text border overlay scrim background-clip tailwind svg oklch generator',
    text: 'For a background, text, a border or a photo. Smooth blends, words that read, and code for CSS, Tailwind and SVG.' },
  { slug: 'shape', group: 'gradients', name: 'Waves and blobs', href: '/tools/shape', image: '/tools/shape.webp', cta: 'Open waves and blobs',
    find: 'svg wave section divider layered hills peaks slant diagonal torn paper drip shape squircle morph background',
    text: 'Wavy, slanted or torn edges between sections, layered backgrounds, and soft shapes for a photo. HTML, CSS, SVG or PNG.' },
  { slug: 'type-scale', group: 'interface', name: 'Type scale', href: '/tools/type-scale', image: '/tools/type-scale.webp', cta: 'Open the type scale',
    find: 'typography font size fluid clamp px rem heading modular responsive line height tailwind text css audit stylesheet specimen',
    text: 'Text sizes from one ratio that grow with the screen. See them on real pages in your own font. CSS or Tailwind.' },
  { slug: 'shadow', group: 'interface', name: 'Shadows', href: '/tools/shadow', image: '/tools/shadow.webp', cta: 'Open shadows',
    find: 'box-shadow elevation depth css tailwind',
    text: 'Five smooth, layered shadows from one light, for light and dark mode. Export CSS, Tailwind, design tokens or an AI guide.' },
  { slug: 'easing', group: 'interface', name: 'Easing', href: '/tools/easing', image: '/tools/easing.webp', cta: 'Open easing',
    find: 'animation cubic-bezier spring transition motion curve',
    text: 'Curves and springs for things that enter, leave and move, played on real menus and dialogs. CSS, Tailwind, Motion or SwiftUI.' },
  { slug: 'design-kit', group: 'interface', name: 'Design kit', href: '/tools/design-kit', image: '/tools/design-kit.webp', cta: 'Open the design kit',
    find: 'design system tokens theme tailwind shadcn daisyui bootstrap material ui mui mantine react css variables typography brand claude cursor',
    text: 'Colors by role, type, shadows, corners and motion in one CSS file or Tailwind theme, with a guide for AI coding assistants.' },
  { slug: 'loader', group: 'interface', name: 'Loaders', href: '/tools/loader', image: '/tools/loader.webp', cta: 'Open loaders',
    find: 'spinner loading animation css svg gif progress skeleton',
    text: 'Twelve loading animations in your color, size and speed. Export an animated SVG, HTML and CSS, a React component or a GIF.' },
  { slug: 'ui-sounds', group: 'interface', name: 'UI sounds', href: '/tools/ui-sounds', image: '/tools/ui-sounds.webp', cta: 'Open UI sounds',
    find: 'audio sound effects wav click notification beep',
    text: 'Eleven matching sounds for taps, switches, success and errors, in five characters. WAV files, or a small script with no audio files.' },
  { slug: 'glass', group: 'interface', name: 'Frosted glass', href: '/tools/glass', image: '/tools/glass.webp', cta: 'Open frosted glass',
    find: 'glassmorphism backdrop-filter blur transparent liquid css tailwind',
    text: 'Glass surfaces with blur, color and edge, for light and dark mode, checked so that text reads on any picture. CSS, Tailwind or an AI guide.' },
  { slug: 'shimmer', group: 'interface', name: 'Shimmer', href: '/tools/shimmer', image: '/tools/shimmer.webp', cta: 'Open shimmer',
    find: 'skeleton loading placeholder shiny text thinking animation css',
    text: 'A light that passes over skeletons, a line of text or a button, for light and dark mode. CSS, a Tailwind utility or an AI guide.' },
  { slug: 'showcase-video', group: 'video', name: 'Showcase video', href: '/tools/showcase-video', image: '/tools/showcase-video.webp', cta: 'Open the video maker',
    find: 'mp4 gif animation promo app preview movie',
    text: 'Screenshots and designs into a short video: scenes that rise, zoom, scroll or tilt in, titles and a moving gradient.' },
  { slug: 'logo-intro', group: 'video', name: 'Logo intro', href: '/tools/logo-intro', image: '/tools/logo-intro.webp', cta: 'Open the logo intro maker',
    find: 'animation outro mp4 gif video',
    text: 'Your logo animated into a short intro or outro: it pops, wipes, shines or spins in, with its name, on a moving gradient.' },
  { slug: 'mockup', group: 'pictures', name: 'Mockup studio', href: '/tools/mockup', image: '/tools/mockup.webp', cta: 'Open the mockup studio',
    find: 'device iphone macbook phone laptop poster business card 3d',
    text: 'Your designs on a phone, laptop, tablet, poster or business card, tilted in real 3D perspective on a gradient.' },
  { slug: 'styles', group: 'gradients', name: 'Gradient styles', href: '/gradients', image: '/gradients/rang-gradient.webp', cta: `Browse ${STYLES.length} styles`,
    find: 'examples gallery inspiration mesh aurora',
    text: 'Every style with examples and tips. Pick one and open it ready to edit.' },
];

export const toolBySlug = (slug: ToolSlug) => TOOLS.find((t) => t.slug === slug)!;
