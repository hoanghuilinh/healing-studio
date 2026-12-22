// One conversion each, at /tools/color-converter/<slug>: it works on the page itself, with a table,
// questions and the code. "Open it in the tool" opens the tool with that colour (#c=…&to=…), or on
// a whole file (#file=…): the tool does not load these texts.
import type { Notation } from '../tools/color-converter/convert';
import type { FileNotation } from '../tools/color-converter/stylesheet';

interface Page {
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
}
/** From one notation to another. */
export interface PairPage extends Page {
  from: Notation;
  to: Notation;
  /** The colour it opens with. */
  sample: string;
  code: { label: string; note: string; text: string };
}
/** Every colour of a file. */
export interface FilePage extends Page {
  file: FileNotation;
  before: string;
}
/** The whole of a list. */
export interface ListPage extends Page {
  to: Notation;
  sample: string;
  list: 'tailwind';
}
export type ConverterPage = PairPage | FilePage | ListPage;

const TO_LINEAR = `    const c = parseInt(v, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;`;
const TO_OKLCH = `  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z;
  const A = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const B = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  const C = Math.hypot(A, B);
  const H = C < 0.0001 ? 0 : (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  return \`oklch(\${(L * 100).toFixed(2)}% \${C.toFixed(4)} \${H.toFixed(2)})\`;`;
const FROM_OKLCH = `// l from 0 to 1, c from 0 to about 0.37, h in degrees
function oklchToRgb(l, c, h) {
  const a = c * Math.cos(h * Math.PI / 180);
  const b = c * Math.sin(h * Math.PI / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => {
    const x = Math.min(1, Math.max(0, v));
    return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
  });
}`;
const HSL_TO_RGB = `// h in degrees, s and l from 0 to 100
function hslToRgb(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return [0, 8, 4].map((n) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  });
}`;
const same = (what: string) => `JavaScript for the same conversion, with no library. ${what}`;
const paste = (name: string) => `Paste ${name}, or type it. Any other notation works too, and so does a name such as royalblue.`;
const open = 'Open it in the tool to change how light, strong or see-through the color is, and to copy it in every other format.';

export const CONVERTER_PAGES: ConverterPage[] = [
  {
    slug: 'hex-to-oklch', title: 'HEX to OKLCH converter', from: 'hex', to: 'oklch', sample: '#3B5BFF',
    description: 'Convert HEX to OKLCH: paste a hex code and copy the oklch() color for CSS, Tailwind 4 or shadcn/ui. Exact for every hex code, and free.',
    intro: 'Paste a hex code and copy the same color as oklch(), the notation Tailwind CSS 4 and shadcn/ui are written in. It says how light, how strong and which hue a color is, the way people see it.',
    uses: 'Tailwind CSS 4 themes, shadcn/ui, design tokens, tints and dark modes.',
    steps: [paste('a hex code of 3, 4, 6 or 8 digits'), 'Copy the oklch() value and use it in CSS wherever a color can stand.', 'To make it lighter or darker, change only the first number. The hue stays where it is.', open],
    faq: [
      { q: 'Is anything lost?', a: 'No. We tried all 16,777,216 hex codes: turned into OKLCH and back, every one is the same hex code again.' },
      { q: 'Which browsers know oklch()?', a: 'Every current one: Safari since 15.4, Chrome and Edge since 111, Firefox since 113. For older ones, write the hex code on the line before it.' },
      { q: 'What do the three numbers mean?', a: 'Lightness from 0% (black) to 100% (white), chroma from 0 (grey) to about 0.37 (the strongest a screen shows), and the hue in degrees: 29 is red, 142 green, 264 blue.' },
    ],
    code: { label: 'hexToOklch', note: same('It takes six digits.'), text: `function hexToOklch(hex) {\n  const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((v) => {\n${TO_LINEAR}\n  });\n${TO_OKLCH}\n}` },
  },
  {
    slug: 'oklch-to-hex', title: 'OKLCH to HEX converter', from: 'oklch', to: 'hex', sample: '#7C3AED',
    description: 'Convert OKLCH to HEX: paste an oklch() color and copy the hex code for email, design tools and old browsers. It says when a color is too strong for HEX.',
    intro: 'Email, many design tools and older browsers only take hex codes. Paste an oklch() color and copy the hex code of what people already see on an ordinary screen.',
    uses: 'Email templates, Figma files, slides, brand guides.',
    steps: [paste('an oklch() color, or its three bare numbers'), 'Copy the hex code. A see-through color becomes one of eight digits.', open],
    faq: [
      { q: 'Why is my color duller as HEX?', a: 'HEX only holds sRGB, the colors every screen shows. OKLCH also holds the stronger ones of newer screens. On such a screen you see the difference; on others both look the same.' },
      { q: 'What happens to a color that is too strong?', a: 'Red, green and blue are cut off at the end of what sRGB has. That is what browsers do on an ordinary screen, so the hex code matches what people there see.' },
      { q: 'Can I keep the strong color where it shows?', a: 'Yes. Write the hex code first and the oklch() color on the next line, or put the strong one inside @media (color-gamut: p3).' },
    ],
    code: { label: 'oklchToHex', note: same('Colors too strong for HEX are cut off at the edge, as browsers do.'), text: `${FROM_OKLCH}\n\nfunction oklchToHex(l, c, h) {\n  return '#' + oklchToRgb(l, c, h).map((v) => v.toString(16).padStart(2, '0')).join('');\n}` },
  },
  {
    slug: 'rgb-to-oklch', title: 'RGB to OKLCH converter', from: 'rgb', to: 'oklch', sample: '#059669',
    description: 'Convert RGB to OKLCH: paste rgb(), rgba() or three numbers and copy the oklch() color for CSS, with its opacity. Free, in your browser.',
    intro: 'Paste rgb(), rgba() or just three numbers and copy the color as oklch(). Then make a hover or a dark mode by changing one number, not three.',
    uses: 'Moving a stylesheet to OKLCH, hover and pressed colors, charts.',
    steps: [paste('an rgb() or rgba() color, or three numbers from 0 to 255'), 'Copy the oklch() value. Opacity comes along after a slash.', 'For a hover, take about 5% off the lightness and leave the rest.', open],
    faq: [
      { q: 'Does it keep the opacity?', a: 'Yes. rgba(59, 91, 255, 0.4) becomes an oklch() color with / 40% at the end.' },
      { q: 'Why not stay with RGB?', a: 'You can. But no one can tell from three amounts of light how bright a color looks. In OKLCH two colors with the same first number look equally light, which makes scales and dark modes far easier.' },
      { q: 'Do blends change too?', a: 'Only if you ask for it. A gradient or color-mix() uses OKLCH when you write "in oklch". It keeps the middle of a blend from turning grey.' },
    ],
    code: { label: 'rgbToOklch', note: same('Each number is from 0 to 255.'), text: `function rgbToOklch(...rgb) {\n  const [r, g, b] = rgb.map((v) => {\n    const c = v / 255;\n    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;\n  });\n${TO_OKLCH}\n}` },
  },
  {
    slug: 'oklch-to-rgb', title: 'OKLCH to RGB converter', from: 'oklch', to: 'rgb', sample: '#DB2777',
    description: 'Convert OKLCH to RGB: paste an oklch() color and copy rgb(), with commas for older tools if you like. Opacity comes along. Free, in your browser.',
    intro: 'For canvas, charts, native code and anything else that wants red, green and blue: paste an oklch() color and copy the three numbers.',
    uses: 'Canvas and chart libraries, PDF makers, LED lights, older CSS.',
    steps: [paste('an oklch() color, or its three bare numbers'), 'Copy the rgb() value.', 'For tools that want commas, open it in the tool and turn on Commas in RGB and HSL.', open],
    faq: [
      { q: 'With commas or without?', a: 'Both are right in browsers. rgb(59 91 255) is the newer way, and every browser of the last years reads it. Email and many libraries only know rgb(59, 91, 255).' },
      { q: 'Why are some values exactly 0 or 255?', a: 'The color is stronger than sRGB can hold, so that channel ends at its limit. An ordinary screen would show the same.' },
      { q: 'Is it rounded?', a: 'To whole numbers, as screens have 256 steps for each channel. The rounding is too small to see.' },
    ],
    code: { label: 'oklchToRgb', note: same('It gives back three numbers from 0 to 255.'), text: FROM_OKLCH },
  },
  {
    slug: 'hsl-to-oklch', title: 'HSL to OKLCH converter', from: 'hsl', to: 'oklch', sample: '#2563EB',
    description: 'Convert HSL to OKLCH: paste hsl() or bare values such as 222.2 47.4% 11.2% from a shadcn/ui theme and copy the oklch() color for Tailwind 4.',
    intro: 'Older shadcn/ui themes keep bare HSL values such as 222.2 47.4% 11.2%. Paste one and copy the oklch() color that Tailwind CSS 4 and newer themes use.',
    uses: 'Moving a shadcn/ui theme to Tailwind 4, scales, dark modes.',
    steps: [paste('an hsl() color or its bare values'), 'Copy the oklch() value.', 'In the theme, put it straight into the variable, then write var(--primary) where hsl(var(--primary)) was.', 'For a whole theme, use A whole file in the tool: it changes both at once.'],
    faq: [
      { q: 'What is wrong with HSL?', a: 'Its lightness is not what people see. At 50%, yellow is almost as bright as white and blue is nearly dark. In OKLCH the same number looks the same, whatever the hue.' },
      { q: 'Why does my hue have another number?', a: 'Both go round in 360 degrees but start at different places: red is 0 in HSL and about 29 in OKLCH.' },
      { q: 'Can I convert my theme in one go?', a: 'Yes. Open the tool, choose A whole file and paste it. Values inside variables, and the hsl() around them, are changed together.' },
    ],
    code: { label: 'hslToOklch', note: same('The hue is in degrees, the other two from 0 to 100.'), text: `${HSL_TO_RGB}\n\nfunction hslToOklch(h, s, l) {\n  const [r, g, b] = hslToRgb(h, s, l).map((v) => {\n    const c = v / 255;\n    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;\n  });\n${TO_OKLCH}\n}` },
  },
  {
    slug: 'hex-to-rgb', title: 'HEX to RGB converter', from: 'hex', to: 'rgb', sample: '#F43F5E',
    description: 'Convert HEX to RGB: paste a hex code of 3, 4, 6 or 8 digits and copy rgb() for CSS, with its opacity. The way to work it out by hand is below.',
    intro: 'A hex code is three numbers in disguise. Paste one and copy red, green and blue as rgb(), ready for CSS, a chart or a design tool.',
    uses: 'CSS, charts, slides, video editors, lights.',
    steps: [paste('a hex code, with or without #'), 'Copy the rgb() value. Eight digits give a color with opacity.', 'By hand: read two digits at a time. The first counts sixteens, the second ones, and A to F stand for 10 to 15. 3B is 3 × 16 + 11 = 59.', open],
    faq: [
      { q: 'What does a hex code of three digits mean?', a: 'Each digit counts twice: #3BF is #33BBFF, so rgb(51 187 255).' },
      { q: 'And one of eight digits?', a: 'The last two say how solid the color is, from 00 (not there) to FF (solid). #3B5BFF80 is half see-through.' },
      { q: 'Are the two exactly the same color?', a: 'Yes. They are the same three numbers, written in base 16 or base 10.' },
    ],
    code: { label: 'hexToRgb', note: same('It takes six digits, with or without #.'), text: `function hexToRgb(hex) {\n  return hex.match(/[0-9a-f]{2}/gi).map((v) => parseInt(v, 16));\n}` },
  },
  {
    slug: 'rgb-to-hex', title: 'RGB to HEX converter', from: 'rgb', to: 'hex', sample: '#14B8A6',
    description: 'Convert RGB to HEX: paste rgb(), rgba() or three numbers and copy the hex code. Opacity becomes the last two digits. Free, in your browser.',
    intro: 'Paste three numbers from a design tool, a photo or a stylesheet, and copy the hex code that stands for the same color.',
    uses: 'CSS, brand guides, email, sharing a color in a chat.',
    steps: [paste('rgb(), rgba() or three numbers from 0 to 255'), 'Copy the hex code. An opacity below 100% adds two digits at the end.', 'By hand: divide each number by 16. What you get is the first digit, what is left the second. 91 is 5 and 11, so 5B.', open],
    faq: [
      { q: 'What about rgba()?', a: 'It works. rgba(59, 91, 255, 0.5) becomes #3B5BFF80. Every current browser reads hex codes of eight digits.' },
      { q: 'Capitals or small letters?', a: 'Both mean the same. Pick one and keep to it.' },
      { q: 'My numbers go from 0 to 1. What now?', a: 'Then they come from app or 3D code. Paste them as color(srgb 0.23 0.36 1), or the whole line of SwiftUI, and they are read as such.' },
    ],
    code: { label: 'rgbToHex', note: same('Each number is from 0 to 255.'), text: `function rgbToHex(r, g, b) {\n  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');\n}` },
  },
  {
    slug: 'hex-to-hsl', title: 'HEX to HSL converter', from: 'hex', to: 'hsl', sample: '#8B5CF6',
    description: 'Convert HEX to HSL: paste a hex code and copy hsl() with hue, saturation and lightness for CSS. Free, with OKLCH beside it for when lightness matters.',
    intro: 'Paste a hex code and copy it as hue, saturation and lightness. It is the easiest notation to change by hand: turn the hue, or move the lightness a little.',
    uses: 'Quick color changes in CSS, shadcn/ui themes for Tailwind 3, teaching.',
    steps: [paste('a hex code of 3, 4, 6 or 8 digits'), 'Copy the hsl() value.', 'For a theme that keeps bare values in its variables, copy only what is between the brackets.', open],
    faq: [
      { q: 'Why does it have a decimal?', a: 'Whole numbers cannot say every hex code: there are 16.8 million of those and only 3.7 million whole HSL values. A decimal appears only when the color would change without it.' },
      { q: 'HSL or OKLCH?', a: 'HSL is fine for a quick change of one color. For a scale, or colors that must look equally bright, use OKLCH: in HSL a yellow and a blue of the same lightness look nothing alike.' },
      { q: 'Is HSL the same as HSB?', a: 'No, though the hue is. Design tools such as Figma and Photoshop show HSB, where 100% brightness is the pure color and not white. The tool has both.' },
    ],
    code: { label: 'hexToHsl', note: same('It takes six digits and gives back hue, saturation and lightness.'), text: `function hexToHsl(hex) {\n  const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((v) => parseInt(v, 16) / 255);\n  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;\n  const l = (max + min) / 2;\n  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;\n  const h = !d ? 0 : max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;\n  return [(h * 60 + 360) % 360, s * 100, l * 100];\n}` },
  },
  {
    slug: 'hsl-to-hex', title: 'HSL to HEX converter', from: 'hsl', to: 'hex', sample: '#0891B2',
    description: 'Convert HSL to HEX: paste hsl(), hsla() or bare values from a theme and copy the hex code. Degrees, turns and opacity all work. Free, in your browser.',
    intro: 'Paste an hsl() color, or the bare values of a theme, and copy the hex code for a design tool, an email or a brand guide.',
    uses: 'Taking theme colors into Figma, email, documents.',
    steps: [paste('hsl(), hsla() or bare values such as 230 100% 62%'), 'Copy the hex code. An opacity below 100% adds two digits at the end.', open],
    faq: [
      { q: 'Does it read shadcn/ui values?', a: 'Yes. Paste 222.2 47.4% 11.2% as it stands in the theme, or the whole line with the name of the variable.' },
      { q: 'Can the hue be more than 360?', a: 'Yes, it goes round: 390 is the same as 30, and -30 the same as 330. Turns, radians and gradians work too.' },
      { q: 'Why do two of my HSL colors give one hex code?', a: 'They are closer together than the 256 steps a screen has for each channel, so they are one color there.' },
    ],
    code: { label: 'hslToHex', note: same('The hue is in degrees, the other two from 0 to 100.'), text: `${HSL_TO_RGB}\n\nfunction hslToHex(h, s, l) {\n  return '#' + hslToRgb(h, s, l).map((v) => v.toString(16).padStart(2, '0')).join('');\n}` },
  },
  {
    slug: 'hex-to-p3', title: 'HEX to Display P3 converter', from: 'hex', to: 'p3', sample: '#FF3B30',
    description: 'Convert HEX to Display P3: copy color(display-p3 ...) for CSS or SwiftUI, then make it stronger than HEX can go, on screens that show it.',
    intro: 'Display P3 is what iPhones, Macs and most newer phones show: about a quarter more colors than HEX can say. Paste a hex code to get the same color there, then turn the chroma up.',
    uses: 'Apple apps, brand colors that should glow, photo sites.',
    steps: [paste('a hex code'), 'Copy the color(display-p3 ...) value: the same color, said in the wider space.', 'To go beyond HEX, open it in the tool, choose Wide colour screens and move Chroma to the right.', 'Keep the hex code on the line before it, for browsers and screens that need it.'],
    faq: [
      { q: 'Will the color look stronger?', a: 'Not by converting alone: the same color in P3 looks the same. Only after you raise the chroma does it go beyond what HEX can show.' },
      { q: 'What do people with an ordinary screen see?', a: 'The nearest their screen has. Nothing breaks. In CSS you can also ask with @media (color-gamut: p3).' },
      { q: 'Why not use the same numbers?', a: 'Because 100% red is a different red in each space. #FF0000 read as P3 becomes a stronger red, which may be what you want, but it is another color.' },
    ],
    code: { label: 'hexToP3', note: same('It takes six digits.'), text: `function hexToP3(hex) {\n  const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((v) => {\n${TO_LINEAR}\n  });\n  const p3 = [\n    0.822461969 * r + 0.177538031 * g,\n    0.033194199 * r + 0.966805801 * g,\n    0.017082631 * r + 0.072397441 * g + 0.910519929 * b,\n  ].map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));\n  return \`color(display-p3 \${p3.map((v) => +v.toFixed(4)).join(' ')})\`;\n}` },
  },
  {
    slug: 'hex-to-swiftui', title: 'HEX to SwiftUI Color converter', from: 'hex', to: 'swift', sample: '#0A84FF',
    description: 'Convert a hex code to a SwiftUI Color: copy Color(red:green:blue:) with the right numbers, or an extension that takes the hex code itself.',
    intro: 'SwiftUI has no way to take a hex code. Paste one and copy the Color with its three numbers, or add the short extension below and write Color(hex: 0x3B5BFF) yourself.',
    uses: 'iPhone, iPad, Mac and Apple Watch apps.',
    steps: [paste('a hex code from the design'), 'Copy the Color(red:green:blue:) line into your code.', 'For stronger colors, open it in the tool and choose Wide colour screens: the line then says .displayP3.', 'For a color that differs in dark mode, put both into the asset catalog of your project.'],
    faq: [
      { q: 'Why are the numbers below 1?', a: 'SwiftUI counts each channel from 0 to 1 and HEX from 0 to 255. 0x5B is 91, and 91 / 255 is 0.357.' },
      { q: 'Does it read SwiftUI code too?', a: 'Yes. Paste Color(red: 0.23, green: 0.36, blue: 1) or a UIColor with numbers and get the hex code back.' },
      { q: 'Are three decimals enough?', a: 'Yes. Two neighbouring hex values are 0.004 apart, so three decimals always find the right one.' },
    ],
    code: { label: 'Color+Hex.swift', note: 'An extension for your project. Then write Color(hex: 0x3B5BFF).', text: `import SwiftUI\n\nextension Color {\n    init(hex: UInt32, opacity: Double = 1) {\n        self.init(\n            .sRGB,\n            red: Double((hex >> 16) & 0xFF) / 255,\n            green: Double((hex >> 8) & 0xFF) / 255,\n            blue: Double(hex & 0xFF) / 255,\n            opacity: opacity\n        )\n    }\n}` },
  },
  {
    slug: 'hex-to-flutter-color', title: 'HEX to Flutter Color converter', from: 'hex', to: 'compose', sample: '#0468D7',
    description: 'Convert a hex code to a Flutter or Jetpack Compose Color: copy Color(0xFF3B5BFF), with the opacity moved to the front, where Android wants it.',
    intro: 'Flutter and Jetpack Compose write a color as 0x, then its opacity, then the hex code. Paste a hex code, with opacity or without, and copy the Color.',
    uses: 'Flutter, Jetpack Compose and Compose Multiplatform apps.',
    steps: [paste('a hex code from the design'), 'Copy the Color(0xFF...) line. It is the same in Dart and in Kotlin.', 'In Flutter you can put const in front of it, as the color never changes.', open],
    faq: [
      { q: 'Why does nothing show with 0x3B5BFF?', a: 'Because the first two of eight digits say how solid the color is. Without them it is 00, fully see-through. Put FF in front: 0xFF3B5BFF.' },
      { q: 'How do I write half see-through?', a: 'With 80 in front: 0x803B5BFF. In CSS the same two digits stand at the end, #3B5BFF80. The converter moves them for you.' },
      { q: 'And for Android XML?', a: 'There it is a hex code with the opacity first as well: #803B5BFF.' },
    ],
    code: { label: 'theme.dart, Theme.kt', note: 'How it looks in a theme, first in Flutter, then in Jetpack Compose.', text: `// Flutter\nfinal theme = ThemeData(\n  colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0468D7)),\n);\n\n// Jetpack Compose\nval LightColors = lightColorScheme(\n    primary = Color(0xFF0468D7),\n    onPrimary = Color(0xFFFFFFFF),\n)` },
  },
  {
    slug: 'css-to-oklch', title: 'Convert a CSS file to OKLCH', file: 'oklch',
    description: 'Turn every color of a stylesheet or shadcn/ui theme into OKLCH at once: hex, rgb(), hsl() and bare values in variables. The rest stays as it was.',
    intro: 'Paste a whole stylesheet and get it back with every color in OKLCH: hex codes, rgb(), hsl() and the bare values of older shadcn/ui themes. Everything else stays letter for letter.',
    uses: 'Moving to Tailwind CSS 4, shadcn/ui themes, design tokens, SVG files.',
    before: `:root {
  --background: 0 0% 100%;
  --primary: 221.2 83.2% 53.3%;
  --ring: #3B5BFF; /* same as in Figma */
}

.button {
  background: hsl(var(--primary));
  box-shadow: 0 2px 8px rgba(2, 8, 23, 0.16);
}
.button:hover {
  background: hsl(var(--primary) / 0.9);
}
`,
    steps: ['Open the tool and choose A whole file.', 'Paste your stylesheet, or drop the file on the page.', 'Look through Changes: every color is listed with what it became.', 'Copy the result, or download it under the same name. If other files say hsl(var(--primary)), change them to var(--primary).'],
    faq: [
      { q: 'What happens to hsl(var(--primary))?', a: 'When the variable is in the same file, both change: the value becomes a whole color and the function around it goes. With an opacity it becomes color-mix(), which works with Tailwind too.' },
      { q: 'What does it leave alone?', a: 'Comments, links such as href="#add", selectors such as #fade, names such as white, and colors made of variables it cannot see. It tells you how many of the last there are.' },
      { q: 'Does it work on Tailwind classes?', a: 'Yes, in HTML and component files too. bg-[#3B5BFF] becomes bg-[oklch(55.64%_0.2441_268.25)], with the underscores Tailwind wants in place of spaces.' },
      { q: 'Is my file sent anywhere?', a: 'No. The work is done by your browser, on your device, and the file is not kept. You can turn the network off and it still works.' },
    ],
  },
  {
    slug: 'tailwind-colors', title: 'Tailwind colors in HEX, RGB and OKLCH', list: 'tailwind', to: 'hex', sample: '#155DFC',
    description: 'Every Tailwind CSS 4 color from 50 to 950 as a hex code, rgb() and oklch(), in one table you can search. Copy them all as a theme in HEX.',
    intro: 'Tailwind CSS 4 lists its colors in OKLCH only. Here is every one of them as a hex code and in RGB too, as an ordinary screen shows it, for Figma, email and charts.',
    uses: 'Design tools, email, charts, checking which step a color is.',
    steps: ['Find a color by its name, or search the page for a hex code to learn which step it is.', 'Press a value to select it, then copy it.', 'To have your whole theme in hex codes, copy the block at the end into your CSS.', 'For a color of your own, paste it into the converter: it names the nearest one of Tailwind.'],
    faq: [
      { q: 'Are these the colors of Tailwind 3?', a: 'No, version 4 has slightly stronger ones. Blue 500 was #3B82F6 and is now oklch(62.3% 0.214 259.815), which an ordinary screen shows as #2B7FFF.' },
      { q: 'Why does another list differ by a digit?', a: 'Some of these colors are stronger than HEX can say, and tools bring them back in different ways. These codes are what a browser puts on an ordinary screen.' },
      { q: 'Is this page from the makers of Tailwind?', a: 'No. Tailwind CSS is open source under the MIT licence, and the values are read from its package. This page is made by Healing Studio.' },
    ],
  },
];

export const converterPageBySlug = (slug: string | null) => CONVERTER_PAGES.find((p) => p.slug === slug);
