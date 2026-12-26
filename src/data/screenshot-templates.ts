// Ready starting points for the screenshot studio, each with its own page at
// /tools/screenshot/<slug>. The page opens the tool with ?template=<slug>.
import type { Shot } from '@/tools/screenshot/compose';

export interface ScreenshotTemplate {
  slug: string;
  /** Short name, for links and the page heading. */
  name: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  /** Settings the template sets; the rest keep the person's own. */
  shot: Partial<Shot>;
  /** What the example picture shows: a screenshot of the gradient tool, or the Healing Studio logo. */
  sample: 'screenshot' | 'logo';
  faq: { q: string; a: string }[];
}

export const SCREENSHOT_TEMPLATES: ScreenshotTemplate[] = [
  {
    slug: 'open-graph-image-maker',
    name: 'Open Graph image',
    title: 'Open Graph image maker',
    description: 'Free Open Graph image maker: your logo and title on a gradient, exported at 1200×630 for link previews on X, LinkedIn, Facebook, Slack and iMessage.',
    intro: 'The picture that shows when someone shares your link. Add your logo and a title, pick a gradient, and download a 1200×630 PNG ready for the og:image tag.',
    uses: 'Blog posts, product pages, docs and landing pages that get shared.',
    shot: { mode: 'social', size: 'og', align: 'left', ink: 'light', bg: 'aurora-gradient', title: 'Ship your best work', subtitle: 'A free set of design tools in your browser' },
    sample: 'logo',
    faq: [
      { q: 'What size should an Open Graph image be?', a: '1200×630 pixels, a ratio of about 1.91 to 1. X, LinkedIn, Facebook and Slack all crop well from that size. This template exports exactly that.' },
      { q: 'How do I use it on my site?', a: 'Download the PNG, put it on your site, and point the og:image meta tag at its full address. Add twitter:card with summary_large_image for the large preview on X.' },
      { q: 'Can I use an SVG logo?', a: 'Yes. SVG, PNG, JPG and WebP all work. SVG files are cleaned of scripts and outside links before they are drawn, and never leave your device.' },
    ],
  },
  {
    slug: 'dribbble-shot-mockup',
    name: 'Dribbble shot',
    title: 'Dribbble shot mockup',
    description: 'Free Dribbble shot mockup: put your UI screenshot in a browser frame on a gradient, with rounded corners and a soft shadow, at 1600×1200.',
    intro: 'Turn a plain screenshot into a shot worth posting. Your design sits in a browser frame on a gradient, with a soft shadow, at Dribbble\u2019s 1600×1200 size.',
    uses: 'Dribbble and Behance shots, case studies and portfolio covers.',
    shot: { mode: 'screenshot', size: 'dribbble', frame: 'browser', chrome: 'light', padding: 40, radius: 30, shadow: 55, bg: 'mesh-gradient' },
    sample: 'screenshot',
    faq: [
      { q: 'What size is a Dribbble shot?', a: '1600×1200 pixels (4:3). This template exports at that size; switch to X post or LinkedIn post for other places.' },
      { q: 'Can I remove the browser frame?', a: 'Yes. Choose None for just rounded corners and a shadow, or Phone for a mobile screen.' },
      { q: 'Is my screenshot uploaded?', a: 'No. It is drawn in your browser and never leaves your device.' },
    ],
  },
  {
    slug: 'product-hunt-gallery-image',
    name: 'Product Hunt gallery image',
    title: 'Product Hunt gallery image maker',
    description: 'Free Product Hunt gallery image maker: a line about your product above its screenshot, in a frame on a gradient, exported at 1270×760.',
    intro: 'People skim a launch page, so let each picture say one thing: a line on top, your screenshot below it, a gradient behind. It comes out at 1270×760, the size Product Hunt recommends.',
    uses: 'The gallery of a Product Hunt launch, and the posts that point to it.',
    shot: {
      mode: 'screenshot', size: 'product-hunt', frame: 'browser', chrome: 'light', heading: true, padding: 10, radius: 30, shadow: 55, ink: 'light', bg: 'kasane-gradient',
      title: 'Gradients in one click', subtitle: 'Pick a style, change the colors, download',
    },
    sample: 'screenshot',
    faq: [
      { q: 'What size is a Product Hunt gallery image?', a: 'Product Hunt recommends 1270×760 pixels, and this template exports exactly that. The logo beside your product\u2019s name is a file of its own, 240×240.' },
      { q: 'Can the whole gallery look alike?', a: 'Yes. Your settings stay: press Replace for the next screenshot, change the line above it, and download again.' },
      { q: 'Does it work for a mobile app?', a: 'Yes. Add a screenshot taken on a phone, and the browser frame turns into a phone by itself.' },
    ],
  },
  {
    slug: 'app-screenshot-mockup',
    name: 'App screenshot',
    title: 'App screenshot mockup',
    description: 'Free app screenshot mockup: your mobile screen in a phone frame on a gradient, exported as a 1080×1920 story or a square post.',
    intro: 'Show a mobile screen the way people see it: in a phone with a camera island, on a gradient. Exported as a 1080×1920 story, ready for Instagram or an App Store teaser.',
    uses: 'Instagram and LinkedIn stories, launch posts and app teasers.',
    shot: { mode: 'screenshot', size: 'story', frame: 'phone', chrome: 'dark', padding: 45, shadow: 60, bg: 'melt-gradient' },
    sample: 'screenshot',
    faq: [
      { q: 'Which screenshots work best?', a: 'A screenshot taken on a phone, taller than it is wide. Wide screenshots work too, the phone simply turns sideways.' },
      { q: 'Can I make a square post instead?', a: 'Yes. Choose Square under Size for 1080×1080, or X post for 1600×900.' },
      { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark.' },
    ],
  },
  {
    slug: 'twitter-header-maker',
    name: 'X header',
    title: 'X (Twitter) header maker',
    description: 'Free X and Twitter header maker: a gradient banner with your name and a line, exported at 1500×500.',
    intro: 'A header for your X profile in a minute: a gradient, your name or product, and one line about what you do, at 1500×500.',
    uses: 'X profiles for people, products and teams.',
    shot: { mode: 'social', size: 'x-header', align: 'center', ink: 'light', bg: 'flow-gradient', title: 'Designing calm interfaces', subtitle: 'Product designer, writing about craft' },
    sample: 'logo',
    faq: [
      { q: 'What size is an X header?', a: '1500×500 pixels (3:1). Your profile picture covers part of the lower left, so centered text is safest.' },
      { q: 'Do I need a logo?', a: 'No. The logo is optional; a title and a line on a gradient work well on their own.' },
      { q: 'Can I add a small credit?', a: 'Only if you want: "Made with Healing Studio" is off unless you tick it.' },
    ],
  },
  {
    slug: 'linkedin-banner-maker',
    name: 'LinkedIn banner',
    title: 'LinkedIn banner maker',
    description: 'Free LinkedIn banner maker: a gradient cover with your logo and headline, exported at 1584×396.',
    intro: 'A LinkedIn cover that looks designed: your logo, a headline and a gradient, sized at 1584×396 for profiles and company pages.',
    uses: 'LinkedIn profiles, company pages and event covers.',
    shot: { mode: 'social', size: 'linkedin-cover', align: 'left', ink: 'light', bg: 'silk-gradient', title: 'We build tools for designers', subtitle: 'Free, open source, in your browser' },
    sample: 'logo',
    faq: [
      { q: 'What size is a LinkedIn banner?', a: '1584×396 pixels (4:1) for a personal profile. Keep the left part calm: your photo sits over it.' },
      { q: 'Can I make a YouTube banner too?', a: 'Yes. Choose YouTube banner under Size for 2560×1440.' },
      { q: 'Does my logo stay private?', a: 'Yes. It is read and drawn in your browser and never sent anywhere.' },
    ],
  },
];

export const templateBySlug = (slug: string | null | undefined) => SCREENSHOT_TEMPLATES.find((t) => t.slug === slug);
