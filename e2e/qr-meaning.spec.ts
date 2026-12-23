import { expect, test } from '@playwright/test';
import { ownedPart, readName } from '../src/tools/qr-code/link-notes';
import { meaningOf } from '../src/tools/qr-code/meaning';
import { said, type Words } from '../src/tools/qr-code/words';

// What is said about the text of a code, before anything of it is opened. No page in here.

test.skip(({ browserName }) => browserName !== 'chromium', 'There is no page in here: once is enough');

const words = (kind: Words['kind'], of: Words['words'], more: Partial<Words> = {}): Words => ({ kind, words: of, lock: 'WPA', hidden: false, ...more });

test('qr meaning: what the tool writes is read back into the same fields, letter for letter', () => {
  const ours: [Words, says: string, password?: string][] = [
    [words('link', { link: 'example.com/menu' }), 'Opens example.com'], [words('link', { link: 'https://example.com/thực-đơn?a=1&b=2#top' }), 'Opens example.com'],
    [words('wifi', { network: 'Café; "guests": 5,\\x' }), 'Joins the Wi-Fi Café; "guests": 5,\\x', 'p;a:s,s"w\\ord'], [words('wifi', { network: 'open' }, { lock: 'nopass', hidden: true }), 'Joins the Wi-Fi open'], [words('wifi', { network: 'old' }, { lock: 'WEP' }), 'Joins the Wi-Fi old', 'abcde'],
    [words('contact', { first: 'Linh', last: 'Hoàng; Jr', tel: '+84 90 123 45 67', mail: 'a@b.co', company: 'A, B\\C', role: 'Designer', site: 'example.com', address: '12 Lake Street, Hanoi' }), 'Saves Linh Hoàng; Jr as a contact'],
    [words('contact', { company: 'Healing' }), 'Saves Healing as a contact'], [words('contact', { first: 'Cher' }), 'Saves Cher as a contact'],
    [words('text', { text: 'Hello\nthere' }), 'Shows a text'], [words('email', { to: 'a@b.co', subject: 'Hi & bye', body: 'Line one\nLine + two' }), 'Starts an email to a@b.co'], [words('phone', { number: '+84 90 123' }), 'Calls +8490123'],
    [words('sms', { smsto: '+84901234567', sms: 'A table: two; tonight?' }), 'Starts a message to +84901234567'], [words('chat', { chatwith: '+84 90 123 45 67', chat: 'Hello, is\nit?' }), 'Opens a WhatsApp chat with +84901234567'], [words('chat', { chatwith: 'https://chat.whatsapp.com/AbC123' }), 'Opens the invitation to a WhatsApp group'],
    [words('event', { title: 'Opening, night', from: '2027-03-05T19:00', until: '2027-03-05T22:30', where: '12 Lake Street' }), 'Puts Opening, night in the calendar'], [words('event', { title: 'Call', from: '2027-03-05T19:00', until: '' }, { moment: true }), 'Puts Call in the calendar'],
    [words('place', { place: 'Hoan Kiem Lake, Hanoi' }), 'Shows Hoan Kiem Lake, Hanoi on a map'], [words('place', { place: 'Nguyễn Huệ' }), 'Shows Nguyễn Huệ on a map'],
  ];
  for (const [mine, says, password = ''] of ours) {
    const { text } = said(mine, password), found = meaningOf(text);
    expect([found.says, found.again?.words.kind, found.again?.password], text).toEqual([says, mine.kind, password]);
    expect(said(found.again!.words, found.again!.password).text).toBe(text);
  }
});

test('qr meaning: what others write', () => {
  const rows = (text: string) => Object.fromEntries(meaningOf(text).rows.map((r) => [r.label, r.value]));
  const others: [text: string, name: string, says: string, some?: Record<string, string>][] = [
    ['WIFI:S:MyNet;T:WPA;P:"ABCD1234";H:;;', 'Wi-Fi', 'Joins the Wi-Fi MyNet', { Password: 'ABCD1234' }], ['WIFI:T:WPA2-EAP;S:Uni;E:PEAP;PH2:MSCHAPV2;I:linh;P:x;;', 'Wi-Fi', 'Joins the Wi-Fi Uni', { 'User name': 'linh', Security: 'WPA with a user name' }],
    ['BEGIN:VCARD\r\nVERSION:4.0\r\nN:Doe;Jane;Q.;Dr.;\r\nFN:Dr. Jane Q. Doe\r\nTEL;VALUE=uri;TYPE="voice,cell":tel:+1-555-0100\r\nitem1.EMAIL;TYPE=INTERNET:jane@exam\r\n ple.com\r\nTEL:+1 555 0101\r\nNOTE:One\\nTwo\\, three\r\nEND:VCARD', 'Contact', 'Saves Dr. Jane Q. Doe as a contact', { Phone: '+1-555-0100', 'Phone 2': '+1 555 0101', Email: 'jane@example.com', Note: 'One\nTwo, three' }],
    ['BEGIN:VCARD\nVERSION:2.1\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Ho=C3=A0ng;Linh\nADR;WORK;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;;12 Ph=\n=E1=BB=91;H=C3=A0 N=E1=BB=99i;;;VN\nEND:VCARD', 'Contact', 'Saves Linh Hoàng as a contact', { Address: '12 Phố, Hà Nội, VN' }],
    ['MECARD:N:Owen,Sean;TEL:12125551212;;', 'Contact', 'Saves Sean Owen as a contact'], ['BEGIN:VEVENT\nSUMMARY:Party\nDTSTART;VALUE=DATE:20270604\nEND:VEVENT', 'Event', 'Puts Party in the calendar', { Starts: 'Friday, June 4, 2027' }],
    ['MATMSG:TO:a@b.co;SUB:Hi;BODY:Text;;', 'Email', 'Starts an email to a@b.co', { Subject: 'Hi', Message: 'Text' }], ['sms:+15551212;?body=hi%20there', 'Text message', 'Starts a message to +15551212', { Message: 'hi there' }], ['geo:0,0?q=Hanoi+Opera', 'Place on a map', 'Shows Hanoi Opera on a map'],
    ['BCD\n002\n1\nSCT\nBPOTBEB1\nRed Cross of Belgium\nBE72000000001616\nEUR1\nCHAR\n\nUrgency fund', 'Payment', 'Pays Red Cross of Belgium by bank transfer', { Amount: '1 EUR', Account: 'BE72000000001616', For: 'Urgency fund' }],
    ['00020101021238570010A00000072701270006970403011300110123456780208QRIBFTTA530370454061800005802VN62340107NPS68690819thanh toan don hang63042E2E', 'Payment', 'Pays somebody', { Amount: '180000 VND', System: 'VietQR, Vietnam' }],
    ['00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D', 'Payment', 'Pays Fulano de Tal', { Amount: 'You type it', System: 'Pix, Brazil' }],
    ['upi://pay?pa=shop@bank&pn=Tea%20Shop&am=120&cu=INR', 'Payment', 'Pays Tea Shop', { Amount: '120 INR' }], ['bitcoin:bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq?amount=0.01', 'Payment', 'Pays in Bitcoin'],
    ['https://id.gs1.org/01/09506000134352/10/ABC123/21/42?17=271231', 'Link', 'Opens id.gs1.org', { 'Product number': '09506000134352', Batch: 'ABC123', 'Use by': 'Friday, December 31, 2027' }],
    ['www.example.com', 'Link', 'Opens example.com'], ['weixin://wxpay/bizpayurl?pr=abc', 'Link into an app', 'Opens the app that knows weixin:'], ['8934567890123', 'Text', 'Shows a number'], ['javascript:alert(1)', 'Text', 'Shows a text'], ['data:text/html,hi', 'Text', 'Shows a text'], ['http://', 'Text', 'Shows a text'], ['WIFI:', 'Text', 'Shows a text'], ['BEGIN:VCARD', 'Text', 'Shows a text'], ['', 'Text', 'Shows a text'],
  ];
  for (const [text, name, says, some = {}] of others) { const found = meaningOf(text); expect([found.name, found.says], text).toEqual([name, says]); expect(rows(text), text).toMatchObject(some); }
  // Only an address of the web gets a button that opens it.
  expect(others.filter(([text]) => meaningOf(text).href).map(([text]) => text)).toEqual(['https://id.gs1.org/01/09506000134352/10/ABC123/21/42?17=271231', 'www.example.com']);
  // Whatever stands in a code, something is said, and what is made again says the same or is the same text.
  for (const [text] of others) for (const cut of [0, 1, 4, 9, 23]) for (const t of [text.slice(cut), text.slice(0, text.length - cut), `${text}\n`]) { const { name, says, again } = meaningOf(t); expect([name, says].every(Boolean), t).toBe(true); if (again) expect(said(again.words, again.password).text, t).not.toBe(''); }
});

test('qr meaning: keys are hidden, and never made again', () => {
  const keys = ['otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example', 'otpauth-migration://offline?data=abc', 'LPA:1$smdp.example$3TD6-8L82-HUE1', 'MT:Y.K9042C00KA0648G00', 'X-HM://0023ISYWYABCD', 'FIDO:/13086400838107303667332719012595', 'HC1:6BFOXN', 'DPP:C:81/1;M:x;K:y;;', '2@abcdefghijklmnopqrstuvwxyz0123456789,KLMNOPQRSTUVWXYZ=,0123456789=', 'https://discord.com/ra/abcdef', 'tg://login?token=abc', 'sgnl://linkdevice?uuid=1&pub_key=2'];
  for (const text of keys) { const { again, href, rows, notes } = meaningOf(text); expect([again, href], text).toEqual([undefined, undefined]); if (!/^DPP/.test(text)) expect(notes.length, text).toBeGreaterThan(0); for (const r of rows) if (/key|activation/i.test(r.label)) expect(r.hidden, `${text}: ${r.label}`).toBe(true); }
});

test('qr meaning: a link says whose site it is, and what to look at twice', () => {
  const links: [link: string, strong: string, note: RegExp | null][] = [
    ['https://example.com/menu', 'example.com', null], ['https://quán.vn/', 'quán.vn', null], ['https://healingstudio.vercel.app', 'healingstudio.vercel.app', null], ['https://shop.example.co.uk/a', 'example.co.uk', null], ['https://en.m.wikipedia.org/wiki/QR', 'wikipedia.org', null], ['https://g.co/x', 'g.co', null],
    ['https://paypal.com.secure-login.co.uk/x', 'secure-login.co.uk', /belongs to secure-login\.co\.uk/], ['https://example.com-login.net/x', 'com-login.net', /belongs to com-login\.net/], ['https://paypal.com@evil.example/x', 'evil.example', /in front of the @ is no site/],
    ['https://xn--pple-43d.com/', '\u0430pple.com', /only look like/], ['https://xn--80ak6aa92e.com', '\u0430\u0440\u0440\u04CF\u0435.com', /only look like/], ['http://203.0.113.7/login', '203.0.113.7', /a number instead of a name/], ['https://[::1]/x', '[::1]', /a number instead of a name/],
    ['https://bit.ly/3xYz', 'bit.ly', /short link/], ['https://x.co/Ab3', 'x.co', /short link/], ['https://qrco.de/bf4Y2u', 'qrco.de', /a service of QR Code Generator/], ['http://example.com/', 'example.com', /not encrypted/], ['https://example.com/app.apk', 'example.com', /install something/],
  ];
  for (const [link, strong, note] of links) {
    const { rows, notes, href } = meaningOf(link), site = rows.find((r) => r.label === 'Site')!;
    expect([site.strong, site.value.endsWith(strong), !!href], link).toEqual([strong, true, true]);
    if (note) expect(notes.join(' '), link).toMatch(note); else expect(notes, link).toEqual([]);
  }
  expect(['xn--qun-fla', 'xn--mnchen-3ya', 'xn--fiqs8s', 'xn--p1ai', 'plain', 'xn--'].map(readName)).toEqual(['quán', 'münchen', '中国', 'рф', 'plain', '']);
  expect(['a.example.com.vn', 'x.vercel.app', 'www.example.com', 'com.vn', 'localhost'].map(ownedPart)).toEqual(['example.com.vn', 'x.vercel.app', 'example.com', 'com.vn', 'localhost']);
});
