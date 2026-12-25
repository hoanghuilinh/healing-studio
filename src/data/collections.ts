// Pages that gather the tools for one kind of maker, at /for/<slug>. Each names a search people
// make ("free design tools for app developers") and walks through the tools in the order of the job.
import type { ToolSlug } from './tools';

export interface Collection {
  slug: string;
  /** Short name, for links. */
  name: string;
  title: string;
  description: string;
  intro: string;
  /** The tools, in order, each with a line on what it does for this job. */
  steps: { tool: ToolSlug; why: string }[];
  faq: { q: string; a: string }[];
}

export const COLLECTIONS: Collection[] = [
  {
    slug: 'app-makers',
    name: 'App makers',
    title: 'Free design tools for app makers',
    description: 'Everything to launch an app without a designer: an app icon and favicon in every size, App Store and launch screenshots, and share images. Free, no sign-up.',
    intro: 'Shipping an app means a pile of small design jobs: the icon in a dozen sizes, store screenshots, a launch post. These free tools do each in a minute, and your files never leave your device.',
    steps: [
      { tool: 'app-icon', why: 'Make the icon once: favicon.ico, web manifest icons, the iOS 1024, Android launcher and macOS sizes, in one ZIP.' },
      { tool: 'screenshot', why: 'Put your app screens in a phone or browser frame on a gradient, sized for a story, X, LinkedIn or Product Hunt.' },
      { tool: 'mockup', why: 'Put the screens on a phone and a laptop in 3D for the store page and the website.' },
      { tool: 'showcase-video', why: 'Turn the same screens into a short launch video: each one scrolls, rises or tilts in with a title.' },
      { tool: 'design-kit', why: 'Put colors, type, shadows, corners and motion in one file your coding assistant can follow.' },
      { tool: 'color-converter', why: 'Take the colors of the design into SwiftUI, Jetpack Compose, Flutter or CSS, with the right numbers.' },
      { tool: 'contrast-checker', why: 'Make sure that people can read it, in the sun too: every pair of your colors, with the nearest one that passes.' },
      { tool: 'shadow', why: 'Give cards, menus and dialogs shadows that belong together, in light and dark mode.' },
      { tool: 'glass', why: 'Bars and players of frosted glass over your content, with text that still reads.' },
      { tool: 'shimmer', why: 'Skeletons for loading screens and a shimmering line while an answer is on its way.' },
      { tool: 'easing', why: 'Set how things enter, leave and move, as CSS, Motion or SwiftUI springs.' },
      { tool: 'loader', why: 'A loading animation in your color, as SVG, CSS, a React component or a GIF.' },
      { tool: 'ui-sounds', why: 'A matching set of short sounds for taps, switches, success and errors.' },
      { tool: 'gradient', why: 'Make the gradient behind it all, and use it in your app as CSS, React or a 16-bit PNG.' },
    ],
    faq: [
      { q: 'Do these tools work for iOS and Android?', a: 'Yes. The icon maker exports the 1024 App Store icon without an alpha channel, the 512 Play Store icon and Android launcher icons for every density.' },
      { q: 'Do I need an account?', a: 'No. Everything runs in your browser, with no sign-up and no watermark.' },
    ],
  },
  {
    slug: 'brand-designers',
    name: 'Brand designers',
    title: 'Free tools for logo and brand designers',
    description: 'Free tools for brand work: a logo grid with golden ratio circles, brand gradients, app icons and presentation images for a case study. In your browser.',
    intro: 'From the first mark to the case study: check a logo on a construction grid, build the brand gradient, make the icons and present it all. Free, open source, in your browser.',
    steps: [
      { tool: 'logo-grid', why: 'Put the mark on golden circles, a golden spiral or keylines, and export the grid as a vector SVG.' },
      { tool: 'gradient', why: 'Build the brand gradient from your colors, in 34 styles, and export it at 5K or as CSS.' },
      { tool: 'image-palette', why: 'Start from a mood board photo: its colors as tokens, CSS or a gradient.' },
      { tool: 'color-scale', why: 'Turn the brand color into eleven steps for a design system, with contrast checked.' },
      { tool: 'color-converter', why: 'Write the brand color the way each file wants it: HEX, RGB, HSL, OKLCH and Display P3.' },
      { tool: 'contrast-checker', why: 'Put a table in the guidelines that says which brand color may carry text on which.' },
      { tool: 'pattern', why: 'Make a brand pattern in the same colors for packaging, slides and social posts, as a vector tile.' },
      { tool: 'transparent-background', why: 'All you were given is a JPG on white? Get the logo without the box, in color, in black and in white.' },
      { tool: 'app-icon', why: 'Turn the mark into a favicon and app icons on the brand gradient.' },
      { tool: 'qr-code', why: 'A code for the business card, the menu or the packaging, in the brand colors with the mark in the middle.' },
      { tool: 'screenshot', why: 'Present the work: the grid or the icon on a gradient, sized for Dribbble or a case study.' },
      { tool: 'mockup', why: 'Show the identity in use: posters and business cards in 3D for the case study.' },
      { tool: 'logo-intro', why: 'Bring the mark to life: a short animated intro for the brand\u2019s videos and the case study.' },
    ],
    faq: [
      { q: 'Can I edit the logo grid afterwards?', a: 'Yes. The SVG keeps every guide as a vector with your logo inside, ready for Figma or Illustrator.' },
      { q: 'Are my files private?', a: 'Yes. Logos and pictures are read and drawn in your browser and never sent anywhere.' },
    ],
  },
  {
    slug: 'web-developers',
    name: 'Web developers',
    title: 'Free design tools for web developers',
    description: 'CSS to paste: gradients, shadows, glass, easing, loaders and fluid type, color tokens with their contrast checked, and a favicon in every size. Free.',
    intro: 'You can build it. These tools help it look designed: they give you CSS, Tailwind, React and tokens to paste, and check the few numbers that matter. Free, open source, in your browser.',
    steps: [
      { tool: 'color-scale', why: 'One brand color in eleven steps, 50 to 950, as CSS variables, a Tailwind theme or design tokens.' },
      { tool: 'contrast-checker', why: 'See which of your colors may carry text on which, and get the nearest one that passes.' },
      { tool: 'type-scale', why: 'Text sizes that grow from phone to desktop by themselves, as clamp() or a Tailwind theme.' },
      { tool: 'color-converter', why: 'Move a whole stylesheet to OKLCH, or an OKLCH theme back to HEX, in one paste.' },
      { tool: 'design-kit', why: 'Colors by role, type, shadows and corners as one CSS file, or as a theme for Tailwind, shadcn/ui, Bootstrap, Material UI and others.' },
      { tool: 'gradient', why: 'A background of your own, as CSS, SVG, HTML or a React component.' },
      { tool: 'css-gradient', why: 'A gradient for a background, a headline, a border or a photo, in code that looks alike in every browser.' },
      { tool: 'shape', why: 'A wave or a slant between two sections that keeps its shape on a phone, and no thin line under it.' },
      { tool: 'shadow', why: 'Five soft, layered shadows in place of one hard box-shadow, for light and dark mode.' },
      { tool: 'easing', why: 'Curves and springs for menus, dialogs and toasts, as CSS, Tailwind or Motion.' },
      { tool: 'glass', why: 'Frosted bars and cards that text can be read on, with a solid color for browsers without the filter.' },
      { tool: 'shimmer', why: 'Skeletons, and a light over the line that says an answer is on its way.' },
      { tool: 'loader', why: 'A spinner in your color as SVG, CSS or a React component, with no library.' },
      { tool: 'pattern', why: 'A background tile without a seam, as a small SVG or as CSS.' },
      { tool: 'transparent-background', why: 'The logo came with a white box around it? Take it out, for the dark theme too.' },
      { tool: 'app-icon', why: 'favicon.ico, the touch icon, the web manifest and the lines for your head element, in one ZIP.' },
      { tool: 'image-compressor', why: 'The pictures of the page as small as they get before anybody sees it: the first thing to do for a page that loads slowly.' },
      { tool: 'screenshot', why: 'The share card of the page, so that a link to it looks like something.' },
      { tool: 'ui-sounds', why: 'Short sounds for success and errors, made by a small script with no audio files.' },
    ],
    faq: [
      { q: 'Does the code need a library?', a: 'No. The CSS, SVG and HTML work by themselves, and the React components import nothing but React. Tailwind and Motion are there for projects that already use them.' },
      { q: 'Can I use it in commercial work?', a: 'Yes. What you make is yours, with no watermark and no credit to give. The tools themselves are open source under the MIT license.' },
      { q: 'Does it work with an AI coding assistant?', a: 'Yes. The design kit writes a DESIGN.md with your colors, shadows and motion and how to use them, and most interface tools have a short guide to paste.' },
    ],
  },
  {
    slug: 'social-media',
    name: 'Social media',
    title: 'Free tools for social media images',
    description: 'Make share cards, X headers, LinkedIn banners and post images on beautiful gradients. Free, no sign-up, in your browser.',
    intro: 'Posts look better with a little care: a gradient, your screenshot framed, a clean title. These tools make share cards, headers and posts at the right size for each network.',
    steps: [
      { tool: 'screenshot', why: 'Share cards (1200×630), X headers, LinkedIn covers, YouTube banners and framed screenshots for posts.' },
      { tool: 'image-effects', why: 'One look for every picture you post: duotone, halftone or grain in your colors.' },
      { tool: 'transparent-background', why: 'Put your logo on a post without the white box around it.' },
      { tool: 'image-compressor', why: 'Keep a picture under the limit of an upload form, and take the place it was shot at out of the file.' },
      { tool: 'showcase-video', why: 'Short videos for posts and stories from your screenshots, with titles and a moving gradient.' },
      { tool: 'gradient', why: 'A gradient for any background, or a short looping video for a story.' },
      { tool: 'wallpaper', why: 'A free wallpaper set to give your followers: phone, tablet and computer in one ZIP.' },
      { tool: 'shape', why: 'Layered waves, hills or torn paper in your colors, to put a quote or an announcement on.' },
      { tool: 'qr-code', why: 'A code for a poster, a sticker or a slide that takes people to your profile.' },
      { tool: 'styles', why: 'Ideas: every gradient style with examples, ready to open and edit.' },
    ],
    faq: [
      { q: 'Which sizes are included?', a: 'Share card 1200×630, X header 1500×500, LinkedIn cover 1584×396, YouTube banner 2560×1440, Dribbble 1600×1200, X post 1600×900, Product Hunt 1270×760, square 1080×1080 and story 1080×1920.' },
      { q: 'Is there a watermark?', a: 'No. A small "Made with Healing Studio" label is available, but off unless you choose it.' },
    ],
  },
];

export const collectionBySlug = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);
