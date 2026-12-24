// The page under /tools/qr-code for codes that something has happened to: the label it begins with, and what it says besides its words (src/data/qr-pages.ts).
import type { ReactNode } from 'react';
import { Part, Table, ring } from '@/components/page-parts';
import { Halves, Tips, page } from '@/components/qr-parts';
import { DAMAGE_READ, GONE } from '@/data/qr-measured';
import { WORN, WORN_CODE } from '@/data/qr-sample';
import { encode } from '@/tools/qr-code/encode';
import { meaningOf } from '@/tools/qr-code/meaning';
import type { Shown } from '@/tools/qr-code/scanner';
import { drawnAnew } from '@/tools/qr-code/traced';

const CODE = encode(WORN_CODE.text, WORN_CODE.level, { raise: false })!, { size } = CODE, shapes = drawnAnew(CODE);
/** What the page begins with, as if somebody had chosen it: seen from straight above, with just the room around it that a code has. */
export const WORN_SHOWN: Shown = { ...WORN, sample: true, found: [{ ...WORN_CODE, size, meaning: meaningOf(WORN_CODE.text), traced: { ...shapes, mended: WORN_CODE.mended, mirrored: false, flat: WORN.src } }] };

/** For the links between the pages and for sharing: on the left what is left of it, on the right the whole one. */
export const Rescued = () => <Halves src={WORN.src} size={size} shapes={shapes} name="worn" />;

const BEFORE: { title: string; text: ReactNode }[] = [
  { title: 'Lay the pieces together', text: 'Torn in two, a code is still read when the halves lie against each other. A gap as wide as one of its squares does no harm.' },
  { title: 'Flat, and from above', text: 'Smooth it out and hold the phone right over it. Go close, until the code fills most of the picture, and keep a little of what is around it.' },
  { title: 'Even light, no flash', text: 'By a window every square gets the same light. A flash burns a white spot into shiny paper, and what lies in it is gone as well.' },
  { title: 'Wipe, do not scratch', text: 'Dust and mud come off with a soft cloth. A sticker may stay where it is when the print would come off with it.' },
  { title: 'Leave the pen away', text: 'Do not fill in squares by guessing. A piece that is wrong costs the code twice as much as one that is plainly gone.' },
  { title: 'Take more than one', text: 'Another angle, another light. What a lamp hides in the first picture may be there in the second.' },
];
const OWN: { title: string; text: ReactNode }[] = [
  { title: 'Put a whole one over it', text: <>Take the file from here. It is the same code, so everything that led to the old one stays as it is. Mind {page('qr-code-size', 'how wide it has to be')} for the place where people stand.</> },
  { title: 'Give the next one more to repair with', text: <>Levels Q and H stand most of what happens to a label. {page('qr-code-error-correction', 'Spill ink on a code')} and see what each of the four takes.</> },
  { title: 'Look at it before you print', text: <>{page('qr-code-checker', 'The checker')} says what others may stumble over: pale colors, no room around it, something on a corner square.</> },
];

export const DamagedParts = () => (
  <>
    <Part title="What it still reads" note={<>Ten codes at level M, the usual one. Eight things happened to them, each time in another place, and a camera made of arithmetic took {DAMAGE_READ[0].of} pictures of every kind. This page looked at them, and so did six open-source scanners. The cameras of phones were not among those.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4">
        {DAMAGE_READ.map(({ name, here, others }, i) => (
          <li key={name} className="flex min-w-0 flex-col gap-1">
            <span aria-hidden="true" className={`relative block aspect-square overflow-clip rounded-2xl ${ring}`}><img src="/tools/sample-damage.webp" alt="" width={1280} height={640} loading="lazy" className="absolute h-[200%] w-[400%] max-w-none" style={{ left: `${(i % 4) * -100}%`, top: `${Math.floor(i / 4) * -100}%` }} /></span>
            <h3 className="mt-1 text-sm font-semibold">{name}</h3>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">{here} of 100</strong> read here, {Math.max(...others) ? `${Math.min(...others)} to ${Math.max(...others)}` : 'none'} by the others</p>
          </li>
        ))}
      </ul>
    </Part>
    <Part title="How much may be gone" note="A code carries spare words, more or fewer by its repair level. With all three corner squares there, so much of it may be missing in one piece, and nine of ten pictures are still read.">
      <Table label="What each level stands" heads={['Level', 'Made to repair', 'Read here', 'By the best of the others']} rows={GONE.map(({ level, repairs, here, others }) => [level, `${repairs} of 100 words`, `Up to ${here} of 100 squares gone`, `Up to ${others} of 100`])} />
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Why that is more: for every wrong word a scanner spends two spare ones, one to find out which it is and one to put it right. Here the page looks at the picture first. Where there is only paper, ink or table, the words that stood there are known to be gone, and each costs one spare word.</p>
    </Part>
    <Part title="Before you take the picture"><Tips tips={BEFORE} /></Part>
    <Part title="When the code is your own"><Tips tips={OWN} /></Part>
  </>
);
