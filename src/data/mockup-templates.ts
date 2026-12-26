// Pages for the mockup studio's scenes, at /tools/mockup/<slug>. The page opens the tool with
// ?template=<slug>, which picks the scene. Devices are drawn, not photographed: generic shapes,
// so the pages name no brand.
const faqCommon = [
  { q: 'Can I use the mockup for clients and in my portfolio?', a: 'Yes. The device is drawn by Healing Studio, not photographed, so there is no photo license to check and no credit to give.' },
  { q: 'Are my designs uploaded?', a: 'No. Everything is drawn in your browser and your pictures never leave your device.' },
];

export interface MockupTemplate {
  slug: string;
  scene: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  faq: { q: string; a: string }[];
}

const t = (slug: string, scene: string, title: string, what: string, intro: string, uses: string, tip: { q: string; a: string }): MockupTemplate => ({
  slug, scene, title,
  description: `Free ${title.toLowerCase()}: ${what}, tilted in 3D on a gradient. Add your picture and download PNG, JPG or WebP. No sign-up.`,
  intro, uses, faq: [tip, ...faqCommon],
});

export const MOCKUP_TEMPLATES: MockupTemplate[] = [
  t('phone-mockup', 'phone-tilted', 'Phone mockup generator', 'your app screen on a phone',
    'Your app screen on a phone, turned at an angle in real 3D perspective, with a soft shadow on a gradient.',
    'App launches, App Store and Play Store graphics, case studies and social posts.',
    { q: 'What size should my screenshot be?', a: 'Any phone screenshot works; it fills the screen from the top. A screenshot taken on a phone (taller than wide) fits best.' }),
  t('two-phone-mockup', 'two-phones', 'Two phone mockup', 'two app screens on two phones',
    'Two screens side by side, each on its own phone turned toward the other: a before and after, or two steps of a flow.',
    'Showing a flow, light and dark mode, or two features at once.',
    { q: 'How do I put a different screen on each phone?', a: 'Add two pictures: the first goes on the left phone, the second on the right.' }),
  t('laptop-mockup', 'laptop-tilted', 'Laptop mockup generator', 'your website or app on a laptop',
    'Your website or web app on a laptop, tilted back and turned, with a soft shadow on a gradient.',
    'Website launches, SaaS landing pages, portfolio case studies and pitch decks.',
    { q: 'Which screenshot fits?', a: 'A desktop screenshot, about 16:10. Wider or taller ones are cropped to fill the screen from the top.' }),
  t('laptop-and-phone-mockup', 'laptop-and-phone', 'Laptop and phone mockup', 'your design on a laptop and a phone',
    'The same product on desktop and mobile in one picture: a laptop with a phone standing in front of it.',
    'Responsive design case studies, product pages and launch posts.',
    { q: 'Can I show different screens on each?', a: 'Yes. The first picture goes on the laptop, the second on the phone.' }),
  t('tablet-mockup', 'tablet', 'Tablet mockup generator', 'your design on a tablet',
    'Your design on a tablet, turned and tilted a little, with a soft shadow on a gradient.',
    'Tablet apps, reading and drawing apps, and dashboards.',
    { q: 'Which screenshot fits?', a: 'A tablet screenshot in portrait, about 3:4. Others are cropped to fill the screen.' }),
  t('poster-mockup', 'poster', 'Poster mockup generator', 'your poster or print in a frame',
    'Your poster, print or artwork in a thin frame with a white mount, turned a little on a gradient wall.',
    'Posters, prints, event artwork and illustration portfolios.',
    { q: 'Which shape is the poster?', a: '2:3 portrait. Your picture fills it, cropped from the center.' }),
  t('business-card-mockup', 'business-cards', 'Business card mockup', 'two business cards',
    'Two business cards lying at an angle, front and back, with soft shadows on a gradient.',
    'Brand identity presentations, print previews and stationery.',
    { q: 'How do I show the front and the back?', a: 'Add two pictures, one of each side: the first goes on the left card, the second on the right one, which lies on top. Press Swap them for the other way round. Cards are 85 by 55 mm in shape.' }),
  t('browser-mockup', 'browser', 'Browser mockup generator', 'your website in a browser window',
    'Your website in a clean browser window, tilted in 3D with a soft shadow on a gradient.',
    'Website showcases, landing pages, blog posts and changelogs.',
    { q: 'Light or dark window?', a: 'Choose the device color: Black gives a dark window bar, the others a light one.' }),
];

export const mockupTemplateBySlug = (slug: string | null | undefined) => MOCKUP_TEMPLATES.find((x) => x.slug === slug);
