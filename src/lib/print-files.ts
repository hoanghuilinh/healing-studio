// Filled shapes as a PDF and as an EPS, the two files that print shops ask for. Both say the same with the same words: an EPS begins by
// explaining those of a PDF. Black, white and gray are black ink alone: four inks one upon the other never lie exactly on each
// other, and that blurs what is thin.
import { stepsOf } from './path-steps';

/** Colors at even steps, along a line (from, to) or out from the middle of a circle (middle, radius). */
export interface Blend { inks: string[]; line?: readonly number[]; round?: readonly number[] }
/** A picture and where it goes: its colors and, where one can see through it, how much is there, a byte for each. */
export interface Bitmap { width: number; height: number; rgb: Uint8Array; alpha?: Uint8Array; box: readonly [x: number, y: number, w: number, h: number] }
export interface Layer {
  /** As in an SVG. A picture is cut to it, if there is one. */
  d: string;
  fill: string | Blend | Bitmap;
  /** Where one of its outlines lies in another there is a hole. */
  even?: boolean;
  /** Pushed to the right and down, and made larger. */
  at?: readonly [x: number, y: number, scale: number];
  /** Below 1 one can see through it. An EPS cannot say that. */
  alpha?: number;
}
/** `cm`: how wide it is on paper. */
export interface Page { width: number; height: number; cm: number; title: string; layers: Layer[] }

const num = (v: number) => String(+v.toFixed(3)).replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0');
const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const isBitmap = (fill: Layer['fill']): fill is Bitmap => typeof fill === 'object' && 'rgb' in fill;

/** What is drawn, in the words of a PDF; and the blends, pictures and shades of glass it speaks of. */
function told({ width, height, cm, layers }: Page) {
  const points = (cm / 2.54) * 72, k = points / width, high = height * k, blends: string[] = [], pictures: Bitmap[] = [], glass: number[] = [];
  // Paper is measured from below.
  const lines = [`q ${num(k)} 0 0 ${num(-k)} 0 ${num(high)} cm`];
  for (const { d, fill, even, at, alpha = 1 } of layers) {
    const path = stepsOf(d).map(([letter, ...v]) => `${v.map(num).join(' ')}${v.length ? ' ' : ''}${letter === 'Z' ? 'h' : letter.toLowerCase()}`);
    lines.push('q');
    if (alpha < 1) { glass.push(alpha); lines.push(`/G${glass.length} gs`); }
    if (at) lines.push(`${num(at[2])} 0 0 ${num(at[2])} ${num(at[0])} ${num(at[1])} cm`);
    if (typeof fill === 'string') {
      const [r, g, b] = parts(fill);
      lines.push(r === g && g === b ? `${num(r)} g` : `${num(r)} ${num(g)} ${num(b)} rg`, ...path, even ? 'f*' : 'f');
    } else if (isBitmap(fill)) {
      const [x, y, w, h] = fill.box;
      pictures.push(fill);
      if (path.length) lines.push(...path, 'W n');
      // A picture fills a square of one by one, upright where up is up.
      lines.push(`${num(w)} 0 0 ${num(-h)} ${num(x)} ${num(y + h)} cm`, `/I${pictures.length} Do`);
    } else {
      const { inks, line, round = [] } = fill, many = inks.length - 1, colors = inks.map((ink) => `[${parts(ink).map(num).join(' ')}]`), each = (one: (i: number) => string, from = 0) => Array.from({ length: many - from }, (_, i) => one(i + from)).join(' ');
      blends.push(`<< /ShadingType ${line ? 2 : 3} /ColorSpace /DeviceRGB /Coords [${(line ?? [round[0], round[1], 0, ...round]).map(num).join(' ')}] /Extend [true true] /Function << /FunctionType 3 /Domain [0 1] /Bounds [${each((i) => num(i / many), 1)}] /Encode [${each(() => '0 1')}] /Functions [${each((i) => `<< /FunctionType 2 /Domain [0 1] /C0 ${colors[i]} /C1 ${colors[i + 1]} /N 1 >>`)}] >> >>`);
      lines.push(...path, even ? 'W* n' : 'W n', `/S${blends.length} sh`);
    }
    lines.push('Q');
  }
  return { points, high, text: [...lines, 'Q'].join('\n'), blends, pictures, glass };
}

const bytes = (text: string) => new TextEncoder().encode(text);
const packed = async (data: Uint8Array) => new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/** One page, as large as what is on it. */
export async function pdfOf(sheet: Page): Promise<Blob> {
  const { points, high, text, blends, pictures, glass } = told(sheet), out: Uint8Array[] = [], from: number[] = [];
  let long = 0;
  const put = (data: Uint8Array | string) => { const b = typeof data === 'string' ? bytes(data) : data; out.push(b); long += b.length; };
  /** The next part, with its number: what it is, and what it holds. */
  const part = (says: string, holds?: Uint8Array) => {
    from.push(long);
    put(`${from.length} 0 obj\n${holds ? `<< /Length ${holds.length} /Filter /FlateDecode${says} >>\nstream\n` : `<<${says} >>`}`);
    if (holds) { put(holds); put('\nendstream'); }
    put('\nendobj\n');
  };
  const list = (name: string, all: string[], letter: string) => (all.length ? ` /${name} << ${all.map((v, i) => `/${letter}${i + 1} ${v}`).join(' ')} >>` : '');
  // Four letters beyond ASCII tell whoever passes it on that it is not a text.
  put('%PDF-1.4\n%'); put(Uint8Array.of(0xe2, 0xe3, 0xcf, 0xd3, 10));
  // The first six are the same in every file. Then come the pictures: each, and behind it how much of it is there.
  const places = pictures.map((_, i) => 7 + i + pictures.slice(0, i).filter((p) => p.alpha).length);
  part(' /Type /Catalog /Pages 2 0 R');
  part(' /Type /Pages /Kids [3 0 R] /Count 1');
  part(` /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(points)} ${num(high)}] /Contents 4 0 R /Resources 5 0 R`);
  part('', await packed(bytes(text)));
  part(list('Shading', blends, 'S') + list('XObject', places.map((n) => `${n} 0 R`), 'I') + list('ExtGState', glass.map((v) => `<< /ca ${num(v)} >>`), 'G'));
  part(` /Title <FEFF${Array.from({ length: sheet.title.length }, (_, i) => sheet.title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}> /Creator (Healing Studio)`);
  for (const [i, { width, height, rgb, alpha }] of pictures.entries()) {
    const picture = ` /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8 /ColorSpace /Device`;
    part(`${picture}RGB${alpha ? ` /SMask ${places[i] + 1} 0 R` : ''}`, await packed(rgb));
    if (alpha) part(`${picture}Gray`, await packed(alpha));
  }
  const at = long;
  put(`xref\n0 ${from.length + 1}\n0000000000 65535 f \n${from.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${from.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${at}\n%%EOF\n`);
  return new Blob(out as BlobPart[], { type: 'application/pdf' });
}

/** The words of a PDF for a program that only knows those of PostScript. */
const WORDS = ['q gsave', 'Q grestore', 'cm 6 array astore concat', 'm moveto', 'l lineto', 'c curveto', 'h closepath', 'f fill', 'f* eofill', 'W clip', 'W* eoclip', 'n newpath', 'g setgray', 'rg setrgbcolor', 'sh load shfill', 'gs pop'].map((w) => `/${w.replace(' ', ' {')}} bind def`);
/** For layers without pictures. Nothing in it can be seen through. */
export function epsOf(sheet: Page): Blob {
  const { points, high, text, blends } = told(sheet);
  return new Blob([[
    '%!PS-Adobe-3.0 EPSF-3.0', `%%BoundingBox: 0 0 ${Math.ceil(points)} ${Math.ceil(high)}`, `%%HiResBoundingBox: 0 0 ${num(points)} ${num(high)}`, '%%Creator: Healing Studio', `%%LanguageLevel: ${blends.length ? 3 : 2}`, '%%EndComments',
    // Its words end with it: the page that it is put on may have others of these names.
    '40 dict begin', ...WORDS, ...blends.map((b, i) => `/S${i + 1} ${b.replaceAll(' /Function', '\n/Function')} def`), text, 'end', 'showpage', '%%EOF', '',
  ].join('\n')], { type: 'application/postscript' });
}
