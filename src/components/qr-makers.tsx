// What makes a code on each of the pages that share the route /tools/qr-code/[slug]. All of them load what this file imports, so a page with
// something large of its own has its own route next to it.
import type { ReactNode } from 'react';
import { STARTS } from '@/data/qr-starts';
import { ClearMaker, CodeMaker, ColourMaker, LogoMaker, ShapeMaker, SvgMaker } from '@/tools/qr-code/makers';
import type { Card } from '@/tools/qr-code/settings';
import { signOf } from '@/tools/qr-code/signs';

/** For each kind of code the sizes that suit it best. The rest come after them. */
const LEADS: Record<string, (Card['size'] | 'none')[]> = {
  'qr-code-no-expiration': ['none', 'label', 'a6', 'square', 'a5', 'a4', 'letter'],
  'wifi-qr-code': ['a6', 'label', 'a5', 'a4', 'letter', 'none'],
  'vcard-qr-code': ['none', 'a6'],
  'whatsapp-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'menu-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'google-review-qr-code': ['a6', 'square', 'label', 'a5', 'a4', 'letter', 'none'],
  'event-qr-code': ['a6', 'square', 'a5', 'a4', 'letter', 'none'],
};
/** Messages to begin with. The first is the one on the page. */
const HELLOS = [
  { id: 'Hello, I would like to book a table for ', label: 'Book a table' }, { id: 'Hello, I would like to order ', label: 'Order' }, { id: 'Hello, is this still available?', label: 'Still available?' }, { id: 'Hello, I have a question about ', label: 'Ask something' },
];
/** Which link of Google it is, as far as it can be told: only one kind opens the review itself. */
const REVIEWS: [string, string][] = [
  ['g\\.page/r/[\\w-]+/review|local/writereview\\?', ''],
  ['maps\\.app\\.goo\\.gl|goo\\.gl/maps|google\\.[a-z.]+/maps|maps\\.google|g\\.page|share\\.google', 'This link opens your place, and people have to look for the button there. The one from Ask for reviews in your Business Profile opens the review itself.'],
  ['.', 'This does not look like the review link of a Business Profile. The code opens it all the same.'],
];
/** Those with a maker of their own. */
const MAKERS: Record<string, () => ReactNode> = {
  'qr-code-with-logo': () => <LogoMaker />, 'custom-qr-code': () => <ShapeMaker />, 'colored-qr-code': () => <ColourMaker />, 'transparent-qr-code': () => <ClearMaker />, 'svg-qr-code': () => <SvgMaker />,
};
/** The sign in the middle comes along with the page: the other maker has no more than that one. */
export const makerOf = (slug: string) => (MAKERS[slug] ? MAKERS[slug]() : <CodeMaker lead={LEADS[slug]} sign={signOf(STARTS[slug].sign)} hellos={slug === 'whatsapp-qr-code' ? HELLOS : undefined} hints={slug === 'google-review-qr-code' ? REVIEWS : undefined} />);
