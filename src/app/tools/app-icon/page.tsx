import { preload } from 'react-dom';
import { ToolPage } from '@/components/tool-page';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { pageMetadata } from '@/lib/seo';
import { GRADIENT_TOOL } from '@/components/site-header';
import { AppIconLoader } from './loader';

const description = 'Free favicon and app icon generator: your logo on a gradient as favicon.ico and every web, iOS, Android and macOS size, in one ZIP. Nothing is uploaded.';

export const metadata = pageMetadata({
  path: '/tools/app-icon',
  title: 'Favicon and app icon generator',
  description,
  image: '/og/app-icon-tool.jpg',
  alt: 'App icons on gradients',
  shared: {
    description: 'Your logo on a gradient, as favicon.ico and every iOS, Android, macOS and web icon size. Free, in your browser.',
  },
});

const STEPS = [
  'Drop your logo on the page, paste it, or press Choose logo. No logo yet? Type one to three letters.',
  'Pick a gradient or a pattern as the background, then the size and color of your logo.',
  'Choose the shape for favicons and web icons: squircle, rounded, circle or square. Add a glass sheen if you like.',
  'Press Download all for one ZIP with favicon.ico, web, iOS, Android and macOS icons, plus the HTML to paste in your page.',
];

const FAQ = [
  { q: 'What is in the ZIP?', a: 'favicon.ico (16, 32 and 48 px), icon-192, icon-512 and a maskable icon with their site.webmanifest, apple-touch-icon and the HTML link tags; the 512 Play Store icon and the Android adaptive icon in layers, with plain launcher icons for each density; the 1024 iOS App Store icon and macOS icons from 16 to 1024 on Apple\u2019s grid, each in a folder that Xcode takes as it is.' },
  { q: 'Can I paste my logo from Figma?', a: 'Yes. Right-click it in Figma, choose Copy/Paste as, then Copy as SVG, and press Cmd/Ctrl+V here. The code that an icon site copies for you works the same way.' },
  { q: 'Why is the iOS icon square?', a: 'iOS and the Play Store cut the rounded shape themselves. A square, edge to edge icon is what they ask for; the preview shows the shape people will see.' },
  { q: 'Can I use the gradient I made?', a: `Yes. The gradient you last made in the gradient generator (${GRADIENT_TOOL}) is first in the list of backgrounds.` },
  { q: 'Is my logo uploaded?', a: 'No. Everything is drawn in your browser and your logo never leaves your device.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function AppIconPage() {
  // Its first backgrounds load with the page.
  for (const b of BACKGROUNDS.slice(0, 2)) if (b.thumb) preload(b.thumb, { as: 'image' });
  return (
    <ToolPage
      slug="app-icon" name="favicon and app icon generator" description={description} steps={STEPS} faq={FAQ} examples="By platform"
      about={{
        title: 'About the favicon and app icon generator', how: 'How to make one',
        text: <>
          Turn a logo into every icon a website or app needs, on a gradient background from the gradient generator.
          One download gives you the favicon, the web manifest icons and the iOS, Android and macOS sizes.
        </>,
      }}
    >
      <AppIconLoader />
    </ToolPage>
  );
}
