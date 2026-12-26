import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { WallpaperLoader } from './loader';

const description = 'Free gradient wallpaper maker: pick a gradient and download it for iPhone, Android, iPad, MacBook, 4K and ultrawide at once, each drawn at its exact size.';

export const metadata = pageMetadata({
  path: '/tools/wallpaper',
  title: 'Gradient wallpaper maker: phone and desktop',
  description,
  image: '/og/wallpaper-tool.jpg',
  alt: 'The same gradient as wallpaper on a computer, a tablet and a phone',
  shared: {
    title: 'Gradient wallpaper maker for every screen',
    description: 'One gradient as a matching wallpaper for your phone, tablet and computer, each at its exact size. Free, in your browser.',
  },
});

const STEPS = [
  'Pick one of 34 gradients or a pattern, press Shuffle, or use the one you made in the gradient or Patterns tool.',
  'Drag Moment to choose a moment of a gradient that moves, and Darken if your icons need more contrast.',
  'Tick the screens you have. This device is already on the list at its own size.',
  'Download one picture, or all of them in a ZIP. On a phone, the share button also sends them to Photos or another app.',
];

const FAQ = [
  { q: 'Are the wallpapers cropped?', a: 'No. The gradient is drawn again at each screen\u2019s own shape and size, so a phone gets a tall composition and an ultrawide a wide one.' },
  { q: 'Which sizes are included?', a: 'iPhone, Android phones in Full HD+ and Quad HD+, iPad 11 and 13 inch, Android tablets, MacBook Pro 14 inch, Full HD, Quad HD, 4K and 3440×1440 ultrawide, plus the screen you are on.' },
  { q: 'JPG or PNG?', a: 'JPG looks the same on a screen and is much smaller. Choose PNG to edit the picture further.' },
  { q: 'How do I get it into Photos on my iPhone?', a: 'Open this page on the iPhone, press the share button beside Download and choose Save Image. A download goes to the Files app.' },
  { q: 'Can I use my own colors?', a: 'Yes. Make the gradient in the gradient tool, then open this page: it is first in the list as Your gradient.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function WallpaperPage() {
  return (
    <ToolPage
      slug="wallpaper" name="wallpapers" description={description} steps={STEPS} faq={FAQ} examples="By screen"
      about={{
        title: 'About the wallpapers',
        text: <>
          One gradient for your phone, tablet and computer, so they look like a set. Each picture is drawn at the exact
          size of its screen, so nothing is stretched or cut off.
        </>,
      }}
    >
      <WallpaperLoader />
    </ToolPage>
  );
}
