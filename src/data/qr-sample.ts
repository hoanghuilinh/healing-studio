// The picture that the page with the scanner begins with (public/tools/sample-codes.webp, drawn by `npm run images -- qr-code`),
// and what is read in it. e2e/qr-scan.spec.ts reads it again and compares: when the picture changes, take the numbers from there.
import type { Read } from '../tools/qr-code/read';

export const SAMPLE = { src: '/tools/sample-codes.webp', width: 1200, height: 800 };
export const SAMPLE_CODES: Omit<Read, 'part'>[] = [
  { text: 'WIFI:T:WPA;S:Cafe guests;P:oat-milk-2027;;', version: 4, level: 'Q', mask: 4, corners: [[0.2107, 0.3711], [0.4335, 0.3579], [0.4506, 0.6964], [0.2256, 0.7213]], wrong: 9, repairs: 26, inverted: false },
  { text: 'https://parking.city.gov.m7x.example/pay', version: 3, level: 'M', mask: 3, corners: [[0.6487, 0.3052], [0.8254, 0.324], [0.8092, 0.6027], [0.6292, 0.5735]], wrong: 0, repairs: 13, inverted: false },
];
