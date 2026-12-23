// The pages under /tools/css-gradient/<slug>: one use of a gradient each, with a small maker on the
// page. What stands between the maker and the steps is in src/components/gradient-page.tsx; the tool
// does not load these texts.
import type { PageCopy } from './page-copy';

export const GRADIENT_PAGES: PageCopy[] = [
  {
    slug: 'gradient-text', name: 'gradient text', title: 'CSS gradient text generator',
    description: 'Type your words, pick two colors and copy gradient text as CSS or Tailwind classes. See it on a light and a dark page, and the five ways it goes wrong. Free.',
    intro: 'Three lines of CSS put a gradient into words. A few more keep the words there on paper, in high contrast and in every browser. Type yours and copy all of it.',
    uses: 'Hero headlines, one key word in a title, large numbers.',
    steps: [
      'Type your words, and choose a gradient or colors of your own.',
      'Look at both pages. The number beside each is the lowest contrast in the words, and large text needs 3:1.',
      'Copy the CSS, or the classes for Tailwind CSS 4.',
      'Put the class on a span around the words, not on the whole heading: the last color then stands where the words end.',
    ],
    faq: [
      { q: 'How do I put a gradient on text in CSS?', a: 'Give the text a gradient as its background, cut the background to the letters with background-clip: text, and make the letters see-through with color: transparent. Keep the line with -webkit- too: Chrome and Edge needed it until December 2023.' },
      { q: 'Why do I see a colored block and no words?', a: 'The background shorthand stands after background-clip and sets it back to the whole box. Put background first and background-clip after it.' },
      { q: 'Can everyone read it?', a: 'Screen readers read it like any text. For everybody else it is a matter of contrast: even the palest color in it needs 3:1 with the page, and that only for large text, from 24px or from 19px in bold. For smaller text, use one plain color.' },
      { q: 'Why did an emoji turn into a colored shape?', a: 'It is see-through now, like the letters around it. Put it in a span of its own with a color, such as color: black, and it looks like itself again.' },
      { q: 'Does it work with Tailwind CSS?', a: 'Yes: bg-linear-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent. In version 3 the first class is bg-gradient-to-r.' },
      { q: 'Can the colors move?', a: 'Yes, by moving the background behind the letters. The page about animated gradients makes the code; for a light that runs through words there is text shimmer. Both are free here.' },
    ],
  },
  {
    slug: 'gradient-border', name: 'gradient border', title: 'CSS gradient border generator',
    description: 'A gradient border with round corners, solid or see-through inside. Pick colors, width and corners, copy CSS or Tailwind, and compare the four ways to do it.',
    intro: 'CSS has border-image for this, and it ignores round corners. What works is two backgrounds, one for the inside and one under the border, or a mask when what is behind should show.',
    uses: 'The plan you recommend, a card, a button, a search field.',
    steps: [
      'Choose a gradient or colors of your own, a width and the corners.',
      'Turn on See-through inside when it stands on a picture or a pattern.',
      'Copy the CSS. When the inside is solid, set --gradient-border-inside to the color of your surface, for light and for dark.',
      'Use it for one thing on a screen. A border like this says look here, and only one thing can say that.',
    ],
    faq: [
      { q: 'How do I make a gradient border with round corners?', a: 'Make the border transparent and give the element two backgrounds: the color of the inside, cut to padding-box, and under it the gradient, cut to border-box. The gradient then shows only where the border is, and both follow border-radius.' },
      { q: 'Why does border-image ignore border-radius?', a: 'The standard says so: round corners cut the background of a box, and not its border-image. For a line on one side, where there are no corners, it is the shortest way there is.' },
      { q: 'Can the inside be transparent?', a: 'Yes. The gradient goes on a pseudo-element, and a mask takes away everything but its edge. Turn on See-through inside to get that code.' },
      { q: 'Does it work on an input?', a: 'With a solid inside, yes. The see-through one needs a pseudo-element, which an input does not have: put a box around the input and the border on that.' },
      { q: 'Does it change the size of the box?', a: 'The solid one is a real border and takes its width. The see-through one is drawn inside the box: give the box that much more padding.' },
      { q: 'Does it need contrast?', a: 'When the border is all that shows where a field or a button is, yes: 3:1 with the page at its palest color. Around a card that is easy to see without it, no.' },
    ],
  },
  {
    slug: 'tailwind-gradient', name: 'Tailwind gradient', title: 'Tailwind gradient generator',
    description: 'Pick Tailwind colors by name and copy the classes: bg-linear-to-r from-violet-600 to-pink-500. Linear, radial and conic, for version 4 and version 3. Free.',
    intro: 'Choose two or three colors of Tailwind CSS by their names, a direction and a blend, and copy the classes. Version 4 renamed some of them: you get both spellings.',
    uses: 'Hero sections, cards, buttons, headlines, empty states.',
    steps: [
      'Choose from, via and to by name, or start with one of the ready ones.',
      'Set the shape and the direction.',
      'Try the blends. The default is even, /oklch is more vivid, and /srgb is how version 3 looked.',
      'Copy the classes for the version you have. The number in the corner says whether text on it can be read.',
    ],
    faq: [
      { q: 'What happened to bg-gradient-to-r?', a: 'Version 4 calls it bg-linear-to-r, as there are now bg-radial and bg-conic too. The old name still works, and looks a little different: colors are blended in OKLab now, no longer in sRGB.' },
      { q: 'How do I set where a color stands?', a: 'With from-10%, via-30% and to-90%, beside the classes for the colors. A value of your own goes in brackets: via-[37%].' },
      { q: 'Can I use more than three colors?', a: 'Not with from, via and to. Write all of them in one class, bg-[linear-gradient(90deg,…)], or make a class of your own with @utility. Our CSS gradient tool writes that for you.' },
      { q: 'How do I make gradient text?', a: 'Turn on Gradient text above: it adds bg-clip-text and text-transparent.' },
      { q: 'Can I use my own colors?', a: 'Yes. A color from your theme works like the others, from-brand-600, and any other goes in brackets: from-[#7c3aed].' },
      { q: 'Why is a color missing in version 3?', a: 'Mauve, olive, mist and taupe came with version 4. The others have the same names in both.' },
    ],
  },
  {
    slug: 'image-overlay', name: 'image overlay', title: 'CSS image overlay generator',
    description: 'A dark gradient over a photo, just strong enough for white text on any picture. Choose the side and the contrast you need, and copy CSS or Tailwind. Free.',
    intro: 'White words on a photo can be read until somebody uploads a bright one. This overlay is worked out for the worst photo there is, a white one, and leaves the rest of the picture alone.',
    uses: 'Hero images, article cards, covers, video thumbnails.',
    steps: [
      'Say where the words are. The shade is strongest there and gone where the photo should show.',
      'Say what it has to be strong enough for: large text, all text, or the strictest level.',
      'Look at it on a white picture too. If the words can be read there, they can be read anywhere.',
      'Copy the code and put it between the photo and the words, in a box with position: relative.',
    ],
    faq: [
      { q: 'How do I put a gradient over an image in CSS?', a: 'Put an empty element between the image and the text, with position: absolute, inset: 0 and the gradient as its background. If the photo is a CSS background, one line does both: background: linear-gradient(…), url(photo.jpg) center / cover.' },
      { q: 'How dark does an overlay have to be?', a: 'For white text on any photo, black needs to be 42% solid behind large text, 54% behind small text and 65% for the strictest level. The table on this page has the numbers for other colors.' },
      { q: 'Should I darken the photo instead?', a: 'Better not. The next photo would need the same work, and people who upload their own do not do it. A layer in CSS works for all of them, and can change with the size of the screen.' },
      { q: 'Is a text shadow enough?', a: 'On a calm photo, sometimes. It helps at the edges of the letters only, so on a busy or a bright photo it is not. The two work well together.' },
      { q: 'Why can I not click what is under it?', a: 'The overlay lies on top and takes the clicks. The code here has pointer-events: none, which lets them through.' },
      { q: 'What about dark text on a light photo?', a: 'It works the same way with white in place of black. In practice white words on a dark shade are easier: most photos lose less of themselves that way.' },
    ],
  },
  {
    slug: 'gradient-button', name: 'gradient button', title: 'CSS gradient button generator',
    description: 'Gradient buttons whose colors slide, deepen or glow under the pointer. See that the label can be read, try the real button, and copy CSS or Tailwind. Free.',
    intro: 'A gradient does not fade into another one by itself: in CSS it jumps. These buttons get round that in three ways, keep the outline for the keyboard, and stay readable.',
    uses: 'The one main action of a page: sign up, buy, download.',
    steps: [
      'Choose a gradient. The line under it says whether the label can be read, and makes it right if not.',
      'Choose what happens under the pointer: the colors slide, deepen or glow.',
      'Press the button on the left and go to it with the Tab key, to see it pressed and in focus.',
      'Copy the CSS and give the class to a button or a link.',
    ],
    faq: [
      { q: 'Why does my gradient jump on hover?', a: 'A transition needs two values it can count between, such as two colors or two lengths. A gradient is a picture to CSS, and so it changes at once. Move the gradient with background-position, or fade a second one in with opacity.' },
      { q: 'What contrast does the label need?', a: '4.5:1 with the palest color behind it, as most labels are smaller than large text. The maker measures the whole gradient, and not only its two ends.' },
      { q: 'What about hover on a phone?', a: 'There is none, and a tap would leave the button stuck in it. That is why the rule stands inside @media (hover: hover).' },
      { q: 'May I remove the outline?', a: 'No. It shows people who use a keyboard where they are. The code only moves it a little away from the button, so that it can be seen on any page.' },
      { q: 'Does it work with Tailwind CSS?', a: 'Yes. The Tailwind tab has it as a class of your own. With the classes that come with version 4, colors can also fade by themselves: transition-colors with hover:from-blue-600 and hover:to-violet-600.' },
      { q: 'How many of these may a page have?', a: 'One on a screen. The gradient says that this is what you want people to do. Two of them say nothing.' },
    ],
  },
  {
    slug: 'animated-gradient', name: 'animated gradient', title: 'CSS animated gradient generator',
    description: 'A gradient that moves, in CSS only: back and forth, round and round, turning, or around a border. Pick colors and speed, copy the code. Quiet for those who ask.',
    intro: 'CSS cannot animate a gradient itself, but it can move the view of a larger one, or turn its direction. Choose a way and a speed, and copy the few lines it takes.',
    uses: 'Hero backgrounds, a card in focus, something that is being made.',
    steps: [
      'Choose how it moves, and how fast. Slow looks calm, fast asks for attention.',
      'Choose colors that are close to each other: the eye then follows the color and not the movement.',
      'Copy the CSS and give the class to a box, with your words in it.',
      'If it moves for longer than five seconds beside something to read, give people a way to stop it.',
    ],
    faq: [
      { q: 'How do I animate a gradient in CSS?', a: 'Make it larger than its box with background-size and move it with background-position in @keyframes. To turn it, register its angle with @property as an <angle> and animate that.' },
      { q: 'Why does my custom property jump and not move?', a: 'CSS does not know what kind of value it holds, so it changes from one to the other at once. @property with syntax: "<angle>" or "<color>" tells it. All browsers have that since July 2024.' },
      { q: 'Why do I see an edge when it starts again?', a: 'Because it ends in another color than it starts with, or because it runs at a slant. Only a gradient that goes straight across or straight down can go round without an edge. The others go back and forth.' },
      { q: 'Is it slow?', a: 'In a card or a button, no. Across a whole screen the browser paints all of it 60 times a second. For that, move a layer with transform, as further down on this page: it is painted once.' },
      { q: 'Does it move for everyone?', a: 'No. The code asks first: where people have set their device to less motion, the gradient is there and stands still.' },
      { q: 'Can I have it as a video or a GIF?', a: 'Yes. The gradient generator on this site makes moving gradients and saves them as a video, for a presentation or a post.' },
    ],
  },
  {
    slug: 'css-gradient-to-tailwind', name: 'gradient to Tailwind', title: 'CSS gradient to Tailwind converter',
    description: 'Paste a CSS gradient and get the classes of Tailwind CSS 4, or paste classes of version 3 or 4 and get CSS. With the nearest Tailwind name for every color.',
    intro: 'Paste a gradient from a design file, a website or an old project. You get the classes for it, or the CSS if classes are what you pasted. It is all done in your browser.',
    uses: 'Moving a site to Tailwind, moving from version 3 to 4, reading somebody else’s classes.',
    steps: [
      'Paste a line of CSS, a whole rule, or an element with its classes.',
      'Read what could not be kept, if anything. It stands under the field.',
      'Keep the exact colors, or take the nearest ones that Tailwind has names for.',
      'Copy the classes, all of it in one class, or the CSS.',
    ],
    faq: [
      { q: 'What does it read?', a: 'Linear, radial and conic gradients in any notation of color, with places, hints and blends, also the old ones with -webkit-. And the classes of Tailwind CSS 3 and 4, from bg-gradient-to-r to bg-conic/oklch.' },
      { q: 'Why did I get a class of my own?', a: 'From, via and to have room for three colors. With more of them, or with soft ends, there is a block for your CSS file in place of the classes. The tab One class has it as one long class as well.' },
      { q: 'Are the names of Tailwind exact?', a: 'Seldom. Version 4 has a palette of its own, so even #7c3aed, which was violet-600 in version 3, is only close to it now. The list under the field says how near each one is. For a brand color keep the exact one, or add it to your theme.' },
      { q: 'How do I move from version 3 to 4?', a: 'Paste the old classes and take the Tailwind tab. It ends in /srgb, which is how version 3 blended: leave that out for the cleaner blend of version 4.' },
      { q: 'What about to top right?', a: 'It goes from corner to corner, so its angle depends on the shape of the box. That is kept both ways: to top right is bg-linear-to-tr. Only the full tool turns it into 45 degrees, which is the same in a square.' },
    ],
  },
  {
    slug: 'color-steps', name: 'color steps', title: 'Color gradient steps generator',
    description: 'All the colors between two colors, in 3 to 21 steps, as HEX, CSS variables, a JavaScript array or color-mix(). Even to the eye, vivid, or the classic RGB blend.',
    intro: 'Give two colors and take as many as you need between them, for a chart, a heat map or a set of tints. The steps look even, which plain RGB does not manage.',
    uses: 'Heat maps, charts, progress bars, tints, borders between two colors.',
    steps: [
      'Pick the two colors at the ends, or type them in any format.',
      'Set how many colors you need, with the two ends.',
      'Compare the blends: Even for charts, Vivid for looks, Classic to match an older tool.',
      'Press a color to copy it, or copy all of them as a list, as CSS or as JavaScript.',
    ],
    faq: [
      { q: 'What is the color halfway between two colors?', a: 'It depends on how you count. Between pure blue and pure yellow, the average in RGB is gray. In OKLab, which goes by what the eye sees, it is a pale blue, and in OKLCH, which goes round the color wheel, a strong turquoise. Set 3 steps to see it for yours.' },
      { q: 'Which blend should I take for a chart?', a: 'Even. Equal steps in your numbers then look like equal steps of color. Pick ends that differ in lightness, so that the chart also works in print and for people who tell colors apart poorly.' },
      { q: 'Can CSS work out the colors by itself?', a: 'Yes: color-mix(in oklab, #0d7dd4, #fea92f 25%) is a quarter of the way. Chrome and Edge have it from 111, Safari from 16.2 and Firefox from 113.' },
      { q: 'How many steps does a color scale need?', a: 'For a heat map 5 to 9: more than that and nobody can match a field to its number. For a smooth gradient you need no steps at all, CSS does that by itself.' },
      { q: 'What about a scale from light to dark?', a: 'For the 50 to 950 of a brand color there is a better way than blending with white and black: color scales on this site keep the color strong all the way.' },
    ],
  },
];

export const gradientPageBySlug = (slug: string) => GRADIENT_PAGES.find((p) => p.slug === slug);
