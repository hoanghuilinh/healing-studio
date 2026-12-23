// The pages under /tools/qr-code about how a code looks: what they say besides their words (src/data/qr-pages.ts).
// The numbers are measured: see src/data/qr-measured.ts.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Case, Cases, Out, Part, Sample, Table } from '@/components/page-parts';
import { INK, Qr, Square, plain } from '@/components/qr-parts';
import { APART, LOOK_READ, ON, PAIRS } from '@/data/qr-measured';
import { drawingOf, lightness, sideOf } from '@/tools/qr-code/drawing';
import { encode } from '@/tools/qr-code/encode';
import { LOOKS } from '@/tools/qr-code/looks';
import { DEFAULTS, type Settings } from '@/tools/qr-code/settings';
import { svgOf } from '@/tools/qr-code/svg';
import { LookThumb } from '@/tools/qr-code/thumbs';

const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
/** The tool itself starts in the browser: a plain link. */
// eslint-disable-next-line @next/next/no-html-link-for-pages
const WHOLE = <a href="/tools/qr-code" className={link}>the full tool</a>;
/** A short link: few squares, and few letters in the page. */
const SITE = { words: { link: 'https://example.com' } };
const code = (set: Partial<Settings>): Settings => plain({ ...SITE, ...set });
const look = (name: string, set: Partial<Settings> = {}): Settings => ({ ...DEFAULTS, ...SITE, ...LOOKS.find((l) => l.name === name)!.set, ...set });

/** Pictures of codes, each with a number and a few words under it. */
const Shots = ({ of, className }: { of: { key: string; head: ReactNode; text: string; picture: ReactNode; ground?: CSSProperties }[]; className: string }) => (
  <ul className={`grid gap-x-4 gap-y-5 ${className}`}>
    {of.map(({ key, head, text, picture, ground }) => (
      <li key={key} className="flex min-w-0 flex-col gap-2 text-sm">
        <span aria-hidden="true" className="relative block aspect-square overflow-clip rounded-lg bg-white shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" style={ground}>{picture}</span>
        <span><strong className="font-semibold">{head}</strong><span className="block text-muted-foreground">{text}</span></span>
      </li>
    ))}
  </ul>
);

/* ---------- a look of your own ---------- */

const TELL = 'https://example.com/en/shop/spring?utm_source=flyer&utm_medium=print&utm_campaign=2027', SHORT = 'https://example.com/spring';
/** The parts of a code, each in its color. */
const PARTS: { id: string; name: string; colour: string; text: string }[] = [
  { id: 'marks', name: 'Corner marks', colour: '#D6246C', text: 'How a scanner finds the code, and which way up it is. Their corners may be round, their place and size may not change.' },
  { id: 'timing', name: 'Dotted lines', colour: '#1D3FD8', text: 'They run from mark to mark, one dark and one light, and say how large a square is. Cover nothing of them.' },
  { id: 'small', name: 'Small mark', colour: '#0E7C5A', text: 'Helps when the paper bends or the phone is held at an angle. There is one from 25 squares on, and more in large codes.' },
  { id: 'format', name: 'Next to the marks', colour: '#C2410C', text: 'How much the code can repair, and how to read it. It is there twice.' },
  { id: 'rest', name: 'All the rest', colour: INK, text: 'Your link, and what it takes to repair it. Between 7% and 30% of it may be missing.' },
];
function Anatomy() {
  const { size, dark } = encode(SHORT, 'M')!, last = size - 7, small = size - 9;
  const partOf = (x: number, y: number) => {
    if ((x < 7 && (y < 7 || y >= last)) || (y < 7 && x >= last)) return 'marks';
    if (x >= small && x < small + 5 && y >= small && y < small + 5) return 'small';
    if (x === 6 || y === 6) return 'timing';
    if ((x === 8 && (y < 9 || y >= last - 1)) || (y === 8 && (x < 9 || x >= last - 1))) return 'format';
    return 'rest';
  };
  const paths = Object.fromEntries(PARTS.map((p) => [p.id, '']));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (dark[y * size + x]) paths[partOf(x, y)] += `M${x} ${y}h1v1h-1z`;
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center">
      <svg viewBox={`-3 -3 ${size + 6} ${size + 6}`} aria-hidden="true" shapeRendering="crispEdges" className="mx-auto block w-full max-w-80 rounded-2xl bg-white shadow-[0_0_0_1px_rgb(127_127_127/0.25)]">
        {PARTS.map((p) => <path key={p.id} d={paths[p.id]} fill={p.colour} />)}
      </svg>
      <ul className="flex flex-col gap-3 text-sm">
        {PARTS.map((p) => (
          <li key={p.id} className="flex gap-3">
            <span aria-hidden="true" className="mt-1 size-3 flex-none rounded-[2px] shadow-[0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: p.colour }} />
            <span><strong className="font-semibold">{p.name}</strong><span className="block text-muted-foreground">{p.text}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
const ShapeParts = () => (
  <>
    <Part title="Twelve looks, and how well each is read" note="Of 100 pictures each. We made them like photos, good ones and bad ones, and showed them to six open-source scanners. Four of those take corner marks of any shape. The two of OpenCV want square ones, so they have a column of their own.">
      <Table label="How well each look is read" heads={['Look', 'Good photos', 'Bad photos', 'By OpenCV']} rows={LOOKS.map(({ name, set }) => [
        <span key="look" className="flex items-center gap-3"><span aria-hidden="true" className="block size-11 flex-none overflow-clip rounded-md shadow-[0_0_0_1px_rgb(127_127_127/0.25)]"><LookThumb look={set} name={`read-${set.body}-${set.size * 100}`} ink={INK} ground="#FFFFFF" /></span>{name}</span>,
        LOOK_READ[name].good, LOOK_READ[name].bad, LOOK_READ[name].openCv,
      ])} />
    </Part>
    <Part title="What makes a look hard to read">
      <Cases>
        <Case bare title="Corner marks that are no squares" text={`A scanner looks for them first, and finds nothing without them. The same dots with circles for marks were read on ${LOOK_READ.Rings.good} of 100 good photos, and with rounded squares on ${LOOK_READ.Dots.good}.`} wrong={<Square><Qr set={look('Rings')} name="rings" /></Square>} right={<Square><Qr set={look('Dots')} name="squares" /></Square>} />
        <Case bare title="Dots that are too small" text={`The space between them makes the dark parts pale, and from far away they fade. Of 100 bad photos ${LOOK_READ['Fine dots'].bad} of the look Fine dots were read, and ${LOOK_READ.Dots.bad} of the look Dots.`} wrong={<Square><Qr set={look('Fine dots')} name="fine" /></Square>} right={<Square><Qr set={look('Dots')} name="full" /></Square>} />
        <Case bare title="No room around it" text={`On something dark the marks run into what is next to them. Of 100 pictures ${ON.noRoomOnDark} were read without room, and ${ON.twoOnDark} with two squares of it. The standard asks for four.`} wrong={<span className="absolute inset-0 bg-[#17141F]"><Square><Qr set={code({ margin: 0 })} name="tight" /></Square></span>} right={<span className="absolute inset-0 bg-[#17141F]"><Square><Qr set={code({ margin: 4 })} name="roomy" /></Square></span>} />
        <Case bare title="A link that is too long" text={`Every letter takes room, and more squares in the same place are smaller ones. The left link has ${TELL.length} letters and ${encode(TELL, 'M', { raise: true })!.size} squares across, the right one ${SHORT.length} and ${encode(SHORT, 'M', { raise: true })!.size}.`} wrong={<Square><Qr set={code({ words: { link: TELL } })} name="long" /></Square>} right={<Square><Qr set={code({ words: { link: SHORT } })} name="short" /></Square>} />
      </Cases>
    </Part>
    <Part title="The parts of a code, and which may change" note="A look changes how these are drawn. Where they are and what they say stays the same.">
      <Anatomy />
    </Part>
  </>
);

/* ---------- colors ---------- */

const two = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0').toUpperCase(), gray = (v: number) => `#${two(v).repeat(3)}`;
const asLight = (hex: string) => gray(lightness(hex)), inRed = (hex: string) => gray(parseInt(hex.slice(1, 3), 16) / 255);
const Two = ({ ink, ground, second, see = (hex) => hex, name }: { ink: string; ground: string; second?: string; see?: (hex: string) => string; name: string }) => <span className="absolute inset-0" style={{ background: see(ground) }}><Square><Qr set={code({ ink: see(ink), second: second && see(second), ground: see(ground) })} name={name} /></Square></span>;
const BRAND = '#F6C445';
const ColourParts = () => (
  <>
    <Part title="Twelve pairs, and how often they were read" note="Of every 100 pictures that were read in black on white, so many still were in these colors. We made the pictures like photos, good ones and bad ones, and showed them to six open-source scanners. The cameras of phones were not among those, so try yours.">
      <Shots className="grid-cols-2 min-[26rem]:grid-cols-3 lg:grid-cols-6" of={PAIRS.map(({ name, ink, ground, of }, i) => ({ key: name, head: `${of} of 100`, text: name, picture: <Qr set={code({ ink, ground })} name={`pair-${i}`} /> }))} />
    </Part>
    <Part title="What you see, and what a scanner sees">
      <Cases>
        <Case bare labels={['For you', 'For a scanner']} title="Opposite colors, the same light" text={`Red and green could not look more different, and one is as light as the other. Of 100 pictures ${PAIRS.find((p) => p.name === 'Red on green')!.of} were read.`} wrong={<Two ink="#DC2626" ground="#16A34A" name="opposite" />} right={<Two ink="#DC2626" ground="#16A34A" see={asLight} name="opposite-gray" />} />
        <Case bare labels={['For you', 'For a scanner']} title="Yellow is almost white" text={`As the color of the squares it is too light for paper: ${PAIRS.find((p) => p.name === 'Yellow on white')!.of} of 100. As the background it is one of the best: ${PAIRS.find((p) => p.name === 'Black on yellow')!.of} of 100 with black squares.`} wrong={<Two ink="#FACC15" ground="#FFFFFF" name="yellow" />} right={<Two ink="#FACC15" ground="#FFFFFF" see={asLight} name="yellow-gray" />} />
        <Case bare labels={['In daylight', 'In red light']} title="Red squares vanish at a till" text={<>Many scanners in shops and warehouses light a code in red, and red comes back as bright as white. So <Out href="https://www.gs1uk.org/knowledge-hub/qr-codes-powered-by-gs1/what-colour-can-my-qr-code-be">GS1 advises against red and orange squares</Out>, and <Out href="https://www.keyence.com/resources/why-2d-code-reader-doesnt-work_611Q87.jsp">Keyence explains why</Out>. For a code that only phones read it does not matter.</>} wrong={<Two ink="#DC2626" ground="#FFFFFF" name="red" />} right={<Two ink="#DC2626" ground="#FFFFFF" see={inRed} name="red-light" />} />
        <Case bare labels={['Fades out', 'Dark to its end']} title="A gradient is as good as its lighter end" text="A code is read as a whole: where a corner fades, one of the three marks may be missing. Let the gradient change its color and stay dark, as the ready ones do." wrong={<Two ink="#4F2BD9" second="#F5D0FE" ground="#FFFFFF" name="fades" />} right={<Two ink="#4F2BD9" second="#0E9F8E" ground="#FFFFFF" name="stays" />} />
      </Cases>
    </Part>
    <Part title="How far apart is enough" note="Gray squares on white, from almost black to almost white. The first number is how much darker the squares are, of 100. The second is how many pictures were read of 100 that were read in black. Down to 35 nothing happens, and from there it goes fast.">
      <Shots className="grid-cols-3 sm:grid-cols-5 lg:grid-cols-9" of={APART.map(({ apart, of }) => ({ key: String(apart), head: `${apart} apart`, text: `${of} read`, picture: <Qr set={code({ ink: gray(1 - apart / 100) })} name={`apart-${apart}`} /> }))} />
    </Part>
    <Part title="When the color of your brand is too light">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {([
          ['Put it behind the squares', 'Black or another dark color on top, and it is read as well as on white. Yellow, orange, mint and light blue all work that way.', <Qr key="q" set={code({ ground: BRAND })} name="brand-behind" className="h-[82%] aspect-square" />, BRAND],
          ['Take a darker one of it', <>The button under the code keeps the color and makes it only as dark as it has to be. <Link href="/tools/color-scale" className={link}>Color scales</Link> shows all its steps.</>, <Qr key="q" set={code({ ink: '#8A5A00' })} name="brand-darker" className="h-[82%] aspect-square" />, '#FFFFFF'],
          ['Put it around the code', <>Leave the code black on white, and give the color to the card around it. The <Link href="/tools/qr-code/menu-qr-code" className={link}>page for menus</Link> makes one.</>, <span key="q" className="grid h-[82%] aspect-square place-items-center rounded-[8%]" style={{ background: BRAND }}><Qr set={code({ margin: 3 })} name="brand-around" className="size-[74%] overflow-clip rounded-[4%]" /></span>, '#FFFFFF'],
        ] as [string, ReactNode, ReactNode, string][]).map(([title, text, picture, ground]) => (
          <li key={title} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 sm:p-4">
            <span aria-hidden="true" className="grid h-40 grid-rows-[100%] place-items-center overflow-clip rounded-lg shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]" style={{ background: ground }}>{picture}</span>
            <h3 className="mt-1 font-semibold tracking-tight">{title}</h3>
            <p className="text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Part>
  </>
);

/* ---------- nothing behind it ---------- */

const PHOTO = 'url(/tools/sample-landscape.svg) center / cover', KRAFT = '#D9B98C', DARK = '#111827', STRIPES = 'repeating-linear-gradient(45deg, #111827 0 0.39rem, #F59E0B 0 0.78rem, #DC2626 0 1.17rem)';
const bare = code({ clear: true, margin: 2 }), veiled = (veil: number) => code({ veil, margin: 2 });
/** A code in the middle of what it stands on. */
const Over = ({ set, name }: { set: Settings; name: string }) => <span className="absolute inset-0 grid grid-rows-[100%] place-items-center"><Qr set={set} name={name} className="aspect-square h-[84%]" /></span>;
const Put = ({ on, ...rest }: { on: string; set: Settings; name: string }) => <span className="absolute inset-0" style={{ background: on }}><Over {...rest} /></span>;
const ClearParts = () => (
  <>
    <Part title="What may be behind it" note="Of every 100 pictures that were read on white paper, so many still were on these grounds. We made the pictures like photos, good ones and bad ones, and showed them to six open-source scanners. The cameras of phones were not among those, so try yours.">
      <Shots className="grid-cols-2 sm:grid-cols-4" of={([
        ['Brown paper', ON.kraft, KRAFT, bare], ['A strong gradient', ON.blend, 'linear-gradient(135deg, #FF7A59, #8B5CF6)', bare], ['Dots as small as the squares', ON.dots, 'radial-gradient(#9CA3AF 22%, transparent 24%) 0 0 / 0.65rem 0.65rem #FFFFFF', bare], ['A photo', ON.photo, PHOTO, bare],
        ['The photo under a white veil of 60%', ON.veil, PHOTO, veiled(0.6)], ['Dark squares on dark gray', ON.dark, '#374151', bare], ['White squares on black', ON.lightOnDark, DARK, { ...bare, ink: '#FFFFFF' }], ['White squares on the photo', ON.lightOnPhoto, PHOTO, { ...bare, ink: '#FFFFFF' }],
      ] as [string, number, string, Settings][]).map(([text, of, on, set], i) => ({ key: text, head: `${of} of 100`, text, ground: { background: on }, picture: <Over set={set} name={`on-${i}`} /> }))} />
    </Part>
    <Part title="On a picture, without hiding it">
      <Cases>
        <Case bare title="Lay a veil between them" text={`White you can see through: the photo stays, and the squares stand out from it. At 60% it was read as often as on paper, without it ${ON.photo} times of 100.`} wrong={<Put on={PHOTO} set={bare} name="no-veil" />} right={<Put on={PHOTO} set={veiled(0.6)} name="veil" />} />
        <Case bare title="A busy pattern needs more of it" text={`Stripes and dots as wide as the squares look like squares. Under 40% white ${ON.patternWith40} of 100 were read, and under 80% as many as on paper.`} wrong={<Put on={STRIPES} set={veiled(0.4)} name="thin" />} right={<Put on={STRIPES} set={veiled(0.8)} name="thick" />} />
        <Case bare title="Leave room on the white" text={`A white square that ends where the code ends does not help: ${ON.plateWithoutRoom} of 100. Two squares of room on each side are enough, and four are what the standard asks for.`} wrong={<Put on={PHOTO} set={code({ margin: 0 })} name="no-room" />} right={<Put on={PHOTO} set={code({ margin: 2 })} name="room" />} />
        <Case bare title="On a page that turns dark" text="Many websites and email programs have a dark theme, and dark squares without a background vanish there. Give the code its own light ground on a screen." wrong={<Put on="#18181B" set={bare} name="night" />} right={<Put on="#18181B" set={code({ margin: 3 })} name="day" />} />
      </Cases>
    </Part>
    <Part title="When the code already has a white background" note="Making it again is the cleanest way. If you cannot, let what lies under it swallow the white.">
      <Cases>
        <Sample title="In CSS" text="White multiplied by a color is that color, and black stays black. It works on anything light. On something dark the squares go too." code={'.qr-code {\n  mix-blend-mode: multiply;\n}'} className="h-40 bg-[#D9B98C]"><span className="absolute inset-0 grid grid-rows-[100%] place-items-center"><Qr set={code({ margin: 1 })} name="multiply" className="aspect-square h-[84%] mix-blend-multiply" /></span></Sample>
        <li className="row-span-4 flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 [--background:var(--card)] sm:p-4">
          <h3 className="font-semibold tracking-tight">In other programs</h3>
          <Table label="The same in other programs" heads={['In', 'Do this']} rows={[
            ['Figma', 'Blend mode of the layer: Multiply'], ['Photoshop', 'Blend mode of the layer: Multiply'], ['Illustrator', 'Transparency: Multiply. An SVG has its background as a shape of its own: delete it'], ['PowerPoint', 'Picture Format, Color, Set Transparent Color, then a press on the white'],
          ]} />
        </li>
      </Cases>
    </Part>
  </>
);

/* ---------- as an SVG ---------- */

const FILE = code({ words: { link: 'https://healingstudio.vercel.app' } }), DRAWN = drawingOf('https://healingstudio.vercel.app', FILE)!;
/** The same code as a picture of 1 bit, `per` pixels for a square: what a small PNG looks like when it is made larger. */
function bitmap(per: number): string {
  const { code: { size, dark } } = DRAWN, side = (size + 8) * per, row = Math.ceil(side / 32) * 4, bytes = new Uint8Array(62 + row * side), view = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]);
  ([[2, bytes.length], [10, 62], [14, 40], [18, side], [22, side], [34, row * side], [46, 2]] as const).forEach(([at, v]) => view.setUint32(at, v, true));
  view.setUint16(26, 1, true);
  view.setUint16(28, 1, true);
  bytes.set([0xff, 0xff, 0xff, 0, 0x1f, 0x14, 0x17, 0], 54);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const cx = Math.floor(x / per) - 4, cy = Math.floor(y / per) - 4;
    if (cx >= 0 && cy >= 0 && cx < size && cy < size && dark[cy * size + cx]) bytes[62 + (side - 1 - y) * row + (x >> 3)] |= 128 >> (x & 7);
  }
  return `url("data:image/bmp;base64,${btoa(String.fromCharCode(...bytes))}")`;
}
/** A corner of the code, so large that its edges can be seen. */
const Corner = ({ children, style }: { children?: ReactNode; style?: CSSProperties }) => <span className="absolute -top-8 -left-8 block size-[31rem] [&>svg]:block [&>svg]:size-full" style={style}>{children}</span>;
/** Each square by itself, as many programs write a code. */
const Apart = () => {
  const { size, dark } = DRAWN.code, side = size + 8;
  return <svg viewBox={`0 0 ${side} ${side}`} fill={INK}>{Array.from(dark, (on, i) => (on && i % size < 14 && i < size * 12 ? <rect key={i} x={4 + (i % size)} y={4 + Math.floor(i / size)} width="1" height="1" /> : null))}</svg>;
};
/** A code as programs for drawing show one: outlines with their points on one side, and what they are filled with on the other. */
export function Drawn({ className }: { className: string }) {
  const set = code({}), { code: { size }, body, marks } = drawingOf(SITE.words.link, set)!, half = size * 0.52, blue = '#1D4ED8';
  const points = [0, 1, 2].flatMap((n) => [[n, n], [7 - n, n], [7 - n, 7 - n], [n, 7 - n]]);
  return (
    <svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} className={className}>
      <clipPath id="drawn-left"><path d={`M-1-1h${half + 1}v${size + 2}H-1z`} /></clipPath>
      <clipPath id="drawn-right"><path d={`M${half}-1h${size - half + 1}v${size + 2}H${half}z`} /></clipPath>
      <path d={body + marks} fill={INK} clipPath="url(#drawn-right)" />
      <path d={body + marks} fill={blue} fillOpacity="0.1" stroke={blue} strokeWidth="0.14" clipPath="url(#drawn-left)" />
      {[0, size - 7].flatMap((down) => points.map(([x, y]) => <path key={`${x} ${y + down}`} d={`M${x - 0.32} ${y + down - 0.32}h.64v.64h-.64z`} fill="#FFFFFF" stroke={blue} strokeWidth="0.14" />))}
    </svg>
  );
}
const PIXELS = sideOf(DRAWN, FILE) * 3;
const SvgParts = () => (
  <>
    <Part title="Where it opens">
      <Table label="Programs that take the file" heads={['In', 'How', 'Good to know']} rows={[
        ['Figma', 'Copy SVG above and paste it, or drop the file on the canvas', <>It becomes <Out href="https://help.figma.com/hc/en-us/articles/360040028034-Add-images-and-videos-to-designs">a layer you can edit</Out>, not an image</>],
        ['Illustrator', 'File, Open or Place', <>SVG is among the formats that it <Out href="https://helpx.adobe.com/illustrator/desktop/get-started/learn-the-basics/supported-file-formats-in-illustrator.html">opens and saves</Out></>],
        ['InDesign', 'File, Place', <Out key="id" href="https://helpx.adobe.com/indesign/using/import-svg-files.html">Adobe shows how</Out>],
        ['Word, PowerPoint, Excel', 'Insert, Pictures, This Device', <>Convert to Shape makes its parts editable. <Out href="https://support.microsoft.com/en-us/topic/69f29d39-194a-4072-8c35-dbe5e7ea528c">Microsoft shows how</Out></>],
        ['Canva', 'Uploads, Upload files', <>Up to 3 MB, and better without a gradient, <Out href="https://www.canva.com/help/upload-formats-requirements/">says Canva</Out></>],
        ['Cricut Design Space', 'Upload, Upload image', <>It is <Out href="https://help.cricut.com/hc/articles/4408544848407">a cut file there</Out>. Turn the background off first</>],
        ['Google Sheets', 'Not at all', <><Out href="https://support.google.com/docs/answer/9224754">PNG, JPG or GIF only</Out>. Take the PNG for Docs and Slides too</>],
      ]} />
    </Part>
    <Part title="Not every SVG is a good one">
      <Cases>
        <Case bare title="One shape, no hairlines" text="Some generators write each square by itself. Where two of them meet between two pixels, a thin light line shows. Here all the squares of one color are one shape." wrong={<Corner><Apart /></Corner>} right={<Corner><span className="block size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svgOf(DRAWN, FILE, { sign: undefined, name: 'whole' }) }} /></Corner>} />
        <Case bare labels={[`A PNG of ${PIXELS} pixels`, 'The SVG']} title="Drawn, not enlarged" text="Both are the same corner of the same code, made as large. A PNG has to guess what is between its pixels. A drawing has none to begin with." wrong={<Corner style={{ background: `${bitmap(3)} 0 0 / 100% 100%` }} />} right={<Corner><span className="block size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svgOf(DRAWN, FILE, { sign: undefined, name: 'drawn' }) }} /></Corner>} />
      </Cases>
    </Part>
    <Part title="On a web page">
      <Cases>
        <Sample title="Make it a link too" text="Nobody can scan the phone in their own hand. Whoever reads the page on one can press the code instead." code={'<a href="https://example.com/menu">\n  <img src="menu-qr-code.svg" width="200" height="200"\n    alt="QR code: our menu at example.com/menu">\n</a>'}><Square><Qr set={code({})} name="press" /></Square></Sample>
        <Sample title="Large on paper, small on the screen" text="A page that people print can show the code at its true size there. In print a centimeter is a centimeter." code={'.qr-code { width: 8rem; }\n\n@media print {\n  .qr-code { width: 3cm; }\n}'} className="h-40 bg-[#E8ECF4] text-[#17141F]">
          <span className="absolute inset-y-3 left-1/2 flex aspect-[1/1.3] -translate-x-1/2 flex-col gap-[6%] bg-white p-[5%] shadow-md">{[88, 100, 94, 60].map((w) => <span key={w} className="block h-[3%] rounded-full bg-current opacity-20" style={{ width: `${w}%` }} />)}<Qr set={code({ margin: 0 })} name="paper" className="mt-auto ml-auto aspect-square w-[48%]" /></span>
        </Sample>
      </Cases>
    </Part>
    <Part title="SVG, PNG, PDF or EPS?" note="For print, hand over a drawing: SVG, PDF or EPS. For a screen, a picture made of pixels is fine.">
      <Table label="Files for a code" heads={['File', 'Take it for', 'Look out for']} rows={[
        ['SVG', 'Print, logos and layouts, websites, cutting and engraving', 'Chats and most social networks do not take it'],
        ['PNG', 'Slides, documents, chats, posts', 'Never enlarge it. Take one with more pixels instead'],
        ['PDF', 'A print shop, or a page that is ready to print', <>Put the code on a card in {WHOLE}, press Print and save it as a PDF</>],
        ['EPS', 'Only if somebody asks for it', <>An old format: <Out href="https://support.microsoft.com/office/a069d664-4bcf-415e-a1b5-cbb0c334a840">Office does not open it any more</Out>. Illustrator and Inkscape save an SVG as one</>],
        ['JPG', 'Nothing here', 'It blurs hard edges, and it has no see-through parts'],
      ]} />
    </Part>
  </>
);

/** What stands on each page between the maker and the steps. */
export const STYLE_PARTS: Record<string, () => ReactNode> = { 'custom-qr-code': ShapeParts, 'colored-qr-code': ColourParts, 'transparent-qr-code': ClearParts, 'svg-qr-code': SvgParts };
