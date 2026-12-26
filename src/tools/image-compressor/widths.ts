// One picture in several widths, for a website: a phone loads a small file, and a large screen a large one. Which widths there are to be, and the HTML for them.
import { inLatin } from '../../lib/typed';

/**
 * The screens people have: how wide in CSS pixels, how many pixels for each of those, and about how many of a thousand visitors have one like it. The most common
 * widths are those of StatCounter (August 2026), the others belong to the phones, tablets and laptops on sale. How many have which is a rough guess: with thousands
 * of other guesses the widths below were still better than round ones (docs/nhat-ky.md).
 */
const SCREENS: [wide: number, sharp: number, many: number][] = [
  [360, 3, 75], [360, 2, 33], [375, 2, 17], [375, 3, 42], [384, 2.8125, 37], [390, 3, 56], [393, 2.75, 33], [393, 3, 33], [402, 3, 21], [412, 2.625, 42], [414, 2, 75], [414, 3, 33], [428, 3, 12], [430, 3, 25], [440, 3, 17],
  [768, 2, 7], [810, 2, 10], [820, 2, 7], [834, 2, 3], [1024, 2, 3],
  [1280, 1, 21], [1280, 1.5, 21], [1366, 1, 36], [1366, 1.25, 7], [1440, 2, 28], [1470, 2, 14], [1512, 2, 21], [1536, 1.25, 46], [1600, 1, 14], [1707, 1.5, 10], [1728, 2, 14], [1920, 1, 151], [1920, 2, 14], [2560, 1, 28],
];
/** How many pixels a screen can show of a picture that gets at most `shown` CSS pixels wide, or as wide as the window with 0. */
export const needOf = (shown: number, wide: number, sharp: number) => Math.round((shown ? Math.min(shown, wide) : wide) * sharp);
/** The file a browser takes: the narrowest with enough pixels, or the widest there is. */
export const pickOf = (widths: number[], need: number) => widths.find((w) => w >= need) ?? widths[widths.length - 1];

/** No file is wider: beyond that the bytes grow, and hardly anybody sees more. */
const WIDEST = 2560;
/** How many widths there can be: each picture is written so many times. */
export const MANY = 8;
/** Twice as wide is about three times as many bytes (compressor-measured.ts). */
const bytes = (width: number) => width ** 1.55;
/** The widest file worth having: two pixels for each CSS pixel. A phone with three gets those too, as nobody sees the third. */
const mostFor = (shown: number) => Math.min(shown ? shown * 2 : WIDEST, WIDEST);
/** What all of them load with these files, for each byte of a file that would fit their screen to the pixel. */
export function loadsOf(widths: number[], shown: number): number {
  let all = 0, fits = 0;
  for (const [wide, sharp, many] of SCREENS) { const need = Math.min(needOf(shown, wide, sharp), mostFor(shown)); all += many * bytes(pickOf(widths, need)); fits += many * bytes(need); }
  return all / fits;
}
/** The best widths for one file, for two, and so on: those with which the screens people have load the fewest bytes. Picked from all that one of them needs, in tens. */
export function waysFor(shown: number): number[][] {
  const most = mostFor(shown), up = (px: number) => Math.ceil(Math.min(px, most) / 10) * 10, seen = new Map([[up(most), 0]]);
  for (const [wide, sharp, many] of SCREENS) { const w = up(needOf(shown, wide, sharp)); seen.set(w, (seen.get(w) ?? 0) + many); }
  const steps = [...seen.keys()].sort((a, b) => a - b), many = steps.map((w) => seen.get(w)!);
  /** For each step, how to have it as the widest: with one more file each turn, that is the best way for a narrower one and this step for all between them. */
  let ways = steps.map((w, k) => ({ all: bytes(w) * many.slice(0, k + 1).reduce((a, b) => a + b), widths: [w] }));
  const out = [ways[ways.length - 1].widths];
  while (out.length < Math.min(MANY, steps.length)) {
    ways = ways.map((way, k) => {
      let to = way, between = 0;
      for (let i = k; i > 0; i--) { between += many[i]; const all = ways[i - 1].all + between * bytes(steps[k]); if (all < to.all) to = { all, widths: [...ways[i - 1].widths, steps[k]] }; }
      return to;
    });
    out.push(ways[ways.length - 1].widths);
  }
  return out;
}
/** One more file has to save people at least this part of what they load. */
const WORTH = 0.03;
/** The widths for a picture that gets at most `shown` CSS pixels wide, or as wide as the window with 0. */
export function widthsFor(shown: number): number[] {
  const ways = waysFor(shown);
  let k = 0;
  while (k + 1 < ways.length && loadsOf(ways[k + 1], shown) <= loadsOf(ways[k], shown) * (1 - WORTH)) k++;
  return ways[k];
}
/** What somebody types: "640, 1280 and 1920px". Null when there is no width in it that can be used. */
export function readWidths(text: string, { min, max }: { min: number; max: number }): number[] | null {
  const all = [...new Set((inLatin(text).match(/\d+/g) ?? []).map(Number))].filter((w) => w >= min && w <= max).sort((a, b) => a - b);
  return all.length ? all.slice(-MANY) : null;
}

/** How wide the picture gets, said in the HTML: the browser chooses a file before it knows the rest of the page. */
export const sizesOf = (shown: number) => (shown ? `(min-width: ${shown}px) ${shown}px, 100vw` : '100vw');

/** The HTML for one picture. `files`: from the narrowest on. `first`: it is seen as soon as the page opens. */
export function htmlOf(files: { name: string; width: number; height: number }[], shown: number, first = false): string {
  const last = files[files.length - 1], wide = shown ? Math.min(shown, last.width) : last.width;
  const some = files.length > 1 ? `\n  srcset="\n${files.map((f) => `    ${f.name} ${f.width}w`).join(',\n')}\n  "\n  sizes="${sizesOf(shown && wide)}"` : '';
  return `<img${some}\n  src="${last.name}"\n  width="${wide}" height="${Math.round((wide * last.height) / last.width)}"\n  alt="What there is to see"\n  ${first ? 'fetchpriority="high"' : 'loading="lazy"'}\n>`;
}
