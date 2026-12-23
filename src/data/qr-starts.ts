// What the makers on the pages under /tools/qr-code start with.
import { LOOKS } from '../tools/qr-code/looks';
import { DEFAULTS, SOFT, type Card, type Settings } from '../tools/qr-code/settings';
import { CARD_LOOKS } from './qr-looks';

/** Ready colors with other settings, on a card or without one. */
const inLook = (name: string, set: Partial<Settings>, card?: Partial<Card>): Settings => {
  const { paint, ...paints } = CARD_LOOKS.find((l) => l.name === name)!.set;
  return { ...DEFAULTS, ...SOFT, ...paints, ...set, ...(card && { card: { size: 'a6', paint, plain: false, ...card } }) };
};
/** For codes with a lot in them: plain squares are read best when they are small. */
const PLAIN = LOOKS[0].set;

/** Numbers that Ofcom keeps for films: nobody is called by a code that somebody tries out. */
const NUMBER = '+44 7700 900123';
/** The password that comes with the example of the Wi-Fi page. */
export const SAMPLE_PASSWORD = 'oat-milk-2027';

export const STARTS: Record<string, Settings> = {
  'wifi-qr-code': inLook('Aurora', { kind: 'wifi', words: { network: 'Cafe guests' }, sign: 'wifi' }, { plain: true }),
  'qr-code-with-logo': inLook('Ink', { sign: 'heart', marks: '#D6246C', share: 0.24 }),
  'vcard-qr-code': inLook('Ink', { ...PLAIN, kind: 'contact', words: { first: 'Mai', last: 'Tran', role: 'Architect', company: 'Lotus Studio', tel: NUMBER, mail: 'mai@example.com' } }),
  'whatsapp-qr-code': inLook('Forest', { ...PLAIN, kind: 'chat', words: { chatwith: NUMBER, chat: 'Hello, I would like to book a table for ' }, sign: 'bubble', share: 0.2 }, {}),
  'menu-qr-code': inLook('Espresso', { words: { link: 'https://example.com/menu' }, sign: 'food', share: 0.2 }, { title: 'Our menu', text: 'Scan the code to see what we have today.' }),
  'google-review-qr-code': inLook('Cobalt', { words: { link: 'https://g.page/r/CQ1a2B3c4D5eEAE/review' }, sign: 'star' }, { title: 'How was it?', text: 'Scan the code to write a review on Google.' }),
  'event-qr-code': inLook('Sunset', { ...PLAIN, kind: 'event', words: { title: 'Summer party', from: '2027-06-05T18:00', until: '2027-06-05T23:00', where: '12 Lake Street' }, sign: 'calendar', share: 0.2 }, { plain: true }),
  'bulk-qr-code-generator': inLook('Ink', { words: { link: 'https://example.com/menu?table=1' } }, { size: 'label', title: 'Table 1' }),
  'custom-qr-code': inLook('Grape', LOOKS.find((l) => l.name === 'Tiles')!.set),
  'colored-qr-code': inLook('Sunset', PLAIN),
  'transparent-qr-code': inLook('Ink', { ...PLAIN, clear: true }),
  'svg-qr-code': inLook('Cobalt', PLAIN),
  'qr-code-no-expiration': inLook('Forest', { ...PLAIN, words: { link: 'https://example.com/menu' } }),
  'qr-code-size': inLook('Ink', { ...PLAIN, words: { link: 'https://example.com/menu' } }),
  'qr-code-error-correction': inLook('Ink', { ...PLAIN, words: { link: 'https://example.com/menu' }, repair: 'M' }),
};
