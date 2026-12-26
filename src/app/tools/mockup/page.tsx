import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { MockupLoader } from './loader';

const description = 'Free mockup generator: your designs on a phone, laptop, tablet, poster or business card, tilted in 3D on a gradient. Export PNG, JPG or WebP. No sign-up.';

export const metadata = pageMetadata({
  path: '/tools/mockup',
  title: 'Mockup generator: phone, laptop, poster',
  description,
  image: '/og/mockup-tool.jpg',
  alt: 'A laptop and a phone in 3D on a gradient',
  shared: {
    title: 'Mockup generator: phone, laptop and poster mockups',
    description: 'Your designs on a phone, laptop, tablet, poster or business card, tilted in real 3D on a gradient. Free, in your browser.',
  },
});

const STEPS = [
  'Pick a scene: a phone, two phones, a laptop, a tablet, a poster, business cards or a browser window.',
  'Add your screenshots or designs: drop them on the page, paste them, or press Add picture. With a laptop and a phone in the scene, each gets the picture of its own shape.',
  'Turn, tilt and spin the devices in 3D, set the depth and the shadow, and choose the device color and the gradient behind.',
  'Download PNG, JPG or WebP, copy it, or send it to the showcase video maker.',
];

const FAQ = [
  { q: 'Can I use these mockups in my portfolio or for clients?', a: 'Yes. The devices are drawn by Healing Studio, not photographed, so there is no photo license to check and no credit to give.' },
  { q: 'Which screenshots fit best?', a: 'Phone screenshots for the phone and tablet scenes, desktop screenshots for the laptop and browser. Pictures are cropped to fill the screen from the top.' },
  { q: 'Are my designs uploaded?', a: 'No. Everything is drawn in your browser and your pictures never leave your device.' },
  { q: 'How large is the export?', a: 'Up to 2000 by 1500 pixels for 4:3, with 16:9, square and 4:5 for posts.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function MockupPage() {
  return (
    <ToolPage
      slug="mockup" name="mockup generator" description={description} steps={STEPS} faq={FAQ} examples="Scenes"
      about={{
        title: 'About the mockup studio',
        text: <>
          Show your work the way people will see it: on a phone, a laptop, a tablet, a framed poster or business cards,
          turned and tilted in real 3D perspective with a soft shadow, on a gradient from the gradient generator.
        </>,
      }}
    >
      <MockupLoader />
    </ToolPage>
  );
}
