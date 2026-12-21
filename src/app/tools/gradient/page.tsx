import type { Metadata } from 'next';
import { StudioLoader } from './studio-loader';

const description = 'Free, open source gradient generator. Pick from 34 styles such as mesh, aurora, waves and grain, set your colours, then export PNG up to 5K (16-bit for Pro styles), SVG, CSS or video.';

export const metadata: Metadata = {
  title: 'Gradient generator · Healing Studio',
  description,
  alternates: { canonical: '/tools/gradient' },
  openGraph: {
    title: 'Gradient generator · Healing Studio',
    description: '34 styles, from mesh and aurora to waves and grain. Export PNG up to 5K, CSS or video. Free and open source.',
    url: '/tools/gradient',
    images: [{ url: '/og/gradient-tool.jpg', width: 1200, height: 630, alt: 'Gradient generator over a violet aurora gradient' }],
  },
};

export default function GradientTool() {
  return <StudioLoader />;
}
