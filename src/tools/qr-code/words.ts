// What a code says: the fields for each kind, and the text that phones understand as a link, a network, a person...
// Nothing of it is ever sent anywhere, and nothing is added to it.

export type Kind = 'link' | 'wifi' | 'contact' | 'text' | 'email' | 'phone' | 'sms' | 'event' | 'place';
export const KINDS: { id: Kind; label: string }[] = [
  { id: 'link', label: 'Link' }, { id: 'wifi', label: 'Wi-Fi' }, { id: 'contact', label: 'Contact' }, { id: 'text', label: 'Text' }, { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' }, { id: 'sms', label: 'SMS' }, { id: 'event', label: 'Event' }, { id: 'place', label: 'Place' },
];

export type Lock = 'WPA' | 'WEP' | 'nopass';
export const LOCKS: { id: Lock; label: string }[] = [{ id: 'WPA', label: 'WPA, WPA2, WPA3' }, { id: 'WEP', label: 'WEP' }, { id: 'nopass', label: 'No password' }];

export interface Field { id: string; label: string; example: string; type?: 'url' | 'email' | 'tel' | 'datetime-local' | 'lines'; most?: number }
export const FIELDS: Record<Kind, Field[]> = {
  link: [{ id: 'link', label: 'Link', example: 'example.com/menu', type: 'url', most: 2000 }],
  wifi: [{ id: 'network', label: 'Name of the network', example: 'Café guests', most: 32 }],
  contact: [
    { id: 'first', label: 'First name', example: 'Linh' }, { id: 'last', label: 'Last name', example: 'Hoang' }, { id: 'tel', label: 'Phone', example: '+84 90 123 45 67', type: 'tel' },
    { id: 'mail', label: 'Email', example: 'linh@example.com', type: 'email' }, { id: 'company', label: 'Company', example: 'Healing Studio' }, { id: 'role', label: 'Job title', example: 'Designer' },
    { id: 'site', label: 'Website', example: 'example.com', type: 'url' }, { id: 'address', label: 'Address', example: '12 Lake Street, Hanoi' },
  ],
  text: [{ id: 'text', label: 'Text', example: 'What people read when they scan it', type: 'lines', most: 2000 }],
  email: [{ id: 'to', label: 'To', example: 'hello@example.com', type: 'email' }, { id: 'subject', label: 'Subject', example: 'About your workshop' }, { id: 'body', label: 'Message', example: 'Already written when it opens', type: 'lines', most: 1000 }],
  phone: [{ id: 'number', label: 'Number', example: '+84 90 123 45 67', type: 'tel' }],
  sms: [{ id: 'smsto', label: 'Number', example: '+84 90 123 45 67', type: 'tel' }, { id: 'sms', label: 'Message', example: 'A table for two tonight', type: 'lines', most: 600 }],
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
/** The address in a link as somebody typed it, complete: https:// in front, and in letters that every phone reads. Null while it is not one yet. */
export function linkOf(typed: string): { href: string; says: string } | null {
  const text = typed.trim(), whole = /^[a-z][a-z\d+.-]*:\/\/|^(mailto|tel|sms|smsto|geo|whatsapp|tg):/i.test(text) ? text : `https://${text.replace(/^\/+/, '')}`;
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
const dialled = (s: string) => s.replace(/[^\d+*#,]/g, '');
/** A time as a calendar file has it. Without a zone: nine o'clock is nine o'clock there. */
const stamp = (s: string) => s.replace(/[-:]/g, '').slice(0, 13).padEnd(15, '0');

export interface Words { kind: Kind; words: Partial<Record<string, string>>; lock: Lock; hidden: boolean }

/** The text for a code. The password comes by itself, as it is never kept with the rest. */
export function said({ kind, words, lock, hidden }: Words, password: string): Said {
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
          w('tel') && `TEL;TYPE=CELL:${dialled(w('tel'))}`, w('mail') && `EMAIL:${w('mail')}`, site && `URL:${site}`, w('address') && `ADR;TYPE=WORK:;;${card(w('address'))};;;;`, 'END:VCARD',
        ]),
        says: `Saves ${name} as a contact`,
      };
    }
    case 'email': {
      if (!/^\S+@\S+\.\S+$/.test(w('to'))) return missing(w('to') ? 'This is not a whole email address yet.' : 'Type the address that people write to.');
      const more = [['subject', w('subject')], ['body', w('body').replace(/\r?\n/g, '\r\n')]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      return { text: `mailto:${encodeURI(w('to'))}${more && `?${more}`}`, says: `Starts an email to ${w('to')}` };
    }
    case 'phone': return dialled(w('number')).length > 2 ? { text: `tel:${dialled(w('number'))}`, says: `Calls ${w('number')}` } : missing('Type the number that people call.');
    case 'sms': return dialled(w('smsto')).length > 2 ? { text: `SMSTO:${dialled(w('smsto'))}:${w('sms')}`, says: `Starts a message to ${w('smsto')}` } : missing('Type the number that people write to.');
    case 'event': {
      if (!w('title')) return missing('Type what it is called.');
      if (!w('from')) return missing('Say when it starts.');
      if (w('until') && w('until') < w('from')) return missing('It ends before it starts.');
      return {
        text: lines(['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `SUMMARY:${card(w('title'))}`, `DTSTART:${stamp(w('from'))}`, w('until') && `DTEND:${stamp(w('until'))}`, w('where') && `LOCATION:${card(w('where'))}`, 'END:VEVENT', 'END:VCALENDAR']),
        says: `Puts ${w('title')} in the calendar`,
      };
    }
    case 'place': return w('place') ? { text: `https://maps.google.com/?q=${encodeURIComponent(w('place').replace(/\s+/g, ' ')).replace(/%20/g, '+').replace(/%2C/g, ',')}`, says: `Shows ${w('place')} in Google Maps` } : missing('Type the address, as you would search for it on a map.');
  }
}
