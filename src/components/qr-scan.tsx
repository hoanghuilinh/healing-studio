// The page under /tools/qr-code that reads codes: the picture it begins with, and what it says besides its words (src/data/qr-pages.ts).
import type { ReactNode } from 'react';
import { Out, Part, Table, V, link, ring } from '@/components/page-parts';
import { Print, Tips, flat, page as to } from '@/components/qr-parts';
import { SCAN_READ } from '@/data/qr-measured';
import { SAMPLE, SAMPLE_CODES } from '@/data/qr-sample';
import { SAMPLE_PASSWORD, STARTS } from '@/data/qr-starts';
import { encode } from '@/tools/qr-code/encode';
import { Frames } from '@/tools/qr-code/frames';
import { siteNotes } from '@/tools/qr-code/link-notes';
import { meaningOf } from '@/tools/qr-code/meaning';
import type { Shown } from '@/tools/qr-code/scanner';
import type { Settings } from '@/tools/qr-code/settings';
import { Link } from './link';

/** A link that only looks like one of a city. */
const LINK = 'https://parking.city.gov.m7x.example/pay', TRICK: Settings = { ...flat(STARTS['menu-qr-code']), words: { link: LINK }, ink: '#1D3FD8', ground: '#FFFFFF', sign: 'none', card: { size: 'label', paint: 'ink', title: 'Pay here', text: '', plain: false } };
const SHADOW = '0 0.4cqh 0.9cqh rgb(50 38 16 / 0.35), 0 2.4cqh 5cqh rgb(50 38 16 / 0.35)';
const Lying = ({ at, turn, children }: { at: string; turn: string; children: ReactNode }) => <span className={`absolute block ${at}`} style={{ transform: `perspective(240cqh) ${turn}`, boxShadow: SHADOW }}>{children}</span>;
/** Two codes on a wall, as somebody takes a picture of them. Always as wide as 3 to 2, and cut to its frame. */
export const Scene = () => (
  <span className="grid size-full grid-cols-[100%] grid-rows-[100%] place-content-center place-items-center overflow-clip [container-type:size]">
    <span className="relative block aspect-[3/2] w-[max(100cqw,150cqh)] flex-none">
      <span className="absolute inset-0 block [container-type:size]">
        <span className="absolute inset-0 block bg-[linear-gradient(112deg,rgb(255_255_255/0.5),transparent_45%,rgb(60_44_20/0.3)),repeating-linear-gradient(0deg,rgb(80_60_30/0.05)_0_0.3cqh,transparent_0_1.1cqh),linear-gradient(#DCD2C0,#C9BDA8)]" />
        <Lying at="top-[13%] left-[15.5%] h-[74%] rounded-[1%]" turn="rotateX(5deg) rotateY(13deg) rotateZ(-4deg)"><Print set={flat(STARTS['wifi-qr-code'])} password={SAMPLE_PASSWORD} name="scene-wifi" className="h-full" /></Lying>
        <Lying at="top-[25%] left-[59%] h-[50%] rounded-[9.6%/7.68%]" turn="rotateX(4deg) rotateY(-12deg) rotateZ(6deg)"><Print set={TRICK} name="scene-park" className="h-full" /></Lying>
        <span className="absolute inset-0 block bg-[linear-gradient(112deg,rgb(255_255_255/0.22),transparent_38%,rgb(30_20_0/0.2))]" />
        <span data-frames className="contents"><Frames codes={SAMPLE_CODES.map((c) => ({ ...c, size: c.version * 4 + 17 }))} /></span>
      </span>
    </span>
  </span>
);

/** What the page begins with. The reader itself and what it knows of links come with the first picture of one's own. */
export const SAMPLE_SHOWN: Shown = { ...SAMPLE, sample: true, found: SAMPLE_CODES.map((c) => { const size = c.version * 4 + 17, own = encode(c.text, 'M')!.size; return { ...c, size, meaning: meaningOf(c.text), ...(own < size && { least: own }) }; }) };

/* ---------- what it says besides its words ---------- */

/** Links that want to pass for others. What is said of them is what the page says when it reads them. */
const TRICKS = [LINK, 'https://yourbank.com@m7x.example/login', 'https://yourb\u0430nk.com/login', 'https://bit.ly/3xAmpLe', 'http://203.0.113.7/login', 'https://m7x.example/parcel-tracking.apk'];
function Trick({ text }: { text: string }) {
  const { strong, notes } = siteNotes(new URL(text)), at = text.indexOf(strong);
  return (
    <li className="grid grid-cols-1 gap-x-6 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <span className="wrap-anywhere">{text.slice(0, at)}<strong className="inline-block max-w-full font-semibold">{strong}</strong>{text.slice(at + strong.length)}</span>
      <span className="leading-relaxed text-muted-foreground">{notes[0]}</span>
    </li>
  );
}
/** How a text begins, and what a phone does with it. `page`: where one of that kind is made. */
const HELD: { kind: string; page?: string; begins: string[]; does: string }[] = [
  { kind: 'Link', page: 'custom-qr-code', begins: ['https://'], does: 'Opens a page, once you press on its address' },
  { kind: 'Wi-Fi', page: 'wifi-qr-code', begins: ['WIFI:'], does: 'Joins a network. Its password is in the code, in plain letters' },
  { kind: 'Contact', page: 'vcard-qr-code', begins: ['BEGIN:VCARD', 'MECARD:'], does: 'Offers to save somebody in your contacts' },
  { kind: 'Event', page: 'event-qr-code', begins: ['BEGIN:VEVENT'], does: 'Offers to save the day and the hour in your calendar' },
  { kind: 'Email, message, call', begins: ['mailto:', 'smsto:', 'tel:'], does: 'Opens the app with everything filled in. Nothing is sent until you press' },
  { kind: 'WhatsApp', page: 'whatsapp-qr-code', begins: ['https://wa.me/'], does: 'Opens a chat, with the first message written if there is one' },
  { kind: 'Place', begins: ['geo:'], does: 'Shows it on the map' },
  { kind: 'Payment', begins: ['BCD', '000201', 'upi://'], does: 'Fills in a transfer in the app of your bank: to whom, how much and what for' },
  { kind: 'Key', begins: ['otpauth://', 'LPA:1$', 'MT:'], does: 'Sets up the codes for a sign-in, an eSIM or a lamp. Whoever has a picture of it has the key' },
  { kind: 'Text', begins: ['anything else'], does: 'Shows it' },
];

export const ScanParts = () => (
  <>
    <Part title="Before you open a link" note="A code hides its address until somebody reads it, and by its squares nobody can tell a good one from a bad one. These are the usual tricks, and what this page says of them.">
      <ul className="divide-y divide-border rounded-2xl border border-border">{TRICKS.map((text) => <Trick key={text} text={text} />)}</ul>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Another trick needs no code of its own: a sticker over the right one, on a parking meter or a menu. Feel whether something is glued on, and compare the address with the one that is printed beside it. The FTC says the same, and warns of codes <Out href="https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information">in a message that is in a hurry</Out> and <Out href="https://consumer.ftc.gov/consumer-alerts/2025/01/scam-alert-qr-code-unexpected-package">in a parcel that you did not order</Out>.</p>
    </Part>
    <Part title="How bad the picture may be" note={<>We took twelve codes, from a short number to a page of text, and made {SCAN_READ[0].of} pictures of each kind here, as a camera takes them. This page read them, and so did six open-source scanners. The cameras of phones were not among those: they take many pictures a second and wait for a good one.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4">
        {SCAN_READ.map(({ name, here, others }, i) => (
          <li key={name} className="flex min-w-0 flex-col gap-1">
            <span aria-hidden="true" className={`relative block aspect-square overflow-clip rounded-2xl ${ring}`}><img src="/tools/sample-shots.webp" alt="" width={1280} height={640} loading="lazy" className="absolute h-[200%] w-[400%] max-w-none" style={{ left: `${(i % 4) * -100}%`, top: `${Math.floor(i / 4) * -100}%` }} /></span>
            <h3 className="mt-1 text-sm font-semibold">{name}</h3>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">{here} of 100</strong> read here, {Math.min(...others)} to {Math.max(...others)} by the others</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">Torn, stained or scribbled over? {to('damaged-qr-code', 'What still can be read then')}, and how to get the whole code back.</p>
    </Part>
    <Part title="What can be in a code" note="A code is a text, and nothing else. How it begins tells a phone what to do with it.">
      <Table label="Kinds of codes" heads={['Kind', 'It begins with', 'What your phone does with it']} rows={HELD.map(({ kind, page, begins, does }) => [page ? <Link key={kind} href={`/tools/qr-code/${page}`} className={link}>{kind}</Link> : kind, <span key={kind} className="flex flex-wrap gap-x-3">{begins.map((b) => (b.includes(' ') ? b : <V key={b}>{b}</V>))}</span>, does])} />
    </Part>
    <Part title="When the code is on your own screen" note="You cannot point your phone at itself. A screenshot does it, here or right on the phone.">
      <Tips tips={[
        { title: 'On an iPhone', text: <>Open the picture in Photos and hold your finger on the code. This works <Out href="https://www.makeuseof.com/how-to-scan-qr-code-on-iphone-screen/">since iOS 15</Out>.</> },
        { title: 'On Android', text: <>Many phones read what is on the screen with <Out href="https://support.google.com/wallet/answer/14615541">Circle to Search</Out>. On a Samsung, open the picture in Gallery and press <Out href="https://www.samsung.com/uk/support/mobile-devices/how-to-scan-qr-code-on-your-galaxy-phone-or-tablet/">Bixby Vision</Out>.</> },
        { title: 'On a computer', text: 'Copy a screenshot of the part with the code, come here and press Cmd/Ctrl+V. There is no file to save first.' },
      ]} />
    </Part>
  </>
);
