// The page under /tools/qr-code that turns a picture of a code into a drawing: the picture it begins with, and what it says besides its words (src/data/qr-pages.ts).
import type { ReactNode } from 'react';
import { Out, Part, Table, ring } from '@/components/page-parts';
import { Tips, page } from '@/components/qr-parts';
import { REDRAWN } from '@/data/qr-measured';
import { MAIL, MAIL_CODE, MAIL_TRACED } from '@/data/qr-sample';
import { encode } from '@/tools/qr-code/encode';
import { meaningOf } from '@/tools/qr-code/meaning';
import type { Shown } from '@/tools/qr-code/scanner';
import { ROOM, drawnAnew } from '@/tools/qr-code/traced';

/* ---------- the picture that it begins with ---------- */

const CODE = encode(MAIL_CODE.text, 'M')!, { size } = CODE, shapes = drawnAnew(CODE);
/** What the page begins with, as if somebody had chosen it: small and saved twice, as pictures come by mail. */
export const MAIL_SHOWN: Shown = { ...MAIL, sample: true, found: [{ ...MAIL_CODE, size, meaning: meaningOf(MAIL_CODE.text), traced: { ...shapes, mended: 0, mirrored: false, flat: MAIL.src } }] };

const Sharp = ({ className }: { className: string }) => <svg viewBox={`${-ROOM} ${-ROOM} ${size + ROOM * 2} ${size + ROOM * 2}`} aria-hidden="true" className={className}><path d={`M${-ROOM} ${-ROOM}h${size + ROOM * 2}v${size + ROOM * 2}h${-size - ROOM * 2}z`} fill="#FFFFFF" /><path d={shapes.body + shapes.marks} fill="#000000" /></svg>;
/** For the links between the pages and for sharing: on the left as it came, on the right as it leaves. */
export const Redrawn = () => (
  <span className="relative block aspect-square h-[88%] overflow-clip rounded-[2%] bg-white shadow-lg" data-code="mail">
    <img src={MAIL.src} alt="" className="absolute inset-0 size-full" />
    <Sharp className="absolute inset-0 size-full [clip-path:inset(0_0_0_50%)]" />
    <span className="absolute inset-y-0 left-1/2 w-[0.8%] -translate-x-1/2 bg-[#2F5BFF]" />
  </span>
);

/* ---------- what it says besides its words ---------- */


/** The same corner of the code, five times as large as all of it would be. */
const WAYS: { title: string; text: ReactNode; picture: ReactNode }[] = [
  { title: 'Made larger', text: <><strong className="font-semibold text-foreground">{REDRAWN.enlarged} of 100</strong> pictures read. The blur grows with it.</>, picture: <img src={MAIL.src} alt="" width={MAIL.width} height={MAIL.height} loading="lazy" className="size-full" /> },
  { title: 'Traced', text: <><strong className="font-semibold text-foreground">{REDRAWN.traced} of 100</strong>. Sharp edges, in the wrong places.</>, picture: <img src={MAIL_TRACED} alt="" width={800} height={800} loading="lazy" className="size-full" /> },
  { title: 'Read and drawn anew', text: <><strong className="font-semibold text-foreground">All of them</strong>, and every square is a square.</>, picture: <Sharp className="size-full" /> },
];

export const VectorParts = () => (
  <>
    <Part title="Why not trace it" note="Illustrator and Inkscape can turn a picture into shapes. They follow the edges between light and dark pixels, and in a small picture those are not where the squares end. This page reads the code first, and then draws it from what it says.">
      <ul className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-3">
        {WAYS.map(({ title, text, picture }) => (
          <li key={title} className="flex min-w-0 flex-col gap-1">
            <span aria-hidden="true" className="relative mb-2 block aspect-[4/3] w-full overflow-clip rounded-2xl bg-white forced-color-adjust-none"><span className="absolute top-[-128%] left-[-116%] block aspect-square w-[228%]">{picture}</span><span className={`absolute inset-0 rounded-2xl ${ring}`} /></span>
            <h3 className="font-semibold tracking-tight">{title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">Four codes, each a small JPG like the one above, treated in these three ways. A program then made pictures of them as phones do, and six open-source scanners looked at 480 of each. Of 100 that they read when the code is drawn anew, that is how many are left. Traced with <Out href="https://potrace.sourceforge.net">Potrace</Out> as it comes.</p>
    </Part>
    <Part title="Which file for what">
      <Table label="Files and where they go" heads={['File', 'Take it for', 'Good to know']} rows={[
        ['PDF', 'Print shops, InDesign, Illustrator, Affinity', 'Black is black ink alone. One page, just as large as the code.'],
        ['EPS', 'Engravers, sign makers and older programs', <>Black ink alone, too. Word and PowerPoint <Out href="https://support.microsoft.com/office/a069d664-4bcf-415e-a1b5-cbb0c334a840">do not take it any more</Out>.</>],
        ['SVG', 'Websites, Figma, cutting machines, Word and PowerPoint', <>In Office <Out href="https://support.microsoft.com/topic/69f29d39-194a-4072-8c35-dbe5e7ea528c">since 2019</Out>. Its colors are those of a screen, not inks.</>],
        ['PNG', 'Chats, forms, and whatever only takes pictures', 'Made for the width that you set, with 300 dots to the inch or more. Do not enlarge it.'],
      ]} />
    </Part>
    <Part title="What a print shop looks at">
      <Tips tips={[
        { title: 'Shapes, not pixels', text: <>Many ask for codes <Out href="https://cdn.shopify.com/s/files/1/0496/2988/8661/files/Box_Genie_Artwork_Preparation.pdf">as vector art, and not as a picture</Out>. <Out href="https://www.onlineprinters.ie/c/faq/qr-code-barcode">Codes in pictures</Out> are often hard to read once they are printed.</> },
        { title: 'One black, not four', text: <>Black mixed of four inks never lies exactly on itself, and <Out href="https://www.vistaprint.com/hub/prepress-checklist">small things blur</Out>. Leave the squares at #000000 and take the PDF or the EPS: that is 100% black, and nothing else.</> },
        { title: 'Room around it', text: 'Four squares on each side stay free, also of a frame or a line. They are in the file unless you take them out.' },
        { title: 'Large enough', text: <>{page('qr-code-size', 'How wide it has to be')} depends on how far away people stand. Under 2 cm many phones have to come so close that they no longer see it sharply.</> },
        { title: 'Dark on light', text: <>A code that is light on dark comes out the other way round here. {page('colored-qr-code', 'Half of the scanners we tried')} only read dark on light.</> },
        { title: 'One to try', text: <>Print a single one at its real size and scan it, before you order a thousand. Or {page('qr-code-checker', 'check the finished design')} here first.</> },
      ]} />
    </Part>
    <Part title="When a new one is better than the same one">
      <Tips tips={[
        { title: 'Its link is long', text: <>Tags for statistics and long addresses make many small squares. A short link gives fewer and larger ones. If the same text fits into fewer squares, this page says so.</> },
        { title: 'It leads through a service', text: <>Then somebody else decides where it goes, and for how long. {page('qr-code-scanner', 'See whose address is in it')} before you print it on something that lasts.</> },
        { title: 'It had a logo', text: <>The squares under it are back, so the logo can go on top again in your layout, no larger than before. Or {page('qr-code-with-logo', 'make a code with room for it')}.</> },
      ]} />
    </Part>
  </>
);
