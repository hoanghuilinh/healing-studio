import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { EasingLoader } from './loader';

const description = 'Free CSS easing generator: draw a cubic-bezier or set a spring and watch it on real menus and dialogs. Export CSS, Tailwind 4, Motion, SwiftUI or an AI guide.';

export const metadata = pageMetadata({
  path: '/tools/easing',
  title: 'Cubic-bezier and spring generator for CSS',
  description,
  image: '/og/easing-tool.jpg',
  alt: 'Three easing curves: enter, exit and move',
  shared: {
    title: 'CSS easing and spring generator',
    description: 'Curves and springs, played on real menus, dialogs and switches. CSS, Tailwind, Motion, SwiftUI or an AI guide. Free, in your browser.',
  },
});

const STEPS = [
  'Start from a preset, from Calm to Playful. It sets all three motions.',
  'Pick Enter, Exit or Move, then drag the handles of its curve, or switch to a spring and set the bounce.',
  'Watch the menu, dialog, toast, switch, tabs and list. Slow them down to see the detail.',
  'Download CSS, a Tailwind 4 theme, transitions for Motion, SwiftUI animations or an AI guide.',
];

const FAQ = [
  { q: 'How can CSS play a spring?', a: 'With linear(), which takes a list of points. This tool works out the spring and keeps only the points it needs, so no JavaScript library is required. It works in Chrome and Edge 113, Firefox 112, Safari 17.2 and later.' },
  { q: 'How long should an animation take?', a: 'Most interface motion feels right between 100 and 300 ms. Large things, such as a full-screen sheet, can take longer. Exits should be shorter than entrances.' },
  { q: 'What about people who prefer less motion?', a: 'The CSS export has a prefers-reduced-motion rule that makes every animation end at once. In this tool the samples wait for you to press Play.' },
  { q: 'Which springs does the export use?', a: 'Motion and SwiftUI get a real spring, as stiffness, damping and mass, so it can be interrupted midway. CSS and Tailwind get the same shape as linear().' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function EasingPage() {
  return (
    <ToolPage
      slug="easing" name="easing" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About easing',
        text: <>
          A whole interface needs only three motions: one for things that appear, one for things that leave and one for
          things that move in place. Set each as a curve or a spring, and see them on parts you know.
        </>,
      }}
    >
      <EasingLoader />
    </ToolPage>
  );
}
