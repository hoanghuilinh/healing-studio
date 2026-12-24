// The picture that the page with the scanner begins with (public/tools/sample-codes.webp, drawn by `npm run images -- qr-code`),
// and what is read in it. e2e/qr-scan.spec.ts reads it again and compares: when the picture changes, take the numbers from there.
import type { Facts } from '../tools/qr-code/facts';
import type { Told } from '../tools/qr-code/read';

export const SAMPLE = { src: '/tools/sample-codes.webp', width: 1200, height: 800 };
export const SAMPLE_CODES: Told[] = [
  { text: 'WIFI:T:WPA;S:Cafe guests;P:oat-milk-2027;;', version: 4, level: 'Q', mask: 4, corners: [[0.2107, 0.3711], [0.4335, 0.3579], [0.4506, 0.6964], [0.2256, 0.7213]], wrong: 9, repairs: 26, inverted: false },
  { text: 'https://parking.city.gov.m7x.example/pay', version: 3, level: 'M', mask: 3, corners: [[0.6487, 0.3052], [0.8254, 0.324], [0.8092, 0.6027], [0.6292, 0.5735]], wrong: 0, repairs: 13, inverted: false },
];

/** The small picture that the page which draws codes anew begins with (also by `npm run images -- qr-code`), and the code in it. Read again by e2e/qr-vector.spec.ts. The last file is the same picture traced, made by hand: mkbitmap, then Potrace. */
export const MAIL = { src: '/tools/sample-mail-code.jpg', width: 100, height: 100 }, MAIL_TRACED = '/tools/sample-mail-traced.svg';
export const MAIL_CODE: Told = { text: 'https://example.com/spring-fair', version: 3, level: 'Q', mask: 3, corners: [[0.1092, 0.1092], [0.8928, 0.1083], [0.8926, 0.8936], [0.1092, 0.8914]], wrong: 0, repairs: 18, inverted: false };

/** The label that the page about damaged codes begins with (drawn by scripts/worn-label.mjs, also by `npm run images -- qr-code`), the code in it, and how many of its squares had to be put right. Read again by e2e/qr-damaged.spec.ts. */
export const WORN = { src: '/tools/sample-worn-label.webp', width: 900, height: 900 };
export const WORN_CODE: Told & { mended: number } = { text: 'https://parts.example/0412-B', version: 3, level: 'Q', mask: 0, corners: [[0.1124, 0.1109], [0.8929, 0.1056], [0.8918, 0.8946], [0.113, 0.8886]], wrong: 16, repairs: 18, inverted: false, gone: 0, mended: 36 };

/** The flyer that the page with the checker begins with, the code in it, and what is measured there. Read again by e2e/qr-check.spec.ts. */
export const FLYER = { src: '/tools/sample-flyer.webp', width: 1200, height: 800 };
export const FLYER_CODE: Told & { used: number } = { text: 'https://linden.example/menu', version: 3, level: 'Q', mask: 6, corners: [[0.3879, 0.2255], [0.7505, 0.2243], [0.7499, 0.769], [0.388, 0.7679]], wrong: 14, repairs: 18, inverted: false, used: 0.7778 };
export const FLYER_FACTS: Omit<Facts, 'corners'> = {
  each: 14.992, drawn: true, sharp: 1, even: 0.999, ground: 0.97, ink: 0.657, colors: ['#FFF7E6', '#F69E0A'], clear: false, turn: 0, mirrored: false,
  room: [{ squares: 4, cut: false, dark: false, bent: false }, { squares: 0, cut: false, dark: true, bent: false }, { squares: 4, cut: false, dark: false, bent: false }, { squares: 4, cut: false, dark: false, bent: false }],
  off: [301, 304, 305, 307, 331, 333, 334, 336, 337, 361, 362, 363, 387, 388, 390, 393, 395, 417, 421, 422, 424, 445, 447, 450, 451, 475, 477, 479, 481, 482, 503, 505, 506, 507, 510, 533, 534, 535, 536, 538, 539],
  marks: { round: false, ink: 0.658, hidden: [] }, fill: 0.996,
};
