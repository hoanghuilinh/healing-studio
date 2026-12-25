import { Link } from '@/components/link';
import { ToolPage } from '@/components/tool-page';
import { STYLES } from '@/data/styles';
import { pageMetadata } from '@/lib/seo';
import { StudioLoader } from './studio-loader';

const description = 'Free gradient generator with 34 styles, from mesh and aurora to waves and grain. Set your colors, then export PNG up to 5K, SVG, CSS or video. Open source.';

export const metadata = { ...pageMetadata({
  path: '/tools/gradient',
  title: 'Gradient generator: mesh, aurora and more',
  description,
  image: '/og/gradient-tool.jpg',
  alt: 'Gradient generator over a violet aurora gradient',
  shared: {
    title: 'Gradient generator',
    description: '34 styles, from mesh and aurora to waves and grain. Export PNG up to 5K, CSS or video. Free and open source.',
  },
}), other: {
  // What Claude reads when it looks for a tool like this one.
  'claude:search': 'A free, open source gradient builder where you pick a style from a visual grid, set colors with draggable rings or a stop bar, and fine-tune with a few sliders. 34 WebGL styles such as flow, mesh, aurora, waves and conic, plus a gallery and palettes. Exports PNG images up to 5K, CSS and video, saves favorites, and shares links. Similar to a mesh gradient generator.',
} };

const STEPS = [
  'Pick a style: soft blends, lines, shapes or whole scenes.',
  'Choose a palette, or press a color to edit it. Drag the rings on the canvas to move each color.',
  'Shape the picture with the sliders, then press play on the canvas to see it move.',
  'Press Export: PNG, JPG or WebP up to 5K, SVG, CSS, HTML, React, JSON or a looping video.',
];

const FAQ = [
  { q: 'Is the gradient generator free?', a: 'Yes. Every style and every export size is free, with no sign-up and no watermark. The code is open source under the MIT license.' },
  { q: 'Do my colors or files leave my device?', a: 'No. Everything is drawn in your browser with WebGL. Your saved gradients stay in this browser only.' },
  { q: 'Can I use the gradients in commercial work?', a: 'Yes. What you export is yours to use in any project, paid or not.' },
  { q: 'What is a 16-bit PNG and when do I need one?', a: 'Rang, Melt and Kasane can export PNG with 16 bits per channel. Smooth ramps then stay free of banding when you edit the file in Photoshop or Figma.' },
  { q: 'Can I get the gradient as code?', a: 'Yes. The Code tab gives CSS to copy, plus a ready HTML page, a React component and JSON with every color and dial.' },
];

export default function GradientTool() {
  return (
    <ToolPage
      slug="gradient" name="gradient generator" description={description} poster="/gradients/flow-gradient.webp" steps={STEPS} faq={FAQ}
      about={{
        title: 'About the gradient generator', how: 'How to make a gradient',
        text: <>
          Healing Studio makes gradient backgrounds for websites, slides, wallpapers and social posts. Choose from {STYLES.length} styles,
          from mesh and aurora to waves, grain and the Pro styles Rang, Melt and Kasane. It is free, runs in your browser and needs no account.
        </>,
        more: (
          <p className="mt-6 text-[0.9375rem]">
            <Link href="/gradients" className="font-semibold underline underline-offset-4">Browse all {STYLES.length} styles</Link>
            <span className="text-muted-foreground"> with examples and tips.</span>
          </p>
        ),
      }}
    >
      <StudioLoader />
    </ToolPage>
  );
}
