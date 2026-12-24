// The pages under /tools/image-compressor/<slug>: one use of the tool each. What stands between the example and the steps is in
// src/components/compressor-page.tsx and compressor-kinds.tsx (those that make another kind of file), what the tool opens with in src/tools/image-compressor/starts.ts, and the numbers in compressor-measured.ts.
import type { PageCopy } from './page-copy';

const STAYS = { q: 'Are my pictures uploaded?', a: 'No. Everything is worked out in your browser, and your pictures never leave your device. That is also why there is nothing to wait for on a slow connection.' };
const FREE = { q: 'Is it free?', a: 'Yes, with no sign-up, no watermark and no limit per day. Healing Studio is open source under the MIT license.' };
const CHOOSE = 'Choose your pictures, drop them anywhere on this page, or paste one with Cmd/Ctrl+V. Up to 200 at a time.';
const SAVE = 'Download them under the names they had. Several come as one ZIP.';

export const COMPRESSOR_PAGES: PageCopy[] = [
  {
    slug: 'compress-jpeg', name: 'compress jpg', title: 'Compress JPEG without visible loss',
    description: 'Compress JPEG and JPG photos right up to the point where you would see it, many at once. Each gets a quality of its own. Free, nothing is uploaded.',
    intro: 'Drop your photos and get the smallest JPG that still looks the same. There is no one setting for all of them: the tool looks at each photo, and stops just before a difference shows.',
    uses: 'Photos for a website, an online shop, an email or a form, and for a phone that is full.',
    steps: [
      CHOOSE,
      'Each photo is made smaller right away, so that it still looks the same. Pull the edge to compare, and press the photo to see it at 100%.',
      'If they are to be smaller still, pick Smaller or Up to a file size, or a longest side in pixels.',
      SAVE,
    ],
    faq: [
      { q: 'Does a photo look worse when it is compressed?', a: 'With “Looks the same” you would not find the difference, not even side by side at 100%. A JPG always leaves something out. What counts is whether it can be seen, and the tool measures that for each photo.' },
      { q: 'Can a JPG get smaller with nothing lost at all?', a: 'Yes, a little: pick Lossless. The same numbers are written in a shorter way, and every pixel stays as it was. That takes about 5% off a photo from a phone or a camera, and next to nothing when another program has done the same before.' },
      { q: 'What happens when I compress a photo twice?', a: 'The second time nothing more is lost: the tool sees that it is as small as it gets this way, and hands the same file back. In other programs each round takes a little more away.' },
      { q: 'Is there a difference between JPG and JPEG?', a: 'No, only in the name. Old versions of Windows had room for three letters after the dot, so .jpeg became .jpg. Your photos keep the ending they have.' },
      { q: 'What else is taken out?', a: 'What a file says beside the picture: where and when a photo was taken, with which phone, and often a second small copy of it. The tool shows what there is, and keeps it if you want that. How the photo is turned and what its colors mean always stays.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'compress-png', name: 'png compressor', title: 'Compress PNG without visible loss',
    description: 'Compress PNG screenshots, logos and drawings to a third of their size. They stay sharp and see-through. Or lossless. Free, nothing is uploaded.',
    intro: 'A PNG keeps every pixel, and that makes it large. Most screenshots and drawings get by with 256 well-chosen colors: that is about a third of the size, and nobody can tell.',
    uses: 'Screenshots for a help page, logos, icons, charts, slides and drawings.',
    steps: [
      CHOOSE,
      'Each one gets as few colors as it takes to look the same. Pull the edge to compare, and press the picture to see it at 100%.',
      'Pick Lossless if not one pixel may change.',
      'When a line under the picture says that it would be far smaller as a JPG, it is a photo. Press the button next to it.',
      SAVE,
    ],
    faq: [
      { q: 'Does it stay see-through?', a: 'Yes, and so does what is only half see-through, such as a soft shadow or the smooth edge of a logo.' },
      { q: 'Are 256 colors enough for a gradient?', a: 'More often than one would think. Where a color is missing, its neighbors are mixed pixel by pixel, and the eye sees one smooth color. When even that would show, the tool notices and keeps all colors.' },
      { q: 'What does Lossless do?', a: 'It writes the same pixels in a shorter way: fewer bits for each where that is enough, and a longer search for what repeats. Screenshots get about a fifth smaller, and every pixel stays as it was.' },
      { q: 'Why is my PNG so large?', a: 'Most often because it is a photo. In a photo no two pixels are quite alike, so a PNG has nothing to save. As a JPG it takes about a tenth, and looks the same.' },
      { q: 'What about animated PNG files and 16 bits?', a: 'A PNG that moves stays as it is. One with 16 bits for each color keeps them with Lossless, and gets 8 with the other settings.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'heic-to-jpg', name: 'heic converter heif jpeg iphone photos', title: 'HEIC to JPG converter',
    description: 'Turn HEIC photos from an iPhone into JPG files that open everywhere, up to 200 at once. Colors and dates stay, the place goes. Free, nothing is uploaded.',
    intro: 'An iPhone saves its photos as HEIC, and many programs and forms do not know what to do with that. Get them as JPG, which opens everywhere: with the same strong colors, on the day they were taken, and mostly in less room than before.',
    uses: 'Photos from a phone for a Windows PC, an upload form, a print shop, a website or an older program.',
    steps: [
      CHOOSE,
      'Each photo becomes a JPG that looks the same. Pull the edge to compare, and press the photo to see it at 100%.',
      'The day and the camera stay in the file, the place does not. Under Hidden in the file you can keep everything, or nothing.',
      'Download them: IMG_2041.HEIC becomes IMG_2041.jpg. Several come as one ZIP, each with the date of its photo.',
    ],
    faq: [
      { q: 'What is a HEIC file?', a: 'The kind of file in which iPhones have saved photos since 2017. Inside, the picture is stored like one frame of a film in HEVC, which saves room. HEIF is the name of the wrapping, and a file called .heif opens here as well.' },
      { q: 'Why does my computer not open it?', a: 'HEVC is covered by patents, and whoever builds it in has to pay for that. So Windows leaves it out and offers it in its store, and most browsers do not show such photos at all. JPG is more than thirty years old, free of all that, and opens on everything.' },
      { q: 'In which browsers does this work?', a: 'In Safari since version 17, which opens them by itself. In Chrome with the decoder for films that is built into the device: nearly every Mac has one, and most phones and PCs. Edge on Windows needs the HEVC Video Extensions from the Microsoft Store, and Firefox cannot do it yet. The line under the button has just tried it for yours.' },
      { q: 'Does the photo get worse?', a: 'Not so that you could see it, not even side by side at 100%. A JPG always leaves something out, and the tool measures for each photo how far that may go. If you want to edit a photo a lot, take PNG under Save as: it keeps every pixel, and is about ten times as large.' },
      { q: 'Do the date and the place stay?', a: 'The day, the time and the camera stay, so that every program puts your photos in the right order. The place, names and serial numbers go. To keep those too, pick Everything under Hidden in the file.' },
      { q: 'What about Live Photos, HDR and portraits?', a: 'You get the photo as you know it. The film of a Live Photo is a file of its own and stays where it is. The extra light for HDR screens is left out, as an ordinary JPG has no place for it. A portrait keeps its soft background, but you can no longer change how soft it is.' },
      { q: 'Can I get WebP instead?', a: 'Yes, under Save as. For a website that is the better choice, for everything else JPG is.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'compress-image-to-100kb', name: 'compress image to 50kb 20kb 200kb', title: 'Compress an image to 100 KB',
    description: 'Compress an image to 100 KB, or to 20, 50, 200 or any other number of KB. You get the best picture that fits, many at once. Free, nothing is uploaded.',
    intro: 'Say how large the file may be, and get the best picture that fits. When the pixels are too many for so few bytes, it gets fewer of them instead of blocks and smears, and the tool tells you.',
    uses: 'Application forms, visa and exam photos, job portals, forums and email.',
    steps: [
      'Pick the size above, or type any other number in the tool.',
      CHOOSE,
      'Each picture comes close to the limit and never goes over it. If it had to get fewer pixels, the tool says how many are left.',
      'Many forms take only JPG: pick it under Save as.',
      SAVE,
    ],
    faq: [
      { q: 'Is 100 KB 100,000 bytes or 102,400?', a: 'Some count a KB as 1,000 bytes, some as 1,024. The tool takes the smaller one, so what it makes fits either way.' },
      { q: 'My form also says how small a file may be at least. What then?', a: 'The tool uses the room it has: it goes as near to the limit as it can, until more bytes would show nothing more. A picture with few pixels can still end up below the least. Then start from a larger original, not from a copy that was sent in a chat.' },
      { q: 'How do I get a square, or exactly 600 by 600 pixels?', a: 'Cut the photo to its shape first, for example in the photo app of your phone. Then set the longest side here to 600 px, and the file size as well: both hold at once.' },
      { q: 'Why does my picture get fewer pixels?', a: 'Because each pixel needs some bytes to look good. Too many pixels in too small a file turn into blocks. A picture with half the width needs only about a third of the bytes, and looks clean.' },
      { q: 'Which kind of file should I pick?', a: 'JPG for photos, as every form takes it. For a signature or a screenshot PNG is often smaller and always sharper, if the form allows it.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'optimize-images-for-web', name: 'image optimizer website', title: 'Optimize images for the web',
    description: 'Get pictures ready for a website: fewer pixels, the smallest kind of file, and no byte that nobody sees. Many at once, with the HTML. Free, nothing is uploaded.',
    intro: 'A photo from a phone has several times the pixels that a page can show. Bring it down to those, let each picture have the quality it needs, and it takes a fifth of the bytes or less.',
    uses: 'Websites, online shops, blogs, newsletters and portfolios.',
    steps: [
      CHOOSE,
      'The tool opens with a longest side of 1,920 pixels and picks the smallest kind of file for each picture. Change both under File.',
      'Pull the edge to compare. If you still like it, try Smaller.',
      SAVE,
      'Put them on your page with the HTML from above: with a width and a height, so that nothing jumps, and lazy for all that are further down.',
    ],
    faq: [
      { q: 'How many pixels should a picture on a website have?', a: 'About twice as many as the place is wide where it is shown, as phones and most laptops have two or three pixels for each CSS pixel. For a text column of 700 px that is 1,400, for a picture across the whole page about 2,000. More is hard to see, and costs a lot.' },
      { q: 'How many KB are fine?', a: 'As many as the picture needs, and no more. Of 137 photos that were 1,200 pixels wide, half got by with 107 KB, and nine of ten with 236. Simple ones needed 40.' },
      { q: 'WebP, AVIF or JPG?', a: 'WebP: every current browser shows it, and for screenshots and drawings it is more than a third smaller than a JPG. For photos the two come out alike when both are made with care, so the tool tries both and takes the smaller one. AVIF is often smaller still, but browsers can only show it and not write it, so this tool cannot make it.' },
      { q: 'Do phones need files of their own?', a: 'For a picture across the whole page, yes: a phone shows less than a fifth of the pixels of a sharp laptop. Turn on “Several widths, for a website” under File, and each picture comes in the widths that are worth it, with the HTML that lets every screen take the right one.' },
      { q: 'Does this help my score in PageSpeed Insights?', a: 'Often more than anything else. The largest picture on the first screen usually decides how fast a page feels, which Google calls Largest Contentful Paint, and it appears when its last byte has arrived.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'remove-exif-data', name: 'exif remover metadata gps', title: 'Remove EXIF data from photos',
    description: 'See what a photo says about you: the place, the day, the phone, a name. Take it out without changing a pixel, many at once. Free, nothing is uploaded.',
    intro: 'Many photos say where they were taken, to within a few meters, on which day and with which phone. See what is in yours, and take it out. The picture stays as it is, down to the last pixel.',
    uses: 'Photos of things you sell, photos of children, and everything you send to strangers or put on a website.',
    steps: [
      CHOOSE,
      'Under Hidden in the file you see what each photo says about itself, and about you.',
      'All of that is taken out. Only two things stay, as the picture needs them: which way up it is, and what its colors mean.',
      SAVE,
      'To check, drop the new file on the page again: there is nothing left to show.',
    ],
    faq: [
      { q: 'What is EXIF data?', a: 'Notes that a camera writes into each photo: the day and the time, the lens and the light, and on a phone often the place. Programs add more, such as names, a list of what was changed, and a small copy of the picture.' },
      { q: 'Does the picture change?', a: 'No. This page opens the tool with Lossless: every pixel stays as it was. The file mostly gets a little smaller, because the notes are gone.' },
      { q: 'Can I keep the date and take out the rest?', a: 'Yes: pick Date and camera under Hidden in the file. Then photos of a trip stay in order, and the place, names and serial numbers are gone.' },
      { q: 'Will my photo lie on its side afterwards?', a: 'No. Which way up it is belongs to the notes too, and many programs throw that out with the rest. Here it stays.' },
      { q: 'Can somebody still find out where it was taken?', a: 'Not from the file. From the picture perhaps: a street sign, a view from the window, a school on a shirt. Look at it once as a stranger would.' },
      STAYS, FREE,
    ],
  },
  {
    slug: 'responsive-images', name: 'srcset sizes generator breakpoints', title: 'Responsive image generator with srcset',
    description: 'Get each picture in the few widths that are worth it, as small as they get, with the srcset and sizes to paste. Many at once. Free, nothing is uploaded.',
    intro: 'With one file for everybody, each phone loads the pixels of a large screen. Get your pictures in the few widths that are worth it, and the HTML that lets every screen take the right one.',
    uses: 'Large pictures at the top of a page, photos in articles, shops and portfolios.',
    steps: [
      CHOOSE,
      'Say how wide they get on your page: as wide as the window, or so many pixels. That decides how many files there are, and how wide they are. You can type other widths too.',
      'Press a width above the picture to look at that file, and pull the edge to compare it.',
      'Download the ZIP. It holds every file, with its width in its name, and a page with the HTML for each picture.',
      'Put the files on your website, and the HTML where the picture goes. Then write into alt what there is to see.',
    ],
    faq: [
      { q: 'How many widths does a picture need?', a: 'Three do most of the work, and five nearly all of it. The tool makes as many as are worth it: five for a picture as wide as the window, three for a small one. One more would have to save people at least 3% of what they load.' },
      { q: 'What does sizes say?', a: 'How wide the picture gets on the page. The browser picks a file before it knows your CSS, so you have to tell it: “(min-width: 800px) 800px, 100vw” means 800 pixels in a window of 800 or more, and the whole window below that. Without it the browser takes every picture to be as wide as the window.' },
      { q: 'Why does a phone load a file that is wider than its screen?', a: 'Because it has more pixels than it says. An iPhone 14 is 390 CSS pixels wide and has three real ones for each, which makes 1,170. The browser works that out by itself: in srcset you only write how wide the files are.' },
      { q: 'I made the window narrow, and it still shows the large file. Why?', a: 'Chrome and Safari keep a file they already have, as loading a smaller one would save nothing. Load the page again in the narrow window. The page in the ZIP names the file that your browser took.' },
      { q: 'srcset or <picture>?', a: 'srcset for the same picture in several widths: the browser chooses. <picture> for another picture, such as an upright cut for phones: there you choose, and the browser has to follow.' },
      { q: 'Do WordPress, Shopify and Next.js not do this by themselves?', a: 'They do make the files. How wide a picture gets on your page they can only guess, so set sizes there too: the maker above tells you what to write. The files from here are for pages you build by hand, or with a program that leaves pictures as they are.' },
      { q: 'What about old browsers?', a: 'What does not know srcset loads the file in src, and that is the widest. Every browser since 2016 knows it.' },
      STAYS, FREE,
    ],
  },
];

export const compressorPageBySlug = (slug: string) => COMPRESSOR_PAGES.find((p) => p.slug === slug);
