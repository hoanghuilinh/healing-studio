// Ready starting points for the showcase video, each with its own page at
// /tools/showcase-video/<slug>. The page opens the tool with ?template=<slug>.
import { VIDEO_SIZES, newScene, type Motion, type Scene } from '@/lib/motion/model';

export interface ShowcaseTemplate {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  /** The video the template starts from. Scenes have no ids here: they are made in the browser (motionOf). */
  motion: Omit<Motion, 'scenes'> & { scenes: Partial<Scene>[] };
  /** Seconds into the video of the example picture. */
  still: number;
  faq: { q: string; a: string }[];
}

export const SHOWCASE_TEMPLATES: ShowcaseTemplate[] = [
  {
    slug: 'product-launch-video',
    title: 'Product launch video maker',
    description: 'Free product launch video maker: your screenshots in a short video with titles, smooth motion and a moving gradient. MP4 for X and LinkedIn, no sign-up.',
    intro: 'A launch post that moves: a title card with your product name, then your best screens rising in one by one, each with a line about what it does.',
    uses: 'Launch posts on X, LinkedIn and Product Hunt, and the top of a landing page.',
    motion: {
      size: 'landscape', bg: 'aurora-gradient', chrome: 'light', ink: 'light',
      scenes: [
        { template: 'title', duration: 2.5, title: 'Meet your product', subtitle: 'Launching today', transition: 'cut' },
        { template: 'rise', duration: 3, image: 0, title: 'Everything in one place', transition: 'fade' },
        { template: 'tilt', duration: 3, image: 1, title: 'Fast by default', transition: 'slide' },
        { template: 'title', duration: 2, title: 'Try it free', subtitle: 'yourproduct.com', transition: 'zoom' },
      ],
    },
    still: 4,
    faq: [
      { q: 'How long should a launch video be?', a: 'Ten to fifteen seconds is plenty for X and LinkedIn: people decide in the first few. This template is 10.5 seconds; change any scene\u2019s length.' },
      { q: 'Which format should I post?', a: 'MP4. It plays everywhere and is the smallest at the same quality. Use the 16:9 shape for posts and 9:16 for stories.' },
      { q: 'Do my screenshots leave my device?', a: 'No. The video is drawn and encoded in your browser.' },
    ],
  },
  {
    slug: 'app-walkthrough-video',
    title: 'App walkthrough video maker',
    description: 'Free app walkthrough video maker: phone screenshots scroll and rise in a phone frame on a gradient, as a 9:16 story or a 16:9 video. MP4, WebM or GIF.',
    intro: 'Show how your app works in a few seconds: each screen appears in a phone, long screens scroll from top to bottom, and a title says what is happening.',
    uses: 'App Store previews, Instagram and TikTok stories, onboarding emails and README files.',
    motion: {
      size: 'story', bg: 'melt-gradient', chrome: 'dark', ink: 'light',
      scenes: [
        { template: 'rise', duration: 3, image: 0, frame: 'phone', title: 'Sign up in seconds', transition: 'cut' },
        { template: 'scroll', duration: 4, image: 1, frame: 'phone', title: 'Everything on one screen', transition: 'slide' },
        { template: 'rise', duration: 3, image: 2, frame: 'phone', title: 'Share it anywhere', transition: 'slide' },
      ],
    },
    still: 1.6,
    faq: [
      { q: 'How do I show a long screen?', a: 'Use the Scroll motion with a tall screenshot: it scrolls from the top to the bottom inside the phone over the scene\u2019s length.' },
      { q: 'Can I make a GIF for my README?', a: 'Yes. Choose GIF under Export as: it loops forever and stays at most 720 pixels on the longest side to keep the file small.' },
      { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark.' },
    ],
  },
  {
    slug: 'portfolio-reel-maker',
    title: 'Portfolio reel maker',
    description: 'Free portfolio reel maker for designers: your work in a short video with slow zooms, tilts and titles on a gradient. Square or 16:9, MP4, in your browser.',
    intro: 'Your best work, one piece after another: slow zooms and gentle tilts give each design a moment, with its name rising in above it.',
    uses: 'Dribbble and Behance, LinkedIn posts, the top of a portfolio site and job applications.',
    motion: {
      size: 'square', bg: 'silk-gradient', chrome: 'light', ink: 'light',
      scenes: [
        { template: 'title', duration: 2, title: 'Selected work', subtitle: '2026', transition: 'cut' },
        { template: 'kenburns', duration: 3, image: 0, frame: 'none', title: 'Brand system', transition: 'fade' },
        { template: 'tilt', duration: 3, image: 1, frame: 'none', title: 'Logo construction', transition: 'zoom' },
        { template: 'kenburns', duration: 3, image: 2, frame: 'none', title: 'App icon', transition: 'fade' },
      ],
    },
    still: 3.6,
    faq: [
      { q: 'Which shape suits a portfolio?', a: 'Square (1:1) shows well on LinkedIn and Instagram feeds; 16:9 suits a website header or Behance.' },
      { q: 'Can I use pictures from the other tools?', a: 'Yes. Download from the screenshot studio, logo grid or app icon maker, then add them here: they keep their quality.' },
      { q: 'Are my designs uploaded?', a: 'No. Everything stays in your browser.' },
    ],
  },
];

/** A picture of its video, twice as wide as the page shows it: the example, or one of the frames of a logo intro, from 1 on (scripts/capture-images.mjs). */
export function videoImage(tool: 'showcase' | 'logo-intro', t: ShowcaseTemplate, frame = 0) {
  const { w, h } = VIDEO_SIZES[t.motion.size], width = frame ? 640 : t.motion.size === 'story' ? 720 : 960;
  return { src: `/tools/${tool}-${t.slug}${frame ? `-${frame}` : ''}.webp`, width, height: Math.round((h * width) / w) };
}

/** The template's video, with fresh scene ids (browser only). */
export const motionOf = (t: ShowcaseTemplate): Motion => ({ ...t.motion, scenes: t.motion.scenes.map((x) => newScene(x)) });

export const showcaseTemplateBySlug = (slug: string | null | undefined) => SHOWCASE_TEMPLATES.find((t) => t.slug === slug);
