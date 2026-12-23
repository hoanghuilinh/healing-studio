// The page under /tools/qr-code that says whether others will read a code: the picture it begins with, and what it says besides its words (src/data/qr-pages.ts).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Out, Part, Table } from '@/components/page-parts';
import { READ } from '@/components/qr-kinds';
import { Qr, Tips, flat } from '@/components/qr-parts';
import { ON, PAIRS } from '@/data/qr-measured';
import { FLYER, FLYER_CODE, FLYER_FACTS } from '@/data/qr-sample';
import { AsSeen } from '@/tools/qr-code/as-seen';
import { encode } from '@/tools/qr-code/encode';
import { meaningOf } from '@/tools/qr-code/meaning';
import { checkOf } from '@/tools/qr-code/points';
import type { Shown } from '@/tools/qr-code/scanner';
import { DEFAULTS, type Settings } from '@/tools/qr-code/settings';
import { bodyPath } from '@/tools/qr-code/shapes';

/* ---------- the flyer that it begins with ---------- */

const ON_FLYER = 'absolute top-[22.5%] left-[38.75%] aspect-square h-[54.375%]';
/** Three things are wrong with it: its squares are pale, what is in the middle is large, and on its right there is no room. */
const POOR: Settings = flat({ ...DEFAULTS, words: { link: 'https://linden.example/menu' }, ink: '#F59E0B', ground: '#FFF7E6', sign: 'food', share: 0.28, repair: 'Q', margin: 0 });
/** Always as wide as 3 to 2, and cut to its frame. In the picture of 1200 by 800 a square of the code is 15 pixels. For the links between the pages and for sharing, what the checker finds in it lies on it in red. */
export const Flyer = () => (
  <span className="grid size-full grid-cols-[100%] grid-rows-[100%] place-content-center place-items-center overflow-clip [container-type:size]">
    <span className="relative block aspect-[3/2] w-[max(100cqw,150cqh)] flex-none">
      <span className="absolute inset-0 block bg-[#FFF7E6] text-[#3B2414] [container-type:size]">
        <span className="absolute inset-y-0 right-0 left-3/4 block bg-[#3B2414]" />
        <span className="absolute top-[31%] left-[82%] block aspect-square h-[62%] rounded-full bg-[radial-gradient(circle_at_50%_50%,#6B3E1F_0_24%,#8A5228_36%,#C08A52_41%,#FFFBF2_41.6%_47%,#E9DCC4_47.6%_50%,#F7EEDD_50.6%_68%,#E4D5BB_70.7%)] shadow-[0_1cqh_4cqh_rgb(0_0_0/0.45)]" />
        <span className="absolute top-[22.5%] left-[5%] flex h-[54.375%] w-[31%] flex-col justify-between whitespace-nowrap">
          <span className="text-[9.4cqw] leading-[0.92] font-semibold tracking-[-0.05em]">Now<br />open</span>
          <span className="text-[2.3cqw] leading-[1.35]"><span className="font-semibold">Scan for the menu</span><br />12 Linden Street</span>
        </span>
        <Qr set={POOR} name="flyer" className={ON_FLYER} />
        <svg data-frames viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className={`${ON_FLYER} overflow-visible`}>
          <path d={FLYER_SHOWN.found![0].check!.drawing.off} fill="#DC2626" />
          <rect x={size} width="4" height={size} fill="#EF4444" opacity="0.75" />
        </svg>
      </span>
    </span>
  </span>
);

const read = FLYER_CODE, meaning = meaningOf(read.text), size = read.version * 4 + 17, least = encode(read.text, 'M')!.size;
/** What the page begins with, as if somebody had chosen it. */
export const FLYER_SHOWN: Shown = { ...FLYER, sample: true, found: [{ ...read, size, meaning, check: checkOf(FLYER_FACTS, encode(read.text, read.level)!, { ...read, used: FLYER_CODE.used }, meaning, least < size ? least : undefined) }] };

/* ---------- what it says besides its words ---------- */

const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const page = (slug: string, words: string) => <Link href={`/tools/qr-code/${slug}`} className={link}>{words}</Link>;

const CODE = encode('https://example.com', 'M')!, N = CODE.size;
/** The same code, where some of its squares were taken for something else. `seen`: what a square looks like, or nothing where it looks as it should. */
const seenAs = (seen: (x: number, y: number) => 0 | 1 | undefined, room = [4, 4, 4, 4]) => {
  const wrong = (k: number) => { const v = seen(k % N, Math.floor(k / N)); return v !== undefined && v !== CODE.dark[k]; }, path = (on: (k: number) => boolean) => bodyPath((x, y) => x >= 0 && y >= 0 && x < N && y < N && on(y * N + x), N, 'joined', 0, 1);
  return { size: N, squares: path((k) => CODE.dark[k] === 1 && !wrong(k)), off: path(wrong), room };
};
const inMark = (x: number, y: number) => (y < 8 && (x < 8 || x > N - 9)) || (x < 8 && y > N - 9);
const RED: { title: string; text: ReactNode; drawing: ReturnType<typeof seenAs> }[] = [
  { title: 'In the middle: a logo', text: <>It hides squares, and the code repairs them each time it is read. That is fine for as long as {page('qr-code-with-logo', 'enough of the repair is left')} for everything else.</>, drawing: seenAs((x, y) => { const d = Math.hypot(x - (N - 1) / 2, y - (N - 1) / 2); return d < 2.6 ? 1 : d < 4.3 ? 0 : undefined; }) },
  { title: 'Along a side: no room', text: 'Something begins right beside the code. Its corner marks run into that, and most scanners do not find them any more.', drawing: seenAs(() => undefined, [4, 0, 4, 4]) },
  { title: 'In a stripe: damage', text: 'A fold, a scratch, something that lies on it. In a photo also a lamp that shines in it, or a shadow. Then take another one.', drawing: seenAs((x, y) => (Math.abs(x * 0.55 + y - N * 0.92) < 1.7 && !inMark(x, y) ? 0 : undefined)) },
  { title: 'All over: the picture', text: 'It is blurred, or too small. This says little about the code: go closer, or take the file itself in place of a photo.', drawing: seenAs((x, y) => (((x * 7349 + y * 9151 + x * y * 31) % 101) < 11 && !inMark(x, y) ? (1 - CODE.dark[y * N + x]) as 0 | 1 : undefined)) },
];

const BEFORE: { title: string; text: string }[] = [
  { title: 'Check the file that goes to the printer', text: 'Not the one that you made first. On the way into a layout colors change, and the white room around the code gets cut off.' },
  { title: 'Print a single one', text: 'At its real size and on the real paper. On a glossy one, look at it under a lamp.' },
  { title: 'Scan it with two phones', text: 'An iPhone and an Android one, and one of the two an old one. Hold them where people will stand.' },
  { title: 'Open the link on mobile data', text: 'Not in your own Wi-Fi: some pages open only there. And look whether the page is good on a phone.' },
];

const yellow = PAIRS.find((p) => p.name === 'Yellow on white')!;
export const CheckParts = () => (
  <>
    <Part title="What is red in the small picture" note="Beside the verdict stands the code as a scanner makes it out. Squares that it takes for something else are red, and so is a side without room.">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
        {RED.map(({ title, text, drawing }) => (
          <li key={title} className="flex min-w-0 flex-col gap-1">
            <AsSeen drawing={drawing} className="mb-2 block w-full rounded-2xl shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" />
            <h3 className="font-semibold tracking-tight">{title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Part>
    <Part title="Where it draws the line" note="We made thousands of pictures of codes as cameras take them, changed one thing at a time, and showed them to six open-source scanners. In the first column little or nothing got lost.">
      <Table label="What is measured, and the limits" heads={['', 'Easy to scan', 'Some miss it', 'Most miss it']} rows={[
        [page('colored-qr-code', 'Squares against background'), '40 of 100 apart, or more', '26 to 40', 'Less, or light on dark'],
        ['Background', '60 of 100 light, or more', '45 to 60', 'Darker'],
        ['Room on each side', '2 squares, or more', '1 square', 'None, beside something dark'],
        [page('qr-code-with-logo', 'Logo and damage'), 'Up to half of the repair', 'Up to 90 of 100 of it', 'More'],
        [page('custom-qr-code', 'Corner marks'), 'Squares, also rounded ones', 'Circles, leaves, drops', 'One of them partly hidden'],
        [page('qr-code-size', 'Squares across'), 'Up to 73', 'More', 'Not for this alone'],
      ]} />
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Of 100 pictures that are read when the code is black on white, with room around it, {yellow.of} still are when its squares are yellow, {READ.at(-1)!.of} with a logo that takes more than a third of its width, and {ON.noRoomOnDark} when it lies on something black without any room.</p>
    </Part>
    <Part title="When the code is fine and still does not scan">
      <Tips tips={[
        { title: 'The camera does not look for codes', text: <>On an iPhone there is a switch in <Out href="https://iphonelife.com/node/283877">Settings, Camera, Scan QR Codes</Out>. On a Samsung it is <Out href="https://www.samsung.com/us/support/answer/ANS10001925/">in the settings of the camera app</Out>.</> },
        { title: 'Too far away, or too near', text: <>A code can be read from about ten times its width. Nearer than 15 to 20 cm many phones do not see sharply. {page('qr-code-size', 'How large it has to be')}.</> },
        { title: 'Something shines in it', text: 'Glossy paper, foil and the glass of a shop window throw the light of a lamp back, and squares disappear in it. Tilt the phone, or print on matte paper.' },
        { title: 'It goes round something', text: 'On a bottle or a cup the squares at the edge are pressed together. Make the code narrower, or put it where the surface is flat.' },
        { title: 'The page behind it is gone', text: <>Then it is read and leads nowhere. {page('qr-code-scanner', 'Look whose address is in it')}: codes of some services {page('qr-code-no-expiration', 'are switched off')} when a trial ends.</> },
        { title: 'There is no network', text: 'In a cellar or on a train a link does not open. Codes for a Wi-Fi, a contact or a text work without one.' },
      ]} />
    </Part>
    <Part title="Before you print a thousand">
      <ol className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {BEFORE.map(({ title, text }, i) => (
          <li key={title} className="flex min-w-0 gap-3">
            <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
            <div className="min-w-0"><h3 className="font-semibold tracking-tight">{title}</h3><p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
          </li>
        ))}
      </ol>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">Codes on goods that are scanned at a till need a grade by ISO/IEC 15415. A picture cannot give one: the device for it is <Out href="https://docs.cognex.com/dmst_619/web/EN/DM475V_Manual/Content/Topics/DM475V/Calibration.htm">set by a card with known grays</Out> and brings its own light. Ask your printer for it. This page tells you beforehand what would spoil the grade.</p>
    </Part>
  </>
);
