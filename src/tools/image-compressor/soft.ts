import { lostOf } from './alike';
import type { Part } from './jpeg-read';
import { ORDER, stepsAt, waveOf, type Waves } from './jpeg-write';
import { qualityFor, SEEN, someOf, type Whole } from './quality';

// What has to be known of a JPG before it is made smaller, and is found by opening some of its blocks: whether it has been here before,
// and whether its colors are sharper than anybody sees.

const [C1, C2, C3, C4, C5, C6, C7] = [1, 2, 3, 4, 5, 6, 7].map((k) => Math.cos((k * Math.PI) / 16) / 2);
/** The way back from `wave` in jpeg-write.ts: eight values from their waves, in place. */
function values(d: Float32Array, a: number, by: number) {
  const b = a + by, c = b + by, e = c + by, f = e + by, g = f + by, i = g + by, j = i + by;
  const p = C4 * (d[a] + d[f]), q = C4 * (d[a] - d[f]), r = C2 * d[c] + C6 * d[i], s = C6 * d[c] - C2 * d[i], e0 = p + r, e1 = q + s, e2 = q - s, e3 = p - r;
  const o0 = C1 * d[b] + C3 * d[e] + C5 * d[g] + C7 * d[j], o1 = C3 * d[b] - C7 * d[e] - C1 * d[g] - C5 * d[j], o2 = C5 * d[b] - C1 * d[e] + C7 * d[g] + C3 * d[j], o3 = C7 * d[b] - C5 * d[e] + C3 * d[g] - C1 * d[j];
  d[a] = e0 + o0; d[b] = e1 + o1; d[c] = e2 + o2; d[e] = e3 + o3; d[f] = e3 - o3; d[g] = e2 - o2; d[i] = e1 - o1; d[j] = e0 - o0;
}
/** One block as pixels, from -128 to 127. */
function open({ raw, worth }: Waves, block: number, d: Float32Array) {
  for (let k = 0, at = block * 64; k < 64; k++) d[ORDER[k]] = raw[at + k] * worth[k];
  for (let x = 0; x < 8; x++) values(d, x, 8);
  for (let y = 0; y < 64; y += 8) values(d, y, 1);
}

/* ---------- one that has been here before ---------- */

/** The quality it was written with, if that was here, or in another program with the same table. The first step may be a smaller one, for the sake of a background. */
function writtenAt(parts: Part[]): number {
  for (let q = 100; q > 0; q--) { const steps = stepsAt(q); if (parts.every((p) => p.steps.every((s, k) => !k || s === steps[k]))) return q; }
  return 0;
}
/** Blocks that lie across the corners of four, spread evenly. They fall on none of the steps of the file, as the picture did before it was written. */
const between = (all: Waves[], most = 2000): Waves[] => all.map((w) => {
  const across = w.own[0] - 1, down = w.own[1] - 1, n = Math.min(most, across * down), raw = new Int16Array(n * 64), d = new Float32Array(64), from = new Float32Array(64);
  if (n < 1) return w;
  for (let i = 0; i < n; i++) {
    const at = Math.floor((i * across * down) / n), x = at % across, y = Math.floor(at / across);
    for (let c = 0; c < 4; c++) {
      const right = c & 1, low = c >> 1;
      open(w, (y + low) * w.wide + x + right, from);
      for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) d[(low * 4 + j) * 8 + right * 4 + k] = from[((1 - low) * 4 + j) * 8 + (1 - right) * 4 + k];
    }
    waveOf(d);
    for (let k = 0; k < 64; k++) raw[i * 64 + k] = Math.round(d[ORDER[k]] * 8);
  }
  return { ...w, raw, wide: n, high: 1, own: [n, 1], worth: new Float32Array(64).fill(1 / 8) };
});
/**
 * The lowest quality at which a JPG still looks this much alike, or null when no more may be taken from it. One that was made here would lose a little
 * more each time, as it is compared with itself. So it is asked what its original would have needed: on 332 pictures the answer was 2 too low, and off by 3 at most in
 * nine of ten. The worse it may look, the further off.
 */
export function qualityLeft(parts: Part[], all: Pick<Whole, 'waves' | 'lost'>, look: number): number | null {
  const was = writtenAt(parts);
  if (!was) return qualityFor(all, look);
  const need = qualityFor({ waves: between(all.waves), lost: 0 }, look) + 2;
  return was <= need + 6 + (80 - look) / 5 ? null : need;
}

/* ---------- colors ---------- */

// Design programs often write a JPG with colors as sharp as light. In most photos nobody sees that, and it costs an eighth to a quarter more. They
// get one color for each 2 by 2 pixels instead, as cameras do it, right from their waves.

/** One color with half as many pixels across, down, or both ways: each is the mean of those it stands for. Past the edge the last one goes on. */
function halfOf(part: Waves, across: number, down: number, own: [number, number], byX: number, byY: number): Waves {
  const raw = new Int16Array(across * down * 64), w = across * 8 * byX, h = 8 * byY, v = new Float32Array(w * h), d = new Float32Array(64), { wide, high } = part;
  for (let row = 0; row < down; row++) {
    for (let y = 0; y < byY; y++) {
      const from = row * byY + y;
      if (from >= high) { v.copyWithin(y * 8 * w, (y * 8 - 1) * w, y * 8 * w); for (let k = 1; k < 8; k++) v.copyWithin((y * 8 + k) * w, y * 8 * w, (y * 8 + 1) * w); continue; }
      for (let x = 0; x < across * byX; x++) {
        if (x < wide) open(part, from * wide + x, d);
        for (let j = 0, k = 0; j < 8; j++) for (let i = 0, at = (y * 8 + j) * w + x * 8; i < 8; i++, k++) v[at + i] = x < wide ? d[k] : v[at - 1];
      }
    }
    for (let x = 0; x < across; x++) {
      for (let j = 0, k = 0; j < 8; j++) for (let i = 0; i < 8; i++, k++) { let sum = 0; for (let y = 0; y < byY; y++) for (let z = 0; z < byX; z++) sum += v[(j * byY + y) * w + (x * 8 + i) * byX + z]; d[k] = sum / (byX * byY); }
      waveOf(d);
      for (let k = 0, o = (row * across + x) * 64; k < 64; k++) raw[o + k] = Math.round(d[ORDER[k]] * 8);
    }
  }
  return { ...part, h: 1, v: 1, wide: across, high: down, own, raw, worth: new Float32Array(64).fill(1 / 8) };
}

/** The waves of a JPG with colors half as sharp as light, and what is lost by that. As they are when that is so already, or when too much would be. */
export function softer(width: number, height: number, all: Waves[]): Pick<Whole, 'waves' | 'lost'> {
  const [light, ...colors] = all, across = Math.ceil(width / 16), down = Math.ceil(height / 16), as = { waves: all, lost: 0 };
  if (colors.length !== 2) return as;
  const [byX, byY] = [(2 * colors[0].h) / light.h, (2 * colors[0].v) / light.v], once = (n: number) => n === 1 || n === 2;
  if (!once(byX) || !once(byY) || byX * byY === 1 || colors[1].h !== colors[0].h || colors[1].v !== colors[0].v) return as;
  const lost = lostOf(someOf(all).slice(1), byX === 2, byY === 2);
  if (lost > SEEN) return as;
  // Light keeps every number. Only units are larger now, so there may be blocks past the edge: they are plain.
  const wide = across * 2, high = down * 2, same = wide === light.wide && high === light.high, raw = same ? light.raw : new Int16Array(wide * high * 64);
  if (!same) for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    const from = (Math.min(y, light.high - 1) * light.wide + Math.min(x, light.wide - 1)) * 64, to = (y * wide + x) * 64;
    if (y < light.high && x < light.wide) raw.set(light.raw.subarray(from, from + 64), to); else raw[to] = light.raw[from];
  }
  const own: [number, number] = [Math.ceil(Math.ceil(width / 2) / 8), Math.ceil(Math.ceil(height / 2) / 8)];
  return { waves: [{ ...light, h: 2, v: 2, wide, high, raw }, ...colors.map((c) => halfOf(c, across, down, own, byX, byY))], lost };
}
