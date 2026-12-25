import type { PageCopy } from './page-copy';

/** The words of the pages under /tools/transparent-background/<slug>. What they look like: src/components/cut-page.tsx. */
export const CUT_PAGES: PageCopy[] = [
  {
    slug: 'remove-white-background', name: 'remove white background',
    title: 'Remove white background from a logo',
    description: 'Drop a logo or a drawing on white, get a PNG you can see through: smooth edges, no light rim, holes open, shadows kept. Free, and nothing is uploaded.',
    intro: 'Drop the JPG or PNG that you were given. The white around the logo goes, the edges stay smooth, and what is left can stand on any color.',
    uses: 'logos, icons, drawings, stickers, stamps, charts, products on plain white.',
    steps: [
      'Choose your picture, or drop it anywhere on this page. The tool opens with it, and the white is gone already.',
      'Look at it on black: “See it on”, in the panel Color. A light rim or a forgotten speck shows there first.',
      'Press a part to take it out, such as the inside of a letter, or press it again to bring it back.',
      'Download the PNG. For a header and a footer take the ZIP: it has the logo in color, all black and all white.',
    ],
    faq: [
      { q: 'Can a JPG have a see-through background?', a: 'No. A JPG has a color at every place, so a logo saved as one comes with a white box. That is why the result is a PNG, which also keeps the soft edge.' },
      { q: 'Does it work with other colors than white?', a: 'Yes. The color around the logo is found by itself, whatever it is, and an uneven one too: a scan that gets darker toward a corner, or a soft gradient. If it picked the wrong one, choose the color yourself.' },
      { q: 'Does it take people out of photos?', a: 'No. It is made for things that stand on an even background: logos, drawings, signatures, products on white. A photo of a person in a room needs a program that knows what people look like, and the tool says so when it gets one.' },
      { q: 'White parts of my logo went too. How do I get them back?', a: 'Press them, once each. Or choose “Keep” under “Inside the logo”, and all of them come back at once.' },
      { q: 'How large can the picture be?', a: 'Up to 40 MB. On a computer it keeps up to 12 megapixels, which is a square of about 3,460 pixels, and on a phone 6. Larger ones are made smaller first.' },
    ],
  },
  {
    slug: 'white-logo', name: 'white logo',
    title: 'White logo maker',
    description: 'Turn any logo all white or all black, with a see-through background, from the JPG or PNG you have. For dark websites, photos, videos and shirts. Free.',
    intro: 'Your logo in plain white and see-through, from the file you have. For a dark website, a photo, a video or a shirt.',
    uses: 'dark headers and footers, photos, the corner of a video, dark shirts and bags, rows of partner logos.',
    steps: [
      'Choose your logo, or drop it anywhere on this page. It opens in white, without its background.',
      'Look inside it: what was white in a colored logo is now a hole. Press a part to fill it, or to open it.',
      'Under “Color of the logo or the ink”, take black for light backgrounds, or a color of your own.',
      'Download the PNG, or the ZIP with the logo in color, in black and in white.',
    ],
    faq: [
      { q: 'What happens to a logo with several colors?', a: 'All of them become white. Where two of them touch, the lighter one lets some of the background through, so that you still see two parts. With gaps between them, all parts are equally solid. “Keep lighter parts lighter” turns that on or off.' },
      { q: 'Can I make it any other color?', a: 'Yes. “Another” takes any color, for example the one of your brand. The logo stays see-through.' },
      { q: 'Why does my white logo look like nothing?', a: 'White on white. Most programs show a see-through picture on white, so a white logo seems to be gone. Open it on something dark: it is there.' },
      { q: 'Should I ask the owner before I turn a logo white?', a: 'For somebody else’s logo, yes. Many brands have rules, and a white version of their own that you can ask for or find on their press page.' },
      { q: 'Is a PNG good enough for a shirt?', a: 'For most print shops, if it is large: 300 pixels for each inch, so 3,000 pixels for 10 inches (25 cm). If you have the logo as an SVG or PDF, send that instead: it is sharp at any size.' },
    ],
  },
  {
    slug: 'transparent-signature', name: 'transparent signature',
    title: 'Transparent signature maker',
    description: 'Sign on paper, take a photo, get a see-through PNG of your signature: no paper, no shadow, no line. For Word, Google Docs and PDFs. Never uploaded.',
    intro: 'Sign on paper and take a photo. The paper goes, with the shadow of your hand and the line you signed on, and the ink stays: a PNG that sits on any document.',
    uses: 'letters, contracts in Word or Google Docs, PDFs, email, certificates, a stamp or a drawing in ink.',
    steps: [
      'Sign on white paper with a dark pen that does not run thin: a felt-tip or a gel pen is better than a ballpoint.',
      'Take a photo from straight above, close enough that the signature fills half of it.',
      'Choose the photo here, or drop it on this page. If more than the signature is in it, press “Choose a part”.',
      'Take the color it has, or plain black or dark blue, and download the PNG.',
    ],
    faq: [
      { q: 'Is my signature uploaded or kept?', a: 'Neither. The photo is worked on inside your browser and never leaves your device. When you close the page, it is gone from there too. Only the settings are remembered, never the picture.' },
      { q: 'Is a picture of my signature valid?', a: 'Often, but not for everything. In the European Union and in the United States a signature may not be turned down only because it is electronic, but some papers need more than a picture. Ask the one who gets it what they accept.' },
      { q: 'Can I sign on my phone’s screen instead?', a: 'Yes, many programs let you draw with a finger. On paper most people sign the way they always do, and the line is finer.' },
      { q: 'Does it work with a stamp?', a: 'Yes. Choose “Several” under “Color of the ink” if a blue stamp and black ink are in the same photo, and both keep their colors.' },
      { q: 'What about paper with lines?', a: 'Straight lines, dotted lines and boxes are found and taken out, also where the ink crosses them. If one of your own strokes went with them, tick “Keep straight lines”.' },
    ],
  },
];

export const cutPageBySlug = (slug: string) => CUT_PAGES.find((p) => p.slug === slug);
