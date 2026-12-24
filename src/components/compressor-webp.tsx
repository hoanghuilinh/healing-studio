// The pages that make JPG and PNG files out of WebP files. Their words are in src/data/compressor-pages.ts.
import Link from 'next/link';
import { Sides } from '@/tools/image-compressor/sides';
import { Bar, Close, Edge, file, Media, Named, Note, type Own, Photo, size, Tag, Thumb, Unknown } from './compressor-pieces';
import { Case, Cases } from './page-code';
import { link, Out, Part, Table } from './page-parts';

const TOOL = '/tools/image-compressor';
const Sticker = ({ className = '', now }: { className?: string; /** At the top of the page. */ now?: boolean }) => <img src={file('sticker.webp')} alt="" width={512} height={512} loading={now ? undefined : 'lazy'} fetchPriority={now ? 'high' : undefined} decoding="async" className={className} />;

/* ---------- WebP to JPG ---------- */

/** Twelve photos of 1,280 by 720 pixels, together. */
const TWELVE = [
  { name: 'WebP', more: 'as they came, at a quality of 80', kb: 837 },
  { name: 'JPG from here', more: 'looks the same', kb: 1243 },
  { name: 'JPG elsewhere', more: 'at the 92 it comes with', kb: 2292 },
], MOST = Math.max(...TWELVE.map((t) => t.kb));
/** One picture of a film: the same photo, a little further each time. */
const Frame = ({ at, name }: { at: number; name: string }) => <span className="relative block overflow-clip rounded-sm bg-[#17141F]"><img src={file('photo-plane.jpg')} alt="" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full scale-150 object-cover" style={{ translate: `${12 - at * 8}% 0` }} /><span className="absolute bottom-1 left-1 rounded-full bg-[#17141F] px-1.5 text-[0.6875rem] leading-snug text-white">{name}</span></span>;

const ToJpg = () => (
  <>
    <Part title="What opens a WebP, and what does not">
      <Table
        label="What opens WebP pictures" heads={['Where', 'Opens WebP', 'Good to know']}
        rows={[
          ['Browsers', 'Yes', <>Chrome since 2014, Firefox since 2019, Safari since 2020 (<Out href="https://developers.google.com/speed/webp/faq">Google</Out>)</>],
          ['iPhone, iPad and Mac', 'Yes', <>Since iOS 14 and macOS Big Sur, both from 2020 (<Out href="https://developer.apple.com/documentation/safari-release-notes/safari-14-release-notes">Apple</Out>)</>],
          ['Android', 'Yes', <>Since version 4, and see-through ones since 4.2 (<Out href="https://developer.android.com/media/platform/supported-formats">Android</Out>)</>],
          ['Windows', 'Windows 11', <>In Photos since 2023. Where it does not, a free extension from the Microsoft Store helps, also in Windows 10 (<Out href="https://apps.microsoft.com/detail/9pg2dk419drg">Microsoft</Out>)</>],
          ['Word and PowerPoint', 'With Microsoft 365', <>Older ones that were bought once may not (<Out href="https://insider.office.com/blog/add-webp-images-to-office-creations">Microsoft</Out>)</>],
          ['Mail in Outlook on Windows', 'Not in the classic one', <>A picture in a newsletter stays empty there (<Out href="https://caniemail.com/features/image-webp">Can I email</Out>)</>],
          ['Photoshop', 'Since 23.2', <>From 2022. Older ones need a plug-in (<Out href="https://helpx.adobe.com/photoshop/desktop/save-and-export/save-files/save-and-open-webp-files-in-photoshop.html">Adobe</Out>)</>],
          ['Forms, shops and print', 'Often not', 'When it says JPG or PNG, a WebP is turned away'],
        ]}
      />
    </Part>
    <Part title="How much larger the JPG gets">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
        <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
          <p>JPG is the older way to write a picture, and for the same look it needs about half as much room again. No converter gets around that.</p>
          <p>What it can do is not to waste any more. Many save every picture at one high number to be on the safe side, and then the JPG is nearly three times as large as the WebP. This tool compares each JPG with its WebP the way eyes do, and stops where a difference would begin to show.</p>
          <p>Screenshots, logos and stickers come out smaller and sharper <Link href={`${TOOL}/webp-to-png`} className={link}>as a PNG</Link>.</p>
        </div>
        <figure className="min-w-0 rounded-2xl border border-border bg-card p-4">
          <ol className="flex flex-col gap-3">{TWELVE.map((t) => <Bar key={t.name} name={t.name} more={t.more} value={size(t.kb)} part={t.kb / MOST} />)}</ol>
          <figcaption className="mt-4 text-xs text-muted-foreground">Twelve photos of 1,280 × 720 pixels, together. Elsewhere means ImageMagick, which many converters are built on.</figcaption>
        </figure>
      </div>
    </Part>
    <Part title="What can go wrong on the way">
      <Cases>
        <Case
          bare title="Only the name has changed" labels={['Renamed to photo.jpg', 'Turned into a JPG']} wrong={<Unknown className="w-full [&>span]:left-1/2 [&_svg]:size-10"><span className="text-[0.6875rem] leading-tight whitespace-nowrap">Not a JPG file</span></Unknown>} right={<Photo of="photo-plane" />}
          text="With .jpg at its end a WebP is still a WebP. Some programs look inside and open it, others call it damaged, and forms turn it away. Some websites hand out such files as well. The tool looks inside, and makes a real JPG of it."
        />
        <Case
          bare title="Black around a sticker" labels={['Elsewhere', 'Here, on white']}
          wrong={<img src={file('sticker-black.jpg')} alt="" width={288} height={288} loading="lazy" decoding="async" className="absolute inset-0 size-full bg-black object-contain" />} right={<Sticker className="absolute inset-0 size-full object-contain" />}
          text="A JPG has no see-through pixels. Where a program does not put a color behind them, black comes out, often with ragged edges. Here it is white, or the color that you pick as the background."
        />
        <Case
          bare title="A small copy stays small" labels={['From a list, 240 px wide', 'From its own page, 1,080 px']}
          wrong={<img src={file('plane-far.jpg')} alt="" width={80} height={53} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />} right={<img src={file('plane-near.jpg')} alt="" width={360} height={240} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />}
          text="In lists and search results websites show small copies, and that is what you save there. Open the picture on its own page first and save the large one: no converter can add what is not in the file."
        />
        <Case
          bare title="A picture that moves" labels={['Elsewhere, a file for each', 'Here, the first one']}
          wrong={<span className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1 p-1">{[0, 1, 2, 3].map((i) => <Frame key={i} at={i} name={`-${i}.jpg`} />)}</span>} right={<span className="absolute inset-0 grid p-1"><Frame at={0} name=".jpg" /></span>}
          text="A WebP can move like a GIF, a JPG cannot. Some programs give up on it, and others make a file of every single picture. Here you get the first one. To keep it moving, leave it a WebP."
        />
      </Cases>
    </Part>
    <Part title="Without this page" note="For one or two pictures, what you have is enough. The names may differ a little from version to version.">
      <Table
        label="Turning a WebP into a JPG with what is there" heads={['On', 'How', 'Good to know']}
        rows={[
          ['A Mac', 'In the Finder, right-click the file: Quick Actions, Convert Image', <>As JPG, PNG or HEIF, several at once (<Out href="https://support.apple.com/guide/mac-help/perform-quick-actions-in-the-finder-on-mac-mchl97ff9142/mac">Apple</Out>)</>],
          ['An iPhone or iPad', 'In Files, touch and hold the file: Quick Actions, Convert Image', 'Since iOS 16'],
          ['Windows', 'Open it in Paint: File, Save as, JPEG picture', 'One at a time'],
          ['Any computer', 'Copy the picture in the browser, and paste it where you need it', 'A program gets the picture then, and not the file'],
        ]}
      />
    </Part>
  </>
);

export const webpToJpg: Own = {
  drop: 'Drop them to get JPG files', parts: <ToJpg />,
  media: (
    <Media>
      <Sides
        className="aspect-[3/2]" label="The edge between the WebP and the JPG" says={['photo.webp, 45 KB', 'photo.jpg, 67 KB']}
        left={<img src={file('plane.webp')} alt="The wooden propeller of an old airplane, as a WebP" width={1080} height={720} decoding="async" className="size-full object-cover" />}
        right={<img src={file('plane.jpg')} alt="The same photo as a JPG, with no difference to be seen" width={1080} height={720} fetchPriority="high" decoding="async" className="size-full object-cover" />}
      />
      <Note>One photo of 1,080 × 720 pixels, as this tool makes it a JPG. Photo: Travis Soule, CC0.</Note>
    </Media>
  ),
  thumb: <Thumb><Photo of="photo-plane" large="plane.jpg" /><Edge /><Tag className="bottom-[5cqw] left-[5cqw]">WebP</Tag><Tag className="right-[5cqw] bottom-[5cqw]">JPG</Tag></Thumb>,
};

/* ---------- WebP to PNG ---------- */

/** Five WebP files, and then as a PNG: from ImageMagick, and from here. */
const FIVE = [
  { name: 'Sticker, 512 × 512', picture: 'sticker.webp', whole: true, kb: [23, 187, 36] },
  { name: 'Logo', picture: 'kind-logo.png', whole: true, kb: [9.9, 27, 5.6] },
  { name: 'Screenshot', picture: 'kind-screenshot.png', kb: [42, 131, 40] },
  { name: 'Drawing', picture: 'kind-drawing.png', kb: [43, 70, 18] },
  { name: 'Photo', picture: 'photo-cat.jpg', kb: [53, 762, 280] },
];
/** Opens the tool with a longest side as well. */
const At = ({ side, children }: { side: number; children: string }) => <a href={`${TOOL}?template=webp-to-png&side=${side}`} className={link}>{children}</a>;
/** A few messages, and the sticker among them. */
const Said = ({ className, wide }: { className: string; wide: string }) => <span className={`absolute flex flex-col gap-[1.6cqw] rounded-[3cqw] bg-white p-[2.6cqw] ${className}`}><i className={`h-[1.6cqw] rounded-full bg-[#17141F]/20 ${wide}`} /><i className="h-[1.6cqw] w-[12cqw] rounded-full bg-[#17141F]/20" /></span>;
const Chat = ({ boxed }: { boxed?: boolean }) => (
  <span className="@container absolute inset-0 bg-[#CFE0D4]">
    <Said className="top-[4cqw] left-[4cqw]" wide="w-[15cqw]" /><Said className="top-[10cqw] right-[4cqw]" wide="w-[13cqw]" />
    <span className={`absolute top-1/2 left-1/2 block w-[48cqw] -translate-1/2 ${boxed ? 'bg-white' : ''}`}><Sticker now className="h-auto w-full" /></span>
  </span>
);
/** Dark letters in a dark chat, as they are and with an outline. */
const Dark = ({ line }: { line?: boolean }) => <span className="absolute inset-0 grid grid-rows-[100%] place-items-center bg-[#282C3C]"><img src={file('logo.png')} alt="" width={1200} height={480} loading="lazy" decoding="async" className={`h-auto w-[84%] ${line ? '[filter:drop-shadow(1.5px_0_#fff)_drop-shadow(-1.5px_0_#fff)_drop-shadow(0_1.5px_#fff)_drop-shadow(0_-1.5px_#fff)]' : ''}`} /></span>;

const ToPng = () => (
  <>
    <Part title="How large the PNG gets" note="A PNG writes down every pixel, and that takes room. From here it gets as few colors as it can have without looking any different.">
      <Table
        label="Five WebP files as a PNG" heads={['Picture', 'WebP', 'PNG elsewhere', 'PNG from here']}
        rows={FIVE.map(({ name, picture, whole, kb: [webp, theirs, ours] }) => [<Named key="name" picture={picture} whole={whole}>{name}</Named>, size(webp), size(theirs), <strong key="ours" className="font-semibold">{size(ours)}</strong>])}
      />
      <Note>Elsewhere means ImageMagick, which many converters are built on. With Lossless a file from here takes 10 to 30% less than that, and no color is left out. The photo is better off <Link href={`${TOOL}/webp-to-jpg`} className={link}>as a JPG</Link>: 78 KB, and it looks the same.</Note>
    </Part>
    <Part title="What chats and stores ask for" note="As they wrote it in December 2026. A link opens the tool with that size.">
      <Table
        label="Sizes for stickers, emoji and icons" heads={['For', 'What it takes', 'What to pick here']}
        rows={[
          [<Out key="a" href="https://core.telegram.org/stickers">Telegram, sticker</Out>, 'PNG or WebP, one side exactly 512\u00a0px', <At key="at" side={512}>PNG, 512 px</At>],
          [<Out key="b" href="https://support.discord.com/hc/en-us/articles/4402687377815-Tips-for-Sticker-Creators-FAQ">Discord, sticker</Out>, 'PNG, exactly 320\u00a0×\u00a0320\u00a0px, up to 512\u00a0KB', <><At side={320}>PNG, 320 px</At>, from a square one</>],
          [<Out key="c" href="https://support.discord.com/hc/en-us/articles/360036479811-How-to-Add-Custom-Emojis-on-Discord">Discord, emoji</Out>, 'PNG, JPG, GIF or WebP, up to 256\u00a0KB', 'Leave it as it is'],
          [<Out key="d" href="https://slack.com/help/articles/206870177-Add-custom-emoji">Slack, emoji</Out>, 'PNG, JPG or GIF, square, up to 128\u00a0KB', <At key="at" side={128}>PNG, 128 px</At>],
          [<Out key="e" href="https://github.com/WhatsApp/stickers/blob/master/Android/README.md">WhatsApp, sticker</Out>, 'Only WebP, 512\u00a0×\u00a0512\u00a0px, up to 100\u00a0KB', 'Leave it as it is'],
          [<Out key="f" href="https://developer.android.com/distribute/google-play/resources/icon-design-specifications">Google Play, app icon</Out>, 'PNG, 512\u00a0×\u00a0512\u00a0px, up to 1\u00a0MB', <At key="at" side={512}>PNG, 512 px</At>],
        ]}
      />
      <Note>The tool makes pictures smaller, never larger, and it does not cut them.</Note>
    </Part>
    <Part title="What to know before">
      <Cases>
        <Case
          bare title="What is gone stays gone" labels={['Out of a WebP at 20', 'Out of the original']} wrong={<Close src="rivets-gone.png" />} right={<Close src="rivets.png" />}
          text="A WebP leaves out what eyes miss, and one that was made very small leaves out more. A PNG keeps all that is there, but it does not bring the rivets of this propeller back. If there is an original somewhere, begin with that."
        />
        <Case
          bare title="Edges like stairs" labels={['As a GIF', 'As a PNG']} wrong={<Close src="edge-gif.png" />} right={<Close src="edge-png.png" />}
          text="In a GIF a pixel can be seen through or not, and nothing between. A PNG has 254 steps between the two, just as a WebP has. So edges stay smooth and shadows soft, whatever is behind them."
        />
        <Case
          bare title="A photo as a PNG" labels={['As a PNG, 650 KB', 'As a JPG, 78 KB']} wrong={<Photo of="photo-cat" />} right={<Photo of="photo-cat" />}
          text="As a WebP this one takes 53 KB, and as a PNG with every pixel twelve times that. It looks no better for it. Do this only when you want to go on editing: then nothing more gets lost each time you save."
        />
        <Case
          bare title="Gone in the dark" labels={['See-through', 'With an outline']} wrong={<Dark />} right={<Dark line />}
          text="What can be seen through takes on whatever is behind it, and in a dark chat dark letters are gone. That is why stickers have a white outline. A logo needs one too, or a second version in light colors."
        />
      </Cases>
    </Part>
  </>
);

export const webpToPng: Own = {
  drop: 'Drop them to get PNG files', parts: <ToPng />,
  media: (
    <Media>
      <Sides className="aspect-[3/2]" label="The edge between the sticker as a JPG and as a PNG" says={['As a JPG', 'As a PNG']} left={<Chat boxed />} right={<Chat />} />
      <Note>A sticker in a chat: a JPG brings a white box along, a PNG does not. Photo: Matt Hoffman, CC0, cut out.</Note>
    </Media>
  ),
  thumb: <Thumb className="grid grid-rows-[100%] place-items-center bg-[#CFE0D4]"><Sticker className="size-[52cqw]" /><Tag className="bottom-[5cqw] left-[5cqw]">WebP</Tag><Tag className="right-[5cqw] bottom-[5cqw]">PNG</Tag></Thumb>,
};
