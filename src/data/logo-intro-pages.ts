// Ready logo intros, each with its own page at /tools/logo-intro/<slug>. The page opens the tool
// with ?template=<slug>. Same shape as the showcase templates, as both are one tool.
import type { ShowcaseTemplate } from './showcase-templates';

export interface LogoIntroPage extends ShowcaseTemplate {
  /** Moments of the first scene shown side by side, in seconds. */
  frames: [number, number, number];
}

const scene = (template: 'logo-draw' | 'logo-pop' | 'logo-wipe' | 'logo-shine' | 'logo-blur' | 'logo-spin' | 'title', duration: number, title: string, subtitle = '', transition: 'cut' | 'fade' | 'slide' | 'zoom' = 'cut') =>
  ({ template, duration, title, subtitle, transition, frame: 'none' as const, image: template === 'title' ? -1 : 0 });

export const LOGO_INTRO_PAGES: LogoIntroPage[] = [
  {
    slug: 'youtube-intro-maker', title: 'YouTube intro maker',
    description: 'Free YouTube intro maker: your logo springs in on a moving gradient with your channel name under it. Export a 1920 by 1080 MP4. No sign-up, no watermark.',
    intro: 'Three seconds that say whose video this is: your logo springs in, your channel name rises under it, and the gradient behind keeps moving.',
    uses: 'YouTube videos, streams, online courses.',
    motion: { size: 'landscape', bg: 'aurora-gradient', chrome: 'light', ink: 'light', scenes: [scene('logo-pop', 3, 'Your channel', 'New videos every week')] },
    still: 2, frames: [0.25, 0.7, 2],
    faq: [
      { q: 'How long should a YouTube intro be?', a: 'Short. Three seconds is enough to read a name. Many channels first show what the video is about, and only then the intro.' },
      { q: 'Does it have sound?', a: 'No, the video is silent. Add music or a sound in your video editor, where you also place the intro.' },
      { q: 'Can I use it in CapCut, Premiere or DaVinci Resolve?', a: 'Yes. Export MP4 and put it on the timeline like any other clip.' },
    ],
  },
  {
    slug: 'logo-reveal-video', title: 'Logo reveal video maker',
    description: 'Free logo reveal video maker: your logo comes into focus on a soft gradient, then a light sweeps across it above your web address. MP4, WebM or GIF.',
    intro: 'A calm reveal in two parts: the logo comes into focus with your name, then a light sweeps across it above your web address.',
    uses: 'Presentations, product demos, event screens.',
    motion: { size: 'landscape', bg: 'silk-gradient', chrome: 'light', ink: 'light', scenes: [scene('logo-blur', 3, 'Your brand', 'A line about what you do'), scene('logo-shine', 2.5, 'yourbrand.com', '', 'fade')] },
    still: 2.3, frames: [0.3, 2, 4],
    faq: [
      { q: 'Which logo file is best?', a: 'An SVG stays sharp at every size. A PNG with a see-through background works too, if it is at least 1000 pixels wide.' },
      { q: 'Can I put it in PowerPoint or Keynote?', a: 'Yes, as an MP4. Set it to play by itself on the first slide.' },
      { q: 'Can I make the background plain?', a: 'It is always a gradient, but you can choose a quiet one, or make your own in the gradient tool and pick it here.' },
    ],
  },
  {
    slug: 'animated-logo-gif', title: 'Animated logo GIF maker',
    description: 'Free animated logo GIF maker: the lines of your SVG logo draw themselves, then fill in. A square GIF that loops, up to 720 pixels, made in your browser.',
    intro: 'The outlines of your logo draw themselves, the shape fills in, and it starts again. As a GIF it plays where video does not.',
    uses: 'README files, chat, slides, newsletters.',
    motion: { size: 'square', bg: 'glow-gradient', chrome: 'light', ink: 'light', scenes: [scene('logo-draw', 3, '')] },
    still: 2, frames: [0.5, 1, 2],
    faq: [
      { q: 'Why are the lines not drawn for my logo?', a: 'Lines can only be found in an SVG. A PNG or JPG is revealed from left to right instead. An SVG that only holds a picture has no lines either.' },
      { q: 'How do I keep the file small?', a: 'Choose the small or medium GIF size, make it short and pick a calm gradient: a GIF stores every frame, and soft moving colors take the most room. MP4 is many times smaller where it is accepted.' },
      { q: 'Can the background be see-through?', a: 'Not in this tool. The GIF includes its gradient.' },
    ],
  },
  {
    slug: 'video-outro-maker', title: 'Video outro maker',
    description: 'Free video outro maker: a 9:16 end card with your logo, name and web address on a moving gradient, for Reels, TikTok and Shorts. MP4, no watermark.',
    intro: 'An end card for vertical video: your logo wipes in with your name, then one line tells people what to do next.',
    uses: 'Reels, TikTok, YouTube Shorts, stories.',
    motion: { size: 'story', bg: 'melt-gradient', chrome: 'light', ink: 'light', scenes: [scene('logo-wipe', 2.5, 'Your brand', 'Thanks for watching'), scene('title', 2.5, 'Follow for more', 'yourbrand.com', 'zoom')] },
    still: 2, frames: [0.4, 2, 4.2],
    faq: [
      { q: 'Will the app cover my text?', a: 'Apps lay buttons over the right side and the bottom of a vertical video. The logo and the words sit in the middle, away from both.' },
      { q: 'How do I make it 16:9 for YouTube?', a: 'Choose 16:9 under Shape. Everything moves into place by itself.' },
      { q: 'How long should an outro be?', a: 'Two to five seconds in a short video. For the end screen of a long YouTube video, make it at least five, because that is the shortest an end screen can be.' },
    ],
  },
];

export const logoIntroPageBySlug = (slug: string | null | undefined) => LOGO_INTRO_PAGES.find((t) => t.slug === slug);
