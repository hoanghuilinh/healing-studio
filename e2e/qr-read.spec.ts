import { expect, test } from '@playwright/test';
import { EXP, LEVELS, encode, times, type Code } from '../src/tools/qr-code/encode';
import { mend, readCodes, type Pixels, type Read } from '../src/tools/qr-code/read';
import { DAMAGE, SHOTS, chance, photo } from './photo';

// The reader of QR codes by itself: codes drawn square by square, taken by a camera made of arithmetic (photo.ts), and damaged by hand.

test.skip(({ browserName }) => browserName !== 'chromium', 'There is no page in here: once is enough');

const LINK = 'https://example.org/menu?table=12', BLACK = [0, 0, 0, 255], WHITE = [255, 255, 255, 255];
type Squares = Pick<Code, 'size' | 'dark'>;
/** Codes side by side, `px` pixels a square, with `gap` squares of room around each. */
function draw(codes: Squares[], px: number, gap = 4, { ink = BLACK, paper = WHITE, cols = Math.ceil(Math.sqrt(codes.length)) } = {}): Pixels {
  const each = (Math.max(...codes.map((c) => c.size)) + gap * 2) * px, width = each * cols, height = each * Math.ceil(codes.length / cols), data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(paper, i * 4);
  codes.forEach((c, k) => {
    const left = (k % cols) * each + gap * px, top = Math.floor(k / cols) * each + gap * px;
    for (let y = 0; y < c.size * px; y++) for (let x = 0; x < c.size * px; x++) if (c.dark[Math.floor(y / px) * c.size + Math.floor(x / px)]) data.set(ink, ((top + y) * width + left + x) * 4);
  });
  return { data, width, height };
}
/** Each pixel goes where `to` says. */
function moved({ data, width, height }: Pixels, to: (x: number, y: number) => [number, number], size = [width, height]): Pixels {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const [a, b] = to(x, y), from = (y * width + x) * 4; out.set(data.subarray(from, from + 4), (b * size[0] + a) * 4); }
  return { data: out, width: size[0], height: size[1] };
}
const mirrored = (p: Pixels) => moved(p, (x, y) => [p.width - 1 - x, y]), turned = (p: Pixels) => moved(p, (x, y) => [p.height - 1 - y, x], [p.height, p.width]);
const texts = (found: Read[]) => found.map((f) => f.text).sort();

test('qr reader: every version, level and mask, down to one pixel a square and without room around it', () => {
  test.slow();
  const off: string[] = [];
  for (let version = 1; version <= 40; version++) {
    const level = LEVELS[version % 4], mask = version % 8, text = `${version} ${'https://example.org/ăâđêôơư-'.repeat(2).slice(0, 4 + version)}`, code = encode(text, level, { raise: false, smallest: version, mask })!;
    for (const [px, gap] of version < 9 ? [[3, 4], [2, 1], [4, 0], [1, 4]] : [[version % 2 ? 2 : 3, 2]]) {
      const [read, more] = readCodes(draw([code], px, gap)), side = code.size * px, room = gap * px;
      if (more || read?.text !== text || read.version !== version || read.level !== level || read.mask !== mask || read.inverted) { off.push(`version ${version}, ${px} px, ${gap} around: ${JSON.stringify(read)}`); continue; }
      // Its corners, to half a square.
      const far = Math.max(...read.corners.flatMap(([x, y], i) => [Math.abs(x - room - (i === 1 || i === 2 ? side : 0)), Math.abs(y - room - (i > 1 ? side : 0))]));
      if (far > px / 2) off.push(`version ${version}, ${px} px: corners ${far} off`);
    }
  }
  expect(off).toEqual([]);
});

test('qr reader: light on dark, pale, see-through, mirrored, turned, and many at once', () => {
  const code = encode(LINK, 'M')!, off: string[] = [], expects = (name: string, p: Pixels, want = [LINK], inverted = false) => { const found = readCodes(p); if (JSON.stringify(texts(found)) !== JSON.stringify([...want].sort()) || found.some((f) => f.inverted !== inverted)) off.push(`${name}: ${JSON.stringify(found.map((f) => [f.text, f.inverted]))}`); };
  const pairs: [string, number[], number[], boolean?][] = [['white on black', WHITE, BLACK, true], ['yellow on white', [255, 214, 10, 255], WHITE], ['red on green, as light as each other', [200, 40, 40, 255], [58, 110, 40, 255], true], ['black on nothing', BLACK, [0, 0, 0, 0]], ['white on nothing', WHITE, [0, 0, 0, 0], true], ['gray on gray', [120, 120, 120, 255], [140, 140, 140, 255]]];
  for (const [name, ink, paper, inverted] of pairs) for (const px of [2, 9]) expects(`${name}, ${px} px`, draw([code], px, 4, { ink, paper }), [LINK], inverted);
  let p = draw([code], 4);
  for (let turn = 0; turn < 4; turn++) { expects(`turned ${turn * 90}`, p); expects(`turned ${turn * 90}, in a mirror`, mirrored(p)); p = turned(p); }
  for (const many of [2, 7, 30]) { const all = Array.from({ length: many }, (_, i) => `https://example.org/table/${i + 1}`); expects(`${many} codes`, draw(all.map((t) => encode(t, 'M')!), 4, 3), all); }
  expect(off).toEqual([]);
});

test('qr reader: what other programs write, in the ways ours never does', () => {
  // Made with segno 1.6 and bwip-js 4.11. Each row of squares is a number in the base of 36.
  const made: [name: string, text: string, size: number, rows: string, part?: Read['part']][] = [
    ['Japanese in 13 bits a sign', '茗荷と日本語', 21, '18m7z.myip.wtwd.wpct.wpr1.mudd.18prz.2kg.ksg6.rq3a.ty43.58mc.17x36.383.18nd5.mzx5.wpvv.wsle.ws28.mxjh.18n1f'],
    ['Western letters, and it says so', 'Ünïcödé', 21, '18q67.mvr5.wqxp.wsil.wod9.mxq9.18prz.3k0.fg19.x1lx.jj59.nwe7.5er9.3s0.18ray.mzrp.wpv7.wtnj.wpht.mzfr.18oj6'],
    ['Cyrillic ones, and it says so', 'Привет', 21, '18lmn.muyp.wpy5.wpy5.wspp.murl.18prz.64g.92vk.x9m9.vamf.g5n2.nly0.4yt.18rsk.mu9z.wnzv.wtji.wu0c.mwfi.18oio'],
    ['UTF-8, and it says so', 'Quán mở cửa', 21, '18pz3.mxq9.wr4t.wsbh.wpy5.mxxd.18prz.2yo.1084v.eyj3.hgmo.wezu.18u33.3dr.18lza.mz35.wrxq.wqll.wpo8.mzcb.18qah'],
    ['Western letters, and it does not say so', 'Café Zürich', 21, '18prz.mvr5.wrbx.wrq5.wpjx.mz41.18prz.4cg.fg8d.tkt7.pwvh.saqw.11wdd.3sw.18q0a.myph.wqs2.wtdz.wpml.mz08.18msa'],
    ['Japanese, and it does not say so', 'テスト', 21, '18nzz.mx4x.wqjh.wpr1.worh.mz41.18prz.35s.2n36.owy6.l0aa.h27z.8xqf.56v.18q45.mxkx.wtil.wour.wobc.mvbg.18o1x'],
    ['Chinese in 13 bits a sign', '汉字信息处理', 21, '18ozj.mz41.wqxp.wsil.wsil.mvk1.18prz.35s.iu73.18kqe.7fh2.sbk5.183yt.6bj.18q43.mvv6.wrxp.wo80.wtjh.mxes.18ne2'],
    ['capitals and signs', 'ABC-123:$%*+./ 42', 21, '18pz3.my4h.wspp.wp5p.wti5.mv5t.18prz.1ds.s0if.pg0f.l1su.1i94.111r0.45t.18rfn.mypx.wtjw.wt6g.wqoz.mvoq.18qty'],
    ['digits', '0123456789012', 21, '18nsv.mw5d.wrx9.wrx9.wokd.mwjl.18prz.2rk.4r9o.2w7x.7pjq.qpl0.oc23.3m7.18qy8.muqa.wqyh.wt04.wpzv.mwmh.18meq'],
    ['the first of two parts', 'One of two parts, t', 25, 'jv81r.a5e81.ej68t.el8bh.eklzx.a7681.jvfy7.2oe8.awkjd.ija7u.8p1cu.4gqww.5x1wt.a1uu1.4c9aw.1vmg0.fiuic.26fv.juzq0.a6dck.ek6wp.ejcu9.ejxq2.a5fkt.jvtox', { at: 1, of: 2 }],
    ['the second of them', 'he other says more', 25, 'juef3.a777l.ektwd.eivkt.eimhp.a5rnl.jvfy7.15hc.97l6u.ao068.j7uh2.8ijeq.fj0ax.51ya2.8o8qa.dudk3.400e3.1y52.juf6n.a6sr4.ej850.eke9v.ek0qe.a7n2z.ju2ed', { at: 2, of: 2 }],
    ['what stands on goods', '010952123454321310AB%C\x1d17271231', 25, 'jtpj3.a5cu9.eisf1.ek1gd.ej04d.a6vcx.jvfy7.2680.7oprc.bau4t.hpvzs.8i4nl.ah8ce.6nxso.iojpv.bh10.hggdu.1kbc.jtpw1.a69e8.ej7qv.eju6e.elamv.a7dey.jumyl'],
    ['the same with small letters', '010952123454321310ab-c1\x1d2142', 25, 'jv8fz.a6yip.ek8yl.ekfa5.ek3fh.a5kxt.jvfy7.2cxs.8dizj.aqfjb.9u0k2.b14x7.hnwhg.47esy.c2ynt.8rqji.emq60.2l1u.jvm8r.a589m.elce5.eine4.el8cd.a6sw0.ju1xz'],
  ];
  for (const [name, text, size, rows, part] of made) {
    const dark = Uint8Array.from(rows.split('.').flatMap((r) => [...parseInt(r, 36).toString(2).padStart(size, '0')].map(Number)));
    expect(readCodes(draw([{ size, dark }], 3)).map((f) => [f.text, f.part]), name).toEqual([[text, part]]);
  }
});

test('qr reader: photos out of focus, moved, from the side, round a bottle, in the shade and the dark, with a lamp and a leaf', () => {
  test.slow();
  const off: string[] = [], said = [LINK, 'WIFI:T:WPA;S:Garden Cafe;P:lemon-tree-4410;;', 'Quán mở cửa từ 7 giờ sáng đến 10 giờ tối, thứ Hai nghỉ'];
  for (const { name, shot } of SHOTS) for (let i = 0; i < 6; i++) {
    const text = said[i % said.length], p = photo(encode(text, 'M')!, shot(chance(i * 31 + 11)), i + 1), found = readCodes(p);
    if (found.length !== 1 || found[0].text !== text) off.push(`${name}, ${i}: ${JSON.stringify(texts(found))}`);
  }
  expect(off).toEqual([]);
});

test('qr reader: a code full of text is read before the time is up, out of focus too', () => {
  test.slow();
  // 109 squares across: here every step counts most. A phone needs three or four times as long as this machine.
  const text = Array.from({ length: 24 }, (_, i) => `Line ${i + 1} of the notes that came with the box.`).join('\n'), code = encode(text, 'L')!, late: string[] = [];
  expect(code.version).toBe(23);
  for (const seed of [1, 3, 4, 6]) {
    const picture = photo(code, SHOTS[0].shot(chance(seed)), seed), start = performance.now(), found = readCodes(picture, 60000), took = performance.now() - start;
    expect(texts(found)).toEqual([text]);
    if (took > 5000) late.push(`picture ${seed}: ${Math.round(took)} ms`);
  }
  expect(late).toEqual([]);
});

test('qr reader: goes on when one of the three corner squares is gone, and says which', () => {
  test.slow();
  const off: string[] = [], inverse = ({ data, width, height }: Pixels): Pixels => ({ data: data.map((v, i) => (i % 4 === 3 ? v : 255 - v)), width, height });
  const ways: [string, (p: Pixels) => Pixels][] = [['as it is', (p) => p], ['in a mirror', mirrored], ['light on dark', inverse]], covers: [string, number[]][] = [['paper', [255, 255, 255]], ['ink', [0, 0, 0]], ['tape', [190, 70, 60]]];
  for (const mark of [0, 1, 2]) for (const [k, level] of (['L', 'Q'] as const).entries()) {
    const code = encode(LINK, level)!, end = code.size - 7, [left, top] = [[0, 0], [end, 0], [0, end]][mark], next = chance(mark * 7 + k + 3);
    for (const [cover, color] of covers) for (const [way, seen] of ways) {
      const shot = { px: 5, turned: [next() * 40 - 20, next() * 40 - 20, next() * 360] as [number, number, number] }, [one, ...more] = readCodes(seen(photo(code, { ...shot, over: (u, v) => (u > left - 1 && v > top - 1 && u < left + 8 && v < top + 8 ? color : null) }))), [whole] = readCodes(seen(photo(code, shot)));
      const what = `mark ${mark}, ${level}, ${cover}, ${way}`;
      if (more.length || one?.text !== LINK || one.gone !== mark || one.mirrored !== (way === 'in a mirror') || one.inverted !== (way === 'light on dark')) { off.push(`${what}: ${JSON.stringify([one, ...more].map((f) => [f?.text, f?.gone, f?.mirrored, f?.inverted]))}`); continue; }
      // It knows where the hidden corner is, to a square.
      const far = Math.max(...one.corners.map(([x, y], i) => Math.hypot(x - whole.corners[i][0], y - whole.corners[i][1]) / 5));
      if (whole.gone !== undefined || far > 1) off.push(`${what}: ${far.toFixed(2)} squares away`);
    }
  }
  expect(off).toEqual([]);
});

test('qr reader: codes that are torn, stained, scribbled over, faded or scratched', () => {
  test.slow();
  const off: string[] = [], said = [LINK, 'WIFI:T:WPA;S:Garden Cafe;P:lemon-tree-4410;;', 'Quán mở cửa từ 7 giờ sáng đến 10 giờ tối, thứ Hai nghỉ'];
  for (const { name, shot } of DAMAGE) for (let i = 0; i < 6; i++) {
    const text = said[i % said.length], code = encode(text, 'M')!, found = readCodes(photo(code, shot(chance(i * 31 + 11), code.size), i + 1));
    if (found.length !== 1 || found[0].text !== text) off.push(`${name}, ${i}: ${JSON.stringify(texts(found))}`);
  }
  expect(off).toEqual([]);
});

test('qr reader: a hurt one beside others, and one that the picture cuts off', () => {
  test.slow();
  // Two in a row, and a corner of the first or the second is covered: neither borrows a mark from its neighbor.
  const first = encode(LINK, 'M')!, second = encode('https://garden-cafe.example/tea', 'M')!, px = 5, off: string[] = [], both = [LINK, 'https://garden-cafe.example/tea'].sort();
  for (const gap of [2, 4]) for (const which of [0, 1]) for (const mark of [0, 1, 2]) {
    const p = draw([first, second], px, gap, { cols: 2 }), size = [first, second][which].size, each = (first.size + gap * 2) * px, left = which * each + (gap + (mark === 1 ? size - 7 : 0)) * px, top = (gap + (mark === 2 ? size - 7 : 0)) * px;
    for (let y = top; y < top + 7 * px; y++) for (let x = left; x < left + 7 * px; x++) p.data.set(WHITE, (y * p.width + x) * 4);
    const found = readCodes(p), hurt = found.find((f) => f.text === [LINK, 'https://garden-cafe.example/tea'][which]);
    if (JSON.stringify(texts(found)) !== JSON.stringify(both) || hurt!.gone !== mark) off.push(`${gap} apart, mark ${mark} of ${which}: ${JSON.stringify(found.map((f) => [f.text, f.gone]))}`);
  }
  // The edge of the picture goes through the one mark on that side.
  for (const [side, turn] of [[1, 0], [2, 0], [0, 180], [3, 180]] as const) for (const lost of [2, 4, 6]) {
    const code = encode(LINK, 'Q')!, p = photo(code, { px, turned: [4, -6, turn + 3] }), cut = Math.round((p.width - code.size * px) / 2) + lost * px, [w, h] = side % 2 ? [p.width - cut, p.height] : [p.width, p.height - cut], [dx, dy] = [side === 3 ? cut : 0, side === 0 ? cut : 0];
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) data.set(p.data.subarray(((y + dy) * p.width + dx) * 4, ((y + dy) * p.width + dx + w) * 4), y * w * 4);
    const found = readCodes({ data, width: w, height: h });
    if (found.length !== 1 || found[0].text !== LINK) off.push(`turned by ${turn}, side ${side} cut off by ${lost}: ${JSON.stringify(found.map((f) => [f.text, f.gone]))}`);
  }
  expect(off).toEqual([]);
});

test('qr reader: puts right what is damaged, as far as that goes, and never says anything wrong', () => {
  const next = chance(140), some = (n: number) => Math.floor(next() * n), off: string[] = [];
  // Blocks: any multiple of the polynomial with the roots 1, 2, 4, 8… is one.
  for (let turn = 0; turn < 600; turn++) {
    const repair = [7, 10, 13, 17, 22, 26, 30][turn % 7], n = repair + 8 + some(110), whole = new Uint8Array(n);
    let by = Uint8Array.of(1);
    for (let r = 0; r < repair; r++) { const longer = new Uint8Array(by.length + 1); by.forEach((c, i) => { longer[i] ^= c; longer[i + 1] ^= times(c, EXP[r]); }); by = longer; }
    for (let i = 0; i + repair < n; i++) { const k = some(256); by.forEach((c, j) => { whole[i + j] ^= times(c, k); }); }
    // Some that nobody knows of, and some that are known to be lost. The second kind costs half as much.
    const lost = some(repair + 1), wrong = Math.floor((repair - lost) / 2), places = Array.from(whole, (_, i) => i).sort(() => next() - 0.5).slice(0, lost + wrong), block = whole.slice();
    for (const p of places) block[p] ^= 1 + some(255);
    const found = mend(block, repair, places.slice(0, lost));
    if (found !== places.length || block.some((b, i) => b !== whole[i])) off.push(`${n} long, ${repair} for repair, ${wrong} wrong and ${lost} lost: ${found}`);
  }
  expect(off).toEqual([]);
  // Squares turned over at random: what is read is right, or nothing is.
  let read = 0;
  for (let turn = 0; turn < 60; turn++) {
    const code = encode(`${LINK}&turn=${turn}`, LEVELS[turn % 4])!, dark = code.dark.map((d) => (next() < (turn % 10) * 0.005 ? 1 - d : d)), found = readCodes(draw([{ size: code.size, dark }], 4), 500);
    if (found.length) { read++; if (found.length > 1 || found[0].text !== `${LINK}&turn=${turn}`) off.push(`turn ${turn}: ${JSON.stringify(texts(found))}`); }
  }
  expect(off).toEqual([]);
  expect(read).toBeGreaterThan(20);
});

test('qr reader: finds nothing where there is no code, and gives up in time', () => {
  test.slow();
  const off: string[] = [], next = chance(7), size = 320, paint = (light: (x: number, y: number) => number): Pixels => ({ data: Uint8ClampedArray.from({ length: size * size * 4 }, (_, i) => (i % 4 === 3 ? 255 : light((i >> 2) % size, Math.floor((i >> 2) / size)))), width: size, height: size });
  const rings = (x: number, y: number) => { const r = Math.max(Math.abs((x % 80) - 40), Math.abs((y % 80) - 40)); return r < 9 || (r > 14 && r < 21) ? 0 : 255; }, cells = Uint8Array.from({ length: 6400 }, () => (next() < 0.5 ? 0 : 255));
  const pictures: [string, Pixels][] = [
    ['one color', paint(() => 255)], ['stripes', paint((x) => ((x >> 3) & 1) * 255)], ['a checkerboard', paint((x, y) => (((x >> 3) + (y >> 3)) & 1) * 255)], ['noise', paint(() => next() * 255)], ['squares by chance', paint((x, y) => cells[(y >> 2) * 80 + (x >> 2)])],
    // Sixteen marks like those in the corners of a code, with nothing between them.
    ['corner marks', paint(rings)], ['corner marks and squares', paint((x, y) => (rings(x, y) && (Math.abs((x % 80) - 40) > 25 || Math.abs((y % 80) - 40) > 25) ? cells[(y >> 2) * 80 + (x >> 2)] : rings(x, y)))],
    ['nothing to see through', { data: new Uint8ClampedArray(64 * 64 * 4), width: 64, height: 64 }], ['one pixel', { data: new Uint8ClampedArray(4), width: 1, height: 1 }],
  ];
  for (const [name, p] of pictures) { const found = readCodes(p); if (found.length) off.push(`${name}: ${JSON.stringify(texts(found))}`); }
  expect(off).toEqual([]);
  // It looks at the clock between two tries, and one of them is short.
  const start = performance.now();
  readCodes(pictures[6][1], 150);
  expect(performance.now() - start).toBeLessThan(1500);
});
