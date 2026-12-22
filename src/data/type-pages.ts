// The pages under /tools/type-scale/<slug>: small calculators for sizes, and tables of the sizes
// that Tailwind, browsers, iOS and Material use. The tables themselves are worked out in
// src/components/type-page.tsx; the tool does not load these texts.
export interface TypePage {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
  /** What the tool opens with, after its address. */
  start?: string;
}

export const TYPE_PAGES: TypePage[] = [
  {
    slug: 'px-to-rem', title: 'PX to REM converter',
    description: 'Convert px to rem and back for any root size, one value or a whole CSS file. With a table from 1px to 128px and the Tailwind class for each size. Free.',
    intro: 'Type a size in pixels and copy it in rem. One rem is the text size of the browser, so what you set in rem grows for people who asked for larger text, and what you set in px does not.',
    uses: 'Font sizes, spacing, moving a design from Figma into code.',
    steps: ['Type the size in pixels, as your design file has it.', 'Leave the text size of the browser at 16px, unless your CSS sets another one on html.', 'Copy the value in rem.', 'Try it: set your browser to large text and see whether the page grows with it.'],
    faq: [
      { q: 'How do I convert px to rem?', a: 'Divide by 16, the text size browsers start with: 24px is 24 ÷ 16 = 1.5rem. If your CSS sets another size on html, divide by that one.' },
      { q: 'Should font sizes be in rem or px?', a: 'In rem. People who find 16px too small set a larger size in their browser, and only rem, em and % follow it. Zooming works with both.' },
      { q: 'Should I set html to 62.5%?', a: 'It makes 1rem equal to 10px, which is easy to count in. But then every text needs a size of its own, and components made for 16px come out too small. Dividing by 16 once is less work.' },
      { q: 'What may stay in px?', a: 'Things that should not grow with the text: borders, hairlines, shadows, small corner radii. Padding around text is better in rem, so that the two stay in proportion.' },
      { q: 'Can I convert a whole CSS file?', a: 'Yes, further up on this page. Paste CSS, SCSS or Less, choose what goes into rem and copy the result. Comments, addresses and media queries stay as they are.' },
    ],
  },
  {
    slug: 'rem-to-px', title: 'REM to PX converter',
    description: 'Convert rem to px for a 16px root or any size of your own, one value or a whole CSS file. With tables of text sizes, spacing and breakpoints in pixels. Free.',
    intro: 'Type a value in rem and see how many pixels it is, for the 16px every browser starts with or for any size you set yourself.',
    uses: 'Reading someone else’s CSS, checking Tailwind values, handing sizes to a designer.',
    steps: ['Type the value in rem.', 'Change the text size of the browser if your CSS sets one on html.', 'Read the size in pixels, or copy it for your design file.'],
    faq: [
      { q: 'How many pixels is 1rem?', a: '16, as long as neither the reader nor your CSS has changed it. Multiply by 16: 2.5rem is 40px.' },
      { q: 'Why is 1rem not 16px on my page?', a: 'Your CSS sets a size on html, often 62.5% or a clamp(), or your browser is set to another text size. Ask the page itself, in the console: getComputedStyle(document.documentElement).fontSize.' },
      { q: 'What is the difference between rem and em?', a: 'rem is measured by the text size of the whole page, em by that of the element itself. Use rem for text and layout, and em for what belongs to its text, such as the padding of a button or letter spacing.' },
      { q: 'Do media queries in rem follow my html size?', a: 'No. They go by the text size set in the browser, whatever your CSS does. So 48rem in a media query is 768px for most people, even on a page with html at 62.5%.' },
    ],
  },
  {
    slug: 'px-to-em', title: 'PX to EM converter',
    description: 'Convert px to em for text of any size, and em back to px. With a table for 14, 16, 18, 20 and 24px text, and a button that keeps its shape at every size. Free.',
    intro: 'One em is the size of the text it stands in. Type a size and the size of the text around it, and copy the value in em.',
    uses: 'Buttons, badges, icons in a line of text, letter spacing.',
    steps: ['Type the size in pixels.', 'Set the size of the text around it: the parent’s for font-size, the element’s own for everything else.', 'Copy the value in em.', 'Change the size of that text on your page and see that the rest keeps its proportions.'],
    faq: [
      { q: 'How do I convert px to em?', a: 'Divide by the size of the text around it: 12px in text of 20px is 12 ÷ 20 = 0.6em.' },
      { q: 'Why does text in em keep growing?', a: 'font-size in em is measured by the parent, so it multiplies in lists within lists: 1.2em inside 1.2em is 1.44 times the size. Give text its size in rem, and keep em for what surrounds the text.' },
      { q: 'When is em better than rem?', a: 'When something belongs to its text. A button with padding: 0.6em 1.2em keeps its shape at every size, and so does an icon that is 1em wide.' },
      { q: 'Is 1em always 16px?', a: 'Only where nothing sets another size. In a title of 32px, 1em is 32px.' },
    ],
  },
  {
    slug: 'pt-to-px', title: 'PT to PX converter',
    description: 'Convert points to pixels and back: 12pt is 16px. With a table from 6 to 72pt in px, rem and millimeters, and what a point means in iOS and in print. Free.',
    intro: 'Word, print and old style guides count in points, browsers in pixels. Type a size in points and copy it in pixels.',
    uses: 'Word and InDesign files, brand guides, PDF, email.',
    steps: ['Type the size in points.', 'Read it in pixels: one point is a third larger than one pixel.', 'For text on a website, turn the pixels into rem, so that it grows with the reader’s settings.', 'Look at it on a screen. Sizes from print often want a step more there, as a screen is further away than paper.'],
    faq: [
      { q: 'How many pixels is a point?', a: '1.3333. CSS counts 72 points and 96 pixels to the inch, so 12pt is 16px on every screen.' },
      { q: 'Is a point in iOS the same?', a: 'No. A point in an iOS app is what the web calls a pixel: 17pt text in an app is 17px on a page. Do not multiply those by 1.33.' },
      { q: 'What is 11pt in Word on a website?', a: '14.67px. That is fine on paper and small on a screen, where 16px is the usual size.' },
      { q: 'And in a picture for print?', a: 'There it depends on the resolution: points × dpi ÷ 72. At 300 dpi, 12pt text is 50 pixels.' },
      { q: 'Should I use pt in CSS?', a: 'Only in @media print. On a screen pt works as well, but it does not follow the text size set in the browser.' },
    ],
  },
  {
    slug: 'css-font-size-checker', title: 'CSS font size checker',
    description: 'Paste your CSS and see every font size in it, how often each is used and which are too close to tell apart. Then put them all on one scale. Nothing is uploaded.',
    intro: 'Paste a stylesheet and see every size of text in it. Stylesheets collect them one at a time, and many can go without anybody noticing.',
    uses: 'Tidying up an old stylesheet, a design system for a site that exists, a review before a redesign.',
    steps: ['Paste your CSS, a component with Tailwind classes or a file of design tokens.', 'See how many sizes there are, and how often each is used.', 'Look at the last column: a size that close to the next one is hard to tell from it.', 'Put them on a scale. The tool shows where each size falls and gives you the same file with the new sizes.'],
    faq: [
      { q: 'How many font sizes should a website have?', a: 'Six to nine are enough for most: one for running text, one or two smaller, and four to six for titles. Every size more is one more thing to choose, and nobody sees the difference between 15px and 16px.' },
      { q: 'What does it find?', a: 'font-size, the font shorthand, variables that hold a size of text, sizes and classes of Tailwind CSS, and sizes in design tokens and theme files. Of a size that grows with clamp() it takes the largest.' },
      { q: 'What does it leave out?', a: 'Sizes in em, % and vw. They depend on the text around them or on the screen, so the file alone does not say how large they are. It tells you how many there are.' },
      { q: 'Is my CSS sent anywhere?', a: 'No. Your browser reads it on this page, and it is gone when you close the page.' },
    ],
  },
  {
    slug: 'css-clamp-generator', title: 'CSS clamp() generator',
    description: 'Make a clamp() for a size that grows from phone to desktop: two sizes, two widths, one line of CSS in rem and vw or cqi. It warns when zooming breaks. Free.',
    intro: 'Give a size for a phone and one for a large screen. You get one line of CSS that grows evenly between the two, without media queries, and a warning if people could no longer zoom in.',
    uses: 'Titles, spacing, gaps, icons.', start: '#start=landing',
    steps: ['Set the smallest and the largest size.', 'Set the widths where it starts and stops growing: the phone you design for, and your widest layout.', 'Choose Screen, or Container when the size should follow the box it is in.', 'Read the sizes in between, then copy the CSS. It works for padding, gap and width as well.'],
    faq: [
      { q: 'What do the three values of clamp() mean?', a: 'The smallest size, the size that grows, and the largest. The browser takes the middle one for as long as it lies between the other two.' },
      { q: 'Why is there a rem in the middle?', a: 'Because vw alone does not react to zooming or to the text size of the browser. The part in rem does, so people can still make the text larger.' },
      { q: 'How far may text grow?', a: 'To two and a half times its smallest size. Beyond that, zooming to 500%, the most a browser does, no longer makes it twice as large, and that is what WCAG 1.4.4 asks for.' },
      { q: 'Does clamp() work in every browser?', a: 'Yes, since 2020: Chrome 79, Firefox 75, Safari 13.1. The units for containers came in 2022 and 2023: Chrome 105, Safari 16, Firefox 110.' },
    ],
  },
  {
    slug: 'tailwind-font-sizes', title: 'Tailwind CSS font sizes in px and rem',
    description: 'Every Tailwind CSS 4 text size, from text-xs to text-9xl, in px and rem with its line height. Plus leading, tracking and weights, and how to set your own sizes.',
    intro: 'All thirteen text sizes that come with Tailwind CSS 4, in rem and in pixels, each with its line height, and how to change them or add your own.',
    uses: 'Design files that match the code, code reviews, choosing a size.',
    steps: ['Find the size in the table and use its class: text-lg.', 'Need another line height? Add it with a slash: text-lg/7, or text-lg/relaxed.', 'To change a size everywhere, set --text-lg in @theme.', 'To have all of them grow with the screen, make a scale in the tool and copy its Tailwind theme.'],
    faq: [
      { q: 'What is text-base in Tailwind?', a: '1rem with a line height of 1.5: 16px on lines of 24px for most people.' },
      { q: 'How do I use a size that is not in the list?', a: 'Once: text-[1.375rem]. More than once: add --text-lead: 1.375rem to @theme, and the class text-lead exists.' },
      { q: 'How do I set another line height?', a: 'After a slash. text-sm/6 is 14px on lines of 24px, as numbers count in steps of 4px, and text-sm/relaxed takes a line height by its name.' },
      { q: 'Are the sizes the same in Tailwind 3?', a: 'Yes, all of them. What changed in version 4 is where you set your own: in CSS under @theme, no longer in tailwind.config.js.' },
    ],
  },
  {
    slug: 'tailwind-fluid-typography', title: 'Fluid typography for Tailwind CSS',
    description: 'A Tailwind CSS 4 theme whose text sizes grow from phone to desktop with clamp(). No more text-3xl md:text-5xl. Set your own sizes, then copy the @theme block.',
    intro: 'One @theme block, and every text class grows by itself from phone to desktop. Write text-5xl once, not text-3xl md:text-4xl lg:text-5xl.',
    uses: 'Landing pages, marketing sites, blogs.', start: '#start=website',
    steps: ['Open the tool and set the text size and the ratio, once for a phone and once for a large screen.', 'Look at the sizes on a page of any width.', 'Choose Tailwind under Export and copy the theme.', 'Put it where your CSS file imports Tailwind, and take the md: and lg: variants of your text sizes out.'],
    faq: [
      { q: 'Why are Tailwind’s own sizes gone?', a: 'The line --text-*: initial clears them, so that nobody picks a fixed size by mistake. Delete that line to keep the ones you do not replace.' },
      { q: 'Do line height and letter spacing change too?', a: 'Each class sets all three. Large sizes get tighter lines and letters, small ones a little more room.' },
      { q: 'Does it work with Tailwind 3?', a: 'The clamp() values do. Put them under theme.fontSize in tailwind.config.js, each as [size, { lineHeight, letterSpacing }].' },
      { q: 'Can sizes follow a card instead of the screen?', a: 'Yes. Tick “Follow the box, not the screen” in the tool. The sizes are in cqi then, and go by the nearest parent with the class @container.' },
    ],
  },
  {
    slug: 'heading-sizes', title: 'HTML heading sizes: h1 to h6 in px',
    description: 'The size and margin browsers give h1 to h6, in em and px, and better sizes for websites, apps and articles on phones and large screens. With CSS to copy. Free.',
    intro: 'What browsers make of h1 to h6 when no CSS says otherwise, and sizes that work better: each a clear step from the next, and smaller on a phone.',
    uses: 'New stylesheets, resets, content from a CMS.', start: '#start=website',
    steps: ['Start with the size of your running text, not with the title.', 'Give each level a clear step: the same number times the size below it.', 'Set smaller steps for phones, where a large title has no room.', 'Copy the CSS, or open the sizes in the tool to see them on a page.'],
    faq: [
      { q: 'How large should an h1 be?', a: 'On a website 40 to 60px on a large screen and about 32px on a phone, in an app 24 to 32px. What counts is the step to the text below: about twice its size or more.' },
      { q: 'Do heading sizes matter for search engines?', a: 'They read the tags to understand a page, and give no size to aim for. Choose sizes for the people who read it.' },
      { q: 'Why is my h1 smaller inside a section?', a: 'Browsers used to shrink an h1 inside section, article, aside and nav, and are dropping that rule. Set the size of h1 yourself, and it looks the same in all of them.' },
      { q: 'May I pick a tag for its size?', a: 'Pick the tag for its place in the outline, and the size with CSS. People who use a screen reader jump from heading to heading, and a level left out sounds like a part they missed.' },
    ],
  },
  {
    slug: 'modular-scale', title: 'Modular scale calculator',
    description: 'Text sizes from one size and one ratio: major third, perfect fourth, golden ratio and more. See them, compare them in a table, and copy the sizes as CSS. Free.',
    intro: 'One size, one ratio, and every other size follows. Set the size of your text, try a ratio, and copy the result as CSS.',
    uses: 'Websites, slides, documents, design systems.', start: '#base=16&ratio=1.25&up=5&down=2',
    steps: ['Set the size of your running text.', 'Try the ratios. Look at the step between two neighbors, not only at the largest size.', 'Copy the sizes as CSS variables, or open them in the tool to see whole pages.', 'Use fewer sizes than you get. Most pages need five or six.'],
    faq: [
      { q: 'What is a modular scale?', a: 'A row of sizes in which each is the one before times the same number. The ratios have the names of intervals in music, as they are the same numbers: a perfect fifth is 3 to 2 in both.' },
      { q: 'Which ratio should I take?', a: '1.2 and 1.25 suit most websites, 1.125 dense apps. Under 1.1 the steps are hard to see, and over 1.4 titles soon get too large for a phone.' },
      { q: 'Should I round the sizes?', a: 'To whole pixels if you like. Nobody sees a third of a pixel, and the numbers in the design file and in the code are the same then. The tool does it for you.' },
      { q: 'Can I use two ratios?', a: 'Yes: a small one for phones and a larger one for large screens. That is what the type scale tool makes, with everything between the two.' },
    ],
  },
  {
    slug: 'golden-ratio-typography', title: 'Golden ratio typography calculator',
    description: 'Font sizes by the golden ratio, 1.618, from any text size, with half steps for phones and the widths of a golden layout. See them and copy the CSS. Free.',
    intro: '1.618 makes a bold scale: 16, 26, 42, 68. See what it makes of your text size, and take half steps where whole ones are too far apart.',
    uses: 'Posters, covers, pages with few words.', start: '#base=16&ratio=1.618&up=3&down=1',
    steps: ['Set the size of your running text.', 'Look at the whole steps. They suit pages with one title and little else.', 'Need more sizes, or a page for phones? Choose the half steps.', 'Copy the sizes as CSS, or open them in the tool to see them on a page.'],
    faq: [
      { q: 'What is the golden ratio?', a: 'About 1.618. Two lengths have it when the longer is to the shorter as both together are to the longer.' },
      { q: 'Does it look better than other ratios?', a: 'There is no proof of that. What helps is that its steps are large and clear, and 1.5 does much the same.' },
      { q: 'Is it too large for a phone?', a: 'From the third step on it is: 68px leaves room for about eight letters. Take the half steps there, or a smaller ratio on small screens.' },
      { q: 'What are half steps?', a: 'Sizes in the middle between two golden ones: times 1.272, the square root of 1.618. There are twice as many, and every second one is a golden step.' },
    ],
  },
  {
    slug: 'line-height-calculator', title: 'Line height calculator',
    description: 'Turn a line height in px into the plain number CSS wants, or back, and keep it on a 4px grid. With good line heights for text and titles from 12 to 96px. Free.',
    intro: 'Turn lines of 24px for text of 16px into the plain number CSS wants, or the other way around, and keep your text on a grid of 4px.',
    uses: 'Figma to CSS, design systems, long texts.', start: '#start=article',
    steps: ['Type the size of the text.', 'Type the line height as your design file has it, in pixels.', 'Keep the grid on if your spacing counts in 4 or 8.', 'Look at the lines, then copy the CSS.'],
    faq: [
      { q: 'How do I get line-height from pixels?', a: 'Divide by the size of the text: 24px for text of 16px is 24 ÷ 16 = 1.5. Write it without a unit.' },
      { q: 'Why without a unit?', a: 'A plain number is taken times the size of each element. 24px, 150% or 1.5em is worked out once and handed down, so the lines of a large title in the same box overlap.' },
      { q: 'What is a good line height?', a: '1.5 for running text, which is also what WCAG 1.4.8 names, and 1.1 to 1.3 for titles. Long lines need more, short ones less.' },
      { q: 'What is the grid of 4px for?', a: 'When every line height is a multiple of 4px, text lines up with icons, buttons and spacing that count in 4 or 8 too. It is a habit that keeps a design tidy, not a rule.' },
    ],
  },
  {
    slug: 'letter-spacing-calculator', title: 'Letter spacing calculator',
    description: 'Turn letter spacing from Figma, in percent or px, into em for CSS, and see it on real letters. With a table for Inter by size and the Tailwind tracking classes.',
    intro: 'Figma counts letter spacing in percent, CSS in em. Turn one into the other, see it on large letters, and look up how much each size needs.',
    uses: 'Large titles, words in capitals, small labels.', start: '#start=landing',
    steps: ['Type the letter spacing as Figma shows it, in percent or in pixels.', 'Set the size of the text, and look at the letters.', 'Copy the value in em.', 'Check it on the page: in a good title no two letters touch, and no gap stands out.'],
    faq: [
      { q: 'What is 2% letter spacing in CSS?', a: '0.02em. Divide the percent by 100 and write em: −2% is -0.02em.' },
      { q: 'Why do large titles need less?', a: 'The gaps between letters are drawn for small text. Enlarged, they look too wide, so take a little out: 1 to 3% from about 30px up.' },
      { q: 'And small text?', a: 'The other way around. Below 13px, letters a little apart are easier to tell from each other. Words in capitals want 5 to 10% at any size.' },
      { q: 'Should it be in em or px?', a: 'In em. It belongs to the size of the text, so it stays right when that changes, on a phone for example.' },
      { q: 'What if readers set their own?', a: 'WCAG 1.4.12 asks that nothing is lost when someone sets letter spacing to 0.12em. So do not fix the height of boxes with text in them.' },
    ],
  },
  {
    slug: 'ios-font-sizes', title: 'iOS font sizes and Dynamic Type',
    description: 'All iOS text styles from Large Title to Caption 2: size, line height, weight and letter spacing in points, and every Dynamic Type size from xSmall to AX5.',
    intro: 'The eleven text styles of iOS and iPadOS in points, with line height and weight, and what becomes of each when people set larger text.',
    uses: 'App screens in Figma, SwiftUI and UIKit, app reviews.', start: '#start=app',
    steps: ['Draw at 1x, where one point is one pixel, and use the sizes of the first table.', 'In code, name the style and not the size: .font(.body).', 'Draw the most important screens again at AX3, where Body is 40pt.', 'Let rows grow and buttons wrap there. Nothing should be cut off.'],
    faq: [
      { q: 'What is the default font size on iOS?', a: '17pt, the style called Body, on lines of 22pt. The smallest size Apple advises is 11pt.' },
      { q: 'Are points the same as pixels?', a: 'In a design file at 1x, yes. On the device a point is two or three pixels wide, which iOS takes care of.' },
      { q: 'Which font is it?', a: 'San Francisco, in the version called SF Pro. Apple lets you use it for apps and designs for its own systems, not as a web font. On a page, font-family: system-ui shows it on Apple devices.' },
      { q: 'Do I have to support larger text?', a: 'People expect it, and it costs little when you use the text styles: your app follows the setting by itself. What takes work is the layout around the text.' },
    ],
  },
  {
    slug: 'material-type-scale', title: 'Material 3 type scale in sp and rem',
    description: 'The 15 text styles of Material Design 3, from display large to label small: size, line height, letter spacing and weight in sp, and as CSS variables in rem.',
    intro: 'The fifteen text styles of Material Design 3 in sp and in rem, with line height, letter spacing and weight, and the CSS that brings them to the web.',
    uses: 'Android apps, Material on the web, design files.', start: '#base=16&ratio=1.2&up=7&down=2',
    steps: ['Pick the role first: display, headline, title, body or label.', 'Pick large, medium or small for the room there is.', 'In Compose, name the style: MaterialTheme.typography.bodyLarge.', 'On the web, copy the variables below and use them by the same names.'],
    faq: [
      { q: 'What is sp?', a: 'A pixel that grows with the text size people set on their phone. On the web, rem does the same job: 16sp is 1rem.' },
      { q: 'Which style is for what?', a: 'Display for one big line, headline for the titles of a screen, title for cards and app bars, body for reading, label for buttons, tabs and captions.' },
      { q: 'Does Material 3 use one ratio?', a: 'No. Its steps run from 1.09 to 1.38. If you want one rule for every size, make a scale from a ratio.' },
      { q: 'What are the emphasized styles?', a: 'Material 3 Expressive, from 2025, adds a second version of each style with more weight, for the few words on a screen that matter most. The table shows the first fifteen.' },
    ],
  },
];

export const typePageBySlug = (slug: string) => TYPE_PAGES.find((p) => p.slug === slug);
