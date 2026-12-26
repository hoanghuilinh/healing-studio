import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { LoaderLoader } from './loader';

const description = 'Free loading spinner generator: 12 loaders in your color, size and speed, as an animated SVG, HTML and CSS, a React component or a GIF. No library needed.';

export const metadata = pageMetadata({
  path: '/tools/loader',
  title: 'Loading spinner generator: CSS, SVG, GIF',
  description,
  image: '/og/loader-tool.jpg',
  alt: 'Twelve loading animations in a grid',
  shared: {
    title: 'Loading spinners as SVG, CSS, React or GIF',
    description: '12 loaders in your color, size and speed, as an animated SVG, HTML and CSS, a React component or a looping GIF. Free, in your browser.',
  },
});

const STEPS = [
  'Pick a loader from the list. Each one moves, so you can compare them side by side.',
  'Set its color, size, weight and speed, and how many parts it has.',
  'See it on white, on black, in a button and in a card.',
  'Download an animated SVG, HTML with CSS, a React component or a GIF that loops exactly.',
];

const FAQ = [
  { q: 'Which format should I use?', a: 'On a website, HTML or React: the loader then takes the text color around it. In an img tag, SVG. In slides, email and chat, where nothing else moves, GIF.' },
  { q: 'Does it need JavaScript or a library?', a: 'No. The movement is CSS inside the file, so it keeps going even while your page is busy with scripts.' },
  { q: 'What about people who prefer less motion?', a: 'The parts hold still and the loader fades gently instead, by the prefers-reduced-motion setting. It still says that something is happening.' },
  { q: 'When should I show a loader?', a: 'When a wait is likely to pass about half a second. For anything longer than ten seconds, show progress or say what is happening, because an endless loop looks stuck.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function LoaderPage() {
  return (
    <ToolPage
      slug="loader" name="loaders" description={description} steps={STEPS} faq={FAQ} examples="All loaders"
      about={{
        title: 'About loaders',
        text: <>
          A loader says one thing: this is working, stay a moment. Pick one of twelve, set it to match your interface
          and take it as a small file that needs no script.
        </>,
      }}
    >
      <LoaderLoader />
    </ToolPage>
  );
}
