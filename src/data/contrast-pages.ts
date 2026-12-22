// One question about contrast each, at /tools/contrast-checker/<slug>: a small checker that works on
// the page itself, a table worked out from the same numbers, and the answers. The button opens the
// tool with the same colours (#text=…&on=…): the tool does not load these texts.

/** What the checker on the page says about its two colours. */
export type Shows = 'wcag' | 'apca' | 'fix' | 'sight' | 'ink';
export interface ContrastPage {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
  /** The two colours it opens with, what is said about them, and what they are seen on when it is not just text. */
  check?: { text: string; on: string; shows: Shows; as?: 'button' };
  /** What the tool opens with instead, after its address. */
  start?: string;
}

const open = 'Open the pair in the tool to see it large, change it, and copy the CSS or the result.';

export const CONTRAST_PAGES: ContrastPage[] = [
  {
    slug: 'wcag-contrast-checker', title: 'WCAG contrast checker', check: { text: '#D6336C', on: '#FFF0F6', shows: 'wcag' },
    description: 'Check text and background color against WCAG 2.2: the exact ratio, and AA and AAA for text, large text and icons. Free, and it finds the color that passes.',
    intro: 'Paste the color of a text and the color behind it. You get the contrast ratio, and a yes or no for each rule of WCAG 2.2 that has a number.',
    uses: 'Audits, design reviews, accessibility statements.',
    steps: ['Paste the color of the text: HEX, RGB, HSL, OKLCH, a Tailwind class or a name.', 'Paste the color behind it. If there is more than one, take the one nearest to the text.', 'Read the rules. Level AA is what most laws and contracts ask for.', open],
    faq: [
      { q: 'How is the ratio worked out?', a: 'From how much light each color gives off: the lighter one plus 0.05, divided by the darker one plus 0.05. It runs from 1:1, the same color, to 21:1, black on white.' },
      { q: 'What counts as large text?', a: 'From 24px, or from 18.66px in bold. In print sizes that is 18 and 14 points. What counts is the size people see, after any scaling.' },
      { q: 'Is 4.47:1 close enough to 4.5:1?', a: 'No, the number must be reached. That is why this checker rounds down: #777777 on white shows 4.47:1 and fails, and #767676 shows 4.54:1 and passes.' },
      { q: 'What needs no contrast?', a: 'Logos, pure decoration, and controls that are switched off. Placeholders are not on that list: they are text.' },
    ],
  },
  {
    slug: 'apca-contrast-checker', title: 'APCA contrast checker', check: { text: '#FFFFFF', on: '#F76707', shows: 'apca' },
    description: 'Check colors with APCA: the Lc value of a text on its background, the sizes and weights it is good for, and what WCAG 2 says about the same pair. Free.',
    intro: 'APCA counts contrast closer to how people see it on a screen, and knows dark text on light from light text on dark. Paste two colors and read what they are good for.',
    uses: 'Dark modes, type scales, a second opinion on WCAG 2.',
    steps: ['Paste the color of the text and the color behind it. The order matters: swapped, the value is another one.', 'Read the Lc value. It runs from 0 to about 107, and more is better.', 'See which sizes and weights it is good for.', 'Check WCAG 2 as well where a law or a contract asks for it.', open],
    faq: [
      { q: 'Is APCA part of WCAG?', a: 'No. It was made with WCAG 3 in mind, which is a draft and has not settled on a method. Audits and laws go by WCAG 2, so meet that one first.' },
      { q: 'Why do the two disagree?', a: 'WCAG 2 finds more contrast between two dark colors than people see, and less between white and a strong orange or blue. Black on #F76707 has 6.89:1 and only Lc 47; white on it fails with 3.04:1 and has Lc 61.' },
      { q: 'Which value do I need?', a: 'Lc 90 for long reading, 75 for body text, 60 for other text, 45 for headlines. Below 30, nothing that matters should depend on it.' },
      { q: 'Which version is this?', a: 'The published formula 0.1.9. It gives the same values as the examples published with it, which we test with every change.' },
    ],
  },
  {
    slug: 'color-palette-contrast-checker', title: 'Color palette contrast checker', start: '#palette=White:%23FFFFFF,Mist:%23EEF2FF,Sun:%23FFC83D,Coral:%23F07C7C,Brand:%233B5BFF,Ink:%230F172A',
    description: 'Check every pair of a color palette at once: which colors can carry text, by WCAG 2 or APCA. Paste a list, CSS or a Tailwind theme. Export as a table or CSV.',
    intro: 'Paste all your colors and see which may go on which. The pairs that pass are shown in their own colors, and those that just miss come with the smallest change that fixes them.',
    uses: 'Design systems, brand guides, theme files.',
    steps: ['Open the tool and paste your colors: a list, CSS variables, a Tailwind theme, design tokens or a Coolors link.', 'Pick the goal: 3:1 for large text and icons, 4.5:1 for text, 7:1 for the strictest, or the same three steps by APCA.', 'Read the table, with the text down the side and the background along the top. Press a pair to see it large and to change it.', 'Copy the table for a pull request or your documentation, or download every pair as CSV.'],
    faq: [
      { q: 'How many colors does it take?', a: 'Up to 16 at a time, which makes 240 pairs. From a longer list it reads the first 16.' },
      { q: 'Do all pairs have to pass?', a: 'No, and no palette can do that. What counts is that every background has a text color that passes, and that your components only use such pairs.' },
      { q: 'Can I keep the table in our documentation?', a: 'Yes. Copy table gives Markdown, which GitHub and most wikis show as a table. For a spreadsheet, take the CSV.' },
    ],
  },
  {
    slug: 'text-on-image-contrast-checker', title: 'Text on image contrast checker', start: '#picture',
    description: 'Check text on a photo: see where it cannot be read, find the best place for it, and get the weakest overlay that is enough, as CSS. In your browser, free.',
    intro: 'A photo is a thousand backgrounds at once. This looks at the whole place behind your words, marks where they cannot be read, and works out the weakest layer that is enough.',
    uses: 'Hero sections, banners, thumbnails, social posts.',
    steps: ['Open the tool and drop your photo on it. The photo stays on your device.', 'Write the words and drag them to where they belong, or let the tool find the best place.', 'Where the picture is hatched, the words cannot be read. Choose Even or Fade: the layer starts at the least strength that is enough.', 'Copy the CSS, or download the photo with the layer on it.'],
    faq: [
      { q: 'How much contrast does text on an image need?', a: 'As much as any text: 4.5:1, or 3:1 when it is large. It has to hold where the picture is worst for it, not on average.' },
      { q: 'What if I do not know the photo?', a: 'Plan for the worst one. Under white text that is a white photo, and black at 54% on top of it gives 4.5:1. On any other photo the same layer gives more.' },
      { q: 'Is a text shadow enough?', a: 'A soft shadow helps, but it is thin around small letters and hard to measure. With a layer between the photo and the words you know how much contrast there is.' },
    ],
  },
  {
    slug: 'dark-mode-contrast-checker', title: 'Dark mode contrast checker', check: { text: '#71717A', on: '#18181B', shows: 'apca' },
    description: 'Check the text of a dark theme by WCAG 2 and APCA, and see which grays can be read on black, #121212, zinc, slate and other dark backgrounds. Free.',
    intro: 'Dark themes fail quietly: a gray that was fine on white sinks into a dark page. Check a pair here, and see which grays hold on the usual dark backgrounds.',
    uses: 'Dark themes, code editors, dashboards.',
    steps: ['Paste the color of the text and the dark color behind it.', 'Read both values. On dark colors APCA is the stricter judge, and closer to what people see.', 'Check the second and third text color too: captions and hints are where a dark theme fails.', 'Cards and menus are lighter than the page. Check your text on them as well.', open],
    faq: [
      { q: 'Can I turn my light theme around?', a: 'Not by swapping the colors alone. #737373 has 4.74:1 on white, and only 3.95:1 on #121212. A dark theme needs grays of its own.' },
      { q: 'Is pure white on black too strong?', a: 'It passes everything, with 21:1. Many people find long texts easier in a softer white on a very dark gray: #E5E5E5 on #121212 still has 14.87:1.' },
      { q: 'Do borders need contrast in the dark?', a: 'A line that only decorates does not. The outline of a field does, when nothing else shows where the field is: 3:1 against what is around it.' },
    ],
  },
  {
    slug: 'button-contrast-checker', title: 'Button color contrast checker', check: { text: '#FFFFFF', on: '#16A34A', shows: 'wcag', as: 'button' },
    description: 'Check the label of a button on its color by WCAG 2.2, and see which step of every Tailwind color can carry white text. Free, with the nearest color that passes.',
    intro: 'White on a bright button is the pair that fails most often. Check yours here, or look up from which step each Tailwind color can carry a white label.',
    uses: 'Buttons, badges, tabs, calls to action.',
    steps: ['Paste the color of the label and the color of the button.', 'Check the color for hover and press too: a lighter hover can lose what the button had.', 'If white fails, take a darker step of the same color, or a black label.', open],
    faq: [
      { q: 'Which Tailwind colors can carry white text?', a: 'At 4.5:1: indigo from step 500; red, blue, violet, purple, fuchsia, pink and rose from 600; orange, amber, yellow, lime, green, emerald, teal, cyan and sky from 700.' },
      { q: 'Is a label large text?', a: 'Only from 24px, or from about 19px in bold. Most labels are smaller, so they need 4.5:1.' },
      { q: 'Does the button need contrast with the page?', a: '3:1, but only when people could not tell what to press without it. A clear label does that on its own.' },
      { q: 'And a button that is switched off?', a: 'It is exempt. If people should know why it is off, say so in text that can be read.' },
    ],
  },
  {
    slug: 'black-or-white-text', title: 'Black or white text checker', check: { text: '#FFFFFF', on: '#EF4444', shows: 'ink' },
    description: 'Should the text on this color be black or white? Paste a color, see both with their contrast by WCAG 2 and APCA, and copy the code that decides for you.',
    intro: 'Paste a color and see black and white text on it, with the contrast of both. One of them always passes for text, whatever the color.',
    uses: 'Tags, avatars, charts, themes people color themselves.',
    steps: ['Paste the color of the background.', 'Read both values. By WCAG 2, take the higher one.', 'Where they disagree, look at the two and at the size of your text: on a strong red or blue many people read white more easily.', 'For colors you do not know beforehand, use the code on this page.'],
    faq: [
      { q: 'Does one of them always pass?', a: 'Yes, by WCAG 2. On the worst gray there is, the better of the two still has 4.6:1, and text needs 4.5:1.' },
      { q: 'Can CSS decide by itself?', a: 'In newer browsers: color: contrast-color(var(--background)) gives black or white. Safari has it since 26, Firefox since 146, Chrome and Edge since 147. Wrap it in @supports, so that the others keep a fixed color.' },
      { q: 'Why do designers pick white where the numbers say black?', a: 'On #EF4444, black has 5.58:1 and white 3.76:1. APCA sees it the other way round, Lc 40 for black and 69 for white, and so do many people. For WCAG, darken the red until white passes.' },
    ],
  },
  {
    slug: 'color-blind-contrast-checker', title: 'Color blind contrast checker', check: { text: '#16A34A', on: '#DC2626', shows: 'sight' },
    description: 'See two colors as people with protanopia, deuteranopia and tritanopia see them, with the contrast that is left, and the pairs that go wrong most often. Free.',
    intro: 'About one man in twelve, and one woman in two hundred, cannot tell some colors apart. Paste two colors to see them that way, with the contrast that is left.',
    uses: 'Charts, status colors, maps, form errors.',
    steps: ['Paste the two colors that have to be told apart.', 'Look at each pair, and at the contrast beside it. Near 1:1 the two are one color.', 'Make one of the two much lighter. Light and dark are seen by everyone.', 'Add a word, a shape or an icon wherever a color means something.'],
    faq: [
      { q: 'Is good contrast enough?', a: 'For reading, mostly: light and dark can still be told apart. It does not help where the color itself is the message, as with a red and a green dot.' },
      { q: 'Which pairs are the risky ones?', a: 'Red and green of the same lightness, green and brown, blue and purple, pink and gray. The table shows what becomes of them.' },
      { q: 'How exact is this?', a: 'It is a model, by Machado, Oliveira and Fernandes, for eyes that lack one kind of cone altogether. Most people who are color blind have a weaker form and see more than this.' },
    ],
  },
  {
    slug: 'accessible-color-finder', title: 'Accessible color finder', check: { text: '#F59E0B', on: '#FFFFFF', shows: 'fix' },
    description: 'Your color does not pass? Get the nearest one that does, for 3:1, 4.5:1 and 7:1, in the same hue. Paste two colors and copy the fix. Free, in your browser.',
    intro: 'Paste a color that fails and get the nearest one that passes: the same hue, only as much darker or lighter as it takes.',
    uses: 'Brand colors, links, icons, charts.',
    steps: ['Paste your color and the color it stands on.', 'Take the change for the goal you need: 3:1 for large text and icons, 4.5:1 for text, 7:1 for the strictest.', 'Keep your own color where it only decorates, and use the new one where people read.', 'In the tool you can change the background instead, or aim for an APCA value.'],
    faq: [
      { q: 'Does my brand color have to change?', a: 'Not in the logo, and not where it only decorates. Most brands keep a darker sister of the color for text, links and small icons.' },
      { q: 'How near is the nearest?', a: 'Only the lightness moves, in steps too small to see, until the goal is met. The hue stays, and the color stays as strong as a screen can show it at that lightness.' },
      { q: 'What if nothing passes?', a: 'It happens when the background is in the middle: on a mid gray no text reaches 7:1, not even black. Then the background has to move too.' },
    ],
  },
  {
    slug: 'lightest-accessible-gray', title: 'Lightest accessible gray', check: { text: '#767676', on: '#FFFFFF', shows: 'wcag' },
    description: 'The lightest gray text that passes WCAG AA on white is #767676. See the limit on every common background, light and dark, for 3:1, 4.5:1 and 7:1.',
    intro: 'On white, the lightest gray that passes for text is #767676, with 4.54:1. One step lighter, #777777, fails. Here is the limit for other backgrounds, and a checker for your own.',
    uses: 'Captions, hints, placeholders, footers.',
    steps: ['Find your background in the table and take the gray beside it, or a stronger one.', 'Paste your own two colors into the checker if the background is not there.', 'Go a little further than the limit: on a cheap screen or in the sun, 4.5:1 is little.', open],
    faq: [
      { q: 'And for large text, or for AAA?', a: 'On white, large text may be as light as #949494, with 3.03:1. For level AAA the limit is #595959, with 7:1.' },
      { q: 'Which Tailwind grays pass on white?', a: 'Step 500 of slate, gray, zinc, neutral, stone, mauve, mist and taupe. Olive needs 600. Step 400 passes in none of them.' },
      { q: 'May placeholder text be lighter?', a: 'No. For WCAG it is text like any other, so it needs 4.5:1.' },
    ],
  },
];

export const contrastPageBySlug = (slug: string) => CONTRAST_PAGES.find((p) => p.slug === slug);
