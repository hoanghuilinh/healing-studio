// The pages under /tools/image-compressor that make one kind of file out of another. The pictures in public/compress were made by the tool itself, and by the
// programs it is compared with; the numbers were measured (docs/nhat-ky.md says how).
import type { ReactNode } from 'react';
import { Bring } from '@/tools/image-compressor/bring';
import { HeicCheck } from '@/tools/image-compressor/heic-check';
import { Sides } from '@/tools/image-compressor/sides';
import { Edge, file, Media, Note, type Own, Photo, size, Tag, Thumb } from './compressor-pieces';
import { Icon } from './icon';
import { Case, Cases } from './page-code';
import { Out, Part, Table } from './page-parts';

/* ---------- HEIC to JPG ---------- */

/** A file that a program does not know: its sign, and nothing of the picture. */
const Unknown = ({ className, children }: { className: string; children?: ReactNode }) => <span className={`absolute inset-y-0 left-0 bg-[#E4E1EA] text-[#17141F] ${className}`}><span className="absolute top-1/2 left-1/4 flex -translate-1/2 flex-col items-center gap-2"><Icon name="file-image" />{children}</span></span>;

/** Three photos as they came out of a phone and a headset: the HEIC, the JPG of an open library at the quality it comes with, and the one from here. */
const REAL = [
  { name: 'iPhone 13 Pro, 12 megapixels', kb: [1299, 1665, 653] },
  { name: 'iPhone 8 Plus, 12 megapixels', kb: [792, 1628, 491] },
  { name: 'Vision Pro, 6.6 megapixels', kb: [1275, 1295, 510] },
];
/** Photos in an album, as a program lists them. */
const Day = ({ name, of }: { name: string; of: string[] }) => (
  <span className="flex flex-col gap-1">
    <span className="text-[0.6875rem] leading-tight font-semibold">{name}</span>
    <span className="grid grid-cols-3 gap-1">{of.map((p) => <span key={p} className="relative block aspect-[3/2] overflow-clip rounded-xs"><Photo of={p} /></span>)}</span>
  </span>
);
const Album = ({ days }: { days: [string, string[]][] }) => <span className="absolute inset-0 flex flex-col gap-2 overflow-clip p-2.5">{days.map(([name, of]) => <Day key={name} name={name} of={of} />)}</span>;
/** A photo as a viewer shows it: whole, on black. */
const Viewer = ({ turned }: { turned?: boolean }) => <span className="absolute inset-0 grid place-items-center bg-[#17141F]"><img src={file('room.jpg')} alt="" width={960} height={640} loading="lazy" decoding="async" className={`max-w-none ${turned ? 'h-24 w-36 rotate-90' : 'aspect-[3/2] w-full'}`} /></span>;

function Heic() {
  return (
    <>
      <Part title="Where a HEIC photo opens">
        <Table
          label="What opens HEIC photos" heads={['Where', 'Opens HEIC', 'Good to know']}
          rows={[
            ['iPhone, iPad and Mac', 'Yes', <>Since iOS 11 and macOS High Sierra, both from 2017 (<Out href="https://support.apple.com/116944">Apple</Out>)</>],
            ['Android', 'Most phones', <>Since version 8, but older apps may not (<Out href="https://developer.android.com/media/platform/supported-formats">Android</Out>)</>],
            ['Windows 10 and 11', 'With two extensions', <>HEIF Image Extensions for free, and HEVC Video Extensions for about a dollar, both from the Microsoft Store (<Out href="https://www.tomshardware.com/how-to/open-heic-files-windows-11">how to</Out>)</>],
            ['Photoshop on Windows', 'With the same two', <>On a Mac it needs nothing (<Out href="https://helpx.adobe.com/photoshop/kb/ps-heic-codec.html">Adobe</Out>)</>],
            ['Websites, shops and forms', 'Rarely', <>Of the browsers, only Safari shows HEIC on a page (<Out href="https://webkit.org/blog/14445/webkit-features-in-safari-17-0/">WebKit</Out>)</>],
          ]}
        />
      </Part>
      <Part title="How large the JPG gets" note="Three photos as they came from the device. A JPG from here takes even less room than the HEIC: a phone has to save a photo in a moment and stays on the safe side, and here there is time to find how far one can go.">
        <Table
          label="The same photo as HEIC and as JPG" heads={['Photo from', 'HEIC', 'JPG elsewhere', 'JPG from here']}
          rows={REAL.map((r) => [r.name, size(r.kb[0]), size(r.kb[1]), <strong key="here" className="font-semibold">{size(r.kb[2])}</strong>])}
        />
        <Note>Elsewhere means heic-convert, an open library, with the quality of 92 that it comes with. Side by side you cannot tell either JPG from the HEIC. At 92 you would not even when they take turns in the same place.</Note>
      </Part>
      <Part title="What can go wrong on the way">
        <Cases>
          <Case
            bare title="Colors that go dull" wrong={<Photo of="mandarins-dull" />} right={<Photo of="mandarins" />} labels={['Without its profile', 'With it, as here']}
            text="An iPhone stores stronger colors than an ordinary screen shows, and a short profile that says so. When a program leaves that out, every other one reads the numbers wrong, and red and orange lose their strength."
          />
          <Case
            bare title="All photos are from today" labels={['The day is lost', 'With its day, as here']}
            wrong={<Album days={[['Today', ['mandarins', 'photo-beach', 'photo-cat', 'photo-ladder', 'photo-dog', 'photo-shutters']]]} />}
            right={<Album days={[['18 July', ['photo-beach', 'photo-shutters', 'photo-dog']], ['24 October', ['mandarins', 'photo-cat', 'photo-ladder']]]} />}
            text="The day a photo was taken stands in its file, beside the picture. Without it a whole trip lands under today, in no order. Here the day stays, in each photo and on the files in the ZIP."
          />
          <Case
            bare title="Turned once too often" wrong={<Viewer turned />} right={<Viewer />} labels={['On its side', 'The right way up']}
            text="A phone notes how it was held. A program that turns the photo and forgets to strike out the note sends it on like that, and the next one turns it again."
          />
          <Case
            bare title="The place goes along" labels={['With everything', 'As here']}
            wrong={<><Photo of="photo-shutters" /><span className="absolute bottom-2 left-2 flex flex-col rounded-lg bg-[#17141F]/90 px-2.5 py-1.5 text-[0.6875rem] leading-snug whitespace-nowrap text-white"><span className="text-white/75">Taken at</span><strong className="font-semibold tabular-nums">48.85° N, 2.34° E</strong></span></>} right={<Photo of="photo-shutters" />}
            text="Most phones write down where a photo was taken, to within a few meters. That is nice in your own album, and nobody’s business in an ad. Here it is taken out, unless you say that everything stays."
          />
        </Cases>
      </Part>
      <div id="phone" className="scroll-mt-4">
        <Part title="JPG straight from the phone" note="The names may differ a little from version to version. Photos you already have stay HEIC.">
          <Table
            label="Where a phone is told to hand out JPG" heads={['What for', 'Where to look']}
            rows={[
              ['iPhone, new photos', 'Settings, Camera, Formats: Most Compatible'],
              ['iPhone, a photo you send', 'Options, at the top when you share it: Most Compatible'],
              ['iPhone, by cable to a PC', 'Settings, Apps, Photos, Transfer to Mac or PC: Automatic'],
              ['Samsung Galaxy, new photos', 'Camera, its settings, Advanced picture options: High efficiency pictures off'],
            ]}
          />
          <Note>JPG photos take more room on the phone, so most people leave the camera as it is and only change those they pass on.</Note>
        </Part>
      </div>
    </>
  );
}

/* ---------- each page ---------- */

export const KINDS: Record<string, Own> = {
  'heic-to-jpg': {
    drop: 'Drop them to get JPG files', parts: <Heic />,
    open: (className) => <><Bring heic query="?template=heic-to-jpg" drop="Drop them to get JPG files" className={className} /><HeicCheck phone="#phone" /></>,
    media: (
      <Media>
        <Sides
          className="aspect-[3/2]" label="The edge between the HEIC file, as a program shows it that does not know it, and the JPG" says={['IMG_2041.HEIC', 'IMG_2041.jpg']}
          left={<Unknown className="w-full [&_svg]:size-16 sm:[&_svg]:size-20"><span className="text-sm">No preview</span></Unknown>}
          right={<img src={file('mandarins-large.jpg')} alt="Mandarins on a small tree, in a strong orange" width={1080} height={720} fetchPriority="high" decoding="async" className="size-full object-cover" />}
        />
        <Note>Left as a program shows it that does not know HEIC, right as a JPG. Photo: Erwan Hesry, CC0.</Note>
      </Media>
    ),
    thumb: (
      <Thumb>
        <Photo of="mandarins" large="mandarins-large.jpg" /><span className="absolute inset-0 [clip-path:inset(0_50%_0_0)]"><Unknown className="w-full [&_svg]:mb-[8cqw] [&_svg]:size-[22cqw]" /></span><Edge />
        <Tag className="bottom-[5cqw] left-[5cqw]">HEIC</Tag><Tag className="right-[5cqw] bottom-[5cqw]">JPG</Tag>
      </Thumb>
    ),
  },
};
