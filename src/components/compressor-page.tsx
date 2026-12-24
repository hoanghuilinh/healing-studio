// The pages under /tools/image-compressor/<slug>. The pictures in public/compress were made by the tool itself, and by the programs that
// it is compared with; the numbers were measured (docs/nhat-ky.md says how).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { Case, Cases, Sample } from '@/components/page-code';
import { link, Out, Part, Table, ring } from '@/components/page-parts';
import { TemplatePage } from '@/components/template-page';
import { kbAt, KB_BY_WIDTH, WIDTH_BY_KB } from '@/data/compressor-measured';
import { COMPRESSOR_PAGES } from '@/data/compressor-pages';
import type { PageCopy } from '@/data/page-copy';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { Bring } from '@/tools/image-compressor/bring';
import { Fit, FitBring, Fitting } from '@/tools/image-compressor/fit';
import { ImgTag, SrcSet } from '@/tools/image-compressor/img-tag';
import { Screens } from '@/tools/image-compressor/screens';
import { Sides } from '@/tools/image-compressor/sides';
import { loadsOf, needOf, pickOf, waysFor, widthsFor } from '@/tools/image-compressor/widths';

const TOOL = '/tools/image-compressor';
const ogOf = (p: PageCopy) => `/og/image-compressor-${p.slug}.jpg`;
export const compressorMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

const n = (v: number) => v.toLocaleString('en-US');
/** A size of a file. The number and the unit stay on one line. */
const size = (kb: number) => (kb < 1000 ? `${kb}\u00a0KB` : `${(kb / 1000).toFixed(1)}\u00a0MB`);
const file = (name: string) => `/compress/${name}`;
/** What is told of a picture in small letters. */
const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs text-muted-foreground">{children}</p>;
/** What stands beside the title. In one column it does not grow past the pictures in it. */
const Media = ({ children }: { children: ReactNode }) => <div className="w-full max-w-[640px] min-w-0 lg:max-w-none">{children}</div>;
/** One pixel of the picture for one of the page: nothing is hidden by making it smaller. */
const Whole = ({ src, alt, at = 'object-center', first }: { src: string; alt: string; at?: string; first?: boolean }) => <img src={file(src)} alt={alt} width={640} height={480} decoding="async" fetchPriority={first ? 'high' : 'low'} className={`size-full object-none ${at}`} />;
/** A small place in a picture, two times as large. */
const Close = ({ src }: { src: string }) => <img src={file(src)} alt="" width={108} height={72} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover [image-rendering:pixelated]" />;
const Photo = ({ of, className = '', large, now }: { of: string; className?: string; /** For a share card. */ large?: string; now?: boolean }) => <img src={file(`${of}.jpg`)} data-large={large && file(large)} alt="" width={480} height={320} loading={now ? undefined : 'lazy'} decoding="async" className={`absolute inset-0 size-full object-cover ${className}`} />;

/* ---------- smaller without a visible difference ---------- */

/** The same photo, 1,200 pixels wide, as a camera program writes it, and the lowest number at which each still looks the same. */
const SIX = [
  { photo: 'dog', name: 'Rocks and sky', number: 70, kb: 36 }, { photo: 'cat', name: 'Cat on its back', number: 74, kb: 88 }, { photo: 'shutters', name: 'Old shutters', number: 82, kb: 124 },
  { photo: 'beach', name: 'Rock on a beach', number: 87, kb: 226 }, { photo: 'forest', name: 'Road in the woods', number: 89, kb: 380 }, { photo: 'track', name: 'Running track', number: 91, kb: 548 },
];
/** How many of 137 photos need which number: from this one up to the next. */
const NEEDS = [[50, 1], [55, 1], [60, 1], [65, 5], [70, 16], [75, 16], [80, 55], [85, 33], [90, 7], [95, 2]], MOST = Math.max(...NEEDS.map((b) => b[1]));

function Jpeg() {
  return (
    <>
      <Part title="One number does not fit every photo" note="Most programs ask for a quality from 1 to 100, and use it for every photo. How far one can go depends on what there is to see. These six are 1,200 pixels wide. Below each is the lowest number at which it still looks the same, and what it weighs then.">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          {SIX.map((p) => (
            <li key={p.photo}>
              <div className={`relative aspect-[3/2] overflow-clip rounded-xl bg-muted ${ring}`}><Photo of={`photo-${p.photo}`} /></div>
              <p className="mt-2 flex items-baseline justify-between gap-2"><span className="text-2xl font-semibold tracking-tight tabular-nums"><span className="sr-only">Quality </span>{p.number}</span><span className="text-sm text-muted-foreground tabular-nums">{p.kb} KB</span></p>
              <p className="text-sm text-muted-foreground">{p.name}</p>
            </li>
          ))}
        </ul>
        <Note>Photos by Matthias Ripp, Bastian Greshake Tzovaras, Jacob Vlijm, Monika Murren and Matt Moloney, all CC0.</Note>
        <div className="mt-8 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
            <h3 className="text-lg font-semibold tracking-tight">137 photos, and what each of them needs</h3>
            <p>The numbers lie between 54 and 98. At 80, where many programs begin, 49 of the 137 look the same and 88 do not. At 90 nearly all do, but together they take almost a third more room than with a number of its own for each.</p>
            <p>So the tool has no fixed number. It tries several on each photo, compares them with the original the way eyes do, and keeps the lowest that passes.</p>
          </div>
          <figure className="min-w-0 rounded-2xl border border-border bg-card p-4">
            <ul className="flex items-end" aria-label="How many of 137 photos need which quality">
              {NEEDS.map(([from, many]) => (
                <li key={from} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-xs tabular-nums">
                  <span className="sr-only">{`${from} to ${from + 4}: ${many} ${many === 1 ? 'photo' : 'photos'}`}</span>
                  <span aria-hidden="true">{many}</span>
                  <span aria-hidden="true" className="w-full border-b border-foreground/40 px-px sm:px-1"><span className="block rounded-t-sm bg-foreground/70" style={{ height: `${(many / MOST) * 9}rem` }} /></span>
                  <span aria-hidden="true" className="text-muted-foreground">{from}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-2 text-center text-xs text-muted-foreground">Lowest quality at which a photo looks the same, in steps of five</figcaption>
          </figure>
        </div>
      </Part>
      <Part title="How many KB a JPG needs" note="From the same 137 photos, each made smaller in pixels first and then with “Looks the same”. A calm photo has sky, walls or a blurred background. A busy one is full of leaves, gravel, hair or noise.">
        <Table
          label="KB of a JPG by its width" heads={['Width of the photo', 'A calm one', 'Half of all stay under', 'Nine of ten stay under']}
          rows={KB_BY_WIDTH.map((r) => [`${n(r.width)}\u00a0px`, size(r.simple), size(r.half), size(r.busy)])}
        />
        <Note>For photos of 3 to 2. A square one of the same width takes half as much again.</Note>
      </Part>
      <Part title="What gives a compressed photo away">
        <Cases>
          <Case
            bare title="Red words that turn dark" wrong={<Close src="red-halved.png" />} right={<Close src="red-kept.png" />} labels={['Elsewhere, 31 KB', 'Here, 30 KB']}
            text="Nearly every program stores the colors of a JPG half as sharp as its light. In most photos nobody sees that, but red or blue words get a dirty edge. The tool looks first, and keeps the colors sharp where it would show."
          />
          <Case
            bare title="One number for all" wrong={<Close src="track-75.png" />} right={<Close src="track-91.png" />} labels={['At the usual 75', 'With its own 91']}
            text="At 75 the grains of this running track melt together, and their red turns pink. The tool gives it 91. A photo of rocks and sky gets by with 70, and gets no more."
          />
        </Cases>
      </Part>
    </>
  );
}

const KINDS = [
  { name: 'Screenshot', picture: 'kind-screenshot.png', kb: [117, 96, 40], jpg: 65 },
  { name: 'Drawing', picture: 'kind-drawing.png', kb: [67, 50, 18], jpg: 36 },
  { name: 'Logo, see-through', picture: 'kind-logo.png', kb: [26, 19, 5.6], jpg: null },
  { name: 'App icon', picture: 'kind-icon.png', kb: [1368, 849, 206], jpg: 24 },
  { name: 'Photo', picture: 'photo-cat.jpg', kb: [1131, 1009, 342], jpg: 86 },
];

function Png() {
  return (
    <>
      <Part title="How far each kind goes" note="Five PNG files, as this tool makes them. The last column is for comparison: a JPG that looks just as good.">
        <Table
          label="Five kinds of PNG, before and after" heads={['Picture', 'As it came', 'Lossless', 'Looks the same', 'JPG']}
          rows={KINDS.map((k) => [
            <span key="name" className="flex items-center gap-3"><img src={file(k.picture)} alt="" width={72} height={48} loading="lazy" decoding="async" className={`h-10 w-15 flex-none rounded-md max-sm:hidden ${ring} ${k.name.startsWith('Logo') ? 'bg-white object-contain px-1' : 'object-cover'}`} />{k.name}</span>,
            size(k.kb[0]), size(k.kb[1]), <strong key="same" className="font-semibold">{size(k.kb[2])}</strong>, k.jpg ? size(k.jpg) : 'None',
          ])}
        />
        <Note>The app icon is one large, soft gradient, and the photo is a photo: as a JPG both are far smaller. The tool says so, and has a button for it. App stores still want the icon as a PNG.</Note>
      </Part>
      <Part title="What goes wrong with a PNG">
        <Cases>
          <Case
            bare title="A soft shadow with a hard edge" wrong={<Close src="shadow-plain.png" />} right={<Close src="shadow-mixed.png" />} labels={['Nearest color', 'Mixed, as here']}
            text="With 256 colors some are missing. When a program takes the nearest one instead, shadows and gradients break into steps. Here neighbors are mixed pixel by pixel, and the eye sees the color between them."
          />
          <Case
            bare title="Words saved as a JPG" wrong={<Close src="words-jpg.png" />} right={<Close src="words-png.png" />} labels={['As a JPG, 39 KB', 'As a PNG, 40 KB']}
            text="A JPG is made for photos, and leaves gray crumbs around letters. The same screenshot as a PNG takes as many bytes, and every letter is clean."
          />
          <Case
            bare title="A logo in a white box" labels={['As a JPG', 'As a PNG']}
            wrong={<span className="absolute inset-0 grid grid-rows-[100%] place-items-center bg-[#F4C7D8]"><span className="grid aspect-[5/2] w-[84%] place-items-center bg-white"><img src={file('logo.png')} alt="" width={1200} height={480} loading="lazy" decoding="async" className="size-full object-contain" /></span></span>}
            right={<span className="absolute inset-0 grid grid-rows-[100%] place-items-center bg-[#F4C7D8]"><img src={file('logo.png')} alt="" width={1200} height={480} loading="lazy" decoding="async" className="h-auto w-[84%]" /></span>}
            text="A JPG has no see-through pixels, so a logo brings a box of its own to every page that is not white. A PNG keeps them all, also with 256 colors."
          />
          <Case
            bare title="A photo saved as a PNG" wrong={<Photo of="photo-cat" />} right={<Photo of="photo-cat" />} labels={['As a PNG, 1.1 MB', 'As a JPG, 86 KB']}
            text="They look the same, and one is thirteen times as large. Photos become PNG files when they are copied out of a page or a chat, or taken with a screenshot. Make them a JPG again."
          />
        </Cases>
      </Part>
    </>
  );
}

function Kb() {
  return (
    <>
      <Part title="How wide a photo can be and still fit" note="Found with 137 photos of 3 to 2. The first width is safe for nine of ten photos, the second is what half of them can have.">
        <Table
          label="Width of a photo by the size of its file" heads={['File size', 'Looks the same', 'Smaller, but still good']}
          rows={WIDTH_BY_KB.map((r) => [size(r.kb), `${n(r.same.busy)} to ${n(r.same.half)} px`, `${n(r.less.busy)} to ${n(r.less.half)} px`])}
        />
        <Note>If your picture has more pixels than that, the tool takes some away. Down to here nobody will notice.</Note>
      </Part>
      <Part title="Limits people run into" note="As these offices wrote them in December 2026. Rules change, so look at the form itself as well.">
        <Table
          label="File sizes that forms ask for" heads={['Where', 'What it asks for', 'What to pick here']}
          rows={[
            [<Out key="a" href="https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html">Photo for a US visa</Out>, 'JPG up to 240\u00a0KB, square, 600 to 1,200\u00a0px wide', '240\u00a0KB, JPG, and a longest side of 1,200\u00a0px or less'],
            [<Out key="b" href="https://travel.state.gov/en/passports/renew-replace/online/upload-digital-photo.html">US passport, renewed online</Out>, 'JPG, PNG or HEIC, 54\u00a0KB to 10\u00a0MB', 'Looks the same. Mostly the photo fits as it is'],
            [<Out key="c" href="https://www.gov.uk/photos-for-passports">UK passport</Out>, '50\u00a0KB to 10\u00a0MB, at least 600\u00a0×\u00a0750\u00a0px', 'Looks the same. Mostly the photo fits as it is'],
            [<Out key="d" href="https://www.gov.uk/guidance/how-to-take-a-photo-for-a-visa-application-or-permission">Photo for a UK visa</Out>, 'JPG, 50\u00a0KB to 6\u00a0MB', '6,000\u00a0KB, JPG'],
            [<Out key="e" href="https://ibpsreg.ibps.in">Bank exams in India, photo</Out>, 'JPG, 20 to 50\u00a0KB, 200\u00a0×\u00a0230\u00a0px', '50\u00a0KB, JPG'],
            ['The same exams, signature', 'JPG, 10 to 20\u00a0KB, 140\u00a0×\u00a060\u00a0px', '20\u00a0KB, JPG'],
          ]}
        />
        <Note>A photo for a passport or a visa may be made smaller, but nothing in it may be changed. For a US visa it may be compressed 20 to 1 at most: that is 54 KB for 600 × 600 pixels, and 216 KB for 1,200 × 1,200.</Note>
      </Part>
    </>
  );
}

/* ---------- what a photo says ---------- */

const TELLS: [string, string][] = [['Where it was taken', '48.8462° N, 2.3372° E'], ['When', '18 October 2026, 09:12'], ['Camera', 'Garden phone 7, C02F8QX1'], ['By', 'Mai Tran']];
const Tells = ({ className, struck, many }: { className: string; struck?: boolean; many?: number }) => (
  <span className={`flex flex-col gap-[0.5em] rounded-[0.8em] bg-[#17141F]/90 p-[1em] leading-snug text-white ${className}`}>
    {TELLS.slice(0, many).map(([what, is]) => <span key={what} className="flex flex-col"><span className="text-[0.82em] text-white/75">{what}</span><span className={`font-semibold tabular-nums ${struck ? 'line-through decoration-[#FFB4A8] decoration-[0.14em]' : ''}`}>{is}</span></span>)}
  </span>
);

function Exif() {
  return (
    <>
      <Part title="What a photo can say about you" note="None of this is in the picture. It stands in the file beside it, and anybody who has the file can read it with a free program.">
        <Table
          label="What stands in a photo beside the picture" heads={['What', 'For example', 'Who puts it there']}
          rows={[
            ['The place', '48.8462° N, 2.3372° E: a point on the map, to within a few meters', 'Phones, when the camera may use the location'],
            ['The day and the time', '18 October 2026, 09:12:07', 'Every phone and camera'],
            ['The camera', 'Its make and model, the lens, and often a serial number that is in all your photos', 'Phones and cameras'],
            ['A name', 'Who took it, whose it is, sometimes an email address', 'Cameras and photo programs, once you have typed it in'],
            ['What was changed', 'The program, each step, and when it was done', 'Photo programs'],
            ['A small copy', 'The whole picture, as it was before it was cut', 'Cameras, and some programs'],
          ]}
        />
      </Part>
      <Part title="Cut off, and still there">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
          <div className="grid grid-cols-2 gap-3">
            <figure><div className={`relative aspect-[3/2] overflow-clip rounded-xl bg-muted ${ring}`}><img src={file('photo-cat.jpg')} alt="A cat’s face, cut out of a photo" width={480} height={320} loading="lazy" decoding="async" className="absolute top-[-88%] left-[-125%] w-[300%] max-w-none" /></div><figcaption className="mt-1.5 text-xs text-muted-foreground">What you send</figcaption></figure>
            <figure><div className={`relative aspect-[3/2] overflow-clip rounded-xl bg-muted ${ring}`}><img src={file('photo-cat.jpg')} alt="The same cat, whole, on a dark blanket" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /></div><figcaption className="mt-1.5 text-xs text-muted-foreground">What is still in the file</figcaption></figure>
          </div>
          <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
            <p>Cameras put a small copy of the photo into its file, to have something to show on their screen right away. Some programs cut the photo and forget the copy: it still shows what you wanted to leave out.</p>
            <p>The tool takes the copy out with the rest. It also drops what a phone hangs onto the end of a photo, such as the short film of a Live Photo.</p>
          </div>
        </div>
      </Part>
      <Part title="Where it comes off by itself, and where not" note="Do not count on others for this: what they do changes, and they do not say so. Taking it out yourself takes a moment.">
        <Table
          label="What happens to the notes in a photo on its way" heads={['How the photo goes', 'What others can read']}
          rows={[
            ['As a post in a social network', 'Mostly nothing. The network itself gets the file with everything in it'],
            ['As a photo in a chat', 'Mostly nothing, as it is made smaller on the way'],
            ['As a document in a chat, or in full quality', 'Everything'],
            ['By email, as a link to a cloud folder, on a stick', 'Everything'],
            ['On your own website or in your shop', 'Everything, unless the system makes a new file of it'],
          ]}
        />
        <Note>On an iPhone you can leave out the place each time you share a photo: press Options at the top, and turn off Location (<Out href="https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web">Apple tells how</Out>). The rest stays in the file.</Note>
      </Part>
    </>
  );
}

/* ---------- pictures for the web ---------- */

const WAY = [{ what: 'As it came from the camera', more: '3,840 pixels wide', kb: 1575 }, { what: 'As wide as a screen', more: '1,920 pixels', kb: 559 }, { what: 'With the quality it needs', more: 'and nobody sees it', kb: 221 }];
const Way = () => (
  <ol className="flex flex-col gap-3">
    {WAY.map((w) => (
      <li key={w.what} className="text-sm">
        <p className="flex justify-between gap-x-3"><span><strong className="font-semibold">{w.what}</strong> <span className="text-muted-foreground">{w.more}</span></span><span className="font-semibold tabular-nums">{size(w.kb)}</span></p>
        <span aria-hidden="true" className="mt-1.5 block h-3 rounded-r-sm bg-foreground/70" style={{ width: `${(w.kb / WAY[0].kb) * 100}%` }} />
      </li>
    ))}
  </ol>
);
/** A page in a few lines: words, and the place of a picture. */
const Lines = ({ many, color = 'bg-[#17141F]/20' }: { many: number; color?: string }) => <span className="flex flex-col gap-1.5">{Array.from({ length: many }, (_, i) => <i key={i} className={`h-1.5 rounded-full ${color}`} style={{ width: `${[100, 92, 97, 60][i % 4]}%` }} />)}</span>;

function Web() {
  return (
    <>
      <Part title="How many pixels, and the HTML for it" note="Say how wide the picture is on the page.">
        <ImgTag />
      </Part>
      <Part title="WebP or JPG?" note="Take WebP, and let the tool try both. Every browser of the last years shows it.">
        <Table
          label="WebP and JPG at the same look" heads={['Picture', 'JPG', 'WebP', 'So take']}
          rows={[['141 photos', 'Clearly smaller for 24 of 100', 'Clearly smaller for 21 of 100', 'Whichever comes out smaller'], ['Screenshot', '65 KB', '41 KB', 'WebP'], ['Drawing', '36 KB', '21 KB', 'WebP'], ['Logo, see-through', 'Not possible', '10 KB', 'PNG with few colors: 6 KB']]}
        />
        <Note><Out href="https://developers.google.com/speed/webp/docs/webp_study">Google’s own study</Out> found WebP files 25 to 34 percent smaller, next to a JPG from an ordinary program at one fixed quality. When both are made with care, photos come out alike, and WebP wins with words and flat colors.</Note>
      </Part>
      <Part title="What makes a page feel slow">
        <Cases>
          <Case
            bare title="The words jump away" labels={['No size given', 'With its size']} code={'<img\n  src="photo.webp" alt="…"\n  width="1400" height="933"\n>'}
            wrong={<span className="absolute inset-0 flex flex-col gap-2 p-3"><span className="relative h-20 rounded bg-[#3B5BFF] p-2"><Lines many={4} color="bg-white/45" /><span className="absolute -bottom-3 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full bg-[#17141F] text-white [&>svg]:size-3.5 [&>svg]:rotate-180"><Icon name="arrow-up" /></span></span><Lines many={4} /></span>}
            right={<span className="absolute inset-0 flex flex-col gap-2 p-3"><i className="grid h-20 place-items-center rounded border border-dashed border-[#17141F]/40 text-[0.6875rem] not-italic">3:2</i><Lines many={4} /></span>}
            text="Without a width and a height the browser does not know how much room to keep, and pushes the words down when the picture arrives. With both numbers it keeps the right room from the start, at any size."
          />
          <Case
            bare title="Pictures nobody has scrolled to" labels={['All at once', 'As they come near']} code={'<!-- at the top of the page -->\n<img src="first.webp" alt="…"\n  width="1400" height="933"\n  fetchpriority="high">\n\n<!-- all others -->\n<img src="photo.webp" alt="…"\n  width="1400" height="933"\n  loading="lazy">'}
            wrong={<Rows lit={9} />} right={<Rows lit={3} />}
            text="Lazy pictures are loaded when somebody comes near them. Only the ones at the top must not be lazy: they are what one waits for, so they go first."
          />
        </Cases>
        <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Sample title="A picture across the whole page" text={<>A phone does not need the file for a large screen. Make two or more, and let the browser choose: <Link href={`${TOOL}/responsive-images`} className={link}>here you get them</Link> with all the HTML.</>} code={'<img\n  srcset="wide-1370.webp 1370w,\n    wide-2560.webp 2560w"\n  sizes="100vw"\n  src="wide-2560.webp" alt="…"\n  width="2560" height="1440"\n  fetchpriority="high"\n>'} />
          <Sample title="A picture behind words" text="A background cannot be lazy, and the browser finds it late. Tell it early if it is at the top of the page." code={'<link\n  rel="preload" as="image"\n  href="wide-2000.webp"\n  fetchpriority="high"\n>'} />
        </ul>
      </Part>
    </>
  );
}
/** Nine pictures of a page, three of them on the screen. */
const Rows = ({ lit }: { lit: number }) => <span className="absolute inset-0 grid grid-cols-3 gap-1.5 p-3">{Array.from({ length: 9 }, (_, i) => <i key={i} className={`rounded ${i < lit ? 'bg-[#3B5BFF]' : 'border border-dashed border-[#17141F]/30'}`} />)}</span>;

/* ---------- several widths, for each screen its own ---------- */

/** How many files, and what people load beyond the pixels that their screens can show. */
const COUNTS = waysFor(0).slice(0, 5).map((widths, i) => ({ name: i ? `${i + 1} files` : 'One file for all', widths }));
const ROUND = { name: 'Five round ones', widths: [640, 960, 1280, 1920, 2560] };
const over = (widths: number[], shown = 0) => Math.round((loadsOf(widths, shown) - 1) * 100);
const PLACES = [0, 1200, 800, 600, 400, 200], OVER_MOST = over(COUNTS[0].widths);
/** The same photo in a small phone. */
const Handset = ({ children }: { children: ReactNode }) => <span className="absolute inset-0 grid place-items-center bg-[#FFE3D1]"><span className="flex h-32 w-17 flex-col gap-2 overflow-clip rounded-lg border-3 border-[#17141F] bg-white">{children}</span></span>;
const Small = ({ takes }: { takes: string }) => (
  <span className="absolute inset-0 flex flex-col gap-2.5 p-3">
    <span className="flex gap-2.5"><span className="relative block aspect-[3/2] w-1/2 flex-none overflow-clip rounded"><Photo of="photo-ladder" /></span><span className="min-w-0 flex-1"><Lines many={4} /></span></span>
    <Lines many={2} />
    <span className="mt-auto self-start rounded-full bg-[#17141F] px-2.5 py-1 text-[0.6875rem] leading-tight font-medium text-white tabular-nums">{takes}</span>
  </span>
);

function Several() {
  return (
    <>
      <Part title="The HTML for your picture" note="Say how wide the picture gets on your page. You get the widths of the files, and what to write.">
        <SrcSet />
      </Part>
      <Part title="How many files are worth it">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
            <p>With one file for all, people load more than twice what their screens can show. The second file takes most of that away, and the third most of the rest.</p>
            <p>It also matters which widths. The tool looks at 34 screens that people have, at how many pixels each of them needs, and finds the widths that leave the least over. Five round ones do no better than the best three.</p>
            <p>They are the screens that <Out href="https://gs.statcounter.com/screen-resolution-stats">StatCounter</Out> counted most often in August 2026, and the current phones and laptops. Your visitors may have others: in nine of ten other mixes, one file cost 70 to 190% too much, three 7 to 26%, and five 2 to 9%.</p>
          </div>
          <figure className="min-w-0 rounded-2xl border border-border bg-card p-4">
            <ol className="flex flex-col gap-3">
              {[...COUNTS, ROUND].map(({ name, widths }) => (
                <li key={name} className={`text-sm ${name === ROUND.name ? 'border-t border-border pt-3' : ''}`}>
                  <p className="flex justify-between gap-x-3"><span><strong className="font-semibold">{name}</strong> <span className="text-muted-foreground tabular-nums">{widths.map(n).join(', ')}</span></span><span className="font-semibold tabular-nums">+{over(widths)}%</span></p>
                  <span aria-hidden="true" className="mt-1.5 block h-3 rounded-r-sm bg-foreground/70" style={{ width: `${(over(widths) / OVER_MOST) * 100}%` }} />
                </li>
              ))}
            </ol>
            <figcaption className="mt-4 text-xs text-muted-foreground">What people load beyond the pixels that their screens can show, for a picture as wide as the window</figcaption>
          </figure>
        </div>
      </Part>
      <Part title="Which widths to take" note="Each picture gets a certain width on your page, and these files go with it. The last two columns say how much of a photo two screens load then. With one file for all, both would load what the MacBook does.">
        <Table
          label="Widths of the files by how wide a picture gets" heads={['How wide it gets', 'Widths of the files', 'iPhone 14', 'MacBook Air']}
          rows={PLACES.map((shown) => {
            const widths = widthsFor(shown), kb = (wide: number, sharp: number) => size(Math.round(kbAt(pickOf(widths, needOf(shown, wide, sharp)))));
            return [shown ? `${n(shown)}\u00a0px` : 'As the window', widths.map(n).join(', '), kb(390, 3), kb(1470, 2)];
          })}
        />
        <Note>For photos of 3 to 2 at “Looks the same”. Half of 137 photos took less.</Note>
      </Part>
      <Part title="What goes wrong">
        <Cases>
          <Case
            bare title="A small picture that loads a large file" labels={['Without sizes', 'With sizes']} code={'<img\n  srcset="photo-830.webp 830w,\n    photo-1180.webp 1180w,\n    photo-1370.webp 1370w,\n    photo-1920.webp 1920w,\n    photo-2560.webp 2560w"\n  sizes="(min-width: 400px) 400px,\n    100vw"\n  src="photo-2560.webp" alt="…"\n>'}
            wrong={<Small takes="2,560 px, 593 KB" />} right={<Small takes="830 px, 92 KB" />}
            text="A browser picks the file before it reads your CSS. When nothing says how wide the picture gets, it takes it to be as wide as the window, and a small picture on a sharp laptop loads the largest file."
          />
          <Case
            bare title="A wide picture on a narrow screen" labels={['The same for all', 'A cut of its own']} code={'<picture>\n  <source media="(max-width: 600px)"\n    srcset="tall-830.webp 830w,\n      tall-1180.webp 1180w"\n    sizes="100vw"\n    width="830" height="1245">\n  <img src="wide-2560.webp" alt="…"\n    width="2560" height="1707">\n</picture>'}
            wrong={<Handset><span className="relative block aspect-[3/2] w-full flex-none"><Photo of="photo-ladder" /></span><span className="px-1.5"><Lines many={4} /></span></Handset>}
            right={<Handset><span className="relative block aspect-[2/3] w-full flex-none"><Photo of="photo-ladder" className="object-[72%_50%]" /></span><span className="px-1.5"><Lines many={1} /></span></Handset>}
            text="On a phone a wide picture is a thin strip, and what it is about gets tiny. Cut an upright one for phones, and hand it over with &lt;picture&gt;. Here you choose, and the browser follows."
          />
        </Cases>
      </Part>
      <Part title="For columns, logos and backgrounds">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Sample title="Pictures in columns" text="Say how wide one of them gets in each layout, the widest window first: the first line that is true counts. A few pixels for the gaps do not matter." code={'<img\n  srcset="card-400.webp 400w,\n    card-830.webp 830w,\n    card-1180.webp 1180w"\n  sizes="(min-width: 1200px) 380px,\n    (min-width: 700px) 50vw,\n    100vw"\n  src="card-1180.webp" alt="…"\n  width="1180" height="787"\n>'} />
          <Sample title="A logo or an icon" text="It is as wide on every screen, so only the pixels for each CSS pixel count. An SVG does not even need that." code={'<img\n  src="logo.png"\n  srcset="logo.png 1x, logo-2x.png 2x"\n  width="120" height="48" alt="…"\n>'} />
          <Sample title="A background in CSS" text="CSS has no srcset with widths. Name the small file first, and larger ones for wider windows. Only the one that counts is loaded." code={'.top {\n  background: url(wide-1180.webp)\n    center / cover;\n}\n@media (min-width: 700px) {\n  .top { background-image:\n    url(wide-1920.webp); }\n}\n@media (min-width: 1400px) {\n  .top { background-image:\n    url(wide-2560.webp); }\n}'} />
          <Sample title="Let the browser measure" text="For lazy pictures, auto takes the width from your CSS. Chrome, Edge and Firefox do that, and the rest of the line is for those that do not. Leave it out where your CSS says width: auto, or the picture comes out far too large." code={'<img\n  loading="lazy"\n  srcset="photo-830.webp 830w,\n    photo-1090.webp 1090w,\n    photo-1290.webp 1290w,\n    photo-1600.webp 1600w"\n  sizes="auto,\n    (min-width: 800px) 800px,\n    100vw"\n  src="photo-1600.webp" alt="…"\n  width="1600" height="1067"\n>'} />
        </ul>
      </Part>
    </>
  );
}

/* ---------- each page ---------- */

/** For the links between the pages, and large on the cards of shared links: all of it is measured by the width of its frame. */
const Thumb = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className="@container relative block size-full overflow-clip"><span className={`absolute inset-0 ${className}`}>{children}</span></span>;
const Tag = ({ children, className }: { children: ReactNode; className: string }) => <span className={`absolute rounded-full bg-[#17141F] px-[0.7em] py-[0.25em] text-[6.4cqw] leading-tight font-semibold tracking-tight whitespace-nowrap text-white ${className}`}>{children}</span>;
const Edge = () => <span className="absolute inset-y-0 left-1/2 w-[0.7cqw] -translate-x-1/2 bg-[#2F5BFF]"><span className="absolute top-1/2 left-1/2 grid size-[12cqw] -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white [&>svg]:size-[6cqw]"><Icon name="swap" /></span></span>;

interface Own { drop: string; media: ReactNode; parts: ReactNode; thumb: ReactNode; around?: (page: ReactNode) => ReactNode; open?: (className: string) => ReactNode }
const PAGES: Record<string, Own> = {
  'compress-jpeg': {
    drop: 'Drop them to make them smaller', parts: <Jpeg />,
    media: (
      <Media>
        <Sides label="The edge between the photo as it came and the compressed one" says={['As it came: 233 KB', 'Now: 88 KB']} left={<Whole src="cat-before.jpg" alt="A cat on its back, before: 233 KB" />} right={<Whole src="cat-after.jpg" alt="The same photo after: 88 KB, and no difference to be seen" first />} />
        <Note>Part of a photo of 1,200 × 800 pixels at 100%. Photo: Bastian Greshake Tzovaras, CC0.</Note>
      </Media>
    ),
    thumb: <Thumb><Photo of="photo-cat" large="cat-after.jpg" /><Edge /><Tag className="bottom-[5cqw] left-[5cqw]">233 KB</Tag><Tag className="right-[5cqw] bottom-[5cqw]">88 KB</Tag></Thumb>,
  },
  'compress-png': {
    drop: 'Drop them to make them smaller', parts: <Png />,
    media: (
      <Media>
        <Sides label="The edge between the screenshot as it came and the compressed one" says={['As it came: 441 KB', 'Now: 94 KB']} left={<Whole src="screen-before.png" alt="A screenshot with small pictures, words and a soft gradient, before: 441 KB" at="object-left-top" />} right={<Whole src="screen-after.png" alt="The same screenshot after: 94 KB, and no difference to be seen" at="object-left-top" first />} />
        <Note>Part of a screenshot of 1,200 × 800 pixels at 100%: before with 70,000 colors, now with 256.</Note>
      </Media>
    ),
    thumb: <Thumb className="grid grid-rows-[100%] place-items-center bg-[conic-gradient(#E4E1EA_25%,#fff_0_50%,#E4E1EA_0_75%,#fff_0)] bg-[length:9cqw_9cqw]"><img src={file('logo.png')} alt="" width={1200} height={480} loading="lazy" decoding="async" className="mb-[14cqw] h-auto w-[74%]" /><Tag className="bottom-[5cqw] left-[5cqw]">26 KB</Tag><Tag className="right-[5cqw] bottom-[5cqw]">5.6 KB</Tag></Thumb>,
  },
  'compress-image-to-100kb': {
    drop: 'Drop them to make them fit', parts: <Kb />, media: <Media><Fit /></Media>,
    around: (page) => <Fitting>{page}</Fitting>, open: (className) => <FitBring className={className} />,
    thumb: <Thumb><Photo of="photo-beach" large="beach-100kb.jpg" /><span className="absolute inset-0 grid place-items-center"><span className="rounded-full bg-[#17141F] px-[0.6em] py-[0.2em] text-[15cqw] leading-tight font-semibold tracking-tight whitespace-nowrap text-white">100 KB</span></span></Thumb>,
  },
  'remove-exif-data': {
    drop: 'Drop them to see what they say', parts: <Exif />,
    media: (
      <Media>
        <Sides
          className="@container aspect-[4/3] lg:aspect-[3/2]" label="The edge between the photo as it came and the cleaned one" says={['As it came', 'Cleaned']}
          left={<><Photo of="room" now /><Tells className="absolute top-[3%] left-[2%] w-[46%] text-xs @md:text-sm @max-[18rem]:[&>:nth-child(n+2)]:hidden" /></>} right={<Photo of="room" now />}
        />
        <Note>What the card says is made up. Photo: Brodie Vissers, CC0.</Note>
      </Media>
    ),
    thumb: <Thumb><Photo of="room" /><Tells struck many={2} className="absolute top-1/2 left-1/2 w-max -translate-1/2 text-[6.6cqw] whitespace-nowrap" /></Thumb>,
  },
  'optimize-images-for-web': {
    drop: 'Drop them to make them ready', parts: <Web />,
    media: (
      <Media>
        <div className="overflow-clip rounded-2xl border border-border bg-card">
          <img src={file('shutters.jpg')} alt="Old shutters on a white wall" width={960} height={540} fetchPriority="high" className="aspect-[2/1] w-full object-cover object-top" />
          <div className="p-4"><Way /></div>
        </div>
        <Note>One photo on its way to a page. Photo: Jacob Vlijm, CC0.</Note>
      </Media>
    ),
    thumb: (
      <Thumb className="flex flex-col justify-center gap-[3.5cqw] bg-[#DCE6FF] px-[7cqw] text-[#17141F]">
        {WAY.map((w, i) => <span key={w.what} className="flex items-center gap-[3cqw] text-[7cqw] leading-none font-semibold tracking-tight whitespace-nowrap"><span className={`h-[9cqw] rounded-r-[1.4cqw] ${i === 2 ? 'bg-[#2F5BFF]' : 'bg-[#17141F]'}`} style={{ width: `${(w.kb / WAY[0].kb) * 56}cqw` }} />{size(w.kb)}</span>)}
      </Thumb>
    ),
  },
  'responsive-images': {
    drop: 'Drop them to get them in several widths', parts: <Several />, media: <Media><Screens /></Media>,
    thumb: (
      <Thumb className="bg-[#FFE3D1]">
        <span className="absolute top-[8cqw] left-[7cqw] h-[37cqw] w-[64cqw] overflow-clip rounded-[2cqw] border-[1.2cqw] border-[#17141F] bg-white"><Photo of="photo-ladder" large="ladder.jpg" /><Tag className="bottom-[3cqw] left-[3cqw]">593 KB</Tag></span>
        <span className="absolute right-[7cqw] bottom-[5cqw] h-[43cqw] w-[24cqw] overflow-clip rounded-[2.6cqw] border-[1.2cqw] border-[#17141F] bg-white"><span className="relative block aspect-[3/2] w-full"><Photo of="photo-ladder" /></span><Tag className="bottom-[3cqw] left-1/2 -translate-x-1/2 text-[4.6cqw]!">92 KB</Tag></span>
      </Thumb>
    ),
  },
};

export function CompressorPageView({ page: p }: { page: PageCopy }) {
  const own = PAGES[p.slug], page = (
    <TemplatePage
      tool={{ name: 'Image compressor', href: TOOL }} words={{ use: 'Choose pictures', more: 'More ways to make pictures smaller', how: 'How it works' }}
      open={own.open ?? ((className) => <Bring query={`?template=${p.slug}`} drop={own.drop} className={className} />)}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq} media={own.media}
      others={COMPRESSOR_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{PAGES[o.slug].thumb}</span> }))}
    >
      {own.parts}
    </TemplatePage>
  );
  return own.around?.(page) ?? page;
}
