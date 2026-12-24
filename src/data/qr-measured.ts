// What scanners made of codes in other looks, in other colors and on other grounds: the numbers on the pages about them.
// Each code, with three texts, was turned into 144 pictures like photos of it (tilted, turned, blurred, noisy, darker on one
// side), half of them good ones and half bad ones, and shown to six open-source scanners: ZXing, jsQR, ZBar, WeChat's and
// the two of OpenCV. The cameras of phones were not among them. (Server and tests only.)
import type { HarmId } from '../tools/qr-code/harms';
import type { Settings } from '../tools/qr-code/settings';

/** Of 100 pictures that were read in black on white, how many still were. */
const of = (got: number, plain: number) => Math.min(100, Math.round((got / plain) * 100));

/** For each look: of 100 good pictures and of 100 bad ones, read by the four scanners that take any corner marks; and of 100 pictures, read by the two of OpenCV. */
const read = (good: number[], bad: number[]) => {
  const mean = (list: number[]) => Math.round(list.reduce((a, v) => a + v, 0) / list.length), four = ([zx, js, zbar, , , wechat]: number[]) => [zx, js, zbar, wechat];
  return { good: mean(four(good)), bad: mean(four(bad)), openCv: mean([good[3], good[4], bad[3], bad[4]]) };
};
/** ZXing, jsQR, ZBar, OpenCV, OpenCV's other one, WeChat: in percent. */
export const LOOK_READ: Record<string, { good: number; bad: number; openCv: number }> = {
  Classic: read([100, 100, 100, 88, 79, 100], [85, 79, 89, 47, 33, 93]),
  Soft: read([100, 99, 99, 19, 21, 100], [97, 81, 97, 6, 0, 83]),
  Liquid: read([100, 94, 97, 0, 0, 97], [85, 81, 46, 0, 0, 78]),
  Dots: read([100, 79, 97, 3, 0, 100], [92, 54, 50, 0, 0, 97]),
  'Fine dots': read([92, 79, 79, 67, 54, 100], [57, 38, 33, 25, 19, 89]),
  Rings: read([100, 93, 19, 0, 0, 100], [78, 61, 13, 0, 0, 89]),
  Tiles: read([100, 97, 99, 47, 49, 100], [96, 65, 100, 15, 14, 94]),
  Rows: read([100, 89, 97, 0, 0, 100], [89, 47, 76, 0, 0, 71]),
  Columns: read([100, 90, 97, 0, 0, 93], [88, 50, 76, 0, 0, 60]),
  Leaf: read([100, 97, 47, 65, 3, 100], [90, 81, 31, 22, 0, 78]),
  Diamonds: read([100, 96, 99, 96, 96, 100], [89, 54, 90, 75, 57, 97]),
  Stars: read([100, 86, 100, 60, 51, 100], [86, 47, 96, 26, 21, 96]),
};

/** Two colors, and what was read of them. The first is black on white. */
const pair = (name: string, ink: string, ground: string, got: number) => ({ name, ink, ground, of: of(got, 83.6) });
export const PAIRS = [
  pair('Black on yellow', '#17141F', '#FACC15', 79.1), pair('Navy on orange', '#0B1B4D', '#FB923C', 82.6), pair('Blue on white', '#2563EB', '#FFFFFF', 84.2), pair('Green on white', '#16A34A', '#FFFFFF', 84.1),
  pair('Red on white', '#DC2626', '#FFFFFF', 82.3), pair('Yellow on white', '#FACC15', '#FFFFFF', 58.7), pair('White on black', '#FFFFFF', '#17141F', 47.1), pair('Black on blue', '#17141F', '#2563EB', 28.4),
  pair('Black on red', '#17141F', '#DC2626', 22.8), pair('Pink on sky blue', '#EC4899', '#38BDF8', 20.2), pair('Red on green', '#DC2626', '#16A34A', 2.3), pair('Violet on teal', '#7C3AED', '#0D9488', 0),
];
/** Grays on white, by how far apart the two are, of 100. */
export const APART = [[90, 83.3], [50, 84.4], [40, 81.9], [35, 80.8], [30, 76.8], [25, 65.2], [20, 54.6], [15, 38.8], [10, 7]].map(([apart, got]) => ({ apart, of: of(got, 83.6) }));

/** On grounds that go on around the code. The first four with nothing behind the squares. */
export const ON = {
  kraft: of(80, 81.4), blend: of(77.8, 81.4), dots: of(59.1, 81.4), photo: of(15.5, 81.4), dark: of(40.4, 81.4), lightOnDark: of(43.6, 81.4), lightOnPhoto: of(0, 81.4),
  veil: of(82.2, 81.4), veilOnPattern: of(61, 81.4), thickOnPattern: of(81.3, 81.4), patternWith40: of(12.1, 81.4),
  plateWithoutRoom: of(27.3, 81.4), plateWithTwo: of(85.6, 81.4), noRoomOnDark: of(11.2, 81.4), twoOnDark: of(81.4, 81.4),
};

export type Pair = Pick<Settings, 'ink' | 'ground'>;

/** The page that reads codes: of 100 pictures of a kind, how many it reads, and how many each of the six does. Twelve codes of versions 1 to 24, made by another program (npm qrcode), each in 25 pictures of a kind that the reader was not tuned on. The names are those of e2e/photo.ts, which draws the samples. */
export const SCAN_READ: { name: string; of: number; here: number; others: number[] }[] = [
  { name: 'Out of focus', of: 300, here: 100, others: [0, 0, 0, 0, 0, 8] },
  { name: 'Moved', of: 300, here: 100, others: [97, 71, 82, 56, 65, 93] },
  { name: 'From the side', of: 300, here: 99, others: [73, 41, 53, 40, 39, 57] },
  { name: 'Round a bottle', of: 300, here: 88, others: [69, 38, 29, 8, 2, 38] },
  { name: 'Half in the shade', of: 300, here: 100, others: [50, 46, 65, 3, 23, 89] },
  { name: 'In the dark', of: 300, here: 100, others: [100, 86, 86, 76, 69, 97] },
  { name: 'A lamp shines in it', of: 300, here: 97, others: [84, 66, 75, 34, 37, 90] },
  { name: 'Something lies on it', of: 300, here: 98, others: [85, 71, 74, 47, 55, 91] },
];

/** The page about damaged codes: the same for codes that something has happened to (DAMAGE in e2e/photo.ts). Ten texts at level M, each in 30 pictures of a kind that the reader was not tuned on. */
export const DAMAGE_READ: { name: string; of: number; here: number; others: number[] }[] = [
  { name: 'A corner torn off', of: 300, here: 100, others: [0, 1, 2, 0, 0, 0] },
  { name: 'A thumb on a corner', of: 300, here: 100, others: [0, 1, 0, 0, 0, 1] },
  { name: 'Scribbled over', of: 300, here: 100, others: [0, 1, 51, 1, 0, 77] },
  { name: 'A sticker on it', of: 300, here: 86, others: [17, 15, 14, 4, 2, 25] },
  { name: 'A blot of ink', of: 300, here: 90, others: [21, 21, 21, 6, 6, 33] },
  { name: 'Torn in two', of: 300, here: 100, others: [70, 56, 51, 15, 14, 69] },
  { name: 'Faded', of: 300, here: 100, others: [99, 1, 97, 79, 67, 91] },
  { name: 'Scratched', of: 300, here: 96, others: [44, 42, 41, 16, 13, 77] },
];
/** And how much of one may be gone in one piece, at the corner without a mark, for at least 90 of 100 pictures to be read: here, and by the one of the six that takes most. Of 48 pictures for each step of 2.5 of 100 squares. */
export const GONE = [{ level: 'L', repairs: 7, here: 7.5, others: 5 }, { level: 'M', repairs: 15, here: 20, others: 10 }, { level: 'Q', repairs: 25, here: 27.5, others: 17.5 }, { level: 'H', repairs: 30, here: 37.5, others: 20 }];
/** Pictures of damaged codes in both measurements. Not one of them was read as something else. */
export const DAMAGED_OF = 3840;

const left = (got: number) => of(got, 78.4);
/** The page about repair: of 100 pictures that are read when the code is whole, how many are left when something white lies on a part of it. The outer 3 by 3 and 4 by 4 squares of the mark at the top left, a line one square high through its middle, the small mark near the fourth corner, two rows on the dotted line, and 5 by 5 squares in the middle. Three codes at level Q, 24 pictures of each in two kinds, and the six from above. */
export const HIDDEN = { corner: left(34), most: left(8.2), across: left(3.4), small: left(37.1), dotted: left(59.5), elsewhere: left(74) };

/** What each level stood, L to H: of 100 pictures, how many the same six read. Six texts at every level, all codes equally wide: 150 pixels of the camera with the room around them, and 90 `far` away. 72 pictures of each, 144 of those. What lies on them is what the page has to try (HARMS in src/tools/qr-code/harms.ts). */
export const STANDS: Record<HarmId | 'far', readonly [L: number, M: number, Q: number, H: number]> = {
  none: [97.9, 99.5, 98.4, 94.2], far: [59.1, 62.4, 54.9, 40.2],
  ink: [0.2, 71.5, 97.2, 92.6], scratch: [56.7, 95.1, 97.9, 92.1], fold: [47.7, 91, 92.1, 92.6], sticker: [6.7, 85.4, 97.7, 92.1], torn: [97.5, 99.5, 98.6, 84.5], mark: [9, 6.7, 1.2, 0.7],
};

/** The page that draws a code anew: of 100 pictures that are read then, how many are left when the small JPG it came as is only made larger (by the browser), or traced (mkbitmap and Potrace 1.16 as they come). Four codes of 25 to 37 squares at 2.7 pixels each, saved twice at 35 of 100; 40 pictures of each in three kinds, and the six from above. */
export const REDRAWN = { enlarged: of(48.5, 68.7), traced: of(46.3, 68.7) };

/** The page about sizes: of 100 pictures, how many are read when each square gets so many pixels of the camera. Ten codes of 21 to 53 squares, each in 30 pictures as a phone has them while it looks for a code: tilted by up to 20 degrees, turned, a little out of focus and moved, noisy, saved as a JPEG. In the order from above. */
export const PIXELS_READ: { each: number; here: number; others: number[] }[] = [
  { each: 1.5, here: 61, others: [0, 0, 0, 0, 0, 2] },
  { each: 2, here: 100, others: [38, 3, 16, 1, 0, 55] },
  { each: 2.5, here: 100, others: [94, 34, 81, 36, 22, 96] },
  { each: 3, here: 100, others: [100, 67, 94, 81, 70, 97] },
  { each: 4, here: 100, others: [100, 87, 96, 94, 91, 99] },
  { each: 5, here: 100, others: [100, 91, 96, 95, 96, 98] },
  { each: 6, here: 100, others: [100, 91, 96, 97, 99, 98] },
];
