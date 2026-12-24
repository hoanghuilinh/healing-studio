import { ORDER, type Waves } from './jpeg-write';

// How alike two pictures look, from 100 (the same) down. It is worked out on waves, block by block: an error counts less where there is a
// lot to see. The weights were found by comparing with SSIMULACRA 2 on 49 pictures, each packed by five encoders at six strengths: it is
// off by about three points. From 80 on hardly anybody finds a difference, even side by side; at 60 most do, but are not bothered.

/** What is remembered of a picture, to compare several others with it: its waves in the usual order of a file, one color after the other. */
export interface Seen { q: Int16Array; worth: Float32Array; /** Colors that are as sharp as light. */ fine: boolean }

/** The first waves of a block in the order of the file: which are among the lowest two by two, and four by four. */
const LOW2 = [0, 1, 2, 4], LOW4 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 17, 18, 24];
const IN2 = Uint8Array.from({ length: 64 }, (_, k) => +LOW2.includes(k)), IN4 = Uint8Array.from({ length: 64 }, (_, k) => +LOW4.includes(k));
/** Above this much to see in a block, errors begin to hide. */
const HIDES = 200;

/** One color of two pictures. `half` when it is as sharp as light, but would be seen at half that. */
function apart(a: Seen, b: Seen, half: boolean): { two: number; four: number; peak: number } {
  const n = a.q.length, many = n / 64;
  let two = 0, four = 0, peak = 0;
  for (let at = 0; at < n; at += 64) {
    let e2 = 0, e4 = 0, e8 = 0, a2 = 0, a4 = 0, a8 = 0;
    for (let k = 0; k < 64; k++) {
      const x = a.q[at + k] * a.worth[k], d = x - b.q[at + k] * b.worth[k], dd = d * d, xx = k ? x * x : 0;
      if (IN4[k]) { e4 += dd; a4 += xx; if (IN2[k]) { e2 += dd; a2 += xx; } }
      e8 += dd; a8 += xx;
    }
    two += e2 / 4 / (1 + a2 / 4 / HIDES); four += e4 / 16 / (1 + a4 / 16 / HIDES);
    const d = half ? e4 / 64 / (1 + a4 / 64 / HIDES) : e8 / 64 / (1 + a8 / 64 / HIDES);
    peak += d ** 4;
  }
  return { two: two / many, four: four / many, peak: (peak / many) ** 0.25 };
}

/** How it looks when so much is lost, and how much is lost when it looks like this. What is lost at one time and at another adds up. */
export const lookAt = (loss: number) => 96 - 0.5385 * loss ** 0.5767, lossAt = (look: number) => (Math.max(0, 96 - look) / 0.5385) ** (1 / 0.5767);
/** From waves of the same picture, packed in two ways. `lost`: what is gone besides (`lostOf`). */
export function alike(a: Seen[], b: Seen[], lost = 0): number {
  const [light, ...colors] = a.map((x, i) => apart(x, b[i], i > 0 && x.fine)), off = 14.246 * light.four + 72.41 * light.two + 30.17 * light.peak + (colors.length ? 10.09 * colors[0].peak + 18.49 * colors[1].peak : 0);
  return lookAt(Math.cbrt(off ** 3 + lost ** 3));
}
/**
 * What is lost when colors that are as sharp as light are halved, across (`x`) or down (`y`): all that is finer. The weights come from 327 pictures, by
 * SSIMULACRA 2. In most photos it is next to nothing; red words on white get a seam that anybody sees.
 */
export function lostOf(colors: Waves[], x = true, y = true): number {
  return colors.reduce((sum, { raw, worth }, i) => {
    let all = 0;
    for (let at = 0; at < raw.length; at += 64) { let e = 0; for (let k = 0; k < 64; k++) if ((x && (ORDER[k] & 7) > 3) || (y && ORDER[k] > 31)) { const w = raw[at + k] * worth[k]; e += w * w; } all += (e / 64) ** 2; }
    return sum + [0.8, 13.2][i] * Math.sqrt((all * 64) / raw.length);
  }, 0);
}
export const seenOf = (all: Waves[]): Seen[] => all.map(({ raw, worth, h }, i) => ({ q: raw, worth, fine: i > 0 && h === all[0].h }));
