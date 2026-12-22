// Pages for the wallpapers of one kind of screen, at /tools/wallpaper/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>, which picks the gradient and ticks that screen's sizes.
export interface WallpaperPage {
  slug: string;
  /** Kind of screen, as in the tool. */
  kind: 'phone' | 'tablet' | 'desktop';
  title: string;
  description: string;
  intro: string;
  uses: string;
  /** Size ids in src/tools/wallpaper/wallpaper.ts. The pictures show the first. */
  sizes: string[];
  /** Gradient (its style page), the moment and the darkening. The first is the large picture. */
  looks: { bg: string; moment: number; dim: number }[];
  faq: { q: string; a: string }[];
}

const looks = (...list: [bg: string, moment?: number, dim?: number][]) => list.map(([bg, moment = 0, dim = 0]) => ({ bg: `${bg}-gradient`, moment, dim }));

export const WALLPAPER_PAGES: WallpaperPage[] = [
  {
    slug: 'iphone-wallpaper', kind: 'phone', title: 'iPhone wallpaper maker', sizes: ['iphone-max', 'iphone-pro', 'iphone'], looks: looks(['aurora'], ['melt'], ['silk'], ['glow']),
    description: 'Free iPhone wallpaper maker: pick a gradient, choose the moment you like and download it at the exact size of iPhone Pro Max, Pro and standard screens.',
    intro: 'A soft gradient drawn at the size of your iPhone, pixel for pixel. The clock stays easy to read, because nothing busy sits behind it.',
    uses: 'Lock screens, Home Screens, one look for the whole family.',
    faq: [
      { q: 'How do I set it on my iPhone?', a: 'Open the tool on the iPhone, press its share button and choose Save Image. Then open the picture in Photos, press share there and choose Use as Wallpaper.' },
      { q: 'Why does iOS zoom in on my wallpaper?', a: 'Usually because the picture has another shape than the screen. These have the shape of the screen, so there is nothing to crop.' },
      { q: 'My app names are hard to read. What can I do?', a: 'Turn up Darken in the tool. It lays black over the gradient, up to 70%, so white labels stand out.' },
    ],
  },
  {
    slug: 'android-wallpaper', kind: 'phone', title: 'Android wallpaper maker', sizes: ['android', 'android-qhd'], looks: looks(['flow'], ['sunrise'], ['rang'], ['waves']),
    description: 'Free Android wallpaper maker: pick a gradient and download it in Full HD+ or Quad HD+, or at the exact size of the phone you are on. No app, no sign-up.',
    intro: 'A gradient for Android phones in Full HD+ and Quad HD+. Open this page on your phone, and its own screen size is on the list too.',
    uses: 'Home screens, lock screens, phones handed out at work.',
    faq: [
      { q: 'Which size does my phone need?', a: 'Open the tool on the phone: This device is first on the list, at the size its screen has. On a computer, 1080×2400 suits most phones.' },
      { q: 'Will the colours of my icons change?', a: 'On phones with themed icons, yes: Android takes colours from the wallpaper. A gradient with one clear colour gives the clearest theme.' },
      { q: 'Do I need an app?', a: 'No. The picture is made in your browser and saved like any other download.' },
    ],
  },
  {
    slug: 'ipad-wallpaper', kind: 'tablet', title: 'iPad wallpaper maker', sizes: ['ipad-11', 'ipad-13'], looks: looks(['watercolors'], ['mesh'], ['ios'], ['mist']),
    description: 'Free iPad wallpaper maker: pick a gradient and download it at the exact size of 11 and 13 inch iPads, matching the wallpaper on your iPhone and Mac.',
    intro: 'A calm gradient at the size of an 11 or 13 inch iPad. Tick your iPhone and Mac as well, and all three get the same one.',
    uses: 'Home Screens, lock screens, iPads on a stand in a shop or at a reception.',
    faq: [
      { q: 'Does it work when I turn the iPad?', a: 'The picture is upright, so iPadOS shows its middle part when the iPad lies on its side. A gradient without a clear centre looks good both ways.' },
      { q: 'Can I match it with my iPhone?', a: 'Yes. Tick both sizes in the tool and download the ZIP: it is the same gradient, drawn for each shape.' },
      { q: 'Which iPads do the two sizes fit?', a: 'They are the pixels of the 11 and 13 inch iPad Pro. Other iPads are close in shape, so little is cropped there.' },
    ],
  },
  {
    slug: 'macbook-wallpaper', kind: 'desktop', title: 'MacBook wallpaper maker', sizes: ['macbook-14'], looks: looks(['silk', 0.4], ['aurora', 0.5], ['sky'], ['melt', 0.4]),
    description: 'Free MacBook wallpaper maker: pick a gradient, darken it if your icons need it, and download it at 3024×1964 for the 14 inch MacBook Pro. No sign-up.',
    intro: 'A wide gradient at 3024×1964, the full resolution of a 14 inch MacBook Pro, with nothing behind your windows that asks for attention.',
    uses: 'Work laptops, screen recordings, talks where the desktop shows.',
    faq: [
      { q: 'How do I set it on a Mac?', a: 'In Finder, right-click the picture and choose Set Desktop Picture. You can also add it in System Settings under Wallpaper.' },
      { q: 'I have another MacBook. Will it fit?', a: 'Yes. Most recent MacBooks have nearly the same shape. Open the tool on yours, and its own size is on the list.' },
      { q: 'Why do I see stripes in some gradients elsewhere?', a: 'That is banding: too few steps between two close colours. A little grain hides it, and PNG keeps more than JPG does.' },
    ],
  },
  {
    slug: '4k-wallpaper', kind: 'desktop', title: '4K gradient wallpaper maker', sizes: ['4k', 'qhd', 'full-hd'], looks: looks(['mesh', 0.3], ['glow', 0.4], ['skyline'], ['flow', 0.5]),
    description: 'Free 4K wallpaper maker: pick a gradient and download it at 3840×2160, 2560×1440 or 1920×1080. Drawn at full size, never enlarged from a small picture.',
    intro: 'A gradient drawn at 3840×2160, not enlarged from a smaller one. Quad HD and Full HD are ticked too, for a second monitor.',
    uses: 'Desktop monitors, televisions, backgrounds for video and streams.',
    faq: [
      { q: 'Is it real 4K?', a: 'Yes, where your graphics chip can draw that size, as nearly all can. The file name shows the size it was drawn at.' },
      { q: 'JPG or PNG for 4K?', a: 'JPG is a small fraction of the size and looks the same on a monitor. Take PNG if you will edit the picture.' },
      { q: 'Can I use a pattern in place of a gradient?', a: 'Yes. The tool also offers dots, waves, honeycomb and other patterns from the same studio.' },
    ],
  },
  {
    slug: 'ultrawide-wallpaper', kind: 'desktop', title: 'Ultrawide wallpaper maker', sizes: ['ultrawide'], looks: looks(['waves', 0.3], ['sunrise', 0.4], ['mist'], ['aurora', 0.8]),
    description: 'Free ultrawide wallpaper maker for 3440×1440 monitors: pick a gradient, and it is composed for the wide screen instead of cropped from a 16:9 picture.',
    intro: 'A gradient composed for 3440×1440. Most wallpapers are made for 16:9 and lose their top and bottom on a wide monitor. This one is drawn wide.',
    uses: 'Ultrawide monitors, side by side windows, gaming setups.',
    faq: [
      { q: 'What about 2560×1080 or 5120×2160?', a: 'Both have almost the same shape as 3440×1440, so the picture fits. On such a monitor the tool also lists its own exact size.' },
      { q: 'Can I span it over two monitors?', a: 'Not at an exact size. Download the same gradient for each monitor instead, and pick two moments that go together.' },
      { q: 'Which gradients suit a wide screen?', a: 'The ones that run sideways or have no centre: waves, mist, sunrise and aurora.' },
    ],
  },
];

export const wallpaperPageBySlug = (slug: string | null) => WALLPAPER_PAGES.find((p) => p.slug === slug);

/** Width and height of a page's pictures: the shape of its first size. Phones stay narrow. */
const SHAPE: Record<string, [number, number]> = { 'iphone-max': [1320, 2868], android: [1080, 2400], 'ipad-11': [1668, 2420], 'macbook-14': [3024, 1964], '4k': [3840, 2160], ultrawide: [3440, 1440] };
export function wallpaperImage(p: WallpaperPage, look = 0) {
  const [w, h] = SHAPE[p.sizes[0]], long = look ? 720 : 1280, k = long / Math.max(w, h);
  return { src: `/tools/wallpaper-${p.slug}${look ? `-${look + 1}` : ''}.webp`, width: Math.round(w * k), height: Math.round(h * k) };
}
