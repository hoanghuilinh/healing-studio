// What the letters of a link tell before anybody opens it: whose site it is, and what makes a second look worthwhile.
import type { Row } from './meaning';

/** Endings under which names are given out one level further down, such as .co.uk, and hosts that lend their name to everybody. */
const SECOND = /^(ac|co|com|edu|go|gob|gouv|gov|id|in|mil|ne|net|nom|or|org|web)\.[a-z]{2}$/, LENT = /^(github\.io|gitlab\.io|vercel\.app|netlify\.app|pages\.dev|workers\.dev|web\.app|firebaseapp\.com|blogspot\.com|wordpress\.com|wixsite\.com|weebly\.com|webflow\.io|myshopify\.com|square\.site|carrd\.co|framer\.(app|website)|notion\.site|glitch\.me|herokuapp\.com|onrender\.com)$/;
/** The part of the name that somebody owns: in login.example.co.uk that is example.co.uk. */
export function ownedPart(host: string): string {
  const parts = host.split('.'), two = parts.slice(-2).join('.');
  return parts.slice(SECOND.test(two) || LENT.test(two) ? -3 : -2).join('.');
}

/** Hosts that only send people on. Those of QR services stand in their own help pages. */
const ON: Record<string, string> = { 'qrco.de': 'QR Code Generator', 'l.ead.me': 'QR Code Generator', 'qr1.be': 'QR TIGER', 'qrs.ly': 'QRStuff' };
const SHORT = /^(bit\.ly|bitly\.ws|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|v\.gd|buff\.ly|rebrand\.ly|cutt\.ly|t\.ly|rb\.gy|shorturl\.at|lnkd\.in|dub\.sh|s\.id|tiny\.cc|bl\.ink|short\.io|t2m\.io)$/;

/** Letters of other alphabets that look like a, c, e, o… */
const ALIKE = /^[\u0430\u0441\u0501\u0435\u04BB\u0456\u0458\u04CF\u043E\u0440\u051B\u0455\u0443\u0445\u051D\u03BF\u03B1\u03C1\u03BD\u0261\d-]+$/, LATIN = /[a-z]/i, OTHER = /[\u0370-\u03FF\u0400-\u052F]/;
/** xn--… as it is read, by RFC 3492. The name itself when it is not written that way. */
export function readName(label: string): string {
  if (!/^xn--/i.test(label)) return label;
  const code = label.slice(4), at = code.lastIndexOf('-'), out = at > 0 ? [...code.slice(0, at)].map((c) => c.codePointAt(0)!) : [];
  let n = 128, i = 0, bias = 72, first = true;
  for (let k = at > 0 ? at + 1 : 0; k < code.length;) {
    const was = i;
    for (let w = 1, step = 36; ; step += 36) {
      const c = code.charCodeAt(k++) | 32, digit = c >= 97 && c <= 122 ? c - 97 : c >= 48 && c <= 57 ? c - 22 : 99, low = Math.min(26, Math.max(1, step - bias));
      if (digit > 35) return label;
      i += digit * w;
      if (digit < low) break;
      w *= 36 - low;
    }
    const many = out.length + 1;
    let d = Math.floor((i - was) / (first ? 700 : 2)), j = 0;
    d += Math.floor(d / many);
    for (; d > 455; j += 36) d = Math.floor(d / 35);
    bias = j + Math.floor((36 * d) / (d + 38));
    first = false;
    n += Math.floor(i / many);
    i %= many;
    if (n > 0x10ffff) return label;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}

/** `strong`: the end of its name, which says whose site it is. */
export function siteNotes(url: URL): { site: string; strong: string; rows: Row[]; notes: string[] } {
  const host = url.hostname.toLowerCase(), read = host.split('.').map(readName).join('.'), owned = ownedPart(read), number = /^[\d.]+$|^\[/.test(host), notes: string[] = [], site = number ? host : read.replace(/^www\./, '');
  if (url.username) notes.push(`What stands in front of the @ is no site. This one goes to ${site}.`);
  if (number) notes.push('It goes to a number instead of a name. Sites that people know do not do that.');
  const odd = read.split('.').some((l) => (OTHER.test(l) && LATIN.test(l)) || (ALIKE.test(l) && OTHER.test(l)));
  if (odd) notes.push(`Some of its letters only look like the ones you know. In plain letters the site is ${host.replace(/^www\./, '')}.`);
  // Neither paypal.com.example.net nor paypal.com-example.net is PayPal's.
  if (!odd && !number && /[.-]((com|net|org|gov|edu|info|bank)[.-]|co\.)/.test(site.slice(0, owned.indexOf('.') - owned.length))) notes.push(`Only the end of the name counts: this site belongs to ${owned}, whatever stands in front of it.`);
  if (ON[host]) notes.push(`It goes through ${host}, a service of ${ON[host]}, which sends people on. Where to can change, and it ends when that service ends it.`);
  else if (SHORT.test(host) || (site.length <= 8 && /^\/[\w-]{3,10}$/.test(url.pathname) && /\d|[a-z][A-Z]/.test(url.pathname))) notes.push('This is a short link: it sends people on to another address, which you see only once it is open.');
  if (url.protocol === 'http:' && !number) notes.push('It is not encrypted (http instead of https). Type no password and no card number there.');
  if (/\.(apk|xapk|exe|msi|dmg|pkg|bat|cmd|scr|jar|deb|mobileconfig)$/i.test(url.pathname)) notes.push('It loads a file that can install something.');
  const counted = [...url.searchParams].filter(([k]) => /^(utm_\w+|fbclid|gclid|mc_eid)$/i.test(k)).map(([k, v]) => `${k}: ${v}`);
  return { site, strong: number ? site : owned, rows: counted.length ? [{ label: 'Tells the site', value: counted.join(', ') }] : [], notes };
}
