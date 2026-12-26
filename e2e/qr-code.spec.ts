import { expect, test, type Page } from '@playwright/test';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { pixelsIn, readFile, readPixels } from './read-qr';
import { shot } from './shot';
import { findingsOf, printed } from '../src/tools/qr-code/check';
import { DRAFT_KEY, isSettings } from '../src/tools/qr-code/draft';
import { SAFE, costOf, drawingOf, inSpace, lightness, spaceOf } from '../src/tools/qr-code/drawing';
import { LEVELS, encode, type Code } from '../src/tools/qr-code/encode';
import { textIn } from '../src/lib/text-file';
import { MOST_CODES, filesOf, listOf, tableOf } from '../src/tools/qr-code/list';
import { COLOURINGS, LOOKS } from '../src/tools/qr-code/looks';
import { DEFAULTS, FRAMES, VEIL, type Settings } from '../src/tools/qr-code/settings';
import { SIGNS, signOf } from '../src/tools/qr-code/signs';
import { svgOf } from '../src/tools/qr-code/svg';
import { thinVeil } from '../src/tools/qr-code/veil';
import { chatNumber, linkOf, said, type Kind, type Words } from '../src/tools/qr-code/words';

// QR codes: what is in them, whether another program reads them however they are drawn, what is said about them,
// and the tool itself. The reader is jsQR, which shares nothing with the code under test.

const LINK = 'https://healingstudio.vercel.app';
const looks = (more: Partial<Settings>): Settings => ({ ...DEFAULTS, ...more });

/* ---------- squares ---------- */

/** The code as a plain picture, without the drawing of the tool. */
function plain(code: Code, per = 3): string | null {
  const side = (code.size + 8) * per, data = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let y = 0; y < code.size * per; y++) for (let x = 0; x < code.size * per; x++) if (code.dark[Math.floor(y / per) * code.size + Math.floor(x / per)]) data.fill(0, ((y + 4 * per) * side + x + 4 * per) * 4, ((y + 4 * per) * side + x + 4 * per) * 4 + 3);
  return readPixels(data, side);
}

test('qr codes: every size and level is read back, filled to the last letter', () => {
  test.setTimeout(120_000);
  const words = ['Quán', '2027', 'MENU', 'https://example.com/a?b=c&d=1', '0123456789', 'trà sữa', 'A-1/B:2', '京都', 'oat milk, 45,000đ'], off: string[] = [];
  let long = '';
  for (let i = 0; long.length < 3200; i++) long += `${words[(i * 7) % words.length]} `;
  for (let version = 1; version <= 40; version++) {
    const level = LEVELS[version % 4], fits = (n: number) => { const c = encode(long.slice(0, n), level, { raise: false }); return c && c.version <= version ? c : null; };
    let least = 1, most = long.length;
    while (least < most) { const n = Math.ceil((least + most) / 2); if (fits(n)) least = n; else most = n - 1; }
    const full = fits(least)!;
    if (full.version !== version) off.push(`${version}${level}: the fullest is a version ${full.version}`);
    if (plain(full) !== long.slice(0, least)) off.push(`${version}${level}: full, not read back`);
    const short = encode(LINK, level, { raise: false, smallest: version })!;
    if (version > 5 && (short.version !== version || plain(short) !== LINK)) off.push(`${version}${level}: short, not read back`);
  }
  expect(off).toEqual([]);
  // Whatever there is too much of has no code.
  expect(encode('1'.repeat(7089), 'L')?.version).toBe(40);
  expect(encode('1'.repeat(7090), 'L')).toBeNull();
});

test('qr codes: a level that costs nothing is taken, and no text is larger than it has to be', () => {
  const link = 'https://example.com', raised = encode(link, 'L')!, as = encode(link, 'L', { raise: false })!;
  expect([as.version, as.level, raised.version, raised.level]).toEqual([2, 'L', 2, 'Q']); // as small, and it repairs three times as much
  // Digits and capitals take less room, also in the middle of other words.
  expect(encode('0'.repeat(77), 'L')!.version).toBe(2);
  expect(encode(`https://example.com/${'0'.repeat(60)}`, 'L')!.version).toBeLessThan(encode(`https://example.com/${'x'.repeat(60)}`, 'L')!.version);
});

/* ---------- drawn ---------- */

test('qr codes: every look, color and logo is read back as each browser draws it', async ({ page }) => {
  test.setTimeout(120_000);
  const all: { what: string; set: Settings }[] = [
    ...LOOKS.map((l) => ({ what: l.name, set: looks(l.set) })),
    ...LOOKS.map((l, i) => ({ what: `${l.name} with a sign`, set: looks({ ...l.set, ...COLOURINGS[i].set, sign: SIGNS[i].id, share: [0.2, 0.24, 0.3][i % 3], ...(i % 2 && { badge: '#C2410C' }) }) })),
    ...FRAMES.map((id) => ({ what: `marks: ${id}`, set: looks({ frame: id, middle: id, marks: '#9D174D' }) })),
    { what: 'round gradient', set: looks({ ...COLOURINGS[7].set, blend: 'radial', corners: 1, sign: 'heart' }) },
    { what: 'nothing behind', set: looks({ clear: true, margin: 2 }) },
    { what: 'a ground that can be seen through', set: looks({ ...COLOURINGS[7].set, veil: 0.3, ground: '#FDE68A', margin: 2 }) },
  ], off: string[] = [];
  await page.setViewportSize({ width: 420, height: 420 });
  for (const { what, set } of all) {
    expect(isSettings(set), what).toBe(true);
    const text = `${LINK}/${what.replace(/\W+/g, '-')}`, svg = svgOf(drawingOf(text, set)!, set, { sign: signOf(set.sign), title: 'A <code> & "more"', width: 420 });
    await page.setContent(`<body style="margin:0;background:#fff">${svg}`);
    const { w, h, at } = await shot(page), data = new Uint8ClampedArray(w * h * 4).fill(255);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(at(x, y), (y * w + x) * 4);
    const read = readPixels(data, w);
    if (read !== text) off.push(`${what}: ${read}`);
  }
  expect(off).toEqual([]);
});

test('qr codes: what is in the middle stays clear of the marks, and the code repairs what it covers', () => {
  const off: string[] = [];
  for (const n of [5, 40, 90, 200, 400, 900]) for (const share of [0.12, 0.24, 0.36]) for (const ratio of [0.2, 1, 1.6, 5]) for (const corners of [0, 0.4, 1]) {
    const text = 'menu of the day '.repeat(60).slice(0, n), set = looks({ sign: 'own', share, corners }), d = drawingOf(text, set, ratio)!, { size } = d.code, what = JSON.stringify({ n, share, ratio, corners, size, space: d.space });
    const { across, down } = d.space!, gone = inSpace(size, d.space!);
    if (across % 2 === 0 || down % 2 === 0 || Math.max(across, down) > size - 14) off.push(`${what}: not in the middle, or over a mark`);
    if (share === 0.12 && d.cost > SAFE) off.push(`${what}: ${d.cost}`);
    // A wide one gets a wide space, a tall one a tall one.
    if (Math.max(across, down) > 7 && Math.sign(across - down) !== Math.sign(Math.round(Math.log2(ratio)))) off.push(`${what}: ${across} by ${down}`);
    let holes = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (gone(x, y)) { holes++; if (!gone(size - 1 - x, y) || !gone(x, size - 1 - y)) off.push(`${what}: leans to one side`); }
    if (corners === 0 ? holes !== across * down : holes >= across * down && Math.min(across, down) > 4 && corners === 1) off.push(`${what}: ${holes} squares`);
  }
  expect(off.slice(0, 5)).toEqual([]);
  // The estimate counts: nothing gone costs nothing, and all of it more than there is.
  const code = encode(LINK, 'H')!;
  expect(costOf(code, () => false)).toBe(0);
  expect(costOf(code, () => true)).toBeGreaterThan(1);
  expect(costOf(code, inSpace(code.size, spaceOf(code.size, { share: 0.12, corners: 0 }, 1)))).toBeLessThan(costOf(code, inSpace(code.size, spaceOf(code.size, { share: 0.36, corners: 0 }, 1))));
});

/* ---------- words ---------- */

const words = (kind: Kind, w: Words['words'] = {}, more: Partial<Words> = {}): Words => ({ kind, words: w, lock: 'WPA', hidden: false, ...more });

test('qr codes: each kind says what phones expect, and what happens', () => {
  const of = (w: Words, password = '') => said(w, password);
  // Links: complete, in letters every phone reads, and otherwise as typed.
  expect(of(words('link', { link: 'example.com/Menu?a=1#top' }))).toEqual({ text: 'https://example.com/Menu?a=1#top', says: 'Opens example.com/Menu?a=1#top' });
  expect(linkOf(' http://EXAMPLE.com/ ')).toEqual({ href: 'http://EXAMPLE.com/', says: 'EXAMPLE.com' });
  expect(linkOf('quán.vn/thực đơn')).toEqual({ href: 'https://xn--qun-fla.vn/th%E1%BB%B1c%20%C4%91%C6%A1n', says: 'quán.vn/thực đơn' });
  expect(linkOf('https://example.com/%E1%BB%9F')!.says).toBe('example.com/ở');
  expect(linkOf('whatsapp://send?text=hi')!.href).toBe('whatsapp://send?text=hi');
  for (const half of ['', 'example', 'https://', 'example.', 'two words']) expect(of(words('link', { link: half })).text, half).toBe('');
  // Wi-Fi: what has a meaning of its own is written with a backslash.
  expect(of(words('wifi', { network: 'Café "1;2"' }), 'a:b,c\\d').text).toBe('WIFI:T:WPA;S:Café \\"1\\;2\\";P:a\\:b\\,c\\\\d;;');
  expect(of(words('wifi', { network: 'Open' }, { lock: 'nopass', hidden: true }), 'left over').text).toBe('WIFI:T:nopass;S:Open;H:true;;');
  expect(of(words('wifi', { network: 'Home' }))).toEqual({ text: '', says: 'Type the password, or choose No password.' });
  expect(of(words('wifi', { network: 'Home' }), 'secret').says).not.toContain('secret');
  // A person, and only the lines that are filled in.
  expect(of(words('contact', { first: 'Linh', last: 'Hoang', tel: '+84 (90) 123-45', site: 'example.com', address: '12 Lake Street, Hanoi; floor 2', company: 'A, B' })).text.split('\r\n')).toEqual([
    'BEGIN:VCARD', 'VERSION:3.0', 'N:Hoang;Linh;;;', 'FN:Linh Hoang', 'ORG:A\\, B', 'TEL;TYPE=CELL:+849012345', 'URL:https://example.com', 'ADR;TYPE=WORK:;;12 Lake Street\\, Hanoi\\; floor 2;;;;', 'END:VCARD',
  ]);
  expect(of(words('contact', { company: 'Bakery' })).says).toBe('Saves Bakery as a contact');
  expect(of(words('contact', { tel: '123' })).text).toBe('');
  expect(of(words('email', { to: 'a+b@example.com', subject: 'Hi & bye', body: 'One\nTwo' })).text).toBe('mailto:a+b@example.com?subject=Hi%20%26%20bye&body=One%0D%0ATwo');
  expect(of(words('email', { to: 'nobody' })).text).toBe('');
  expect(of(words('phone', { number: '+84 90 123' })).text).toBe('tel:+8490123');
  expect(of(words('sms', { smsto: '+84 90 123', sms: 'A table: 7 pm' })).text).toBe('SMSTO:+8490123:A table: 7 pm');
  expect(of(words('event', { title: 'Opening, night 1', from: '2027-03-05T19:00', until: '2027-03-05T22:30', where: 'Hanoi' })).text.split('\r\n')).toEqual([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:Opening\\, night 1', 'DTSTART:20270305T190000', 'DTEND:20270305T223000', 'LOCATION:Hanoi', 'END:VEVENT', 'END:VCALENDAR',
  ]);
  expect(of(words('event', { title: 'x', from: '2027-03-05T19:00', until: '2027-03-05T18:00' }))).toEqual({ text: '', says: 'It ends before it starts.' });
  expect(of(words('place', { place: 'Hoan Kiem Lake,  Hanoi' })).text).toBe('https://maps.google.com/?q=Hoan+Kiem+Lake,+Hanoi');
  expect(of(words('place', { place: '21.0287, 105.8524' })).text).toBe('https://maps.google.com/?q=21.0287,+105.8524');
  expect(of(words('text', { text: ' Hello\nthere ' })).text).toBe(' Hello\nthere ');
});

test('qr codes: a number for a chat is written as the link wants it, whatever the country', () => {
  const off: string[] = [];
  // As people type it, and as wa.me needs it: digits only, country code first, no zero that is only for calls at home.
  for (const [typed, digits] of [
    ['+44 7700 900123', '447700900123'], ['+44 (0)7700 900123', '447700900123'], ['0044 7700 900123', '447700900123'], ['+4407700900123', '447700900123'], ['+1 (202) 555-0123', '12025550123'], ['+84 0901 234 567', '84901234567'], ['+49 0171 1234567', '491711234567'],
    ['https://wa.me/447700900123', '447700900123'], ['wa.me/447700900123?text=hi', '447700900123'], ['https://api.whatsapp.com/send?phone=447700900123', '447700900123'],
    // In these a zero in front is a part of the number.
    ['+39 06 1234 5678', '390612345678'], ['+225 07 12 34 56 78', '2250712345678'], ['+229 01 95 12 34 56', '2290195123456'], ['+242 06 612 3456', '242066123456'],
    // Hungary writes 06 for calls at home. Argentina has a 15 there, and a 9 from abroad.
    ['+36 06 20 123 4567', '36201234567'], ['+36 20 123 4567', '36201234567'], ['+54 11 15 2345 6789', '5491123456789'], ['+54 9 11 2345 6789', '5491123456789'],
    ['07700 900123', null], ['5551234567', null], ['+', null], ['', null], ['+44', null], ['+1234567890123456', null], ['hello', null],
  ] as const) if (chatNumber(typed) !== digits) off.push(`${typed}: ${chatNumber(typed)}, not ${digits}`);
  expect(off).toEqual([]);
  const chat = (chatwith: string, text = '') => said(words('chat', { chatwith, chat: text }), '');
  expect(chat('+44 7700 900123', 'Hello, a table\nfor two & more?')).toEqual({ text: 'https://wa.me/447700900123?text=Hello%2C%20a%20table%0Afor%20two%20%26%20more%3F', says: 'Opens a WhatsApp chat with +447700900123' });
  expect(chat('+44 7700 900123').text).toBe('https://wa.me/447700900123');
  // An invitation has no first message.
  expect(chat('https://chat.whatsapp.com/AbC123xyz?mode=x', 'Hi')).toEqual({ text: 'https://chat.whatsapp.com/AbC123xyz', says: 'Opens the invitation to your WhatsApp group' });
  expect([chat('').says, chat('+44').says, chat('07700 900123').says]).toEqual(['Type the number that people write to.', 'This is not a whole number yet.', 'Start with + and your country code, such as +1 or +84. A 0 after it is left out.']);
});

test('qr codes: a list is read as people write it and as spreadsheets give it', () => {
  const of = (text: string) => { const { entries, notes } = listOf(text); return { rows: entries.map((e) => `${e.name} > ${e.text}`), notes }; };
  expect(of('https://example.com/a\nexample.com/b\r\n\n  https://example.com/c?x=1,2 ')).toEqual({ rows: ['example.com/a > https://example.com/a', 'example.com/b > https://example.com/b', 'example.com/c?x=1,2 > https://example.com/c?x=1,2'], notes: [] });
  // Two columns, with a comma, a semicolon or a tab between them, either way round.
  expect(of('Table 1, https://example.com/?t=1,a\nTable 2; https://example.com/?t=2\nhttps://example.com/?t=3, Table 3\nTable 4\texample.com/4').rows).toEqual(['Table 1 > https://example.com/?t=1,a', 'Table 2 > https://example.com/?t=2', 'Table 3 > https://example.com/?t=3', 'Table 4 > https://example.com/4']);
  const heads = 'The first line names the columns, so it is left out.';
  expect(of('\ufeffname,url\r\n"Tran, Mai","https://example.com/?a=1,2"\r\n"He said ""hi""",https://example.com/b')).toEqual({ rows: ['Tran, Mai > https://example.com/?a=1,2', 'He said "hi" > https://example.com/b'], notes: [heads] });
  // A cell with two lines in it is one cell.
  expect(of('"Hall A,\nfirst floor",https://example.com/a\r\n"Hall\r\nB"\texample.com/b\n5" pipe, example.com/c').rows).toEqual(['Hall A, first floor > https://example.com/a', 'Hall B > https://example.com/b', '5" pipe > https://example.com/c']);
  // Words are words: a comma in them parts no columns, and a first line without a column is one of them.
  expect(of('Hello, world\nHow are you?')).toEqual({ rows: ['Hello, world > Hello, world', 'How are you? > How are you?'], notes: [] });
  expect(of('Welcome\nexample.com/a')).toEqual({ rows: ['Welcome > Welcome', 'example.com/a > https://example.com/a'], notes: [] });
  // Numbers that count by themselves.
  expect(of('Table {9-11}, example.com/{009-011}').rows).toEqual(['Table 9 > https://example.com/009', 'Table 10 > https://example.com/010', 'Table 11 > https://example.com/011']);
  expect(of('INV-{0098..0101}').rows).toEqual(['INV-0098 > INV-0098', 'INV-0099 > INV-0099', 'INV-0100 > INV-0100', 'INV-0101 > INV-0101']);
  expect(of('{5-1}')).toEqual({ rows: [], notes: ['The numbers in {5-1} go down. Write the smaller one first.'] });
  expect(of('Row {1-3} seat {1-4}')).toEqual({ rows: ['Row 1 seat 1 > Row 1 seat 1', 'Row 2 seat 2 > Row 2 seat 2', 'Row 3 seat 3 > Row 3 seat 3'], notes: ['Two groups of numbers on one line have different lengths. The shorter one decides.'] });
  expect(of('')).toEqual({ rows: [], notes: [] });
  // No more than a browser can carry, also when somebody asks for a billion.
  const many = listOf('N{1-999999999}');
  expect([many.entries.length, many.notes]).toEqual([MOST_CODES, ['Only the first 1,000 are made. Do the rest in a second list.']]);
  // No two files alike, on systems that take A for a too, and none takes the name of another.
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), files = (...names: string[]) => filesOf(names.map((name) => ({ name, text: '', link: false })), slug);
  expect(files('A', 'a', 'a 2', 'a')).toEqual(['a', 'a-2', 'a-2-2', 'a-3']);
  expect(files('a-2', 'a', 'a', 'a')).toEqual(['a-2', 'a', 'a-3', 'a-4']);
  expect(files('', '!!!')).toEqual(['code', 'code-2']);
  expect(new Set(files(...Array.from({ length: 1000 }, (_, i) => ['x', 'X', 'x 2'][i % 3]))).size).toBe(1000);
  expect(tableOf([{ name: 'Say "hi", all', text: 'https://example.com/a', link: true }], ['say-hi-all'], 'svg')).toBe('\ufeffName,Content,File\r\n"Say ""hi"", all",https://example.com/a,say-hi-all.svg\r\n');
});

// Excel saves a CSV in the letters of its computer, unless it is asked for UTF-8. These are the bytes it writes, and the languages of the browser that opens them.
test('qr codes: a list from Excel keeps its letters, wherever it was saved', () => {
  for (const [languages, bytes, text] of [
    [['de-DE', 'de', 'en'], '4afc7267656e204dfc6c6c6572', 'Jürgen Müller'], // Excel in Germany
    [['en-US'], '5a6feb204f92427269656e', 'Zoë O’Brien'],
    [['ja'], '4be474686520576569df', 'Käthe Weiß'], // from there, on a computer in Japan
    [['fr-FR'], '4a6f738e20428e72616e676572', 'José Béranger'], // Excel on a Mac
    [['pl'], 'a3756b61737a20576f9f6e69616b', 'Łukasz Woźniak'],
    [['en-US', 'cs'], '4f6e64f8656a2052f99e69e86b61', 'Ondřej Růžička'], // a browser in English
    [['tr-TR'], '49fefd6c20446ff0616e', 'Işıl Doğan'],
    [['ru'], 'cce0f0e8ff20c8e2e0edeee2e0', 'Мария Иванова'],
    [['ru', 'en'], '88e2e0ed2091ece8f0edeee2', 'Иван Смирнов'], // Excel on a Mac
    [['el'], 'c3e9fef1e3eff220cfe9eaefedfceceff5', 'Γιώργος Οικονόμου'],
    [['vi-VN'], '4e677579eade6e20546869f22048fdf56e67', 'Nguyễn Thị Hương'],
    [['ja'], '8db293a12089d48e71', '佐藤 花子'],
    [['zh-TW'], 'b3afa7d3a9fa', '陳志明'],
    [['zh-CN'], 'cdf5d0e3d3a2', '王秀英'],
    [['ko-KR'], 'b1e8b9cec1d8', '김민준'],
    [['en-US'], 'fffe4d0061006900200054007200a71e6e0009003100', 'Mai Trần\t1'], // Unicode text of Excel
  ] as const) expect(textIn(Uint8Array.from(bytes.match(/../g)!, (b) => parseInt(b, 16)), languages), text).toBe(text);
});

test('qr codes: settings from outside are looked at', () => {
  for (const l of LOOKS) for (const c of COLOURINGS) expect(isSettings(JSON.parse(JSON.stringify(looks({ ...l.set, ...c.set })))), `${l.name}, ${c.name}`).toBe(true);
  for (const moment of [true, false, undefined]) expect(isSettings(looks({ kind: 'event', moment }))).toBe(true);
  for (const veil of [...VEIL, 0.6, undefined]) expect(isSettings(looks({ veil }))).toBe(true);
  for (const broken of [null, {}, { ...DEFAULTS, kind: 'other' }, { ...DEFAULTS, words: { link: 5 } }, { ...DEFAULTS, words: { password: 'x' } }, { ...DEFAULTS, body: 'wild' }, { ...DEFAULTS, margin: 900 }, { ...DEFAULTS, share: 1 }, { ...DEFAULTS, repair: 'X' }, { ...DEFAULTS, sign: 'skull' },
    { ...DEFAULTS, ink: 'red"/><script>' }, { ...DEFAULTS, badge: 'url(x)' }, { ...DEFAULTS, size: 'large' }, { ...DEFAULTS, moment: 'yes' }, { ...DEFAULTS, veil: 0 }, { ...DEFAULTS, veil: 1 }, { ...DEFAULTS, veil: '0.6"/>' }]) expect(isSettings(broken), JSON.stringify(broken)).toBe(false);
});

/* ---------- what is said about them ---------- */

test('qr codes: what keeps a scanner from reading it is said, and its button puts it right', () => {
  const all = (set: Settings, text = LINK) => [...findingsOf(drawingOf(text, set)!, set), ...thinVeil(set)], found = (more: Partial<Settings>, text = LINK) => { const set = looks(more); return { set, list: all(set, text) }; };
  // Nothing about any color that is offered, nor about most of the looks.
  for (const c of COLOURINGS) expect(found(c.set).list, c.name).toEqual([]);
  expect(LOOKS.filter((l) => found(l.set).list.length).map((l) => l.name)).toEqual(['Fine dots', 'Rings', 'Leaf']);
  const cases: [string, Partial<Settings>, string, number][] = [
    ['pale squares', { ink: '#F2B8C6' }, 'colours', 2], ['a little pale', { ink: '#A3A3A3' }, 'colours', 1], ['a pale end', { ink: '#17141F', second: '#FFD166' }, 'colours', 2], ['pale marks', { marks: '#FFD166' }, 'colours', 2],
    ['light on dark', { ink: '#FFFFFF', ground: '#14532D' }, 'inverted', 2], ['light, nothing behind', { ink: '#FFFFFF', clear: true }, 'inverted', 2], ['on red', { ink: '#000000', ground: '#D01E1E' }, 'ground', 2],
    ['round marks', { frame: 'circle' }, 'marks', 1], ['no margin', { margin: 0 }, 'margin', 1], ['small squares', { body: 'single', round: 0, size: 0.6 }, 'small', 1], ['small dots', { body: 'single', size: 0.74 }, 'small', 1], ['small diamonds', { body: 'diamond', size: 0.9 }, 'small', 1], ['small stars', { body: 'star', size: 0.96 }, 'small', 1],
    ['thin rows', { body: 'rows', size: 0.66 }, 'small', 1], ['a large logo', { sign: 'heart', share: 0.36, repair: 'L' }, 'middle', 2],
    ['a thin veil', { veil: 0.4 }, 'veil', 1], ['a veil of a darker color', { veil: 0.6, ground: '#FDE68A' }, 'veil', 1],
  ];
  for (const [what, more, id, grade] of cases) {
    const { set, list } = found(more), f = list.find((x) => x.id === id);
    expect(f?.grade, `${what}: ${JSON.stringify(list)}`).toBe(grade);
    let now = set;
    // A logo may take a few presses: smaller each time.
    for (let i = 0; i < 6; i++) { const next = all(now).find((x) => x.id === id); if (!next) break; now = { ...now, ...next.fix!.set }; }
    expect(isSettings(JSON.parse(JSON.stringify(now))), what).toBe(true);
    expect(all(now).map((x) => x.id), `${what}, put right`).toEqual([]);
  }
  expect(found({}, 'word '.repeat(150)).list.map((f) => f.id)).toEqual(['long']);
  expect(lightness('#FFFFFF')).toBeCloseTo(1);
  // Further away is larger, and a code of many squares larger still.
  const [near, far, dense] = [printed(drawingOf(LINK, DEFAULTS)!, DEFAULTS, 0.25), printed(drawingOf(LINK, DEFAULTS)!, DEFAULTS, 2), printed(drawingOf('word '.repeat(60), DEFAULTS)!, DEFAULTS, 2)];
  expect(near).toBeGreaterThanOrEqual(2);
  expect(far).toBeGreaterThan(20);
  expect(dense).toBeGreaterThan(far * 1.5);
});

/* ---------- the tool ---------- */

const card = (page: Page) => page.getByRole('main').getByRole('img', { name: /QR code/ });
const field = (page: Page, name: string) => page.getByRole('complementary', { name: 'Content' }).getByLabel(name, { exact: true });
const press = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click();
async function open(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/qr-code');
  await expect(card(page)).toBeVisible();
}
async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}

test('qr code tool: a link becomes a code, and both files are read back', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page);
  await expect(card(page)).toHaveAccessibleName('QR code. Opens healingstudio.vercel.app');
  await expect(page.getByRole('main').getByText('Easy to scan', { exact: true })).toBeVisible();
  // Going into the field selects what is there: typing takes its place.
  await field(page, 'Link').click();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString() || (document.activeElement as HTMLInputElement).value.slice((document.activeElement as HTMLInputElement).selectionStart ?? 0, (document.activeElement as HTMLInputElement).selectionEnd ?? 0))).toBe(LINK);
  await page.waitForTimeout(50); // Safari needs a moment more
  await page.keyboard.type('example.com/menu');
  await expect(card(page)).toHaveAccessibleName('QR code. Opens example.com/menu');
  const png = await save(page), seen = await readFile(page, png.data, 'image/png');
  expect(png.name).toBe('example-com-menu-qr-code.png');
  expect(seen.says).toBe('https://example.com/menu');
  // As many pixels as its button says, a whole number of them for each of its 25 squares and the room round them.
  await expect(page.getByRole('group', { name: 'Pixels' }).getByRole('button', { pressed: true })).toHaveText(String(seen.w));
  expect([seen.h, seen.w % 33]).toEqual([seen.w, 0]);
  await press(page, 'Format', 'SVG');
  const svg = await save(page);
  expect(svg.name).toBe('example-com-menu-qr-code.svg');
  expect(svg.data.toString()).toContain('<title>QR code. Opens example.com/menu</title>');
  expect((await readFile(page, svg.data, 'image/svg+xml', 600)).says).toBe('https://example.com/menu');
  // As wide as it has to be where people scan it, for programs that go by the size in the file.
  const toPrint = page.getByRole('group', { name: 'Width in the file' }).getByRole('button', { name: /cm, to print$/ }), near = await toPrint.innerText();
  await toPrint.click();
  await page.getByRole('group', { name: 'Where people scan it' }).getByRole('button').last().click();
  const wide = parseFloat(await toPrint.innerText());
  expect(wide).toBeGreaterThan(parseFloat(near));
  expect((await save(page)).data.toString()).toContain(`width="${wide}cm" height="${wide}cm"`);
  // Nothing in it: it says so instead of making a file.
  await field(page, 'Link').fill('');
  await expect(card(page)).toHaveAccessibleName('No QR code yet');
  await page.getByRole('banner').getByRole('button', { name: 'Download' }).click();
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'Type the link that the code opens.' })).toBeVisible();
  await press(page, 'Kind of content', 'Text');
  await field(page, 'Text').fill('ă'.repeat(1999));
  await expect(page.getByRole('main').getByText(/^That is too long for one code/)).toBeVisible();
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr code tool: a Wi-Fi password is in the code, and nowhere else', async ({ page, browserName }) => {
  await open(page);
  await press(page, 'Kind of content', 'Wi-Fi');
  await field(page, 'Name of the network').fill('Cafe guests');
  await expect(card(page)).toHaveAccessibleName('No QR code yet');
  await field(page, 'Password').fill('oat-milk-2027');
  await expect(card(page)).toHaveAccessibleName('QR code. Joins the Wi-Fi Cafe guests');
  const { name, data } = await save(page);
  expect(name).toBe('wi-fi-cafe-guests-qr-code.png');
  expect((await readFile(page, data, 'image/png')).says).toBe('WIFI:T:WPA;S:Cafe guests;P:oat-milk-2027;;');
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toContain('Cafe guests');
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]));
  expect(kept).not.toContain('oat-milk');
  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Save and share' }).click();
    await page.getByRole('button', { name: /^Copy link/ }).click();
    const code = (await page.evaluate(() => navigator.clipboard.readText())).split('#s=')[1], sent = Buffer.from(code, 'base64url').toString();
    expect(sent).toContain('Cafe guests');
    expect(sent).not.toContain('oat-milk');
  }
  // Back later: the network is there, the password is asked for again.
  await page.reload();
  await expect(field(page, 'Name of the network')).toHaveValue('Cafe guests');
  await expect(field(page, 'Password')).toHaveValue('');
  await press(page, 'Security', 'No password');
  await expect(card(page)).toHaveAccessibleName('QR code. Joins the Wi-Fi Cafe guests');
  await expect(field(page, 'Password')).toHaveCount(0);
});

test('qr code tool: looks and colors, what they do to a scanner, and the button that puts it right', async ({ page }) => {
  await open(page);
  const main = page.getByRole('main'), looksList = page.getByRole('list', { name: 'Looks' });
  await looksList.getByRole('button', { name: 'Rings' }).click();
  await expect(looksList.getByRole('button', { name: 'Rings' })).toHaveAttribute('aria-pressed', 'true');
  await expect(main.getByText(/often miss corner marks of this shape/)).toBeVisible();
  await page.waitForTimeout(450); // a step of its own for Undo
  await main.getByRole('button', { name: 'Rounded squares' }).click();
  await expect(main.getByText('Easy to scan', { exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Corner marks' }).getByRole('button', { name: 'Soft' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).click();
  await expect(main.getByText(/often miss corner marks/)).toBeVisible();
  // A look changes the shapes and leaves the colors, a color leaves the shapes.
  await page.getByRole('list', { name: 'Ready colors' }).getByRole('button', { name: 'Ocean' }).click();
  await expect(looksList.getByRole('button', { name: 'Rings' })).toHaveAttribute('aria-pressed', 'true');
  await looksList.getByRole('button', { name: 'Classic' }).click();
  await expect(page.getByRole('list', { name: 'Ready colors' }).getByRole('button', { name: 'Ocean' })).toHaveAttribute('aria-pressed', 'true');
  // Nothing behind the squares, or something that lets a photo through.
  const behind = page.getByRole('group', { name: 'Behind the squares' }), covered = async () => (await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 1; g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, 1, 1).data[3];
  }, (await save(page)).data.toString('base64'))) / 255;
  await behind.getByRole('button', { name: 'Nothing' }).click();
  await expect(main.getByText('Easy to scan on something light')).toBeVisible();
  expect(await covered()).toBe(0);
  await behind.getByRole('button', { name: 'See-through' }).click();
  await expect(main.getByText('Easy to scan on a photo or a color')).toBeVisible();
  expect(await covered()).toBeCloseTo(0.7, 2);
  await page.getByRole('slider', { name: 'How much it covers' }).press('Home');
  await expect(main.getByText(/A busy pattern shows through too much/)).toBeVisible();
  await main.getByRole('button', { name: 'Cover more' }).click();
  await expect(main.getByText('Easy to scan on a photo or a color')).toBeVisible();
  // On a card there is a ground of its own.
  await page.getByRole('main').getByRole('checkbox', { name: 'Put it on a card' }).check();
  await expect(behind).toHaveCount(0);
  await expect(card(page)).toHaveAccessibleName(/^Card with a QR code/);
  await expect(card(page).locator('[fill-opacity]')).toHaveCount(0);
});

test('qr code tool: a logo of your own is in both files, and is not kept', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  const input = page.getByLabel('Logo to use'), logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 10" onload="alert(1)"><rect width="30" height="10" fill="#E11D48"/></svg>';
  await input.setInputFiles({ name: 'mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(logo) });
  await expect(page.getByRole('group', { name: 'In the middle' }).getByRole('button', { name: 'Your logo' })).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page).locator('image')).toHaveCount(1);
  const { data } = await save(page), red = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'), w = c.width = c.height = img.naturalWidth, g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    // How wide and high the red is, through the middle.
    const line = (x: number, y: number) => { let n = 0; for (let i = 0; i < w; i++) { const p = g.getImageData(x < 0 ? i : x, y < 0 ? i : y, 1, 1).data; if (p[0] > 200 && p[1] < 60) n++; } return n / w; };
    return [line(-1, Math.floor(w / 2)), line(Math.floor(w / 2), -1)];
  }, data.toString('base64'));
  expect(red[0] / red[1], 'as wide for its height as it was').toBeCloseTo(3, 0);
  expect((await readFile(page, data, 'image/png')).says).toBe(LINK);
  // In an SVG a drawing stays a drawing, without what does not belong in a picture, and is a group: an SVG in an SVG is left out by some programs.
  await press(page, 'Format', 'SVG');
  const svg = (await save(page)).data;
  expect(svg.toString()).toMatch(/<g [^>]*transform="translate\([\d.]+ [\d.]+\) scale\([\d.]+\)"[^>]*><rect width="30" height="10" fill="#E11D48"\/><\/g>/);
  expect(svg.toString()).not.toMatch(/onload|blob:|<image|<svg[\s\S]*<svg/);
  expect((await readFile(page, svg, 'image/svg+xml', 600)).says).toBe(LINK);
  // A photo goes in as one.
  await input.setInputFiles('public/tools/sample-desktop.webp');
  await expect(page.getByText(/^sample-desktop, \d+×\d+\./)).toBeVisible();
  const photo = (await save(page)).data;
  expect(photo.toString()).toMatch(/<image [^>]*xlink:href="data:image\/png;base64,/);
  expect((await readFile(page, photo, 'image/svg+xml', 600)).says).toBe(LINK);
  // After a visit the code is whole again, and asks for the picture.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Choose it again' })).toBeVisible();
  await expect(card(page).locator('image')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// It stands inside the file, where its stylesheet would speak for the code too: a favicon that says path{fill:red} once made it one red square.
test('qr code tool: a logo with a stylesheet of its own colors nothing but itself', async ({ page }) => {
  await open(page);
  const svg = (inside: string, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${more}>${inside}</svg>`, box = '<path d="M2 2h20v20H2z"/>';
  for (const [name, logo] of [
    ['favicon', svg(`<style>path{fill:#e30613}@media (prefers-color-scheme:dark){path{fill:#fff}}</style>${box}`)],
    ['lines', svg('<style>*{stroke:#0044cc;stroke-width:2}</style><circle cx="12" cy="12" r="9" fill="none"/>')],
    ['icon', svg('<path fill="currentColor" d="M3 3h12v4H3z M3 9h18v12H3z"/>', ' style="width:24px;height:24px"')],
    // The stronger rule counts, and not the last one; what a part says of itself is stronger still, but for !important.
    ['rules', svg(`<style>#top .a{fill:#0a7a3c}.a{fill:#e30613}g{fill:#ff9900}.b{fill:url(#mix)!important}.c{fill:#e30613}@media (min-width:1px){.c{stroke:#111}}</style><defs><linearGradient id="mix"><stop stop-color="#06f"/><stop offset="1" stop-color="#0f8"/></linearGradient></defs>
      <g id="top"><rect class="a" x="1" y="1" width="10" height="10"/></g><g><rect x="13" y="1" width="10" height="10"/></g><rect class="b" x="1" y="13" width="10" height="10" style="fill:#000"/><rect class="c" x="13" y="13" width="10" height="10" style="fill:#7c3aed"/>`)],
  ]) {
    await page.getByLabel('Logo to use').setInputFiles({ name: `${name}.svg`, mimeType: 'image/svg+xml', buffer: Buffer.from(logo) });
    await expect(page.getByText(`${name}, 1024×1024.`)).toBeVisible();
    await press(page, 'Format', 'PNG');
    const png = (await save(page)).data;
    await press(page, 'Format', 'SVG');
    const file = (await save(page)).data, [a, b] = [(await pixelsIn(page, png, 'image/png', 600)).data, (await pixelsIn(page, file, 'image/svg+xml', 600)).data];
    expect(readPixels(b, 600), name).toBe(LINK);
    let off = 0;
    for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some((k) => Math.abs(a[i + k] - b[i + k]) > 100)) off++;
    expect(off / (600 * 600), `${name}: how much of it is of another color than the PNG`).toBeLessThan(0.01);
  }
});

test('qr code tool: the scanner of the device has a say, where there is one', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { reads: boolean; asked: number; BarcodeDetector: unknown };
    w.reads = true; w.asked = 0;
    w.BarcodeDetector = class { static getSupportedFormats() { return Promise.resolve(['qr_code']); } detect(c: HTMLCanvasElement) { w.asked = c.width; return Promise.resolve(w.reads ? [{ rawValue: 'x' }] : []); } };
  });
  await open(page);
  await expect(page.getByText('Easy to scan, says the scanner of this device too')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBeGreaterThan(100);
  await page.evaluate(() => { (window as unknown as { reads: boolean }).reads = false; });
  await page.getByRole('list', { name: 'Looks' }).getByRole('button', { name: 'Stars' }).click();
  await expect(page.getByText('The scanner of this device did not read it.')).toBeVisible();
  await expect(page.getByText(/^Easy to scan/)).toHaveCount(0);
});

test('qr code tool: every kind and every panel passes axe, on a phone too', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const kinds = page.getByRole('group', { name: 'Kind of content' }).getByRole('button'), off: string[] = [];
  const look = async (where: string) => { for (const v of (await axe(page)).violations) off.push(`${where}: ${v.id} ${v.nodes[0].target}`); };
  for (let i = 0; i < await kinds.count(); i++) { await kinds.nth(i).click(); await look(`kind ${i}`); }
  await page.setViewportSize({ width: 375, height: 740 });
  for (const tab of ['Content', 'Style', 'Colors', 'Logo', 'Export']) {
    await press(page, 'Panels', tab);
    await look(tab);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tab).toBe(375);
  }
  expect(off).toEqual([]);
});

// WCAG 1.3.5: what a field is for stands in the page, so that a browser, or a program for people who find typing hard, can fill it in.
test('qr codes: the browser may fill in a contact with what it knows of the person, and no password', async ({ page }) => {
  await page.goto('/tools/qr-code');
  const kinds = page.getByRole('group', { name: 'Kind of content' }), known = () => page.locator('aside input[type=text]').evaluateAll((all) => all.map((e) => `${e.closest('label')!.firstChild!.textContent}: ${e.getAttribute('autocomplete')}`));
  await kinds.getByRole('button', { name: 'Contact', exact: true }).click();
  expect(await known()).toEqual(['First name: given-name', 'Last name: family-name', 'Phone: tel', 'Email: email', 'Company: organization', 'Job title: organization-title', 'Website: url', 'Address: address-line1']);
  await kinds.getByRole('button', { name: 'Phone', exact: true }).click();
  expect(await known()).toEqual(['Number: tel']);
  await kinds.getByRole('button', { name: 'Wi-Fi', exact: true }).click();
  expect(await known()).toEqual(['Name of the network: off', 'Password: off']);
});
