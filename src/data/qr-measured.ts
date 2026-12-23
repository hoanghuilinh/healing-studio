// What scanners made of codes in other looks, in other colors and on other grounds: the numbers on the pages about them.
// Each code, with three texts, was turned into 144 pictures like photos of it (tilted, turned, blurred, noisy, darker on one
// side), half of them good ones and half bad ones, and shown to six open-source scanners: ZXing, jsQR, ZBar, WeChat's and
// the two of OpenCV. The cameras of phones were not among them. (Server and tests only.)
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
  { name: 'Half in the shade', of: 300, here: 99, others: [50, 46, 65, 3, 23, 89] },
  { name: 'In the dark', of: 300, here: 99, others: [100, 86, 86, 76, 69, 97] },
  { name: 'A lamp shines in it', of: 300, here: 91, others: [84, 66, 75, 34, 37, 90] },
  { name: 'Something lies on it', of: 300, here: 96, others: [85, 71, 74, 47, 55, 91] },
];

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
