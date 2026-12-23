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
  /** The main colors of the file by their names there, each with the one for text on it, if there is one. Without the first dashes. */
  names?: [name: string, text: string][];
  /** For a file of scales, ten shades each: which, and what to call them. */
  scales?: [name: string, label: string][];
}

const type = 'Type your brand color above, as a hex code, rgb(), oklch() or a name such as blue-600, and choose the corners.';
const more = 'Copy the file, or open the design kit to choose type, shadows and motion too.';
/** daisyUI calls the text on a color <name>-content, shadcn/ui <name>-foreground, and the Bootstrap file on-<name>. */
const paired = (names: string[], text: (name: string) => string) => names.map((n): [string, string] => [n, text(n)]);
const roles: [string, string][] = [...paired(['page', 'surface', 'fill'], () => 'ink'), ['line', ''], ['line-strong', ''], ...paired(['primary', 'primary-soft', 'success', 'success-soft', 'warning', 'danger', 'info'], (n) => `on-${n}`)];
const exact = { q: 'Are the buttons exactly my color?', a: 'Yes, when white text reads on it, or when it is so bright that black text does. For the colors between, buttons take a darker shade of it, so that their white text reads. The line under the field says which it is.' };

export const KIT_PAGES: KitPage[] = [
  {
    slug: 'tailwind-theme-generator', title: 'Tailwind theme generator', ...KIT_LOOKS['tailwind-theme-generator'],
    description: 'Free Tailwind 4 theme generator: colors by role, type, shadows, corners and motion as one @theme file for light and dark mode, tried out on a sample.',
    intro: 'One file for Tailwind 4 with colors named by their job, text sizes that grow with the screen, shadows, corners and easing. You write bg-primary and text-xl, and dark mode follows by itself.',
    uses: 'New Next.js, Vite and Astro projects.',
    names: roles,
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
    names: [['background', 'foreground'], ...paired(['card', 'muted', 'accent', 'primary'], (n) => `${n}-foreground`), ['destructive', 'background'], ['border', ''], ...paired(['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'], () => '')],
    steps: [type, 'Look at it in light and in dark, and press Copy.', 'In globals.css, paste it in place of the :root and .dark blocks. Keep the @theme inline block and the rest.'],
    faq: [
      exact,
      { q: 'Do I have to change my components?', a: 'No. They read the same variables, so buttons, inputs, menus and the sidebar change by themselves.' },
      { q: 'Does it work with Tailwind 3?', a: 'The names are the same, but projects on version 3 keep bare HSL numbers in them. This file has full colors, for Tailwind 4.' },
      { q: 'My brand has two colors. Where is the second?', a: 'Not in this file. In shadcn/ui, accent means the quiet color under the pointer, so a bright one there would paint every menu row. Add the second color under a name of its own.' },
    ],
  },
  {
    slug: 'daisyui-theme-generator', title: 'daisyUI theme generator', ...KIT_LOOKS['daisyui-theme-generator'],
    description: 'Free daisyUI 5 theme generator: a light and a dark theme from one brand color, with text that reads on every button, ready to paste into your CSS.',
    intro: 'Your brand color in, two daisyUI themes out, one light and one dark: base, primary, secondary, accent, neutral and the status colors, each with the text color that reads on it.',
    uses: 'SvelteKit, Nuxt, Astro and Next.js projects with daisyUI 5.',
    names: [...paired(['100', '200', '300'].map((n) => `color-base-${n}`), () => 'color-base-content'), ...paired(['primary', 'secondary', 'accent', 'neutral', 'info', 'success', 'warning', 'error'].map((n) => `color-${n}`), (n) => `${n}-content`)],
    steps: [type, 'Look at it in light and in dark, and press Copy.', 'In your main CSS file, paste it in place of the lines that load Tailwind and daisyUI.', 'Dark mode is on with data-theme="dark" on the html element. The design kit has the same file for the system setting.'],
    faq: [
      exact,
      { q: 'What are secondary and accent when I have one brand color?', a: 'Secondary is a grey that goes with your color, and accent is a deeper shade of it. If you have more colors, make a scale of each in Colour scales: the design kit then takes the second and the third for them.' },
      { q: 'What about a bright color, such as yellow?', a: 'It works as a fill, with black text on it: btn-primary, badge-primary, bg-primary. As text it is too pale on white, and daisyUI has one name for both, so leave out link-primary and btn-outline.' },
      { q: 'Can I keep other daisyUI themes too?', a: 'Yes. Write their names in place of false, such as themes: nord, dim. Your light and dark stay as they are.' },
      { q: 'Does it work with daisyUI 4?', a: 'No. Version 4 keeps its themes in tailwind.config.js. This file is for version 5, which goes with Tailwind 4.' },
    ],
  },
  {
    slug: 'bootstrap-theme-generator', title: 'Bootstrap theme generator', ...KIT_LOOKS['bootstrap-theme-generator'],
    description: 'Free Bootstrap 5.3 theme generator: your brand color, type, corners and shadows in one CSS file for light and dark mode, with no Sass and nothing to build.',
    intro: 'Bootstrap in your own colors, with nothing to build. One CSS file goes after the one from Bootstrap, and its buttons, forms, menus and tables follow, in light and in dark.',
    uses: 'Sites that load Bootstrap 5.3 from a CDN, admin pages, Laravel, Django and Rails projects.',
    names: [...paired(['bs-body-bg', 'bs-tertiary-bg', 'bs-secondary-bg'], () => 'bs-body-color'), ...paired(['primary', 'secondary', 'success', 'info', 'warning', 'danger'].map((n) => `bs-${n}`), (n) => n.replace('bs-', 'on-')), ['bs-light', 'bs-dark'], ['bs-dark', 'bs-light']],
    steps: [type, 'Download the file, or open the design kit to choose type and shadows too.', 'Link it after bootstrap.min.css.', 'Dark mode is on with data-bs-theme="dark" on the html element. For the system setting, the design kit has the same file with a small script.'],
    faq: [
      exact,
      { q: 'Do I need Sass?', a: 'No. Bootstrap 5.3 reads CSS variables, and this file sets them. Where Bootstrap has a color written into its rules, as in buttons, it has those rules too. If you build Bootstrap yourself, load this file after yours.' },
      { q: 'Why is the secondary button so quiet?', a: 'So that the main one stands out. The solid grey of Bootstrap looks as important as the button beside it. If you want a solid one, take btn-dark.' },
      { q: 'White text does not read on my color. What do I do?', a: 'Write text-bg-primary in place of bg-primary text-white. It brings the text color that reads on yours, black on a yellow and white on a navy.' },
      { q: 'Does it work with Bootstrap 4, or 5.2?', a: 'No. Dark mode and many of the variables came with 5.3.' },
    ],
  },
  {
    slug: 'mui-theme-generator', title: 'Material UI (MUI) theme generator', ...KIT_LOOKS['mui-theme-generator'],
    description: 'Free Material UI theme generator: one brand color becomes a createTheme file with light and dark palettes, type, shadows and corners, for MUI 9, 7 and 6.',
    intro: 'Material UI in your own colors: one file for createTheme with a light and a dark palette, type, shadows, corners and motion, and with text that reads on every button, chip and alert.',
    uses: 'React apps with Material UI: Next.js, Vite, dashboards and admin panels.',
    names: [
      ...paired(['background.default', 'background.paper'], () => 'text.primary'), ['divider', ''], ['text.primary', ''], ['text.secondary', ''],
      ...paired(['primary.main', 'primary.dark', 'secondary.main', 'success.main', 'info.main', 'warning.main', 'error.main'], (n) => n.replace(/main|dark/, 'contrastText')),
    ],
    steps: [type, 'Download the file and put it in your project, as theme.ts or theme.js: there is nothing in it that needs TypeScript.', 'Hand it to ThemeProvider, with CssBaseline inside. The first lines of the file show how.', 'Dark mode follows the system until your own switch says otherwise. The design kit has the same file without a switch, by the system alone.'],
    faq: [
      exact,
      { q: 'What about a bright color, such as yellow?', a: 'Buttons, chips, badges and the app bar take it as it is, with black text. Links, outlines and ticks cannot be read or seen in it on white, so they take a deeper shade of it. That shade is primary.main, and the color itself is var(--brand).' },
      { q: 'Does it work with Material UI 7 or 6?', a: 'Yes, once two lines are out, motion and focusVisible, which came with later versions. The file says so at the top. Version 5 is too old: its createTheme has one palette for one mode.' },
      { q: 'How do I make a dark mode switch?', a: 'Take setMode from useColorScheme and call setMode("dark"), "light" or "system". Material UI remembers it. In Next.js, put InitColorSchemeScript with attribute="class" first in the body, so that a dark page does not start light.' },
      { q: 'Can I use it in a Next.js layout?', a: 'Yes. The file starts with the line use client, so a layout on the server can hand the theme to ThemeProvider. Without that line, Next.js stops at the functions in it.' },
      { q: 'Material UI has 24 heights. Which shadows do they get?', a: 'Four, for what they are used for: low ones for cards, the next for sticky bars, then menus, and the highest for dialogs. In dark mode a surface does not get lighter as it rises: its shadow has an edge that shows it.' },
    ],
  },
  {
    slug: 'mantine-theme-generator', title: 'Mantine theme generator', ...KIT_LOOKS['mantine-theme-generator'],
    description: 'Free Mantine theme generator: ten shades from your brand color, type, shadows and corners in one createTheme file, with a dark mode where all text reads.',
    intro: 'Your brand color in, a whole Mantine theme out: ten shades of it, a gray that goes with it, colors for success, warnings and errors, your type, corners and shadows, and a dark mode in the same gray.',
    uses: 'React apps with Mantine: Next.js, Vite, dashboards and internal tools.',
    scales: [['brand', 'brand'], ['vivid', 'vivid'], ['gray', 'gray'], ['dark', 'dark'], ['red', 'red'], ['success', 'green, teal'], ['warning', 'yellow, orange'], ['blue', 'blue']],
    steps: [type, 'Download the file and put it in your project, as theme.ts or theme.js: there is nothing in it that needs TypeScript.', 'Hand theme and resolver to MantineProvider. The first lines of the file show how.', 'Dark mode is on with setColorScheme("dark") from useMantineColorScheme. The design kit has the same file for the system setting.'],
    faq: [
      exact,
      { q: 'Why do buttons hardly change in dark mode?', a: 'Mantine decides once, for both modes, whether the text on a color is white or black. So the fill has to suit that text in both. Only a color so dark that it would fade into the page gets a lighter shade there.' },
      { q: 'What does cssVariablesResolver do?', a: 'createTheme has one set of colors for both modes. The resolver has what differs: the page, text, lines, the tints behind quiet buttons and alerts, and the shadows of dark mode. Without it dark mode still works, with less contrast in places.' },
      { q: 'Does it work with Mantine 8 or 7?', a: 'Yes, it is the same file for 9, 8 and 7.' },
      { q: 'What about a bright color, such as yellow?', a: 'Filled buttons and badges take it as it is, with black text. Ticks, outlines and links would be lost on white in it, so brand is a deeper shade. The color itself is there as vivid.' },
      { q: 'Which color names can I use?', a: 'All those of Mantine. Red is for errors, green and teal for success, yellow and orange for warnings, and blue for information, each made to go with yours. Grape, lime and the others stay as Mantine has them.' },
    ],
  },
  {
    slug: 'css-design-tokens', title: 'CSS design tokens generator', ...KIT_LOOKS['css-design-tokens'],
    description: 'Free CSS design tokens generator: colors by role, type, shadows, corners and motion as custom properties for light and dark mode. One file, no build step.',
    intro: 'Every choice behind an interface as CSS custom properties: colors by role, type, shadows, corners and motion. One file, no build step, for light and dark.',
    uses: 'Plain HTML and CSS, WordPress themes, web components.',
    names: roles,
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
