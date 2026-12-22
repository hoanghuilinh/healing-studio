// Pages for single patterns, at /tools/pattern/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>, which picks the pattern and one of its colour pairs.
export interface PatternPage {
  slug: string;
  /** Pattern id in src/tools/pattern/pattern.ts. */
  id: string;
  title: string;
  texture: boolean;
  description: string;
  intro: string;
  uses: string;
  /** Colour pairs: the pattern, then the background. The first is the large picture. */
  looks: [string, string][];
  tip: { q: string; a: string };
}

type Copy = [intro: string, uses: string, question: string, answer: string];
const page = (slug: string, id: string, name: string, looks: [string, string][], [intro, uses, q, a]: Copy): PatternPage => {
  const texture = slug.endsWith('-texture');
  return {
    slug, id, texture, looks, intro, uses, tip: { q, a },
    title: `${name} generator`,
    description: `Free seamless ${name.toLowerCase()} in your own colors. ${texture ? 'Set its size and strength, then download a PNG tile or a 4K picture.' : 'Set its size and weight, then download an SVG or PNG tile, a 4K picture, or copy the CSS.'} No sign-up.`,
  };
};

export const PATTERN_PAGES: PatternPage[] = [
  page('dot-pattern', 'dots', 'Dot pattern', [['#3A5BFF', '#EEF1FF'], ['#8A93A8', '#F7F8FB'], ['#F4C95D', '#23213A'], ['#0F6B5C', '#D9F2EA']], [
    'Small dots in straight rows, like dotted notebook paper. The quietest pattern of all, and the easiest to put text on.',
    'Page backgrounds, canvases in web apps, planners and slides.',
    'How do I make the dots fainter?', 'Choose a dot colour close to the background, or lower Weight for smaller dots. Behind text, the difference should be just visible.']),
  page('polka-dot-pattern', 'polka', 'Polka dot pattern', [['#FFF4DC', '#E4572E'], ['#D6336C', '#FFE8F0'], ['#FFFFFF', '#5C7CFA'], ['#2B2D42', '#F8F1E5']], [
    'Large dots in offset rows, the classic from fabric and wrapping paper. Cheerful in bright colours, retro in cream and red.',
    'Gift wrap, party invitations, packaging and children’s products.',
    'What is the difference between dots and polka dots?', 'Dots sit in straight rows. Polka dots are larger, and every second row moves half a step, so no lines show between them.']),
  page('grid-pattern', 'grid', 'Grid pattern', [['#A9C4B5', '#F4FAF6'], ['#C5CCDA', '#FFFFFF'], ['#3B4A78', '#141B33'], ['#E9A6A6', '#FFF7F5']], [
    'Thin lines that cross at right angles, like graph paper or a blueprint. It gives a page order without drawing attention.',
    'Technical diagrams, landing pages, notebooks and product shots.',
    'Can I match an 8 pixel layout grid?', 'Yes. Set Size to 8, 16, 24 or 32: the tile is always a whole number of pixels, so the lines stay on your layout.']),
  page('diagonal-stripe-pattern', 'lines', 'Diagonal stripe pattern', [['#F2B705', '#22223B'], ['#C9D3FF', '#EEF1FF'], ['#FFFFFF', '#E4572E'], ['#2D6A4F', '#D8F3DC']], [
    'Even stripes at 45 degrees. Fine and pale they are a soft shade; wide and in two strong colours they read as a warning.',
    'Banners, disabled or empty areas in an interface, sale labels and sports graphics.',
    'How do I make stripes of equal width?', 'Set Weight so the stripe and the gap look the same, then use Swap colours to check: the picture should hardly change.']),
  page('crosshatch-pattern', 'crosshatch', 'Crosshatch pattern', [['#7A5C3E', '#F6EFE4'], ['#4C5B8F', '#E9EDFB'], ['#E0B0FF', '#2C1A3D'], ['#94A3B8', '#F8FAFC']], [
    'Diagonal lines crossing both ways, like the shading in an etching or a woven net.',
    'Labels, book covers, map legends and vintage designs.',
    'How do I use it to fill part of a chart?', 'Tick No background, download the SVG tile and use it as a fill. The colour behind shows through, so one tile works on every bar.']),
  page('checkered-pattern', 'checks', 'Checkered pattern', [['#1F1F1F', '#F5F5F0'], ['#E8C7A0', '#FBF3E9'], ['#D6336C', '#FFD6E4'], ['#2F9E6E', '#EAF7F0']], [
    'Squares that take turns, like a chessboard or a racing flag. Strong in black and white, friendly in two soft tones.',
    'Racing and food graphics, retro posters, picnic themes and shoe prints.',
    'Why do my squares not touch?', 'Weight sets how much of its place each square fills. At 100% the corners meet; lower values leave a gap between them.']),
  page('plus-sign-pattern', 'plus', 'Plus sign pattern', [['#C2255C', '#FFF0F6'], ['#9AA5CE', '#24283B'], ['#0CA678', '#E6FCF5'], ['#F08C00', '#FFF9DB']], [
    'Small plus signs in offset rows. It has the calm of dots with a more technical, exact look.',
    'Health and education sites, software landing pages and app onboarding.',
    'Can I use it for a medical design?', 'Yes, but avoid a red sign on white: the red cross emblem is protected by law in most countries. Green, blue or pink are safe.']),
  page('zigzag-pattern', 'zigzag', 'Zigzag pattern', [['#FFFFFF', '#2A9D8F'], ['#E76F51', '#FDF0E7'], ['#3D5A80', '#E0FBFC'], ['#FFD166', '#3A2E5C']], [
    'Rows of sharp turns, also called chevron. It has energy and a direction, so a little goes a long way.',
    'Textiles, sports designs, borders and bold section backgrounds.',
    'Is this the same as a chevron pattern?', 'Nearly. A chevron pattern uses thick bands: raise Weight until the lines and the gaps are as wide as each other.']),
  page('wave-pattern', 'waves', 'Wave pattern', [['#1C7ED6', '#E7F5FF'], ['#74C0C4', '#0B3C49'], ['#F2A07B', '#FFF4EC'], ['#9775FA', '#F3F0FF']], [
    'Smooth lines that rise and fall like water. Calmer than a zigzag, with a gentle sideways movement.',
    'Travel, wellness and seaside brands, stationery and section dividers.',
    'Can I get waves that run up and down?', 'Download the SVG tile and turn it 90 degrees in your design tool. It repeats that way too.']),
  page('scallop-pattern', 'scales', 'Scallop pattern', [['#F9D5DC', '#B02A50'], ['#2C7A7B', '#E6FFFA'], ['#D4A24C', '#1D2B4A'], ['#7C9A6D', '#F3F7EE']], [
    'Overlapping half circles, like fish scales, roof tiles or the Japanese seigaiha waves.',
    'Restaurant menus, fabric, art deco posters and packaging.',
    'How do I get an art deco look?', 'Use gold lines on navy or dark green, a Size around 80 and a low Weight. The third example on this page is a good start.']),
  page('triangle-pattern', 'triangles', 'Triangle pattern', [['#4263EB', '#DBE4FF'], ['#F76707', '#FFF4E6'], ['#343A40', '#F1F3F5'], ['#66D9E8', '#0B3954']], [
    'Rows of triangles that fit together without a gap. Clean geometry that suits modern and playful designs alike.',
    'Tech and event branding, wrapping paper, quilts and presentations.',
    'Can I leave space between the triangles?', 'Yes. Lower Weight: each triangle shrinks towards its middle and the background shows around it.']),
  page('honeycomb-pattern', 'honeycomb', 'Honeycomb pattern', [['#E8A317', '#FFF6E0'], ['#0F6B5C', '#D9F2EA'], ['#4DABF7', '#102A43'], ['#B8BFCC', '#FAFBFC']], [
    'Hexagons that share their sides, the way bees build. It says honey in yellow, and science or technology in blue.',
    'Honey and food labels, chemistry, blockchain and network graphics.',
    'Are the hexagons regular?', 'Yes, all six sides are equal. The tile height is rounded to a whole pixel, so nothing shows where tiles meet.']),
  page('isometric-cube-pattern', 'cubes', 'Isometric cube pattern', [['#7048E8', '#F0EBFF'], ['#8C3B7A', '#FBE3F1'], ['#495057', '#F1F3F5'], ['#E67700', '#FFF3BF']], [
    'Stacked cubes that seem to stand out from the page, made from three shades of one colour. Also known as tumbling blocks.',
    'Game graphics, architecture, quilts, floors and bold covers.',
    'How do I make the depth stronger?', 'Raise Weight. It darkens the two sides of each cube while the top stays light.']),
  page('confetti-pattern', 'confetti', 'Confetti pattern', [['#FFC76B', '#2A1B4D'], ['#F03E3E', '#FFF5F5'], ['#20C997', '#E6FCF5'], ['#FFFFFF', '#F783AC']], [
    'Short strokes scattered at every angle, spread evenly so there are no clumps or holes.',
    'Birthday and launch announcements, sale banners and greeting cards.',
    'Can I get a different arrangement?', 'Yes. Press New arrangement as often as you like; each one repeats without a seam.']),
  page('grain-texture', 'grain', 'Grain texture', [['#5C6FB1', '#24305E'], ['#C77B58', '#F4DCCB'], ['#9AA0A6', '#F1F3F4'], ['#4F7F6B', '#CFE5DA']], [
    'Fine, even noise like photographic film. It takes the flat, digital look off a plain colour.',
    'Posters, hero sections, album covers and anything that looks too smooth.',
    'How do I put grain over my own picture?', 'Tick No background and download the PNG tile. Lay it over your picture as a repeating layer, and lower its opacity if needed.']),
  page('paper-texture', 'paper', 'Paper texture', [['#CDBFA6', '#F6F0E4'], ['#B7BCC4', '#F7F8F9'], ['#B58A5A', '#E3C9A4'], ['#8FA38C', '#E6EDE2']], [
    'Soft, uneven tone like uncoated or recycled paper. Warm beige reads as old paper, light grey as a fresh sheet.',
    'Menus, invitations, book pages, letters and handmade brands.',
    'How do I make it look like kraft paper?', 'Use a brown pair such as the third example on this page, and raise Strength a little.']),
  page('linen-texture', 'linen', 'Linen texture', [['#A9B0BC', '#EEF0F3'], ['#C2A878', '#F5EDDC'], ['#6B7FA8', '#D5DDEC'], ['#4A4E57', '#2B2E34']], [
    'Threads crossing over and under, with the small irregularities of real cloth.',
    'Wedding stationery, home and fashion brands, and calm page backgrounds.',
    'Does it stay sharp when printed?', 'Yes, at the right size. For print, download the 3840×2160 picture rather than enlarging the small tile.']),
  page('speckle-texture', 'speckle', 'Speckle texture', [['#7A6A58', '#F3EBDD'], ['#2F3E46', '#CAD2C5'], ['#E4572E', '#FFF4EC'], ['#F1F3F5', '#364FC7']], [
    'Loose specks in many sizes, like stoneware glaze, a bird’s egg or a paint brush flicked over paper.',
    'Ceramics and coffee brands, packaging, stationery and natural products.',
    'Can I make fewer specks?', 'Lower Strength. New arrangement moves the specks without changing how many there are.']),
];

export const patternPageBySlug = (slug: string | null | undefined) => PATTERN_PAGES.find((p) => p.slug === slug);
/** The picture of one look; the first is the large one. */
export const patternImage = (slug: string, look = 0) => (look ? { src: `/tools/pattern-${slug}-${look + 1}.webp`, width: 640, height: 480 } : { src: `/tools/pattern-${slug}.webp`, width: 1200, height: 900 });
