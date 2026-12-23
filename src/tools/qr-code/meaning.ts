// What is in a code, read the other way round: what a phone does with it, what stands in it, and what to look at first.
// Nothing is opened or asked for here: what is said of a link is what its letters tell.
import { siteNotes } from './link-notes';
import { said, type Kind, type Lock, type Words } from './words';

export interface Row {
  label: string;
  value: string;
  /** A key: shown only when somebody asks for it. */
  hidden?: boolean;
  /** The end of it that counts, in the name of a site. */
  strong?: string;
}
export interface Meaning {
  /** What it is, in a word or three. */
  name: string;
  /** What a phone does with it. */
  says: string;
  /** What stands in it, piece by piece. */
  rows: Row[];
  /** What to look at before going on. */
  notes: string[];
  /** An address of the web, for a button that opens it. */
  href?: string;
  /** The same for the tool: in its fields when nothing gets lost there, else as a text. The password comes by itself, as it is never kept. Not for keys. */
  again?: { words: Words; password: string };
}

/* ---------- the ways these texts are written ---------- */

/** The pieces between signs that have no \ in front of them. */
function cut(text: string, at: string): string[] {
  const out = [''];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === at) out.push('');
    else out[out.length - 1] += text[i] === '\\' && i + 1 < text.length ? text[i] + text[++i] : text[i];
  }
  return out;
}
const plain = (s: string) => s.replace(/\\([\s\S])/g, '$1');
const lined = (s: string) => s.replace(/\\([\s\S])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c)).trim();
const decoded = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
type Pairs = [key: string, value: string][];
const all = (pairs: Pairs, key: string) => pairs.filter(([k, v]) => k === key && v).map(([, v]) => v), one = (pairs: Pairs, key: string) => all(pairs, key)[0] ?? '';

/** WIFI:T:WPA;S:Name;; and its relatives MECARD and MATMSG. */
const pieces = (text: string): Pairs => cut(text.replace(/^[a-z]+:/i, ''), ';').filter((p) => p.includes(':')).map((p) => [p.slice(0, p.indexOf(':')).trim().toUpperCase(), plain(p.slice(p.indexOf(':') + 1))]);

/** The lines of a contact or an event: NAME;TYPE=…:value, folded lines put together again. */
function linesOf(text: string): Pairs {
  const rows = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), out: Pairs = [];
  for (let i = 0; i < rows.length; i++) {
    const [, key, more, value] = /^(?:[\w-]+\.)?([\w-]+)((?:;(?:[^:"]|"[^"]*")*)?):([\s\S]*)$/.exec(rows[i]) ?? [];
    if (!key) continue;
    let v = value;
    if (/quoted-printable/i.test(more)) {
      while (v.endsWith('=') && i + 1 < rows.length) v = v.slice(0, -1) + rows[++i];
      v = new TextDecoder().decode(Uint8Array.from(v.replace(/=([\dA-F]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))), (c) => c.charCodeAt(0)));
    }
    out.push([key.toUpperCase(), v]);
  }
  return out;
}
/** What comes after the ? of an address that is none of the web. */
const asked = (text: string): Pairs => (text.split('?')[1] ?? '').split('&').filter(Boolean).map((p) => [decoded(p.split('=')[0]).toLowerCase(), decoded(p.slice(p.indexOf('=') + 1))]);

/** 20270305T190000 as the field for a time has it: 2027-03-05T19:00. With a Z it is a moment, told in the time of this device. */
function timeOf(value: string): { local: string; moment: boolean; day: boolean } | null {
  const m = /^(\d{4})-?(\d\d)-?(\d\d)(?:T(\d\d):?(\d\d)(?::?\d\d)?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', z] = m, local = `${y}-${mo}-${d}T${h}:${mi}`;
  if (!z) return { local, moment: false, day: m[4] === undefined };
  const at = new Date(`${local}:00Z`), two = (n: number) => String(n).padStart(2, '0');
  return Number.isNaN(+at) ? null : { local: `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}`, moment: true, day: false };
}
function sayTime({ local, day, moment }: { local: string; day?: boolean; moment?: boolean }): string {
  const at = new Date(local);
  return Number.isNaN(+at) ? local : new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', ...(!day && { hour: 'numeric', minute: '2-digit' }) }).format(at).replace(/\s/g, ' ') + (moment ? ', your time' : '');
}

/* ---------- what they mean ---------- */

const rowsOf = (...rows: (Row | [label: string, value: string | undefined] | false | '')[]): Row[] => rows.filter(Boolean).map((r) => (Array.isArray(r) ? { label: r[0], value: r[1] ?? '' } : r as Row)).filter((r) => r.value);
/** Several of a kind: Phone, Phone 2, Phone 3. */
const each = (label: string, values: string[]): Row[] => values.map((value, i) => ({ label: i ? `${label} ${i + 1}` : label, value }));
const wordsFor = (kind: Kind, words: Words['words'], more?: Partial<Words>): Words => ({ kind, words, lock: 'WPA', hidden: false, ...more });
/** What the tool has no fields for is made again letter by letter, up to the most that its field takes. */
const asText = (text: string) => (text.length <= 2000 ? { words: wordsFor('text', { text }), password: '' } : undefined);

function wifi(text: string): Meaning | null {
  // Quotes stand around a name that would pass for a number in hex.
  const p = pieces(text), bare = (s: string) => /^"([\da-f]+)"$/i.exec(s)?.[1] ?? s, network = bare(one(p, 'S')), password = bare(one(p, 'P')), type = one(p, 'T').toUpperCase();
  const lock: Lock = type === 'WEP' ? 'WEP' : type === 'NOPASS' || (!type && !password) ? 'nopass' : 'WPA', hidden = /^true$/i.test(one(p, 'H')), firm = /EAP/.test(type) || p.some(([k]) => ['E', 'I', 'A', 'PH2'].includes(k)), words = wordsFor('wifi', { network }, { lock, hidden });
  if (!network) return null;
  return {
    name: 'Wi-Fi', says: `Joins the Wi-Fi ${network}`,
    rows: rowsOf(['Network', network], ['Password', password], ['User name', one(p, 'I')], ['Security', { WPA: firm ? 'WPA with a user name' : 'WPA, WPA2 or WPA3', WEP: 'WEP', nopass: 'None' }[lock]], ['Hidden', hidden ? 'Yes, phones do not list it' : '']),
    notes: [lock === 'nopass' && 'It has no password, so everybody near it can join.', lock === 'WEP' && 'WEP is an old lock that is easy to break. Choose WPA2 or WPA3 in the settings of the router.'].filter((n) => n !== false),
    ...(!firm && { again: { words, password: lock === 'nopass' ? '' : password } }),
  };
}

function contact(text: string): Meaning {
  const card = /^begin:vcard/i.test(text), p = card ? linesOf(text).map(([k, v]): [string, string] => [k, k === 'N' || k === 'ADR' || k === 'ORG' ? v : lined(v)]) : pieces(text);
  const [last = '', first = '', ...rest] = cut(one(p, 'N'), card ? ';' : ',').map(card ? lined : (s) => s.trim()), full = one(p, 'FN') || [rest[1], first, rest[0], last, rest[2]].filter(Boolean).join(' ');
  const joined = (s: string) => (card ? cut(s, ';').map(lined).filter(Boolean).join(', ') : s), tel = all(p, 'TEL').map((t) => t.replace(/^tel:/i, '')), mail = all(p, 'EMAIL'), site = all(p, 'URL'), place = all(p, 'ADR').map(joined).filter(Boolean), company = joined(one(p, 'ORG')), role = one(p, 'TITLE') || one(p, 'ROLE'), note = one(p, 'NOTE'), born = one(p, 'BDAY');
  // The tool has one field for each: whoever has two numbers would lose one.
  const known = ['BEGIN', 'END', 'VERSION', 'PRODID', 'REV', 'UID', 'N', 'FN', 'ORG', 'TITLE', 'TEL', 'EMAIL', 'URL', 'ADR'], whole = p.every(([k, v]) => known.includes(k) || !v) && [tel, mail, site, place].every((l) => l.length < 2) && !rest.some(Boolean) && (!last && !first || full === `${first} ${last}`.trim());
  const words = wordsFor('contact', { ...(first || last ? { first, last } : { first: full === company ? '' : full }), tel: tel[0] ?? '', mail: mail[0] ?? '', company, role, site: site[0] ?? '', address: place[0] ?? '' });
  return {
    name: 'Contact', says: `Saves ${full || company || 'somebody'} as a contact`,
    rows: [...rowsOf(['Name', full], ['Company', company], ['Job title', role]), ...each('Phone', tel), ...each('Email', mail), ...each('Website', site), ...each('Address', place), ...rowsOf(['Birthday', born && timeOf(born) ? sayTime({ ...timeOf(born)!, day: true }) : born], ['Note', note])],
    notes: [], again: whole ? { words, password: '' } : asText(text),
  };
}

function event(text: string): Meaning {
  const p = linesOf(text).map(([k, v]): [string, string] => [k, lined(v)]), from = timeOf(one(p, 'DTSTART')), until = timeOf(one(p, 'DTEND')), title = one(p, 'SUMMARY'), where = one(p, 'LOCATION'), zone = /^DTSTART;[^:\n]*TZID=([^:;\n]+)/im.exec(text)?.[1];
  const known = ['BEGIN', 'END', 'VERSION', 'PRODID', 'UID', 'DTSTAMP', 'SUMMARY', 'DTSTART', 'DTEND', 'LOCATION'], whole = from && !from.day && !zone && title && p.every(([k, v]) => known.includes(k) || !v);
  return {
    name: 'Event', says: `Puts ${title || 'an event'} in the calendar`,
    rows: rowsOf(['What', title], ['Starts', from ? sayTime(from) : one(p, 'DTSTART')], ['Ends', until ? sayTime(until) : one(p, 'DTEND')], ['Time zone', zone], ['Where', where], ['Repeats', one(p, 'RRULE') && 'Yes'], ['Notes', one(p, 'DESCRIPTION')], ['Website', one(p, 'URL')]),
    notes: [], again: whole ? { words: wordsFor('event', { title, from: from.local, until: until?.local ?? '', where }, from.moment ? { moment: true } : {}), password: '' } : asText(text),
  };
}

function email(text: string): Meaning {
  const old = /^matmsg:/i.test(text), p = old ? pieces(text) : asked(text), to = old ? one(p, 'TO') : decoded(text.replace(/^mailto:/i, '').split('?')[0]), subject = one(p, old ? 'SUB' : 'subject'), body = one(p, old ? 'BODY' : 'body').replace(/\r\n/g, '\n'), more = old ? [] : p.filter(([k]) => k !== 'subject' && k !== 'body');
  return { name: 'Email', says: `Starts an email to ${to || 'somebody'}`, rows: [...rowsOf(['To', to], ['Subject', subject], ['Message', body]), ...more.map(([label, value]) => ({ label, value }))], notes: ['It is sent only when you press send.'], again: to && !more.length ? { words: wordsFor('email', { to, subject, body }), password: '' } : asText(text) };
}

function sms(text: string): Meaning {
  const [, number = '', rest = ''] = /^(?:sms|smsto|mmsto|mms):([^?;:&]*)([\s\S]*)$/i.exec(text) ?? [], body = rest.startsWith(':') ? rest.slice(1) : one(asked(rest.replace(/^[;&]/, '?').replace(/^\?[?&]/, '?')), 'body');
  return { name: 'Text message', says: `Starts a message to ${number || 'somebody'}`, rows: rowsOf(['To', number], ['Message', body]), notes: ['It is sent only when you press send. Some numbers cost more than others.'], ...(number && { again: { words: wordsFor('sms', { smsto: number, sms: body }), password: '' } }) };
}

/** Numbers inside numbers, the way payment codes are written: two digits for what it is, two for how long. */
function tlv(text: string): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (let i = 0; i < text.length;) {
    const [, id, size] = /^(\d\d)(\d\d)/.exec(text.slice(i)) ?? [];
    if (!id || i + 4 + +size > text.length) return null;
    out[id] = text.slice(i + 4, i + 4 + +size);
    i += 4 + +size;
  }
  return out;
}
const MONEY: Record<string, string> = { 156: 'CNY', 344: 'HKD', 356: 'INR', 360: 'IDR', 392: 'JPY', 410: 'KRW', 458: 'MYR', 608: 'PHP', 702: 'SGD', 704: 'VND', 764: 'THB', 840: 'USD', 978: 'EUR', 986: 'BRL' };
const SCHEMES: [RegExp, string][] = [[/^br\.gov\.bcb\.pix$/i, 'Pix, Brazil'], [/^A000000727$/, 'VietQR, Vietnam'], [/^A00000067701011[1-5]$/, 'PromptPay, Thailand'], [/^SG\.PAYNOW$/i, 'PayNow, Singapore'], [/^ID\.CO\.QRIS/i, 'QRIS, Indonesia'], [/^hk\.com\.hkicl$/i, 'FPS, Hong Kong']];
const CHECK = 'It pays somebody. Look at the name and the amount in the app of your bank before you agree.';
function payment(text: string): Meaning | null {
  const row = text.split(/\r?\n/), sum = (amount: string, money: string) => (amount ? `${amount}${money && ` ${money}`}` : 'You type it');
  if (/^BCD$/.test(row[0].trim()) && row.length > 6) {
    const [, money = '', amount = ''] = /^([A-Z]{3})([\d.]+)$/.exec((row[7] ?? '').trim()) ?? [];
    return { name: 'Payment', says: `Pays ${row[5]} by bank transfer`, rows: rowsOf(['To', row[5]], ['Account', row[6]], ['Bank', row[4]], ['Amount', sum(amount, money)], ['For', [row[9], row[10]].filter(Boolean).join(' ')], ['System', 'EPC, a transfer in euros']), notes: [CHECK], again: asText(text) };
  }
  if (row[0].trim() === 'SPC' && row.length > 19) return { name: 'Payment', says: `Pays ${row[5]} by bank transfer`, rows: rowsOf(['To', row[5]], ['Account', row[3]], ['Amount', sum(row[18], row[19])], ['System', 'QR-bill, Switzerland']), notes: [CHECK], again: asText(text) };
  const t = /^000201/.test(text) ? tlv(text.trim()) : null;
  if (t?.['63']) {
    const inner = Object.entries(t).filter(([id]) => +id >= 26 && +id <= 51).map(([, v]) => tlv(v)).filter((v) => v !== null), system = SCHEMES.find(([like]) => inner.some((v) => Object.values(v).some((x) => like.test(x))))?.[1];
    return { name: 'Payment', says: `Pays ${t['59'] || 'somebody'}`, rows: rowsOf(['To', t['59']], ['Place', [t['60'], t['58']].filter(Boolean).join(', ')], ['Amount', sum(t['54'] ?? '', MONEY[t['53']] ?? '')], ['System', system ?? 'EMV, used in many countries']), notes: [CHECK], again: asText(text) };
  }
  if (/^upi:\/\/pay/i.test(text)) { const p = asked(text), to = one(p, 'pn') || one(p, 'pa'); return { name: 'Payment', says: `Pays ${to}`, rows: rowsOf(['To', one(p, 'pn')], ['UPI ID', one(p, 'pa')], ['Amount', sum(one(p, 'am'), one(p, 'cu'))], ['For', one(p, 'tn')], ['System', 'UPI, India']), notes: [CHECK], again: asText(text) }; }
  const [, coin, to] = /^(bitcoin|ethereum|litecoin|lightning|monero|solana|dogecoin):([^?]+)/i.exec(text) ?? [];
  if (coin) { const p = asked(text), name = coin[0].toUpperCase() + coin.slice(1).toLowerCase(); return { name: 'Payment', says: `Pays in ${name}`, rows: rowsOf(['To', to], ['Amount', one(p, 'amount')], ['For', one(p, 'label') || one(p, 'message')]), notes: ['Nobody can take such a payment back. Compare the first and the last letters of the address with those you were given.'], again: asText(text) }; }
  return null;
}

/** Codes that let a device or a person in somewhere. They are not made again: the tool keeps what is typed in it, and these are keys. */
function key(text: string): Meaning | null {
  if (/^otpauth:\/\//i.test(text)) {
    const p = asked(text), label = decoded(text.replace(/^otpauth:\/\/\w+\//i, '').split('?')[0]), [service, account] = label.includes(':') ? [label.slice(0, label.indexOf(':')), label.slice(label.indexOf(':') + 1).trim()] : ['', label], who = one(p, 'issuer') || service;
    return { name: 'Key for sign-in codes', says: `Adds ${who || account || 'an account'} to the app that makes your sign-in codes`, rows: rowsOf(['Service', who], ['Account', account], { label: 'Key', value: one(p, 'secret'), hidden: true }), notes: ['Whoever has this code can make the same sign-in codes as you. Show it to nobody, and delete the picture once it is set up.'] };
  }
  if (/^otpauth-migration:/i.test(text)) return { name: 'Keys for sign-in codes', says: 'Moves all keys of Google Authenticator to another phone', rows: [], notes: ['Whoever has this code can make the same sign-in codes as you. Show it to nobody, and delete the picture once it is set up.'] };
  if (/^lpa:1\$/i.test(text)) { const [, server, code, , confirm] = text.split('$'); return { name: 'eSIM', says: 'Sets up a mobile plan', rows: rowsOf(['Server', server], { label: 'Activation code', value: code ?? '', hidden: true }, ['Confirmation code', confirm === '1' ? 'You are asked for one' : '']), notes: ['It often works only once. Show it to nobody until the plan is on your phone.'] }; }
  if (/^\d@[\w+/=]{20,}[,\w+/=]*$/.test(text)) return { name: 'WhatsApp on another device', says: 'Links another device to a WhatsApp account', rows: [], notes: ['Scan it only when it is on your own computer. Whoever sends you such a code wants to read your messages.'] };
  if (/^(sgnl:\/\/linkdevice|tg:\/\/login|https:\/\/discord(app)?\.com\/ra\/)/i.test(text)) { const app = /^sgnl/i.test(text) ? 'Signal' : /^tg/i.test(text) ? 'Telegram' : 'Discord'; return { name: `${app} on another device`, says: `Lets another device into your ${app} account`, rows: [], notes: ['Scan it only when it is on your own computer. Whoever sends you such a code wants to get into your account.'] }; }
  if (/^fido:\//i.test(text)) return { name: 'Passkey', says: 'Signs in on another device with a passkey of your phone', rows: [], notes: ['Go on only if you started to sign in yourself, on the screen in front of you.'] };
  if (/^mt:/i.test(text)) return { name: 'Smart home', says: 'Adds a device to your smart home (Matter)', rows: [], notes: ['Keep it with the device: you need it again after a reset.'] };
  if (/^x-hm:\/\//i.test(text)) return { name: 'Smart home', says: 'Adds a device to Apple Home', rows: [], notes: ['Keep it with the device: you need it again after a reset.'] };
  if (/^dpp:/i.test(text)) return { name: 'Wi-Fi for a device', says: 'Lets a device into a Wi-Fi without typing (Easy Connect)', rows: [], notes: [] };
  if (/^hc1:/i.test(text)) return { name: 'Health certificate', says: 'Shows a COVID certificate of the EU', rows: [], notes: ['Name, day of birth and health of a person are in it.'] };
  return null;
}

/** Codes on goods are addresses too, with the number of the product in them (GS1 Digital Link): …/01/09506000134352/10/ABC?17=271231. */
function product(url: URL): Row[] {
  const [, number, more = ''] = /\/01\/(\d{8,14})((?:\/\d\d\/[^/]+)*)\/?$/.exec(url.pathname) ?? [];
  if (!number) return [];
  const has = new Map([...[...more.matchAll(/\/(\d\d)\/([^/]+)/g)].map(([, k, v]): [string, string] => [k, decoded(v)]), ...url.searchParams]), date = (k: string) => { const [, y, m, d] = /^(\d\d)(\d\d)(\d\d)$/.exec(has.get(k) ?? '') ?? []; return y && (d === '00' ? `20${y}-${m}` : sayTime({ local: `20${y}-${m}-${d}T00:00`, day: true })); };
  return rowsOf(['Product number', number], ['Batch', has.get('10')], ['Serial number', has.get('21')], ['Best before', date('15')], ['Use by', date('17')]);
}

/** An address of the web, and the few whose place in it is a chat or a map. */
function link(text: string): Meaning | null {
  let url: URL;
  try { url = new URL(text); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const chat = /^(?:www\.)?wa\.me$/i.test(url.hostname) ? url.pathname.slice(1) : /^api\.whatsapp\.com$/i.test(url.hostname) ? url.searchParams.get('phone') ?? '' : '', message = url.searchParams.get('text') ?? '', number = `+${chat.replace(/\D/g, '')}`;
  if (/^\+?\d{7,15}$/.test(chat)) return { name: 'WhatsApp chat', says: `Opens a WhatsApp chat with ${number}`, rows: rowsOf(['To', number], ['First message', message]), notes: ['It is sent only when you press send.'], href: url.href, again: { words: wordsFor('chat', { chatwith: number, chat: message }), password: '' } };
  if (/^chat\.whatsapp\.com$/i.test(url.hostname)) return { name: 'WhatsApp group', says: 'Opens the invitation to a WhatsApp group', rows: rowsOf(['Link', text]), notes: [], href: url.href, again: { words: wordsFor('chat', { chatwith: text }), password: '' } };
  const { site, strong, rows, notes } = siteNotes(url), map = /^(maps\.app\.goo\.gl|maps\.google\.|maps\.apple\.com|(www\.)?google\.[a-z.]+\/maps|goo\.gl\/maps)/i.test(url.hostname + url.pathname), q = map ? url.searchParams.get('q') ?? url.searchParams.get('query') ?? '' : '';
  const words = q && /^maps\.google\.com$/i.test(url.hostname) ? wordsFor('place', { place: q }) : null, same = words && said(words, '').text === text ? words : wordsFor('link', { link: text });
  return { name: map ? 'Place on a map' : 'Link', says: q ? `Shows ${q} on a map` : `Opens ${site}`, rows: [{ label: 'Site', value: site, strong }, { label: 'Whole link', value: text }, ...rows, ...product(url)], notes, href: url.href, again: { words: same, password: '' } };
}

/** What the text of a code means. Any text means something: what is none of the known kinds is a text. */
export function meaningOf(text: string): Meaning {
  const t = text.trim(), found = ((): Meaning | null => {
    if (/^wifi:/i.test(t)) return wifi(t);
    if (/^(begin:vcard|mecard:)/i.test(t)) return contact(t);
    if (/^begin:(vcalendar|vevent)/i.test(t)) return event(t);
    if (/^(mailto|matmsg):/i.test(t)) return email(t);
    if (/^tel:/i.test(t)) { const number = decoded(t.slice(4)); return { name: 'Phone number', says: `Calls ${number}`, rows: rowsOf(['Number', number]), notes: ['It calls only when you press call. Some numbers cost more than others.'], again: { words: wordsFor('phone', { number }), password: '' } }; }
    if (/^(sms|smsto|mms|mmsto):/i.test(t)) return sms(t);
    if (/^geo:/i.test(t)) { const at = decoded(t.slice(4).split(/[?;]/)[0]), q = one(asked(t.replace(/\+/g, '%20')), 'q'); return { name: 'Place on a map', says: `Shows ${q || at} on a map`, rows: rowsOf(['Coordinates', at], ['Search', q]), notes: [], again: { words: wordsFor('place', { place: q || at }), password: '' } }; }
    return key(t) ?? payment(t) ?? link(t);
  })();
  // Only the beginning of a contact or an event is none.
  if (found && (found.rows.length || found.notes.length || found.name !== 'Contact' && found.name !== 'Event')) return found.again && !said(found.again.words, found.again.password).text ? { ...found, again: undefined } : found;
  // Without https:// in front a phone may still take it for a link, or search for it.
  if (/^(www\.)?([a-z\d-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(t)) return { ...link(`https://${t}`)!, notes: ['It has no https:// in front. Some phones search for it instead of opening it.'], rows: rowsOf(['Text', t]) };
  if (/^https?:/i.test(t)) return { name: 'Text', says: 'Shows a text', rows: rowsOf(['Text', text]), notes: ['It begins like a link, but it is not a whole one.'] };
  if (/^(javascript|data|file|blob|about):/i.test(t)) return { name: 'Text', says: 'Shows a text', rows: rowsOf(['Text', text]), notes: ['It is written like a link, but phones open nothing for it. Do not paste it into the address bar of a browser.'] };
  const app = /^([a-z][a-z\d+.-]*):\/\/\S/i.exec(t)?.[1] ?? /^(spotify|skype|facetime|facetime-audio|magnet|callto|sip|xmpp|webcal|market|intent|viber|line|tg|zalo|whatsapp):\S/i.exec(t)?.[1], words = wordsFor('link', { link: t });
  if (app) return { name: 'Link into an app', says: `Opens the app that knows ${app}:`, rows: rowsOf(['Link', t]), notes: ['Without that app nothing happens.'], again: said(words, '').text === t ? { words, password: '' } : asText(t) };
  return { name: 'Text', says: /^[\d\s-]+$/.test(t) ? 'Shows a number' : 'Shows a text', rows: rowsOf(['Text', text]), notes: [], ...(t && { again: asText(text) }) };
}
