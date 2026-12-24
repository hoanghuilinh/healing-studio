// The page under /tools/qr-code about the four levels of repair: the picture for its links, and what it says besides its words (src/data/qr-pages.ts).
import type { ReactNode } from 'react';
import { Out, Part, Table } from '@/components/page-parts';
import { INK, Tips, page, plain } from '@/components/qr-parts';
import { HIDDEN, STANDS } from '@/data/qr-measured';
import { Covers } from '@/tools/qr-code/covers';
import { drawingOf } from '@/tools/qr-code/drawing';
import { BLOCKS, LEVELS, REPAIR, encode, frameOf, type Code, type Level } from '@/tools/qr-code/encode';
import { HARMS } from '@/tools/qr-code/harms';
import { plainPath } from '@/tools/qr-code/shapes';
import { reachOf, sayFar } from '@/tools/qr-code/sizes';


const TEXT = 'https://example.com/spring-fair', SPARE = '#EA580C', MARK = '#A1A1AA', TAPE = '#FACC15';
/** The level by itself: the tool takes a higher one where that costs nothing. */
const codeAt = (level: Level, text = TEXT) => encode(text, level, { raise: false })!;
/** Its words begin with those of the text, and end with those for repair. */
const plainWords = ({ version, level, block }: Pick<Code, 'version' | 'level' | 'block'>) => block.length - REPAIR[level][version - 1] * BLOCKS[level][version - 1];

/** Squares in several colors, each a path of its own. */
const Squares = ({ size, layers, room = 4, children, className = 'block size-full' }: { size: number; layers: { fill: string; on: (at: number) => boolean }[]; room?: number; children?: ReactNode; className?: string }) => (
  <svg viewBox={`${-room} ${-room} ${size + room * 2} ${size + room * 2}`} aria-hidden="true" className={`forced-color-adjust-none ${className}`}>
    <path d={`M${-room} ${-room}h${size + room * 2}v${size + room * 2}h${-size - room * 2}z`} fill="#FFFFFF" />
    {layers.map(({ fill, on }) => <path key={fill} d={plainPath(size, on)} fill={fill} />)}
    {children}
  </svg>
);
/** What a code is made of. */
function Made({ code }: { code: Code }) {
  const { size, dark, word } = code, text = plainWords(code);
  return <Squares size={size} layers={[{ fill: MARK, on: (i) => dark[i] === 1 && word[i] < 0 }, { fill: INK, on: (i) => dark[i] === 1 && word[i] >= 0 && word[i] < text }, { fill: SPARE, on: (i) => dark[i] === 1 && word[i] >= text }]} />;
}
const Shot = ({ children }: { children: ReactNode }) => <span aria-hidden="true" className="block aspect-square overflow-clip rounded-xl shadow-[0_0_0_1px_rgb(127_127_127/0.25)]">{children}</span>;

/** For the links between the pages and for sharing: a code that has seen a lot. */
export function Spoiled({ className }: { className: string }) {
  const { size, dark } = codeAt('H');
  return (
    <span className={`relative block aspect-square overflow-clip rounded-[3%] bg-white shadow-lg ${className}`}>
      <Squares size={size} layers={[{ fill: INK, on: (i) => dark[i] === 1 }]} />
      <Covers of={[...HARMS[1].covers, ...HARMS[2].covers, ...HARMS[5].covers]} />
    </span>
  );
}

const NAMES: Record<Level, { name: string; of: number; for: string; why: string }> = {
  L: { name: 'Low', of: 7, for: 'Slides, screens, long texts', why: 'Nothing covers it there, and its squares are the largest.' },
  M: { name: 'Medium', of: 15, for: 'Menus, flyers, posters, cards', why: 'It stands dust, a crease and a scratch, and is read from afar.' },
  Q: { name: 'Quartile', of: 25, for: 'Packages, tools, stickers, signs outdoors', why: 'Rain, grease and hands wear it off little by little.' },
  H: { name: 'High', of: 30, for: 'A large logo in the middle', why: 'You cover a part of it on purpose, and dirt comes on top.' },
};
/** What the page has to try, with how many of 100 pictures were read. */
const STOOD: [name: string, of: readonly number[]][] = [
  ['Nothing', STANDS.none], ['Nothing, but far away', STANDS.far], ...HARMS.filter((h) => h.id !== 'none').map((h): [string, readonly number[]] => [h.label, STANDS[h.id]]),
];
const FOUR = LEVELS.map((id) => {
  const code = codeAt(id), set = plain({ repair: id });
  return { id, code, spare: code.block.length - plainWords(code), far: sayFar(reachOf(drawingOf(TEXT, set)!, set, 5).well) };
});

/** Something light over a part of a code, and how many of 100 pictures are still read. The parts are those that were measured. */
const TAPED = codeAt('Q'), N = TAPED.size;
const LOST: { title: string; left: number; text: string; at: [x: number, y: number, w: number, h: number] }[] = [
  { title: 'A corner of a mark', left: HIDDEN.corner, text: 'Three by three squares are enough.', at: [0, 0, 3, 3] },
  { title: 'Most of a mark', left: HIDDEN.most, text: 'What is left no longer looks like one.', at: [0, 0, 4, 4] },
  { title: 'A line through a mark', left: HIDDEN.across, text: 'Scanners look for dark, light, dark along a line just there.', at: [0, 3, 7, 1] },
  { title: 'The small mark', left: HIDDEN.small, text: 'It says how much the code is tilted.', at: [N - 9, N - 9, 5, 5] },
  { title: 'A dotted line', left: HIDDEN.dotted, text: 'Two of the six count the squares there.', at: [8, 5, N - 16, 2] },
  { title: 'As much in the middle', left: HIDDEN.elsewhere, text: 'Here only words are lost, and they are put right.', at: [(N - 5) / 2, (N - 5) / 2, 5, 5] },
];

/** How each level begins the ninth row. */
const TELL: Record<Level, string> = { L: 'Dark, dark', M: 'Dark, light', Q: 'Light, dark', H: 'Light, light' };

const CUT = codeAt('H'), HUES = ['#1D3FD8', '#D6246C', '#0E7C5A', '#C2410C'], PALE = ['#D9E0FF', '#FFDCEB', '#D3F1E5', '#FFE4D3'];
const SIZES = [1, 2, 3, 4, 5, 6, 8, 10];

export const RepairParts = () => (
  <>
    <Part title="The four levels" note={<>One link at each of them. Gray is what a scanner finds the code by, black is the link, and <strong className="font-semibold text-foreground">orange is what it carries along for repair</strong>.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-4">
        {FOUR.map(({ id, code, spare, far }) => (
          <li key={id} className="flex min-w-0 flex-col gap-1">
            <Shot><Made code={code} /></Shot>
            <h3 className="mt-1.5 font-semibold tracking-tight">{id}, {NAMES[id].name.toLowerCase()}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">Puts about <strong className="font-semibold text-foreground">{NAMES[id].of} of 100</strong> words right. {spare} of its {code.block.length} are there for that. {code.size} squares across: 5 cm wide it is read from {far}.</p>
          </li>
        ))}
      </ul>
    </Part>
    <Part title="What each of them stood" note={<>Everything that you can try above, over codes that are all equally wide. A program made pictures of them as phones do, six open-source scanners looked at those, and so many of 100 were read. <strong className="font-semibold text-foreground">Q stood as much as H</strong>, and is read from further away, as its squares are larger.</>}>
      <Table label="Pictures read at each level" heads={['What is on it', ...LEVELS.map((id) => `${id}, ${NAMES[id].of}%`)]} rows={STOOD.map(([name, all]) => [name, ...all.map((v) => (v < 100 ? Math.min(99, Math.round(v)) : 100))])} />
    </Part>
    <Part title="Which one to take" note={<>The lowest that stands what will happen to the code. More repair means more squares, and in the same width they are smaller. <Out href="https://www.qrcode.com/en/about/error_correction.html">The company that invented the code</Out> says that most take M, that Q and H are for factories where codes get dirty, and L for clean places and a lot of data.</>}>
      <Table label="Levels and what they are good for" heads={['Level', 'Take it for', 'Because']} rows={LEVELS.map((id) => [`${id}, ${NAMES[id].name.toLowerCase()}`, NAMES[id].for, NAMES[id].why])} />
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">Sometimes a higher one costs nothing. Codes grow by four squares at a time, and what is left over in between is filled up with nothing. The link above has {FOUR[1].code.size} squares with M and with Q alike, so Q is a gift. The full tool takes such gifts by itself, unless you set the level.</p>
    </Part>
    <Part title="What no level brings back" note={<>Repair is for the words. What a scanner finds the code by has none, and a small thing over it does more harm than a large one elsewhere. Here is something light over a code of level Q, and how many of 100 pictures are still read.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4">
        {LOST.map(({ title, left, text, at: [x, y, w, h] }) => (
          <li key={title} className="flex min-w-0 flex-col gap-1">
            <Shot><Squares size={N} layers={[{ fill: INK, on: (i) => TAPED.dark[i] === 1 }]}><rect x={x} y={y} width={w} height={h} fill={TAPE} /></Squares></Shot>
            <h3 className="mt-1.5 font-semibold tracking-tight">{title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground"><strong className="font-semibold text-foreground">{left} of 100.</strong> {text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">The same six scanners, with 144 pictures of each. 100 stands for as many as they read of the whole code. The scanners in phones were not among them. If it has happened to yours: {page('damaged-qr-code', 'our reader for damaged codes')} goes on when one of the three marks is gone.</p>
    </Part>
    <Part title="See the level of any code" note={<>Below the corner mark at the top left is a light row. The row under that begins with two squares that tell the level, in every code there is. Or {page('qr-code-scanner', 'choose a picture of it')}, and our scanner says it.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-4">
        {LEVELS.map((id) => {
          const { size, dark } = codeAt(id);
          return (
            <li key={id} className="flex min-w-0 flex-col gap-1">
              <Shot><svg viewBox="-2 -0.5 13 13" className="block size-full bg-white forced-color-adjust-none"><path d={plainPath(size, (i) => dark[i] === 1 && Math.floor(i / size) < 13 && i % size < 12)} fill={INK} /><rect x="-0.3" y="7.7" width="2.6" height="1.6" rx="0.4" fill="none" stroke={SPARE} strokeWidth="0.45" /></svg></Shot>
              <h3 className="mt-1.5 font-semibold tracking-tight">{TELL[id]}: {id}</h3>
            </li>
          );
        })}
      </ul>
    </Part>
    <Part title="How it puts words right">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center">
        <Squares size={CUT.size} className="mx-auto block w-full max-w-80 rounded-2xl shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" layers={[
          { fill: MARK, on: (i) => CUT.dark[i] === 1 && CUT.word[i] < 0 },
          ...HUES.flatMap((fill, b) => [{ fill: PALE[b], on: (i: number) => CUT.dark[i] === 0 && CUT.word[i] >= 0 && CUT.block[CUT.word[i]] === b }, { fill, on: (i: number) => CUT.dark[i] === 1 && CUT.word[i] >= 0 && CUT.block[CUT.word[i]] === b }]),
        ]} />
        <div className="flex max-w-xl flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <p>The text is cut into words of eight squares each. To them come words for repair, and two of those put one wrong word right, wherever it is. That is why the levels end at 30 of 100: with H nearly two of three words are there only for that.</p>
          <p>A larger code is cut into blocks, and each of them has to get by with what it has. In the picture the words of each block have a color. They lie in turns, so that a blot takes a few from every block and not many from one.</p>
          <p>One wrong square spoils its whole word, and seven more in the same word cost nothing. So a single large blot does less harm than the same ink in many small drops.</p>
        </div>
      </div>
    </Part>
    <Part title="How much fits" note="Letters that a link may have, for each size and level. Capitals and numbers take less room, so with those there is more.">
      <Table label="Letters by size and level" heads={['Squares across', ...LEVELS.map((id) => `${id}, ${NAMES[id].of}%`)]} rows={SIZES.map((v) => [`${v * 4 + 17}`, ...LEVELS.map((id) => (frameOf(v).free.length >> 3) - REPAIR[id][v - 1] * BLOCKS[id][v - 1] - (v < 10 ? 2 : 3))])} />
      <div className="mt-4">
        <Tips tips={[
          { title: 'Fewer letters, more repair', text: 'A link with 20 letters fits into 25 squares even at level Q. With 40 it takes 33. What you cut from the link you can spend on repair.' },
          { title: 'Cover it with foil', text: 'A clear, matte one keeps ink, rain and scratches off the squares, and they stay as large as they are.' },
          { title: 'Print two', text: <>Where people tear and scratch, a second code on the other side is still there when the first one is gone. {page('bulk-qr-code-generator', 'Print a page of them')} at once.</> },
        ]} />
      </div>
    </Part>
  </>
);
