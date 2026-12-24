import { canvasBlob } from '@/lib/save';
import { openPicture } from '@/lib/sample';

// A picture to try the tool with: a landscape with grain, as a phone would write it, with all that a phone says beside it.

/** Notes of a camera (EXIF): numbered things, the longer ones behind the list. Letters as they are, numbers of two or four bytes, and pairs of numbers for parts. */
type Note = [tag: number, is: 2 | 3 | 4 | 5, value: string | number | number[]];
function notes(): Uint8Array {
  const out: number[] = [], two = (n: number) => out.push(n >> 8, n & 255), four = (n: number) => { two(n >>> 16); two(n & 65535); };
  const long = ([, is, v]: Note) => (is === 2 ? (v as string).length + 1 : is === 5 ? (v as number[]).length * 8 : 0);
  const write = (list: Note[]) => {
    let behind = out.length + 2 + list.length * 12 + 4;
    two(list.length);
    for (const n of list) {
      const [tag, is, v] = n, size = long(n);
      two(tag); two(is); four(is === 2 ? size : is === 5 ? size / 8 : 1);
      if (size > 4) { four(behind); behind += size; } else if (is === 2) for (let i = 0; i < 4; i++) out.push((v as string).charCodeAt(i) || 0); else if (is === 3) { two(v as number); two(0); } else four(v as number);
    }
    four(0);
    for (const n of list) { const [, is, v] = n; if (long(n) > 4) { if (is === 2) { for (const c of v as string) out.push(c.charCodeAt(0)); out.push(0); } else for (const x of v as number[]) { four(Math.round(x * 100)); four(100); } } }
    return behind;
  };
  for (const c of 'MM') out.push(c.charCodeAt(0));
  two(42); four(8);
  // Where the other two lists begin is only known once the first is written: it is as long either way.
  const day: Note[] = [[0x9003, 2, '2026:07:18 19:42:10']], place: Note[] = [[1, 2, 'N'], [2, 5, [46, 33, 21]], [3, 2, 'E'], [4, 5, [7, 54, 8]]];
  const top = (a: number, b: number): Note[] => [[0x10f, 2, 'Sample'], [0x110, 2, 'Sample phone'], [0x8769, 4, a], [0x8825, 4, b]];
  const first = write(top(0, 0)), second = first + 2 + 12 + 4 + 20;
  out.length = 8;
  write(top(first, second)); write(day); write(place);
  return Uint8Array.from(out);
}

export async function sampleFile(): Promise<File> {
  const width = 2400, height = 1500, picture = await openPicture('/tools/sample-landscape.svg'), c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(picture, 0, 0, width, height);
  const pixels = g.getImageData(0, 0, width, height), { data } = pixels;
  // Grain, the same each time, and soft, as a camera leaves it.
  const grain = new Float32Array(width * height);
  for (let i = 0, seed = 7; i < grain.length; i++) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; grain[i] = ((seed >> 16) % 13) - 6; }
  for (let i = grain.length - 1, p = i * 4; i > width; i--, p -= 4) { const by = (grain[i] + grain[i - 1] + grain[i - width] + grain[i - width - 1]) / 2.4; data[p] += by; data[p + 1] += by; data[p + 2] += by; }
  g.putImageData(pixels, 0, 0);
  const jpg = new Uint8Array(await (await canvasBlob(c, 'image/jpeg', 0.97)).arrayBuffer()), said = notes(), long = said.length + 8;
  return new File([jpg.subarray(0, 2), Uint8Array.of(0xff, 0xe1, long >> 8, long & 255, 69, 120, 105, 102, 0, 0), said as Uint8Array<ArrayBuffer>, jpg.subarray(2)], 'sample.jpg', { type: 'image/jpeg' });
}
