// Ready design kits, each with its own page at /tools/design-kit/<slug>. The page opens the tool
// with ?template=<slug>&look=<n>: that kit, on the format the page is about.
import type { KitFormat, KitSettings } from '@/tools/design-kit/kit';
import { KIT_LOOKS } from './kit-looks';

export interface KitPage {
  slug: string;
  title: string;
  format: KitFormat;
  description: string;
  intro: string;
  uses: string;
  /** Only ready-made parts, so that the page can write the same file as the tool. */
  looks: { label: string; set: KitSettings }[];
  steps: string[];
  faq: { q: string; a: string }[];
}

const type = 'Type your brand color above, as a hex code, rgb(), oklch() or a name such as blue-600, and choose the corners.';
const more = 'Copy the file, or open the design kit to choose type, shadows and motion too.';
const exact = { q: 'Are the buttons exactly my color?', a: 'Yes, when white text reads on it, or when it is so bright that black text does. For the colors between, buttons take a darker shade of it, so that their white text reads. The line under the field says which it is.' };

export const KIT_PAGES: KitPage[] = [
  {
    slug: 'tailwind-theme-generator', title: 'Tailwind theme generator', ...KIT_LOOKS['tailwind-theme-generator'],
    description: 'Free Tailwind 4 theme generator: colors by role, type, shadows, corners and motion as one @theme file for light and dark mode, tried out on a sample.',
    intro: 'One file for Tailwind 4 with colors named by their job, text sizes that grow with the screen, shadows, corners and easing. You write bg-primary and text-xl, and dark mode follows by itself.',
    uses: 'New Next.js, Vite and Astro projects.',
    steps: [type, `${more} There you also try a sample: open the menu, flip the switch, send the report.`, 'Dark mode follows a dark class on the html element. The design kit has the same file for the system setting.', 'Use the file in place of your main CSS file, or paste it into it without its first line if you already import Tailwind.'],
    faq: [
      exact,
      { q: 'Does it work with Tailwind 3?', a: 'No. It uses the @theme of Tailwind 4. For version 3, take the CSS file and point your config at its variables.' },
      { q: 'Can I still use the colors of Tailwind?', a: 'Yes, with two exceptions: neutral and the name of your main color, such as violet, now give the steps of the kit. Shadows and corners named the same, such as shadow-lg and rounded-md, take its values too.' },
      { q: 'What happens to the text sizes of Tailwind?', a: 'Those of the kit take their place, each with its line height and letter spacing. A name the kit does not have, such as text-9xl, does nothing. To keep the sizes of Tailwind, open the design kit and choose None under Type.' },
      { q: 'Does it fit shadcn/ui?', a: 'Take the shadcn/ui file for that: it uses the names those components read. This theme has names of its own, and --primary in both.' },
    ],
  },
  {
    slug: 'shadcn-theme-generator', title: 'shadcn/ui theme generator', ...KIT_LOOKS['shadcn-theme-generator'],
    description: 'Free shadcn/ui theme generator: a full set of colors for light and dark mode from one brand color, with text that reads, ready to paste into globals.css.',
    intro: 'One brand color in, every shadcn/ui variable out: background, card, primary, muted, border, sidebar and charts, for light and dark. Paste it into globals.css.',
    uses: 'Next.js and Vite projects with shadcn/ui.',
    steps: [type, 'Look at it in light and in dark, and press Copy.', 'In globals.css, paste it in place of the :root and .dark blocks. Keep the @theme inline block and the rest.'],
    faq: [
      exact,
      { q: 'Do I have to change my components?', a: 'No. They read the same variables, so buttons, inputs, menus and the sidebar change by themselves.' },
      { q: 'Does it work with Tailwind 3?', a: 'The names are the same, but projects on version 3 keep bare HSL numbers in them. This file has full colors, for Tailwind 4.' },
      { q: 'My brand has two colors. Where is the second?', a: 'Not in this file. In shadcn/ui, accent means the quiet color under the pointer, so a bright one there would paint every menu row. Add the second color under a name of its own.' },
    ],
  },
  {
    slug: 'css-design-tokens', title: 'CSS design tokens generator', ...KIT_LOOKS['css-design-tokens'],
    description: 'Free CSS design tokens generator: colors by role, type, shadows, corners and motion as custom properties for light and dark mode. One file, no build step.',
    intro: 'Every choice behind an interface as CSS custom properties: colors by role, type, shadows, corners and motion. One file, no build step, for light and dark.',
    uses: 'Plain HTML and CSS, WordPress themes, web components.',
    steps: [type, more, 'Dark mode follows the system setting. The design kit has the same file for a class you set.', 'Link the file in your page and use var(--primary) and the others.'],
    faq: [
      { q: 'What is a design token?', a: 'A design choice with a name. Your code says --primary or --shadow-lg, and the value lives in one place, so a change there reaches every page.' },
      { q: 'Why name colors by role?', a: 'Because the role stays when the color changes. Text is --ink in light and in dark, though one is nearly black and the other nearly white.' },
      { q: 'Does it respect reduced motion?', a: 'Yes. The file turns the durations down for people who ask their system for less motion.' },
    ],
  },
  {
    slug: 'design-md-generator', title: 'DESIGN.md generator', ...KIT_LOOKS['design-md-generator'],
    description: 'Free DESIGN.md generator for AI coding assistants: which color, text size, shadow and motion to use and when, so generated screens look like one product.',
    intro: 'A coding assistant that does not know your design makes one up, a new blue on every screen. This file tells it which values exist and what each is for.',
    uses: 'Claude Code, Cursor, Copilot and other assistants.',
    steps: [type, 'Open the design kit, choose type, shadows and motion, and press Download all: DESIGN.md comes with the CSS and Tailwind files it speaks of.', 'Put it in the root of your project.', 'Name it in CLAUDE.md or AGENTS.md: "Read DESIGN.md before you change the interface."'],
    faq: [
      { q: 'Is DESIGN.md a standard?', a: 'No, it is a plain Markdown file with a clear name. Assistants read it when your instructions point to it.' },
      { q: 'Why not just tell it in the prompt?', a: 'You would have to do it every time. A file in the project is read by every session and by everyone on the team, and it changes along with the code.' },
      { q: 'Can I edit it?', a: 'Yes, and you should: add the components you already have and the rules only your team knows.' },
    ],
  },
];

export const kitPageBySlug = (slug: string | null) => KIT_PAGES.find((p) => p.slug === slug);
export const kitImage = (slug: string, at = 0) => ({ src: `/tools/kit-${slug}${at ? `-${at + 1}` : ''}.webp`, width: at ? 640 : 1200, height: at ? 360 : 675 });
