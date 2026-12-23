// What stands on a card, and in which colors.
import { contrast } from '../../engine/color';
import { fiveOf, mixed } from '../../lib/blend';
import { until } from './check';
import { lightness } from './drawing';
import type { Card, Settings } from './settings';
import { linkOf, type Kind } from './words';

const READY: Record<Kind, [title: string, text: string]> = {
  link: ['Scan me', 'Point the camera of your phone at the code.'],
  wifi: ['Free Wi-Fi', 'Scan the code to join. No typing.'],
  contact: ['Keep in touch', 'Scan the code to save my contact.'],
  text: ['Scan me', 'Point the camera of your phone at the code.'],
  email: ['Write to us', 'Scan the code, and the email is ready.'],
  phone: ['Call us', 'Scan the code to call.'],
  sms: ['Text us', 'Scan the code, and the message is ready.'],
  chat: ['Chat with us', 'Scan the code to write to us on WhatsApp.'],
  event: ['Save the date', 'Scan the code to put it in your calendar.'],
  place: ['Find us', 'Scan the code for the way.'],
};
/** The words on the card: those typed, or the ones that suit what is in the code. */
export function wordsOf({ kind, words }: Settings, card: Card): { title: string; text: string } {
  const w = (id: string) => (words[id] ?? '').trim(), ready = { title: READY[kind][0], text: READY[kind][1] };
  if (kind === 'contact') {
    const name = [w('first'), w('last')].filter(Boolean).join(' ') || w('company'), role = [w('role'), w('first') || w('last') ? w('company') : ''].filter(Boolean).join(', ');
    if (name) ready.title = name;
    if (role) ready.text = role;
  }
  if (kind === 'event' && w('title')) ready.title = w('title');
  return { title: card.title ?? ready.title, text: card.text ?? ready.text };
}
/** The card with a word typed on it. One like the ready word is none: it goes on following what is in the code. */
export const withWord = (set: Settings, card: Card, part: 'title' | 'text', typed: string): Card => ({ ...card, [part]: typed === wordsOf(set, { ...card, [part]: undefined })[part] ? undefined : typed });

export interface Fact { label?: string; value: string; mono?: boolean }
/** What is in the code, for people who cannot scan it. `language`: of the days, without one that of this device. */
export function factsOf({ kind, words, lock }: Settings, password: string, language?: string): Fact[] {
  const w = (id: string) => (words[id] ?? '').trim(), only = (...values: string[]): Fact[] => values.filter(Boolean).map((value) => ({ value }));
  switch (kind) {
    case 'link': return only(linkOf(w('link'))?.says ?? '');
    case 'wifi': return w('network') ? [{ label: 'Network', value: w('network') }, ...(lock !== 'nopass' && password ? [{ label: 'Password', value: password, mono: true }] : [])] : [];
    case 'contact': return only(w('tel'), w('mail'), w('site').replace(/^https?:\/\//i, '').replace(/\/$/, ''));
    case 'email': return only(w('to'));
    case 'phone': return only(w('number'));
    case 'sms': return only(w('smsto'));
    case 'chat': return only(/^[+\d]/.test(w('chatwith')) ? w('chatwith') : '');
    case 'place': return only(w('place'));
    case 'event': return only(...whenOf(w('from'), w('until'), language), w('where'));
    case 'text': return [];
  }
}
/** A day, and its hours on a line of their own, the way they are written in a language. With plain spaces: browsers do not agree on the narrow ones. */
function whenOf(from: string, to: string, language?: string): string[] {
  const start = new Date(from), end = new Date(to);
  if (Number.isNaN(+start)) return [];
  const day = new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), time = new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' }), plain = (s: string) => s.replace(/\s/g, ' ');
  if (!(+end > +start)) return [day.format(start), plain(time.format(start))];
  if (start.toDateString() === end.toDateString()) return [day.format(start), plain(time.formatRange(start, end))];
  const both = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  return [plain(both.format(start)), plain(both.format(end))];
}

/** Small text reads on it: 4.5 to 1. */
const reads = (text: string, on: string) => contrast(text, on) >= 4.5;

/** What the card is painted with, and what is written on it. All of it comes from the colors of the code. */
export function paintOf(set: Settings, card: Card): { inks: string[]; text: string; quiet: string } {
  let inks: string[], text: string;
  if (card.paint === 'paper') {
    inks = [set.ground];
    text = until(set.ink, lightness(set.ground) > 0.5 ? '#000000' : '#FFFFFF', (c) => reads(c, set.ground));
  } else {
    // The words have the color the squares stand on. Where they would be hard to read, the card gets deeper.
    text = set.ground;
    const away = lightness(text) > 0.5 ? '#000000' : '#FFFFFF';
    inks = (card.paint === 'ink' ? [set.ink] : fiveOf(set.ink, set.second ?? mixed(set.ink, set.ground, 0.4))).map((c) => until(c, away, (x) => reads(text, x)));
  }
  const quiet = [0.3, 0.2, 0.1].map((t) => mixed(text, inks[0], t)).find((c) => inks.every((on) => reads(c, on))) ?? text;
  return { inks, text, quiet };
}
