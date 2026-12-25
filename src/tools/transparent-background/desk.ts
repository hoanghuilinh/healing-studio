// All that is done to the pixels of a picture, one after the other: the part of it that is used, its background out, one color, a file.
// A worker runs it; where there is none, the page does.
import { writePng, tight } from '../image-compressor/png-write';
import { cut, type Area, type Color, type Cut, type Picture, type Wish } from './cut';
import { ink, type InkWish } from './ink';
import { isPhoto, kindOf, type Kind } from './kind';
import { pixelsOf, placed, type Frame, type Shape } from './shape';
import { APART, inOne, tonesOf, type Tones } from './tones';

export interface Ask extends Omit<Wish, 'spots'>, InkWish {
  /** null: whichever it looks like. */
  kind: Kind | null;
  frame: Frame | null;
  /** One color for all that is left. */
  color: Color | null;
  /** In one color, lighter parts stay lighter. null: where two of its colors touch. */
  shades: boolean | null;
}
/** What was found. Places and sizes are shares of the part that is used, so that they hold for a small copy too. */
export interface Found {
  kind: Kind;
  ground: Color;
  areas: Pick<Area, 'x' | 'y' | 'away' | 'left' | 'top' | 'width' | 'height'>[];
  shadow: boolean;
  lines: number;
  many: boolean;
  /** It looks like a photo: what this can do is not made for it. */
  photo: boolean;
  /** It had places to see through before. */
  clear: boolean;
  /** Where something is left; null when nothing is. */
  box: Frame | null;
  /** What is left is light. */
  light: boolean;
  /** In one color: some of its parts were lighter than others, and whether that can still be seen. null when all are alike. */
  shades: boolean | null;
}

/** A part of a picture. */
function part(p: Picture, frame: Frame | null): Picture {
  const { left, top, width, height } = pixelsOf(p, frame); if (width === p.width && height === p.height) return p;
  const data = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++) data.set(p.data.subarray(((top + y) * p.width + left) * 4, ((top + y) * p.width + left + width) * 4), y * width * 4);
  return { width, height, data };
}
const onWhite = ({ width, height, data }: Picture): Picture => ({ width, height, data: data.map((v, i) => (i & 3) === 3 ? 255 : v + ((255 - v) * (255 - data[i | 3])) / 255) });

export class Desk {
  private picture: Picture | null = null;
  private last: { key: string; asked: Kind | null; made: Cut; found: Found; tones?: Tones } | null = null;

  take(picture: Picture) { this.picture = picture; this.last = null; }

  private make({ kind, frame, ground, reach, inside, shadow, one, lines: keep, spots }: Ask): NonNullable<Desk['last']> {
    const wish = { ground, reach, inside, shadow, one, lines: keep, spots }, key = JSON.stringify([frame, wish]), { last } = this;
    if (last?.key === key && (kind === last.asked || kind === last.found.kind)) return last;
    this.last = null; // before the next one needs room
    const given = part(this.picture!, frame), { width: w, height: h, data: d } = given;
    let empty = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 8) empty++;
    const is = kind ?? kindOf(given), made = is === 'ink' ? ink(empty ? onWhite(given) : given, wish) : cut(given, wish), a = made.data, { lines = 0, many = false } = made as Partial<ReturnType<typeof ink>>;
    let left = w, right = -1, top = h, bottom = -1, sum = 0, all = 0;
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) if (a[o + 3] > 12) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; bottom = y; sum += (a[o] * 77 + a[o + 1] * 150 + a[o + 2] * 29) / 256 * a[o + 3]; all += a[o + 3]; }
    const found: Found = {
      kind: is, ground: made.ground, shadow: made.shadow, lines, many, clear: empty > w * h * 0.01, photo: is === 'logo' && empty <= w * h * 0.01 && isPhoto(given, made), light: sum > all * 185, shades: null,
      areas: made.areas.map(({ x, y, away, left, top, width, height }) => ({ x, y, away, left: left / w, top: top / h, width: width / w, height: height / h })),
      box: right < 0 ? null : { x: left / w, y: top / h, width: (right - left + 1) / w, height: (bottom - top + 1) / h },
    };
    return (this.last = { key, asked: kind, made, found });
  }

  /** The picture as it comes out, and what was found in it. */
  show(ask: Ask): { picture: Cut; found: Found } {
    const last = this.make(ask), { made, found } = last, { color } = ask; if (!color) return { picture: made, found };
    const tones = found.kind === 'logo' ? (last.tones ??= tonesOf(made)) : null, many = !!tones && tones.light - tones.dark > APART, shades = many && (ask.shades ?? tones.touch);
    return { picture: { ...made, data: inOne(made, color, shades ? tones : null) }, found: { ...found, shades: many ? shades : null, light: color[0] * 77 + color[1] * 150 + color[2] * 29 > 185 * 256 } };
  }

  /** The PNG. */
  async file(ask: Ask, shape: Shape): Promise<Uint8Array<ArrayBuffer>> {
    const { picture: p, found } = this.show(ask); if (!found.box) throw new Error('There is nothing left in the picture');
    const { width: W, height: H, k, part, left, top } = placed(p, found.box, shape), out = new Uint8ClampedArray(W * H * 4);
    if (k === 1) for (let y = 0; y < part.height; y++) out.set(p.data.subarray(((part.top + y) * p.width + part.left) * 4, ((part.top + y) * p.width + part.left + part.width) * 4), ((top + y) * W + left) * 4);
    else {
      // Each pixel falls on one or two of the smaller picture, in both directions; as much of its color counts as can be seen of it.
      const rows = [new Float32Array(W * 4), new Float32Array(W * 4)]; let at = Math.floor(top * k);
      const down = () => { const [row, next] = rows, o = at * W * 4; if (at < H) for (let i = 0; i < W * 4; i += 4) { const a = row[i + 3]; if (a) for (let c = 0; c < 3; c++) out[o + i + c] = row[i + c] / a; out[o + i + 3] = a; } row.fill(0); rows[0] = next; rows[1] = row; at++; };
      for (let y = 0; y < part.height; y++) {
        const y0 = (top + y) * k, y1 = y0 + k, Y = Math.floor(y0); while (at < Y) down();
        const over = Math.max(0, y1 - Y - 1);
        for (let x = 0, o = ((part.top + y) * p.width + part.left) * 4; x < part.width; x++, o += 4) {
          const a = p.data[o + 3]; if (!a) continue;
          const x0 = (left + x) * k, X = Math.floor(x0), beyond = Math.max(0, x0 + k - X - 1);
          for (const [row, u] of [[rows[0], k - over], [rows[1], over]] as const) if (u) for (const [i, v] of [[X, k - beyond], [X + 1, beyond]]) if (v && i < W) { const q = i * 4, s = u * v * a; row[q] += p.data[o] * s; row[q + 1] += p.data[o + 1] * s; row[q + 2] += p.data[o + 2] * s; row[q + 3] += s; }
        }
      }
      down(); down();
    }
    return await writePng(tight({ width: W, height: H, data: out }), [], true, true) as Uint8Array<ArrayBuffer>;
  }
}
