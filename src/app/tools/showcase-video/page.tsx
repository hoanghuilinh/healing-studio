import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ShowcaseLoader } from './loader';

const description = 'Free showcase video maker: your screenshots as a short video with smooth motion, titles and a moving gradient. MP4, WebM or GIF, in 16:9, square or story.';

export const metadata = pageMetadata({
  path: '/tools/showcase-video',
  title: 'Showcase video maker: screenshots to video',
  description,
  image: '/og/showcase-video-tool.jpg',
  alt: 'A frame of a showcase video on a gradient',
  shared: {
    description: 'Your screenshots and designs as a short video with titles and a moving gradient. MP4, WebM or GIF. Free, in your browser.',
  },
});

const STEPS = [
  'Add your screenshots or designs: drop them on the page, paste them, or press Add picture. Each one gets a scene, in a frame that fits it.',
  'Build the scenes: each has a motion (rise, slow zoom, scroll, tilt or a title card), a picture, a title and a length.',
  'Pick how each scene comes in (fade, slide, zoom or cut), the shape of the video and the moving gradient behind it.',
  'Press Export video for MP4 or WebM at 1920×1080, 1080×1080 or 1080×1920, or a looping GIF for docs and email.',
];

const FAQ = [
  { q: 'What can I make with it?', a: 'Launch videos, product walkthroughs, portfolio reels and short clips of new features: anything that starts as screenshots or designs.' },
  { q: 'Can I show a whole page?', a: 'Yes. Add a screenshot of all of it and pick the Scroll motion: the page scrolls from its top to its end inside the frame. In the other motions the frame shows its first screen.' },
  { q: 'Which formats can I export?', a: 'MP4 (H.264 where your browser has it) and WebM at 30 fps, drawn frame by frame so no frame is ever dropped, or a looping GIF at 15 fps for README files, docs and email.' },
  { q: 'How long does exporting take?', a: 'Usually less than the length of the video. Browsers without WebCodecs record in real time instead, which takes as long as the video.' },
  { q: 'Are my pictures uploaded?', a: 'No. Everything is drawn in your browser and your pictures never leave your device. Only the scene settings are kept, on this device.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ShowcaseVideoPage() {
  return (
    <ToolPage
      slug="showcase-video" name="showcase video maker" description={description} steps={STEPS} faq={FAQ} examples="Templates"
      about={{
        title: 'About the showcase video maker',
        text: <>
          Turn screenshots and designs into a short video: each scene moves its picture in its own way, titles
          rise in line by line, and a gradient from the gradient generator moves behind it all.
        </>,
      }}
    >
      <ShowcaseLoader />
    </ToolPage>
  );
}
