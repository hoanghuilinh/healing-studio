import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ShadowLoader } from './loader';

const description = 'Free CSS box-shadow generator: five smooth, layered shadows from one light, for light and dark mode. Export CSS, Tailwind 4, design tokens or an AI guide.';

export const metadata = pageMetadata({
  path: '/tools/shadow',
  title: 'CSS box-shadow generator: smooth, layered',
  description,
  image: '/og/shadow-tool.jpg',
  alt: 'Five cards, each higher off the page than the last',
  shared: {
    title: 'Smooth layered shadows for CSS and Tailwind',
    description: 'Five smooth shadows from one light, for light and dark mode. CSS, Tailwind, design tokens or an AI guide. Free, in your browser.',
  },
});

const STEPS = [
  'Start from a preset, then set the light, distance, softness and strength. Every level follows.',
  'Look at the five levels in light and in dark mode, or see them on cards, a menu and a dialog.',
  'Tint the shadow with a color close to your page for a natural look, and choose whether surfaces get a hairline edge.',
  'Download CSS, a Tailwind 4 theme, design tokens or an AI guide. Press any level to copy it.',
];

const FAQ = [
  { q: 'Why stack several shadows?', a: 'A single blur fades evenly, which no real light does. A tight layer grounds the surface and wider, fainter ones carry it away, so the shadow looks soft without going gray.' },
  { q: 'What happens in dark mode?', a: 'Shadows barely show on a dark page, so the dark set is about three times stronger and always black. With the hairline edge on, a faint light line marks each surface. Make raised surfaces lighter than the page too.' },
  { q: 'Does it work with Tailwind?', a: 'Yes. The export is a Tailwind 4 theme: shadow-xs, shadow-sm, shadow-md, shadow-lg and shadow-xl use your shadows, and change by themselves in dark mode.' },
  { q: 'What is the AI guide?', a: 'A short Markdown file with the values and the rules for using them. Give it to Claude, Cursor or another coding assistant, so it uses your shadows and does not make up new ones.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ShadowPage() {
  return (
    <ToolPage
      slug="shadow" name="shadows" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About shadows',
        text: <>
          One box-shadow looks like a gray smudge. Real shadows are dark and tight near the surface and fade as they
          spread. This tool stacks a few layers to do that, at five heights that all share one light.
        </>,
      }}
    >
      <ShadowLoader />
    </ToolPage>
  );
}
