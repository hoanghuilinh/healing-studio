// Pages for the icons of one platform, at /tools/app-icon/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>: that icon, with only that platform ticked.
import type { IconSettings, Platform } from '@/tools/app-icon/icon';

export interface IconPage {
  slug: string;
  title: string;
  platform: Platform;
  description: string;
  intro: string;
  uses: string;
  looks: { label: string; set: IconSettings }[];
  steps: string[];
  faq: { q: string; a: string }[];
}

const look = (label: string, bg: string, letters: string, patch: Partial<IconSettings> = {}) => ({ label, set: { bg: `${bg}-gradient`, letters, shape: 'squircle', logoSize: 55, tint: 'none', shadow: true, glass: false, ...patch } as IconSettings });
const place = 'Add your logo as an SVG or PNG, or type up to three letters.';

export const ICON_PAGES: IconPage[] = [
  {
    slug: 'favicon-generator', platform: 'web', title: 'Favicon generator',
    description: 'Free favicon generator: from a logo or letters to favicon.ico, PNG icons, an Apple touch icon and a web manifest, with the HTML to paste. No upload.',
    intro: 'Every icon a website needs, from one logo: the small one in the tab, the one on a phone\u2019s home screen, and the code that ties them together.',
    uses: 'Websites, blogs, web apps, documentation.',
    looks: [look('Letters on Silk', 'silk', 'Ok', { shape: 'rounded' }), look('One letter, circle', 'mesh', 'A', { shape: 'circle', logoSize: 70 }), look('One letter, square', 'sunrise', 'S', { shape: 'square', logoSize: 75, shadow: false }), look('Glass', 'flow', 'Go', { glass: true })],
    steps: [place, 'Pick a background and a shape. A browser tab shows the icon at 16 pixels, where one letter reads better than three.', 'Press Download all and copy the files of the web folder to the root of your site.', 'Paste the link tags from the HTML file into the head of your page.'],
    faq: [
      { q: 'Do I still need favicon.ico?', a: 'It is a safe thing to have. Browsers ask for /favicon.ico when a page names no icon, and other programs do too. The file holds 16, 32 and 48 pixel versions.' },
      { q: 'Why does my new favicon not show?', a: 'Browsers keep favicons for a long time. Open /favicon.ico itself and reload it, or look in a private window.' },
      { q: 'Can people install my site as an app?', a: 'Once the files are on your site, yes. site.webmanifest has what Chrome asks for: a name, the page the app starts with, and icons of 192 and 512 pixels. If your app does not start at the front page, change start_url in it.' },
      { q: 'What is the maskable icon for?', a: 'Android cuts the icon of an installed site to the shape its phone uses. icon-maskable-512.png is made for that: the background goes to the edge, and your logo stays in the part that every shape shows.' },
      { q: 'Which favicon does Google show?', a: 'A square one, and Google recommends more than 48 pixels. The 192 pixel PNG in the link tags covers that. It can take days before a change is seen.' },
    ],
  },
  {
    slug: 'ios-app-icon', platform: 'ios', title: 'iOS app icon generator',
    description: 'Free iOS app icon generator: a 1024 pixel PNG, square and without transparency as the App Store asks, from your logo on a gradient. Runs in your browser.',
    intro: 'The 1024 pixel icon that Xcode asks for, edge to edge and without transparency. The preview shows it with the rounded shape people will see.',
    uses: 'App Store listings, TestFlight builds, prototypes.',
    looks: [look('Letters on Aurora', 'aurora', 'Hs'), look('Glass on Melt', 'melt', 'M', { glass: true, logoSize: 70 }), look('Letters on round shapes', 'ios', 'Yo'), look('One letter on Glow', 'glow', 'N', { logoSize: 75 })],
    steps: [place, 'Keep the logo away from the edges: the corners are cut off later.', 'Press Download all. The ios folder holds AppIcon.appiconset: the picture, and the note that Xcode keeps beside it.', 'In Finder, put that folder into Assets.xcassets of your project, in place of the one there. Or drag the picture into AppIcon in Xcode.'],
    faq: [
      { q: 'Why is the file square?', a: 'iOS cuts the rounded shape itself. An icon that is already rounded ends up with dark or double corners.' },
      { q: 'Why was my icon refused for its alpha channel?', a: 'The App Store does not accept transparency in this icon. The file from this tool has no alpha channel at all.' },
      { q: 'Do I need all the smaller sizes?', a: 'No. Since Xcode 14 one 1024 pixel picture is enough, and Xcode makes the rest.' },
    ],
  },
  {
    slug: 'android-app-icon', platform: 'android', title: 'Android app icon generator',
    description: 'Free Android app icon generator: an adaptive icon, launcher icons for every density and the Play Store icon, from your logo on a gradient. No upload.',
    intro: 'An adaptive icon in layers, plain launcher icons for older phones and the 512 pixel icon for Google Play, in folders named the way Android Studio expects them.',
    uses: 'Play Store listings, prototypes, internal apps.',
    looks: [look('Circle on Mesh', 'mesh', 'A', { shape: 'circle', logoSize: 70 }), look('Squircle on Waves', 'waves', 'Go'), look('Rounded on Rang', 'rang', 'R', { shape: 'rounded', logoSize: 70 }), look('Circle on Sky', 'sky', 'Hi', { shape: 'circle' })],
    steps: [place, 'Under Export, look at the three shapes phones cut icons to, and make the logo smaller if a corner is missing.', 'Press Download all and copy the mipmap folders into app/src/main/res.', 'Delete the ic_launcher.webp and ic_launcher_round.webp files that Android Studio put there: two files of one name stop the build.', 'Upload play-store-512.png to your listing in the Play Console.'],
    faq: [
      { q: 'Does it make adaptive icons?', a: 'Yes. Android 8 and later build the icon from a background and a foreground, cut to the shape of the launcher. The XML files in mipmap-anydpi-v26 tie the two together; older versions use the plain icons.' },
      { q: 'What about themed icons?', a: 'With letters you also get the one-color layer that Android 13 tints to match the wallpaper. With a logo it is left out, because the outline of many logos is a plain block; Android then shows the normal icon.' },
      { q: 'Why is the Play Store icon square?', a: 'Google Play rounds it and adds the shadow itself.' },
      { q: 'Which density does my phone use?', a: 'Android picks the right folder on its own. That is why all five are in the ZIP.' },
    ],
  },
  {
    slug: 'macos-app-icon', platform: 'macos', title: 'macOS app icon generator',
    description: 'Free macOS app icon generator: seven sizes from 16 to 1024 pixels on Apple\u2019s grid, with margin and shadow, from your logo on a gradient. No upload.',
    intro: 'A Mac icon in seven sizes, from 16 to 1024 pixels. The shape fills 824 of the 1024 pixels and has its shadow, so it looks right beside the others in the Dock.',
    uses: 'Mac apps, Electron and Tauri apps, menu bar tools.',
    looks: [look('Letters on Flow', 'flow', 'Ed'), look('One letter on Melt', 'melt', 'K', { logoSize: 75 }), look('Glass on Silk', 'silk', 'Fx', { glass: true }), look('Letters on Sunrise', 'sunrise', 'Up')],
    steps: [place, 'Pick a background that stands out on both a light and a dark Dock.', 'Press Download all. The macos folder holds AppIcon.appiconset: seven pictures, and a note that tells Xcode which one is for which size.', 'In Finder, put that folder into Assets.xcassets of your project, in place of the one there. For Electron or Tauri, give icon-1024.png to their icon step.'],
    faq: [
      { q: 'Why is there empty space around the icon?', a: 'Mac icons leave a margin for their shadow. Without it your icon looks larger than every other one in the Dock.' },
      { q: 'How do I make an .icns file?', a: 'Xcode, Electron and Tauri make it from PNG files. On a Mac you can also use the iconutil command, after renaming the files the way it asks.' },
      { q: 'Can I use my iOS icon?', a: 'The same design, yes, but not the same file: iOS wants it square to the edge and macOS wants the shape with a margin. Tick both in the tool.' },
    ],
  },
];

export const iconPageBySlug = (slug: string | null) => ICON_PAGES.find((p) => p.slug === slug);
export const iconImage = (slug: string, at = 0) => ({ src: `/tools/icon-${slug}${at ? `-${at + 1}` : ''}.webp`, width: at ? 640 : 960, height: at ? 480 : 720 });
