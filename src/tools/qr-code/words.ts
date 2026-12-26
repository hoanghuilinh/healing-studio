// What a code says: the fields for each kind, and the text that phones understand as a link, a network, a person...
// Nothing of it is ever sent anywhere, and nothing is added to it.
import { inLatin } from '../../lib/typed';

export type Kind = 'link' | 'wifi' | 'contact' | 'text' | 'email' | 'phone' | 'sms' | 'chat' | 'event' | 'place';
export const KINDS: { id: Kind; label: string }[] = [
  { id: 'link', label: 'Link' }, { id: 'wifi', label: 'Wi-Fi' }, { id: 'contact', label: 'Contact' }, { id: 'text', label: 'Text' }, { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' }, { id: 'sms', label: 'SMS' }, { id: 'chat', label: 'WhatsApp' }, { id: 'event', label: 'Event' }, { id: 'place', label: 'Place' },
];

export type Lock = 'WPA' | 'WEP' | 'nopass';
export const LOCKS: { id: Lock; label: string }[] = [{ id: 'WPA', label: 'WPA, WPA2, WPA3' }, { id: 'WEP', label: 'WEP' }, { id: 'nopass', label: 'No password' }];

export interface Field {
  id: string; label: string; example: string; type?: 'url' | 'email' | 'tel' | 'datetime-local' | 'lines'; most?: number;
  /** What a browser knows it as, to fill in the person's own. A phone number and an email address say that by their type. */
  own?: string;
}
export const FIELDS: Record<Kind, Field[]> = {
  link: [{ id: 'link', label: 'Link', example: 'example.com/menu', type: 'url', most: 2000 }],
  wifi: [{ id: 'network', label: 'Name of the network', example: 'Café guests', most: 32 }],
  contact: [
    { id: 'first', label: 'First name', example: 'Linh', own: 'given-name' }, { id: 'last', label: 'Last name', example: 'Hoang', own: 'family-name' }, { id: 'tel', label: 'Phone', example: '+84 90 123 45 67', type: 'tel' },
    { id: 'mail', label: 'Email', example: 'linh@example.com', type: 'email' }, { id: 'company', label: 'Company', example: 'Healing Studio', own: 'organization' }, { id: 'role', label: 'Job title', example: 'Designer', own: 'organization-title' },
    { id: 'site', label: 'Website', example: 'example.com', type: 'url', own: 'url' }, { id: 'address', label: 'Address', example: '12 Lake Street, Hanoi', own: 'address-line1' },
  ],
  text: [{ id: 'text', label: 'Text', example: 'What people read when they scan it', type: 'lines', most: 2000 }],
  email: [{ id: 'to', label: 'To', example: 'hello@example.com', type: 'email' }, { id: 'subject', label: 'Subject', example: 'About your workshop' }, { id: 'body', label: 'Message', example: 'Already written when it opens', type: 'lines', most: 1000 }],
  phone: [{ id: 'number', label: 'Number', example: '+84 90 123 45 67', type: 'tel' }],
  sms: [{ id: 'smsto', label: 'Number', example: '+84 90 123 45 67', type: 'tel' }, { id: 'sms', label: 'Message', example: 'A table for two tonight', type: 'lines', most: 600 }],
  chat: [{ id: 'chatwith', label: 'Number with + and country code, or the link of a group', example: '+84 90 123 45 67', type: 'tel', most: 120 }, { id: 'chat', label: 'First message', example: 'Hello, is there a table for two tonight?', type: 'lines', most: 600 }],
  event: [
    { id: 'title', label: 'What', example: 'Opening night' }, { id: 'from', label: 'Starts', example: '', type: 'datetime-local' }, { id: 'until', label: 'Ends', example: '', type: 'datetime-local' },
    { id: 'where', label: 'Where', example: '12 Lake Street, Hanoi' },
  ],
  place: [{ id: 'place', label: 'Address or coordinates', example: 'Hoan Kiem Lake, Hanoi' }],
};
/** The most characters of a field that does not say. */
export const MOST = 200;

export interface Said {
  /** What goes into the code. Empty until there is enough of it. */
  text: string;
  /** What happens when somebody scans it, or what is missing. */
  says: string;
}
const missing = (says: string): Said => ({ text: '', says });

const ascii = (s: string) => /^[\x21-\x7e]*$/.test(s);
/**
 * A link or an address without what cannot be seen in it: copied out of a chat or a document it may end in a space of
 * no width, and lead nowhere. Between two letters the joiners stay, Persian and Hindi words are written with them.
 */
const seen = (s: string) => s.replace(/[\u00ad\u061c\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '').replace(/^[\s\u200c\u200d]+|[\s\u200c\u200d]+$/g, '');
/** An email address, "ｍａｉ＠ｅｘａｍｐｌｅ．ｃｏｍ" from a Japanese keyboard too. */
const mailTo = (s: string) => seen(s.normalize('NFKC'));
/** The address in a link as somebody typed it, complete: https:// in front, and in letters that every phone reads. Null while it is not one yet. */
export function linkOf(typed: string): { href: string; says: string } | null {
  const text = seen(typed), whole = /^[a-z][a-z\d+.-]*:\/\/|^(mailto|tel|sms|smsto|geo|whatsapp|tg):/i.test(text) ? text : `https://${text.replace(/^\/+/, '')}`;
  let url: URL;
  try { url = new URL(whole); } catch { return null; }
  if (/^https?:$/.test(url.protocol) && !/^localhost$|\.[^.]{2,}$|^[\d.]+$|^\[/.test(url.hostname)) return null;
  let says = whole.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  try { says = decodeURI(says); } catch { /* as it is */ }
  return { href: ascii(whole) ? whole : url.href, says };
}

/** What has a meaning of its own in these formats is written with a \ in front. */
const guarded = (s: string, signs: RegExp) => s.trim().replace(signs, '\\$&').replace(/\r?\n/g, '\\n');
const card = (s: string) => guarded(s, /[\\;,]/g);
const lines = (rows: (string | undefined)[]) => rows.filter(Boolean).join('\r\n');
const dialled = (s: string) => inLatin(s).replace(/[^\d+*#,]/g, '');
/** A time as a calendar file has it. Without a zone nine o'clock is nine o'clock wherever it is read; as a moment each calendar turns it into its own time. */
const stamp = (s: string, moment?: boolean) => (moment && !Number.isNaN(+new Date(s)) ? new Date(s).toISOString().replace(/[-:]|\.\d+/g, '') : s.replace(/[-:]/g, '').slice(0, 13).padEnd(15, '0'));
/** The zone that a typed time is taken to be in, such as GMT+7. Said beside a moment: some browsers do not tell a page where they are, and count as if it were Greenwich. */
export function zoneAt(typed = ''): string {
  const at = new Date(typed), off = -(Number.isNaN(+at) ? new Date() : at).getTimezoneOffset(), minutes = Math.abs(off) % 60;
  return `GMT${off < 0 ? '-' : '+'}${Math.floor(Math.abs(off) / 60)}${minutes ? `:${minutes}` : ''}`;
}

/** Where the code of a country ends: one digit, two, or else three. */
const COUNTRY = /^(1|7|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|\d{3})(\d+)$/;
/** Their numbers may begin with a 0 that is a part of them: Italy, Ivory Coast, Burkina Faso, Benin, Gabon, Congo, San Marino, Tajikistan. */
const WITH_ZERO = ['39', '225', '226', '229', '241', '242', '378', '992'];
/** The number of a chat, as wa.me wants it: digits only, country code first. Null for one that would reach nobody, or somebody else. */
export function chatNumber(typed: string): string | null {
  const text = inLatin(typed).trim().replace(/^(https?:\/\/)?(wa\.me|api\.whatsapp\.com\/send\/?\?phone=)\/?(?=\d)/i, '+').replace(/^00/, '+'), [, country, own] = COUNTRY.exec(text.replace(/\D/g, '')) ?? [];
  if (!country || !text.startsWith('+')) return null;
  // Everywhere else a 0 in front is for calls within the country, in Hungary 06. In Argentina a mobile number is called with a 15 in its middle there, and with a 9 in front from abroad.
  const bare = WITH_ZERO.includes(country) ? own : own.replace(country === '36' ? /^06(?=\d{8,9}$)|^0+/ : /^0+/, ''), digits = country + (country === '54' && bare.length === 12 ? bare.replace(/^(\d{2,4}?)15(\d+)$/, '9$1$2') : bare);
  return digits.length > 6 && digits.length < 16 ? digits : null;
}

export interface Words { kind: Kind; words: Partial<Record<string, string>>; lock: Lock; hidden: boolean; /** The times of an event are moments: see `stamp`. */ moment?: boolean }

/** The text for a code. The password comes by itself, as it is never kept with the rest. */
export function said({ kind, words, lock, hidden, moment }: Words, password: string): Said {
  const w = (id: string) => (words[id] ?? '').trim();
  switch (kind) {
    case 'link': {
      if (!w('link')) return missing('Type the link that the code opens.');
      const link = linkOf(w('link'));
      return link ? { text: link.href, says: `Opens ${link.says}` } : missing('This is not a whole link yet.');
    }
    case 'text': return w('text') ? { text: words.text!, says: 'Shows your text' } : missing('Type the text that people get to read.');
    case 'wifi': {
      if (!w('network')) return missing('Type the name of your network, as phones list it.');
      if (lock !== 'nopass' && !password) return missing('Type the password, or choose No password.');
      const safe = (s: string) => s.replace(/[\\;,:"]/g, '\\$&');
      return { text: `WIFI:T:${lock};S:${safe(words.network!)};${lock === 'nopass' ? '' : `P:${safe(password)};`}${hidden ? 'H:true;' : ''};`, says: `Joins the Wi-Fi ${w('network')}` };
    }
    case 'contact': {
      const name = [w('first'), w('last')].filter(Boolean).join(' ') || w('company'), site = w('site') ? linkOf(w('site'))?.href : '';
      if (!name) return missing('Type a name.');
      return {
        text: lines([
          'BEGIN:VCARD', 'VERSION:3.0', `N:${card(w('last'))};${card(w('first'))};;;`, `FN:${card(name)}`, w('company') && `ORG:${card(w('company'))}`, w('role') && `TITLE:${card(w('role'))}`,
          w('tel') && `TEL;TYPE=CELL:${dialled(w('tel'))}`, w('mail') && `EMAIL:${mailTo(w('mail'))}`, site && `URL:${site}`, w('address') && `ADR;TYPE=WORK:;;${card(w('address'))};;;;`, 'END:VCARD',
        ]),
        says: `Saves ${name} as a contact`,
      };
    }
    case 'email': {
      const to = mailTo(w('to'));
      if (!/^\S+@\S+\.\S+$/.test(to)) return missing(to ? 'This is not a whole email address yet.' : 'Type the address that people write to.');
      const more = [['subject', w('subject')], ['body', w('body').replace(/\r?\n/g, '\r\n')]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      return { text: `mailto:${encodeURI(to)}${more && `?${more}`}`, says: `Starts an email to ${to}` };
    }
    case 'phone': return dialled(w('number')).length > 2 ? { text: `tel:${dialled(w('number'))}`, says: `Calls ${w('number')}` } : missing('Type the number that people call.');
    case 'sms': return dialled(w('smsto')).length > 2 ? { text: `SMSTO:${dialled(w('smsto'))}:${w('sms')}`, says: `Starts a message to ${w('smsto')}` } : missing('Type the number that people write to.');
    case 'chat': {
      const text = w('chat') && `?text=${encodeURIComponent(w('chat').replace(/\r?\n/g, '\n'))}`, group = /(?:^|\/\/)(chat\.whatsapp\.com\/\w+)/i.exec(w('chatwith'))?.[1], number = chatNumber(w('chatwith'));
      if (group) return { text: `https://${group}`, says: 'Opens the invitation to your WhatsApp group' };
      if (number) return { text: `https://wa.me/${number}${text}`, says: `Opens a WhatsApp chat with +${number}` };
      return missing(!w('chatwith') ? 'Type the number that people write to.' : w('chatwith').startsWith('+') ? 'This is not a whole number yet.' : 'Start with + and your country code, such as +1 or +84. A 0 after it is left out.');
    }
    case 'event': {
      if (!w('title')) return missing('Type what it is called.');
      if (!w('from')) return missing('Say when it starts.');
      if (w('until') && w('until') < w('from')) return missing('It ends before it starts.');
      return {
        text: lines(['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `SUMMARY:${card(w('title'))}`, `DTSTART:${stamp(w('from'), moment)}`, w('until') && `DTEND:${stamp(w('until'), moment)}`, w('where') && `LOCATION:${card(w('where'))}`, 'END:VEVENT', 'END:VCALENDAR']),
        says: `Puts ${w('title')} in the calendar`,
      };
    }
    case 'place': return w('place') ? { text: `https://maps.google.com/?q=${encodeURIComponent(w('place').replace(/\s+/g, ' ')).replace(/%20/g, '+').replace(/%2C/g, ',')}`, says: `Shows ${w('place')} in Google Maps` } : missing('Type the address, as you would search for it on a map.');
  }
}
