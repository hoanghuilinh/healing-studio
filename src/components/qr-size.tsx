// The page under /tools/qr-code about how large a code has to be: what it says besides its words (src/data/qr-pages.ts).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Out, Part, Table, ring } from '@/components/page-parts';
import { Qr, Tips, plain } from '@/components/qr-parts';
import { PIXELS_READ } from '@/data/qr-measured';
import { printed } from '@/tools/qr-code/check';
import { drawingOf, sideOf } from '@/tools/qr-code/drawing';
import { grayUrl, seenBy } from '@/tools/qr-code/seen';
import type { Settings } from '@/tools/qr-code/settings';
import { reachOf, sayFar, sayWide } from '@/tools/qr-code/sizes';
import { svgOf } from '@/tools/qr-code/svg';
import { said } from '@/tools/qr-code/words';

const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const made = (some: Partial<Settings>) => { const set = plain(some); return { set, drawing: drawingOf(said(set, '').text, set)! }; };
const SHORT = made({ words: { link: 'https://example.com/menu' } }), TAGS = made({ words: { link: 'https://example.com/menu?utm_source=flyer&utm_medium=print&utm_campaign=spring' } });
const PERSON = { first: 'Mai', last: 'Tran', tel: '+44 7700 900123' }, CONTACT = made({ kind: 'contact', words: { ...PERSON, role: 'Architect', company: 'Lotus Studio', mail: 'mai@example.com' } }), NUMBER = made({ kind: 'contact', words: PERSON });
const across = ({ drawing }: typeof SHORT) => drawing.code.size, wide = ({ drawing, set }: typeof SHORT, metres: number) => sayWide(printed(drawing, set, metres));

/** For the links between the pages: a code on a ruler, three centimeters wide. */
export function Measured({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 132 140" className={className}>
      <g transform="translate(16 2)"><rect width="100" height="100" rx="3" fill="#FFFFFF" /><g dangerouslySetInnerHTML={{ __html: svgOf(SHORT.drawing, SHORT.set, { sign: undefined, name: 'thumb-size', width: 100 }) }} /></g>
      <rect y="108" width="132" height="31" rx="3" fill="#FACC15" />
      <path d={Array.from({ length: 31 }, (_, i) => `M${+(16 + (i * 100) / 30).toFixed(2)} 108v${i % 10 ? (i % 5 ? 6 : 9) : 13}`).join('')} stroke="#17141F" strokeWidth="0.9" />
      {[0, 1, 2, 3].map((n) => <text key={n} x={16 + (n * 100) / 3} y="133" fontSize="10" fontWeight="600" fill="#17141F" textAnchor="middle">{n}</text>)}
    </svg>
  );
}

const PLACES: [place: string, metres: number][] = [
  ['Business card, label', 0.2], ['Flyer, letter, book', 0.3], ['Menu or sign on a table', 0.4], ['Package on a shelf', 0.6], ['Poster in a hallway', 1], ['Shop window, from the sidewalk', 2],
  ['Banner at a fair, TV on the wall', 3], ['Slide, from the back of a room', 6], ['Slide in a large hall', 15], ['Billboard across the road', 20],
];
/** What the corner of one code comes to in a camera. */
const SHOWN = PIXELS_READ.filter((p) => [2, 2.5, 3, 4].includes(p.each));

export const SizeParts = () => (
  <>
    <Part title="How wide for which place" note="For somebody who holds a phone in the hand and does not zoom in. The widths count the white room around the code.">
      <Table label="Widths by place" heads={['Where it is', 'Read from', `A short link, ${across(SHORT)} squares`, `A link with tags, ${across(TAGS)}`, `A contact, ${across(CONTACT)}`]}
        rows={PLACES.map(([place, metres]) => [place, sayFar(metres), ...[SHORT, TAGS, CONTACT].map((c) => wide(c, metres))])} />
    </Part>
    <Part title="A tenth of the way, and why" note={<>The rule that everybody repeats says that a code should be a tenth as wide as people are far away. It comes from the camera. A phone held upright sees a strip about as wide as it is far away, and hands the scanner about 1,080 pixels across it. Of a code a tenth as wide that is 108 pixels, or 4.3 for each of 25 squares. With more squares there is less for each, and the code has to grow.</>}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4">
        {SHOWN.map(({ each, others }) => (
          <li key={each} className="flex min-w-0 flex-col gap-1">
            {/* A picture of its own, made here: there is nothing to load. */}
            <img src={grayUrl(seenBy(SHORT.drawing, SHORT.set.margin, each, 36), 36)} alt="" width={36} height={36} className={`aspect-square w-full rounded-2xl [image-rendering:pixelated] ${ring}`} />
            <h3 className="mt-1 text-sm font-semibold">{each} pixels a square</h3>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">{Math.min(...others)} to {Math.max(...others)} of 100</strong> pictures read</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">That is what six open-source scanners made of 300 pictures of each kind, of ten different codes, as a phone has them while it looks for one: tilted, a little blurred, noisy. From 4 pixels on, more hardly help. <Link href="/tools/qr-code/qr-code-scanner" className={link}>Our own scanner</Link> reads all of them from 2 on.</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Not every app gives them that many. The usual building block for cameras on Android hands over <Out href="https://developer.android.com/media/camera/camerax/configuration">480 across</Out> unless the app asks for more. With such an app people come twice as near, or you print the code twice as wide.</p>
    </Part>
    <Part title="More squares, less reach" note="Three codes, each printed 5 cm wide. The more there is in one, the smaller its squares are, and the nearer people have to come.">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {([[SHORT, 'A short link', 'example.com/menu'], [TAGS, 'The same with three tags', <>?utm_source=flyer<wbr />&amp;utm_medium=print<wbr />&amp;utm_campaign=spring</>], [CONTACT, 'A whole contact', 'Name, role, company, phone and email']] as [typeof SHORT, string, ReactNode][]).map(([c, title, text], i) => (
          <li key={title} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border p-3 sm:p-4">
            <Qr set={c.set} name={`reach-${i}`} className={`mx-auto aspect-square w-full max-w-56 overflow-clip rounded-lg ${ring}`} />
            <h3 className="font-semibold tracking-tight">{title}</h3>
            <p className="text-sm wrap-anywhere text-muted-foreground">{text}</p>
            <p className="mt-auto text-sm text-muted-foreground">{across(c)} squares across, read from <strong className="font-semibold text-foreground">{sayFar(reachOf(c.drawing, c.set, 5).well)}</strong></p>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <Tips tips={[
          { title: 'Cut the link', text: <>What follows the question mark is often there for statistics only. One tag is enough to tell a poster from a flyer: example.com/menu?from=poster.</> },
          { title: 'Take a shorter address', text: <>Put example.com/m in the code and send people on from there, <Link href="/tools/qr-code/qr-code-no-expiration" className={link}>on your own site</Link>.</> },
          { title: 'Leave lines out', text: `A contact with a name and a number has ${across(NUMBER)} squares across in place of ${across(CONTACT)}. The rest can be on your website.` },
        ]} />
      </div>
    </Part>
    <Part title="When a larger one does not help">
      <Tips tips={[
        { title: 'The dots of a printer', text: <>A square needs <Out href="https://www.qrcode.com/en/howto/cell.html">four dots or more</Out>, says the company that invented the code. On a label printer with 203 dots to the inch that is half a millimeter: {(sideOf(CONTACT.drawing, CONTACT.set) * 0.05).toFixed(1)} cm for the contact above.</> },
        { title: 'Too near to be sharp', text: <>The main camera of an iPhone 12 Pro Max sees sharply <Out href="https://developer.apple.com/videos/play/wwdc2021/10047/">from 15 cm on</Out>, some later ones from 20. Whoever goes nearer to a tiny code gets a blur, and not a larger code.</> },
        { title: 'A small picture on the wall', text: `On a slide only the width on the wall counts. From the back of a room 6 m deep a short link needs ${wide(SHORT, 6)}: a third of a picture 2.4 m wide. Give it a slide of its own.` },
      ]} />
    </Part>
  </>
);
