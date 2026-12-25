// The page for JPG files that Windows has called .jfif. Its words are in src/data/compressor-pages.ts.
import { Sides } from '@/components/sides';
import { Edge, file, Media, Note, type Own, Photo, Tag, Thumb } from './compressor-pieces';
import { Case, Cases, Code } from './page-code';
import { Out, Part, Table, V } from './page-parts';

/** One value of the registry says which ending goes with a JPG. */
const KEY = '"HKCR\\MIME\\Database\\Content Type\\image/jpeg" /v Extension';
/** The first bytes of nearly every JPG on the web. Four of them are letters. */
const BYTES = ['FF', 'D8', 'FF', 'E0', '00', '10', '4A', '46', '49', '46', '00'], SPELL = ['', '', '', '', '', '', 'J', 'F', 'I', 'F', ''];
const Bytes = () => (
  <span aria-hidden="true" translate="no" className="flex gap-[0.4em] font-mono text-xs leading-snug">
    {BYTES.map((b, i) => <span key={i} className={`flex flex-col items-center ${SPELL[i] ? 'font-semibold text-foreground' : ''}`}><span>{b}</span><span>{SPELL[i]}</span></span>)}
  </span>
);
/** A file as a computer lists it: a small picture, its name, and what kind it is. */
const Listed = ({ kind, wrong }: { kind: string; wrong?: boolean }) => (
  <span className="absolute inset-0 flex items-center justify-center gap-3 px-3">
    <img src={file('photo-flower.jpg')} alt="" width={72} height={48} loading="lazy" decoding="async" className="size-14 flex-none rounded-md object-cover object-[62%_50%] max-sm:size-10" />
    <span className="flex min-w-0 flex-col items-start gap-1 text-xs leading-tight"><span className="font-semibold">flower.jpg</span><span className={wrong ? 'rounded-sm bg-[#FFD9D2] px-1' : 'px-1'}>{kind}</span></span>
  </span>
);
/** A part of the flower, pixel for pixel. */
const Pixels = ({ src }: { src: string }) => <img src={file(src)} alt="" width={320} height={200} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />;

const Parts = () => (
  <>
    <Part title="How to get a .jpg" note="Inside, a .jfif is a JPG already, so a new name is all it takes. Which way is best depends on how many you have, and where.">
      <Table
        label="Ways to turn a .jfif into a .jpg" heads={['Where', 'How', 'Good to know']}
        rows={[
          ['On any device', 'Here: drop them on this page', 'No pixel changes, and many files get up to 6% smaller'],
          ['One, in Windows', 'Press F2, and write .jpg in the place of .jfif', <>Show the endings first: View, Show, File name extensions (<Out href="https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/common-file-name-extensions-in-windows">Microsoft</Out>)</>],
          ['A folder, in Windows', <V key="ren">ren *.jfif *.jpg</V>, 'Open the folder, click into its address, type cmd and press Enter. Then type this line'],
          ['Several, on a Mac', 'Select them, Control-click one: Rename, Replace Text', <>Find .jfif and replace it with .jpg (<Out href="https://support.apple.com/guide/mac-help/rename-files-folders-and-disks-on-mac-mchlp1144/mac">Apple</Out>)</>],
        ]}
      />
    </Part>
    <Part title="Make Windows stop it" note="Browsers ask Windows which ending goes with a JPG, and on many PCs it answers .jfif. One line changes that answer, for all of them at once.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <ol className="flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
          <li>Press Start, type cmd, and pick Run as administrator.</li>
          <li>Paste the first line and press Enter. Windows says that the operation completed successfully.</li>
          <li>Close your browser and open it again. The next picture is a .jpg.</li>
        </ol>
        <div className="flex min-w-0 flex-col gap-4">
          <div><p className="mb-2 text-sm font-medium">To change it</p><Code label="Windows calls a JPG .jpg again" wrap="words">{`reg add ${KEY} /d .jpg /f`}</Code></div>
          <div><p className="mb-2 text-sm font-medium">Only to see what it says now</p><Code label="What Windows calls a JPG now" wrap="words">{`reg query ${KEY}`}</Code></div>
        </div>
      </div>
      <Note>To go back, write .jfif in the place of .jpg. A large update of Windows may do that too: then paste the line again. The same by hand, in the registry editor: <Out href="https://learn.microsoft.com/en-us/answers/a/5339313">Microsoft’s forum</Out>. A computer from work may not let you.</Note>
    </Part>
    <Part title="One kind of file, many names" note="The first four are the same inside, and a new name is enough for them. The others only sound like it: they need a converter of their own.">
      <Table
        label="Endings that look like JPG" heads={['Ending', 'What it is', 'Good to know']}
        rows={[
          ['.jpg', 'A JPG', 'The usual one, and the only one that every form takes'],
          ['.jpeg', 'A JPG', 'The name in full. Early versions of Windows had room for three letters only'],
          ['.jfif', 'A JPG', 'What many Windows PCs write today'],
          ['.jpe, .pjpeg, .pjp', 'A JPG', 'Old names that are hardly seen any more'],
          ['.jp2', 'JPEG 2000', 'Another kind, for archives and cinemas. Macs open it, Chrome and Firefox do not'],
          ['.jxr', 'JPEG XR', 'Another kind, by Microsoft: screenshots of HDR games on Windows'],
          ['.jxl', 'JPEG XL', <>A new kind. Chrome, Firefox and Safari show it by now, most programs do not (<Out href="https://caniuse.com/jpegxl">Can I use</Out>)</>],
        ]}
      />
    </Part>
    <Part title="What can go wrong on the way">
      <Cases>
        <Case
          bare title="The old ending is still there" labels={['Endings hidden', 'Endings shown']} wrong={<Listed kind="JFIF File" wrong />} right={<Listed kind="JPG File" />}
          text="Windows hides the endings of files it knows. Write .jpg behind the name then, and the file is called flower.jpg.jfif, only you do not see it. What stands under Type tells you. Show the endings first."
        />
        <Case
          bare title="Converted for nothing" labels={['Saved anew at 92', 'From here']} wrong={<Pixels src="flower-changed.png" />} right={<Pixels src="flower-kept.png" />}
          text="Many converters open the picture and save it anew. That makes other pixels of what is red here, and the file is a fifth larger. Nobody sees it the first time, but it adds up. From here every pixel is as it was."
        />
      </Cases>
    </Part>
  </>
);

const Flower = ({ alt, first }: { alt: string; first?: boolean }) => <img src={file('flower.jpg')} alt={alt} width={1080} height={720} fetchPriority={first ? 'high' : undefined} decoding="async" className="size-full object-cover" />;
export const jfifToJpg: Own = {
  drop: 'Drop them to call them .jpg', parts: <Parts />,
  media: (
    <Media>
      <Sides className="aspect-[3/2]" label="The edge between the .jfif and the .jpg" says={['flower.jfif', 'flower.jpg']} left={<Flower alt="A pale yellow rose on a dark ground, called .jfif" />} right={<Flower alt="The same photo, called .jpg: every pixel is the same" first />} />
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground"><p className="min-w-0 flex-1 basis-56">Pull as you like: both are the same. They also begin with the same bytes, and four of those spell JFIF. Photo: Monika Murren, CC0.</p><Bytes /></div>
    </Media>
  ),
  thumb: <Thumb><Photo of="photo-flower" large="flower.jpg" className="object-[62%_50%]" /><Edge /><Tag className="bottom-[5cqw] left-[5cqw]">.jfif</Tag><Tag className="right-[5cqw] bottom-[5cqw]">.jpg</Tag></Thumb>,
};
