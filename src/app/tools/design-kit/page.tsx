import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { DesignKitLoader } from './loader';

const description = 'Free design token generator: colors, type, shadows, corners and motion in one CSS file or Tailwind 4 theme, light and dark, with a guide for AI assistants.';

export const metadata = pageMetadata({
  path: '/tools/design-kit',
  title: 'Design token generator: CSS and Tailwind',
  description,
  image: '/og/design-kit-tool.jpg',
  alt: 'The same small interface in light and in dark, made with one design kit',
  shared: {
    title: 'One design kit: colors, type, shadows and motion',
    description: 'Colors by role, type, shadows, corners and motion in one CSS file or Tailwind theme, with a guide for AI coding assistants. Free, in your browser.',
  },
});

const STEPS = [
  'Type your brand color, or choose a ready-made one. Then choose type, shadows and motion. What you made in Color scales, Type scale, Shadows or Easing is there as Yours.',
  'Set how round the corners are, and try the sample in light and in dark: open the menu, flip the switch, send the report.',
  'Say how your site turns dark mode on: by the system setting or with a dark class.',
  'Download all in a ZIP: CSS, a Tailwind 4 theme, themes for shadcn/ui, daisyUI, Bootstrap, Material UI and Mantine, the loader, sounds if you chose them, and DESIGN.md, the guide for your coding assistant.',
];

const FAQ = [
  { q: 'What is a color by role?', a: 'A name for the job, such as page, ink, line or primary, in place of a step such as blue-600. Each role knows its color in light and in dark, so your code names the job once and both modes work.' },
  { q: 'How do I use it with Claude Code or Cursor?', a: 'Put DESIGN.md in your project and mention it in CLAUDE.md or AGENTS.md. It lists every variable, what it is for and the rules, so the assistant uses your kit and does not make up new values.' },
  { q: 'Does it work with my component library?', a: 'With shadcn/ui, daisyUI, Bootstrap, Material UI and Mantine, yes. Choose yours under Export: the file has your colors and corners under the names its components read, for light and dark. The line under Format says where it goes.' },
  { q: 'Are the buttons exactly my brand color?', a: 'Yes, when white text reads on it, or when it is so bright that black text does. For the colors between, buttons take a darker shade of it, so that their white text reads. The line under the field says which it is.' },
  { q: 'What is Yours?', a: 'Your last work in Color scales, Type scale, Shadows, Easing and the others, kept in this browser. It is there once you have made something in that tool. Nothing is sent anywhere.' },
  { q: 'Are my fonts in it?', a: 'Their names are, in --font-text and --font-heading. Load the fonts on your site the way you do now, with next/font or @font-face: the kit holds no font files.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function DesignKitPage() {
  return (
    <ToolPage
      slug="design-kit" name="design kit" description={description} steps={STEPS} faq={FAQ} examples="By file"
      about={{
        title: 'About the design kit',
        text: <>
          Colors, type, shadows, corners and motion decide how an interface feels, and they work best when they are chosen
          together. This tool puts them side by side in a working sample, then gives you one file with all of them.
        </>,
      }}
    >
      <DesignKitLoader />
    </ToolPage>
  );
}
