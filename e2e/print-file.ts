import { inflateSync } from 'node:zlib';
import { expect, type Page } from '@playwright/test';

// A PDF or an EPS of this site, opened by a small reader of our own: no browser draws one into a page. It knows the few words that
// src/lib/print-files.ts writes, as the two standards explain them, and shares nothing with it.

interface Blend { round: boolean; at: number[]; stops: [at: number, color: number[]][] }
interface Picture { width: number; height: number; rgb: string; alpha?: string }
/** `wide`, `high`: in points, 72 to the inch. `words`: what is drawn, in the words of PostScript. */
export interface PrintFile { wide: number; high: number; title?: string; words: string[]; blends: Record<string, Blend>; pictures: Record<string, Picture>; glass: Record<string, number> }

/** What each word of a PDF means in PostScript. */
const MEANS: Record<string, string> = { q: 'gsave', Q: 'grestore', cm: '6 array astore concat', m: 'moveto', l: 'lineto', c: 'curveto', h: 'closepath', f: 'fill', 'f*': 'eofill', W: 'clip', 'W*': 'eoclip', n: 'newpath', g: 'setgray', rg: 'setrgbcolor', sh: 'load shfill', gs: 'glass', Do: 'picture' };
const explained = (text: string, means: Record<string, string>) => text.trim().split(/\s+/).flatMap((word) => {
  if (/^(-?[\d.]+|\/\w+)$/.test(word)) return [word];
  // Tens of thousands of them: no expect() for each.
  if (!means[word]) throw new Error(`"${word}" is not explained`);
  return means[word].split(' ');
});
const numbers = (text: string) => (text.match(/-?[\d.]+/g) ?? []).map(Number);
function blendOf(text: string): Blend {
  const find = (key: string) => numbers(new RegExp(`/${key} \\[([^\\]]*)\\]`).exec(text)![1]), colors = [...text.matchAll(/\/C0 \[([^\]]*)\] \/C1 \[([^\]]*)\]/g)].map(([, a, b]) => [numbers(a), numbers(b)]), ends = [0, ...find('Bounds'), 1];
  expect(ends).toHaveLength(colors.length + 1);
  expect(find('Domain')).toEqual([0, 1]);
  return { round: /\/ShadingType 3\b/.test(text), at: find('Coords'), stops: colors.flatMap(([a, b], i): Blend['stops'] => [[ends[i], a], [ends[i + 1], b]]) };
}

export function openPdf(file: Buffer): PrintFile {
  const all = file.toString('latin1'), at = Number(/\nstartxref\n(\d+)\n%%EOF\n$/.exec(all)?.[1]);
  expect(all).toMatch(/^%PDF-1\.4\n%[\x80-\xff]{4}\n/);
  // The list at its end says where each part begins, in lines of 20 bytes.
  const [, many, rows] = /^xref\n0 (\d+)\n0000000000 65535 f \n((?:\d{10} 00000 n \n)+)trailer\n<< \/Size \1 \/Root 1 0 R \/Info 6 0 R >>\n/.exec(all.slice(at))!, from = rows.match(/\d{10}/g)!.map(Number);
  expect(from).toHaveLength(Number(many) - 1);
  const parts = from.map((start, i) => {
    const [, says, held] = new RegExp(`^${i + 1} 0 obj\\n<<([\\s\\S]*?) >>(?:\\nstream\\n([\\s\\S]*)\\nendstream)?\\nendobj\\n$`).exec(all.slice(start, from[i + 1] ?? at))!;
    if (held === undefined) return { says, data: Buffer.alloc(0) };
    expect(Number(/\/Length (\d+)/.exec(says)![1]), `part ${i + 1}`).toBe(held.length);
    return { says, data: inflateSync(Buffer.from(held, 'latin1')) };
  }), part = (n: number | string) => parts[Number(n) - 1], uses = part(5).says, named = (key: string) => new RegExp(`/${key} << ((?:/\\w+ (?:\\d+ 0 R|<<[\\s\\S]*?>>) ?)+)>>`).exec(uses)?.[1] ?? '';
  const [, , wide, high] = numbers(/\/MediaBox \[([^\]]*)\]/.exec(part(3).says)![1]), pictures: PrintFile['pictures'] = {};
  for (const [, name, n] of named('XObject').matchAll(/\/(\w+) (\d+) 0 R/g)) {
    const { says, data } = part(n), [width, height] = ['Width', 'Height'].map((k) => Number(new RegExp(`/${k} (\\d+)`).exec(says)![1])), soft = /\/SMask (\d+) 0 R/.exec(says)?.[1];
    expect(data).toHaveLength(width * height * 3);
    if (soft) expect(part(soft).data).toHaveLength(width * height);
    pictures[name] = { width, height, rgb: data.toString('base64'), ...(soft && { alpha: part(soft).data.toString('base64') }) };
  }
  return {
    wide, high, pictures, words: explained(part(4).data.toString(), MEANS),
    title: Buffer.from(/\/Title <FEFF([0-9a-f]*)>/.exec(part(6).says)![1], 'hex').swap16().toString('utf16le'),
    blends: Object.fromEntries(uses.split(/(?=\/S\d+ <<)/).slice(1).map((t) => [/^\/(\w+)/.exec(t)![1], blendOf(t)])),
    glass: Object.fromEntries([...uses.matchAll(/\/(G\d+) << \/ca ([\d.]+) >>/g)].map(([, name, v]) => [name, Number(v)])),
  };
}

export function openEps(file: Buffer): PrintFile {
  const all = file.toString('latin1'), [, wide, high] = /^%%HiResBoundingBox: 0 0 ([\d.]+) ([\d.]+)$/m.exec(all)!.map(Number);
  expect(all).toMatch(/^%!PS-Adobe-3\.0 EPSF-3\.0\n%%BoundingBox: 0 0 \d+ \d+\n/);
  // A printer reads up to 255 letters of a line, and nothing but plain ones.
  expect(Math.max(...all.split('\n').map((l) => l.length))).toBeLessThan(256);
  expect(all).toMatch(/^[\n\x20-\x7e]*$/);
  // It brings its words along, and takes them away again.
  const [, own, drawn] = /\n40 dict begin\n([\s\S]*?)\n(q [\s\S]*\nQ)\nend\nshowpage\n%%EOF\n$/.exec(all)!, means = Object.fromEntries([...own.matchAll(/^\/(\S+) \{(.*)\} bind def$/gm)].map(([, word, mean]) => [word, mean]));
  return { wide, high, words: explained(drawn, means), blends: Object.fromEntries(own.split(/\n(?=\/S\d+ <<)/).slice(1).map((t) => [/^\/(\w+)/.exec(t)![1], blendOf(t)])), pictures: {}, glass: {} };
}

/** Its page as pixels, `px` wide and on white. */
export async function drawnPrint(page: Page, { wide, high, words, blends, pictures, glass }: PrintFile, px: number) {
  const bytes = await page.evaluate(({ wide, high, words, blends, pictures, glass, px }) => {
    const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }, k = px / wide, tall = Math.round(high * k), [, g] = sheet(px, tall), color = (c: number[]) => `rgb(${c.map((v) => v * 255).join(' ')})`;
    g.fillStyle = '#fff'; g.fillRect(0, 0, px, tall); g.fillStyle = '#000';
    // Paper is measured from below.
    g.setTransform(k, 0, 0, -k, 0, high * k);
    const got: (number | string)[] = [], take = (n: number) => got.splice(-n) as [number, number, number, number, number, number], name = () => String(got.pop()).slice(1), open = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const does: Record<string, () => void> = {
      gsave: () => g.save(), grestore: () => g.restore(), array: () => { got.pop(); }, astore: () => {}, concat: () => g.transform(...take(6)), newpath: () => g.beginPath(), closepath: () => g.closePath(),
      moveto: () => { const [x, y] = take(2); g.moveTo(x, y); }, lineto: () => { const [x, y] = take(2); g.lineTo(x, y); }, curveto: () => g.bezierCurveTo(...take(6)),
      fill: () => { g.fill(); g.beginPath(); }, eofill: () => { g.fill('evenodd'); g.beginPath(); }, clip: () => g.clip(), eoclip: () => g.clip('evenodd'),
      setgray: () => { const [v] = take(1); g.fillStyle = color([v, v, v]); }, setrgbcolor: () => { g.fillStyle = color(take(3)); }, glass: () => { g.globalAlpha = glass[name()]; }, load: () => {},
      shfill: () => {
        const { round, at, stops } = blends[name()], [a, b, c, d, e, f] = at, fill = round ? g.createRadialGradient(a, b, c, d, e, f) : g.createLinearGradient(a, b, c, d);
        for (const [where, c] of stops) fill.addColorStop(where, color(c));
        g.fillStyle = fill; g.fillRect(-1e4, -1e4, 2e4, 2e4);
      },
      picture: () => {
        const { width, height, rgb, alpha } = pictures[name()], [c, x] = sheet(width, height), all = open(rgb), soft = alpha && open(alpha), data = x.createImageData(width, height);
        for (let i = 0; i < width * height; i++) data.data.set([all[i * 3], all[i * 3 + 1], all[i * 3 + 2], soft ? soft[i] : 255], i * 4);
        x.putImageData(data, 0, 0);
        g.save(); g.transform(1 / width, 0, 0, -1 / height, 0, 1); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0); g.restore();
      },
    };
    for (const word of words.split(' ')) { if (/^-?[\d.]+$/.test(word)) got.push(Number(word)); else if (word[0] === '/') got.push(word); else does[word](); }
    if (got.length) throw new Error(`Left over: ${got.slice(0, 5).join(' ')}`);
    const { data } = g.getImageData(0, 0, px, tall);
    let s = ''; for (let i = 0; i < data.length; i += 0x8000) s += String.fromCharCode(...data.subarray(i, i + 0x8000));
    return btoa(s);
  }, { wide, high, words: words.join(' '), blends, pictures, glass, px });
  const data = new Uint8ClampedArray(Buffer.from(bytes, 'base64'));
  return { data, width: px, height: data.length / 4 / px };
}
