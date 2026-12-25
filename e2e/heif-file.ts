// HEIC and AVIF files made here, box by box, as a phone makes them: squares of a picture that were each coded like a frame of a film, put together, turned, mirrored and cut
// as a test asks for it.
import type { Page } from '@playwright/test';

export interface Square { kind: 'hvc1' | 'av01'; setup: Uint8Array; data: Uint8Array; width: number; height: number }
export interface Wanted {
  width: number; height: number; columns: number; tiles: Square[];
  /** In this order: quarters against the clock, mirrored (0 upside down, 1 left and right), cut. */
  steps?: ({ turn: number } | { mirror: 0 | 1 } | { x: number; y: number; width: number; height: number })[];
  icc?: Uint8Array;
  /** What the colors are, by their numbers. */
  nclx?: [primaries: number, transfer: number, matrix: number, full: boolean];
  exif?: Uint8Array;
  /** What programs wrote about it. */
  xmp?: string;
  /** What stands first in the file. A phone writes its notes there, before the picture. */
  brand?: 'heic' | 'avif';
  /** How much there is to see of each pixel, and whether the colors are held times that. */
  alpha?: Square[]; times?: boolean;
  /** A second picture, as an iPhone adds it for bright screens. */
  light?: Square[];
  /** Where the note of how the squares lie is kept: beside the boxes, or among the squares. */
  idat?: boolean;
}

/** Six squares of 128 pixels, from the top left on: these colors, and in the first corner of each a white and a black square of 32. */
export const COLORS = [[208, 32, 32], [32, 176, 64], [32, 80, 208], [224, 192, 32], [128, 48, 192], [32, 176, 176]];
/** The same six for each decoder: HEVC, as phones write it (made with x265), and AV1, which every browser but Safari opens (made with libaom). */
const SQUARES = {
  hvc1: {
    setup: 'AQNwAAAAAAAAAAAAHvAA/P34+AAADwMgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQCEAAQArQgEBA3AAAAMAkAAAAwAAAwAeoBAgIFlupJGmubgIaDAgAAADACAAAAMAISIAAQAHRAHBcrAiQA==',
    data: [
      'AAAARygBrwngIYU0pd4/xLzyq3//wdtQ7///VTf//82UND/D6T25196XWf5f+6ieH/Wv4r/gBJqy3Pxma7td/HWXT1eXnXRoAAdc',
      'AAAASCgBrwngIYU0pd4/xLzyq3//wdtQ7///KUf//8/H//+s3r251+mFCn+X/0I84f9iM4/9PDGrLc/GZru138dZdPV5eddGgAB1wA==',
      'AAAARygBrwngIYU0pd4/xLzyq3//wdtQ7///W3f8j+oaT//YqD2519yksf5f+1dda/uFaj/rDZqy3Pxma7td/HWXT1eXnXRoAAdc',
      'AAAARygBrwngIYU0pd4/xLzyq3//wdtQ7//+aN///7Zt9D9QFfbnX8QEsf5f/gnnh/8POyv6JZastz8Zmu7Xfx1l09Xl510aAAHX',
      'AAAARygBrwngIYU0pd4/xLzyq3//wdtQ7///UW/8j+aZHQ/TGn251+CD2f5f+9nFa/rN5K/oGVqy3Pxma7td/HWXT1eXnXRoAAdc',
      'AAAARygBrwngIYU0pd4/xLzyq3//wdtQ7///GPf8j8GI//7UtfbnX6vf0f5f/T33WvzOaP/YLlqy3Pxma7td/HWXT1eXnXRoAAdc',
    ],
  },
  av01: {
    setup: 'gQAMAA==',
    data: [
      'CgkYGb//bICBA0IyPRFAAAASAEHa8CH5Zej10zhvrZjeHpwJhgxc7i+tXjGjkZ135yE++lg5ASMe9gFA9mkJpbMdnp8dDZSxGDo=',
      'CgkYGb//bICBA0IyMRFAAAASAAFa7D9t7f7MppfwYSPvtSJCkmAi5XMdt7E+wvPKsqyqLEHnwd1tK0QccRA=',
      'CgkYGb//bICBA0IyMBFAAAASAAFa4s9b9d4vp6X8GEj77UiNE07I+oz06sAQHQWIpKtKeC3qdMs0IW+Olg==',
      'CgkYGb//bICBA0IyPxFAAAASAEBa2H+F4dBGj11IPAL4xJR48nSyzsLDWEMnfdxoGLdHvDsEKZHipG9Wv9yf821/uqxttMa847cPrA==',
      'CgkYGb//bICBA0IyMBFAAAASAAFa3VSSL1VWG1/BhI++1IjRNOyGlF9Ogg+WNOuyOLASUJvTPBW2VT8M4A==',
      'CgkYGb//bICBA0IyNRFAAAASAGBa3dER6CkEZkFbE+76JjrP2oDEuImPmehNaFZuH8t10gMmnDqRzEsvp8W8JB/A',
    ],
  },
};
const bytes = (b64: string) => new Uint8Array(Buffer.from(b64, 'base64'));
export const squares = (kind: Square['kind']): Square[] => SQUARES[kind].data.map((data) => ({ kind, setup: bytes(SQUARES[kind].setup), data: bytes(data), width: 128, height: 128 }));

/** A photo of a cat as an AVIF, 144 by 96 (part of public/compress/photo-cat.jpg). */
export const CAT = Buffer.from('AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAA6kAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAJAAAABgAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAABAA0ABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAA7FtZGF0EgAKCRgdo+/yQENBoTKZBxVADx5hwoMAnKSJaeT+t35kiaHjD0VLLQdF6vT0r4tXi/fWCiPTVpnjcKxiHnI0LtvACPV7AfqosdIBi0IG0zeOr6/ZpnAm6tAzW5GCj7DnJZqsU6HF0HB2XZ6PoPapBDVgVrK6dvr7D8z6KfJRwt2ta/prdoeeIfArN9qylJgLa/XeFGnehUVtG4cXFQOIAmLHIJIpkyhUCwT4w0O1Ha32PP3MlVzwyW1z4gVpTLhut4QehxFM4gSBc27jBrZO4XlBsnKXCz3aO1F/Qnj+dhjJ9AI30CR5ucUkr2QS16gxX+45w3b/cAuoo+E3xWVtTYVllDlQVbYTLxxBxL5383tEwPhBZT+OzrWcz3khEP/+wJzAdh39uGre1GuHB0b8sWXUfHCH041CN+EP5AS1gIzvkqldaB2c0hZJ3XcqKcH7sQmSmRIju06q+aGGyobGFP7+gCx4lJIkfvHEEWm/IED6BjqWca8flhK+G9BzhD6LpViQpGRA26V32vSOOHR+SrY1Y9A1bIB4l2DR3la8xcHx1VLi1gZF7BH2/Qpxr6ptcomq8GCDQBk58k1IEccFFQ1uZZWDYiVrVTK9cdf4Zw8G5NbB+CIZCCyvlmN1we+mqI0BCsAvLrWK54K0UgEqWPwj+gTTNVCulgeLSe7mGG1qXIlmvyGEIiWwo+F4E2unYdTYGOmHwBF7mJA8vSxzLBKs2XOM7xnvb0drBUPjPsa7lQa9KEWxN4wm5JrsrNf7EHOnfa2cQHaxNLAqdDWDogd9wUzw4z9Mm2TFL+rtBc7Qj/ta2kOF5QkIYMU2IA1CR3t9WnN/t6mNUpWuSDk75rUDkyDQCXv98L566J0aN3dCx3XU82ASTrzM/JS0bSp+u7nj4r6dPLm2J3xCTZ+KnUNKd7HsOP1q9T9yeQHk+FOtF64g9BGdxjlST2XdW5Zg56HDZ0XFLIcV6y6FKxmVKA4I9QgcW8hwDLvKjGC098E3yLhQRm7Og3Kob2LY7tE9eLbAFz5gczbSd6/OFrALC/jYrUI8c+HnpSpCYQgkuOaDVOGXfsPvRwCS8aWtpHSBBQjKfeKyxSE22mFCCTgfrpOnbWStLeuctLsH8hXyr2wvVbogySo7rmpc2BimGWrArmBaSQ4HB4D1shn6ETeCgZTfpMfbVntfBoto70xXucGiHlPQduBuoa89esZ0jxMiBFN2XTtUlKYbwiOzil4kPojmbFZLiCYzIA==', 'base64');

/** A picture for HDR screens, as programs for photos save it (made with libaom): eight squares of 32 pixels. Their numbers are light, from 5 to 1,000 nits, and `colors` is what Chrome makes of them. */
export const BRIGHT = {
  buffer: Buffer.from('AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAEQAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAIAAAABAAAAAEHBpeGkAAAAAAwoKCgAAAAxhdjFDgQBMAAAAABNjb2xybmNseAAJABAACYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAExtZGF0EgAKCRgZf//NCRAJhDI1EkAAAEBA9cz8W3fmSeFtf8ewg/YijrnQdd4xIhbKiaPc+TaH59BQsUUm7Acvm8aRXKNZDfg=', 'base64'),
  numbers: [[63, 63, 63], [107, 107, 107], [148, 148, 148], [177, 177, 177], [129, 113, 91], [90, 127, 137], [148, 0, 0], [192, 192, 192]],
  colors: [[29, 29, 29], [89, 89, 89], [187, 187, 187], [238, 238, 238], [154, 95, 55], [0, 135, 159], [235, 0, 0], [255, 255, 255]],
  at: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i % 4) * 32 + 16, (i >> 2) * 32 + 16]),
};

const letters = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const joined = (parts: (Uint8Array | number[])[]) => Uint8Array.from(parts.flatMap((p) => [...p]));
const n2 = (n: number) => [(n >> 8) & 255, n & 255], n4 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const box = (type: string, ...parts: (Uint8Array | number[])[]) => { const inside = joined(parts); return joined([n4(inside.length + 8), letters(type), inside]); };
const full = (type: string, version: number, flags: number, ...parts: (Uint8Array | number[])[]) => box(type, [version, flags >> 16, (flags >> 8) & 255, flags & 255], ...parts);

export function heifFile({ width, height, columns, tiles, steps = [], icc, nclx, exif, alpha, times, light, xmp, brand = 'heic', idat = true }: Wanted): Buffer {
  const props: Uint8Array[] = [], kept = new Map<string, number>();
  const prop = (b: Uint8Array) => { const key = String.fromCharCode(...b); let at = kept.get(key); if (!at) { props.push(b); at = props.length; kept.set(key, at); } return at; };
  const setup = (t: Square) => prop(box(t.kind === 'av01' ? 'av1C' : 'hvcC', t.setup)), size = (w: number, h: number) => [prop(full('ispe', 0, 0, n4(w), n4(h))), prop(full('pixi', 0, 0, [3, 8, 8, 8]))];
  const items: { id: number; kind: string; is?: string; data: Uint8Array; props: number[]; inside?: boolean }[] = [], ways: [string, number, number[]][] = [];
  // As on an iPhone: the notes come before the picture, and those of the second picture before those of the photo itself.
  const written = (id: number, text: string, of: number) => { items.push({ id, kind: 'mime', is: 'application/rdf+xml', data: new TextEncoder().encode(text), props: [] }); ways.push(['cdsc', id, [of]]); };
  if (exif) { items.push({ id: 300, kind: 'Exif', data: joined([n4(6), letters('Exif\0\0'), exif]), props: [] }); ways.push(['cdsc', 300, [100]]); }
  if (light) written(302, '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:Description HDRGainMapVersion="131072" xmp:CreatorTool="The second picture"/></x:xmpmeta>', 400);
  if (xmp) written(301, xmp, 100);
  const put = (all: Square[], first: number, more: number[]) => {
    const own = all.map((t, i) => ({ id: first + 1 + i, kind: t.kind, data: t.data, props: [setup(t), ...size(t.width, t.height)] }));
    if (all.length === 1 && columns === 1) { items.push({ ...own[0], id: first, props: [setup(all[0]), ...size(width, height), ...more] }); return; }
    items.push(...own, { id: first, kind: 'grid', data: joined([[0, 0, all.length / columns - 1, columns - 1], n2(width), n2(height)]), props: [...size(width, height), ...more], inside: idat });
    ways.push(['dimg', first, own.map((o) => o.id)]);
  };
  const more = [
    ...(icc ? [prop(box('colr', letters('prof'), icc))] : []), ...(nclx ? [prop(box('colr', letters('nclx'), n2(nclx[0]), n2(nclx[1]), n2(nclx[2]), [nclx[3] ? 128 : 0]))] : []),
    ...steps.map((s) => prop('turn' in s ? box('irot', [s.turn]) : 'mirror' in s ? box('imir', [s.mirror]) : (() => {
      // From the middle of the picture as it is by then, in halves.
      const at = steps.indexOf(s), odd = steps.slice(0, at).filter((t) => 'turn' in t && t.turn & 1).length & 1, w = odd ? height : width, h = odd ? width : height;
      return box('clap', n4(s.width), n4(1), n4(s.height), n4(1), n4(2 * s.x + s.width - w), n4(2), n4(2 * s.y + s.height - h), n4(2));
    })())),
  ];
  put(tiles, 100, more);
  if (alpha) { put(alpha, 200, [prop(full('auxC', 0, 0, letters('urn:mpeg:mpegB:cicp:systems:auxiliary:alpha\0')))]); ways.push(['auxl', 200, [100]]); if (times) ways.push(['prem', 100, [200]]); }
  if (light) { put(light, 400, [prop(full('auxC', 0, 0, letters('urn:com:apple:photo:2020:aux:hdrgainmap\0')))]); ways.push(['auxl', 400, [100]]); }

  // Whoever does not know one of these must not show the picture. The others, its colors among them, may be passed over: so do all programs that write such files.
  const must = (p: number) => (/av1C|hvcC|irot|imir|clap/.test(String.fromCharCode(...props[p - 1].subarray(4, 8))) ? p | 128 : p);
  const inside = joined(items.filter((i) => i.inside).map((i) => i.data)), told = items.filter((i) => i.props.length).sort((a, b) => a.id - b.id);
  const build = (start: number) => {
    let near = 0, far = start;
    const places = items.map((i) => { const at = i.inside ? near : far; if (i.inside) near += i.data.length; else far += i.data.length; return joined([n2(i.id), n2(i.inside ? 1 : 0), n2(0), n2(1), n4(at), n4(i.data.length)]); });
    return joined([
      box('ftyp', letters(brand), n4(0), letters(`mif1${brand}`)),
      full('meta', 0, 0,
        full('hdlr', 0, 0, n4(0), letters('pict'), n4(0), n4(0), n4(0), [0]), full('pitm', 0, 0, n2(100)),
        full('iloc', 1, 0, [0x44, 0], n2(items.length), ...places),
        full('iinf', 0, 0, n2(items.length), ...items.map((i) => full('infe', 2, 0, n2(i.id), n2(0), letters(i.kind), [0], letters(i.is ? `${i.is}\0` : '')))),
        full('iref', 0, 0, ...ways.map(([type, from, to]) => box(type, n2(from), n2(to.length), ...to.map(n2)))),
        box('iprp', box('ipco', ...props), full('ipma', 0, 0, n4(told.length), ...told.map((i) => joined([n2(i.id), [i.props.length], i.props.map(must)])))),
        ...(inside.length ? [box('idat', inside)] : [])),
    ]);
  };
  const head = build(0).length + 8;
  return Buffer.from(joined([build(head), box('mdat', ...items.filter((i) => !i.inside).map((i) => i.data))]));
}

/** Six squares as one photo: a bit is cut off at the right and at the bottom, as with most photos. */
export const photo = (kind: Square['kind'], more: Partial<Wanted> = {}) => heifFile({ width: 360, height: 240, columns: 3, tiles: squares(kind), nclx: [1, 13, 6, true], ...more });
export const heic = (kind: Square['kind'], name = 'IMG_0001.HEIC', more?: Partial<Wanted>) => ({ name, mimeType: '', buffer: photo(kind, more) });
/** Which of the two this browser opens, and which it does not. Ours for tests have no HEVC in Chrome, as some computers. */
export const opens = (page: Page) => page.evaluate(async (codecs) => {
  const can = await Promise.all(codecs.map(async (codec) => !!(await VideoDecoder.isConfigSupported({ codec }).catch(() => null))?.supported));
  return { yes: can[0] ? 'hvc1' as const : can[1] ? 'av01' as const : null, no: can[0] ? null : 'hvc1' as const };
}, ['hvc1.3.E.L30', 'av01.0.00M.08']);
