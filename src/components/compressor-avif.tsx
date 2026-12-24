// The page that makes JPG files out of AVIF files. Its words are in src/data/compressor-pages.ts.
import Link from 'next/link';
import { Sides } from '@/tools/image-compressor/sides';
import { Bar, Close, Edge, file, Media, Note, type Own, Photo, size, Tag, Thumb, Unknown } from './compressor-pieces';
import { Case, Cases } from './page-code';
import { link, Out, Part, Table } from './page-parts';

/** Twelve photos of 1,280 by 720 pixels, together. */
const TWELVE = [
  { name: 'AVIF', more: 'as they came, at a quality of 60', kb: 728 },
  { name: 'JPG from here', more: 'looks the same', kb: 1265 },
  { name: 'JPG elsewhere', more: 'at the 92 it comes with', kb: 2375 },
], MOST = Math.max(...TWELVE.map((t) => t.kb));

const Parts = () => (
  <>
    <Part title="What opens an AVIF, and what does not">
      <Table
        label="What opens AVIF pictures" heads={['Where', 'Opens AVIF', 'Good to know']}
        rows={[
          ['Browsers', 'Yes', <>Chrome since 2020, Firefox since 2021, Safari since 2022, Edge since 2024 (<Out href="https://caniuse.com/avif">Can I use</Out>)</>],
          ['iPhone, iPad and Mac', 'Yes', <>Since iOS 16 and macOS Ventura, both from 2022 (<Out href="https://webkit.org/blog/13399/webkit-features-in-safari-16-1/">WebKit</Out>)</>],
          ['Android', 'Yes', <>Since version 12, from 2021 (<Out href="https://developer.android.com/media/platform/supported-formats">Android</Out>)</>],
          ['Windows 10 and 11', 'With two extensions', <>HEIF Image Extension and AV1 Video Extension, both free in the Microsoft Store (<Out href="https://apps.microsoft.com/detail/9pmmsr1cgpwg">Microsoft</Out>)</>],
          ['Word and PowerPoint', 'With Microsoft 365', <>On Windows, and only with the second of these two (<Out href="https://support.microsoft.com/en-us/article/23a6f06c-ce25-49ce-8801-d1d09ccbcf4e">Microsoft</Out>)</>],
          ['Mail in Outlook on Windows', 'Not in the classic one', <>A picture in a newsletter stays empty there (<Out href="https://www.caniemail.com/features/image-avif/">Can I email</Out>)</>],
          ['Photoshop', 'Since 26.8', <>From June 2025. Older ones need a plug-in (<Out href="https://helpx.adobe.com/id_en/photoshop/using/whats-new/2025-6.html">Adobe</Out>)</>],
          ['Forms, shops and print', 'Rarely', <>Shopify, for one, takes PNG, JPG, WebP, HEIC and GIF (<Out href="https://help.shopify.com/en/manual/products/product-media/product-media-types">Shopify</Out>)</>],
        ]}
      />
    </Part>
    <Part title="How much larger the JPG gets">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
        <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
          <p>AVIF is the thriftiest kind of picture that every browser shows, and JPG has been around since 1992. For the same look a JPG needs about three quarters more room, and no converter gets around that.</p>
          <p>Most of them make it worse: they save every picture at one high number to be on the safe side, and the JPG is more than three times as large. This tool compares each JPG with its AVIF the way eyes do, and stops where a difference would begin to show.</p>
          <p>On a website of your own leave them as they are: every browser shows AVIF by now. Where a shop or a program for websites turns it away, <Link href="/tools/image-compressor/optimize-images-for-web" className={link}>WebP</Link> is the next best.</p>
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
          bare title="Gray, or nearly black" labels={['Elsewhere', 'Here']} wrong={<Photo of="bulbs-gray" />} right={<Photo of="bulbs" />}
          text="Some cameras and photo programs save AVIF for HDR screens. The numbers in there stand for light, and a program that takes them for ordinary colors makes the picture gray or dark. Here the light is brought down to what every screen can show."
        />
        <Case
          bare title="Smooth, where there was more" labels={['Out of a very small AVIF', 'Out of the original']} wrong={<Close src="scales-gone.png" />} right={<Close src="scales.png" />}
          text="An AVIF that was made too small has no blocks as an old JPG would. It smooths over what takes too much room, and that looks clean. But most scales of this bronze lion are gone, and no converter brings them back. Begin with the original, if there is one."
        />
        <Case
          bare title="Only the name has changed" labels={['Renamed to photo.jpg', 'Turned into a JPG']} wrong={<Unknown className="w-full [&>span]:left-1/2 [&_svg]:size-10"><span className="text-[0.6875rem] leading-tight whitespace-nowrap">Not a JPG file</span></Unknown>} right={<Photo of="photo-door" />}
          text="An AVIF stays one, whatever its name says, and few programs look inside. Some websites hand it out like that as well: the address ends in .jpg, and what comes is an AVIF. The tool looks inside, and makes a real JPG of it."
        />
        <Case
          bare title="A black box around it" labels={['Elsewhere', 'Here, on white']}
          wrong={<img src={file('cup-black.jpg')} alt="" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full bg-black object-contain" />} right={<img src={file('cup-small.webp')} alt="" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full object-contain" />}
          text="Shops like to hand out their products as see-through AVIF. A JPG has no see-through pixels, and where a program puts nothing behind them, black comes out. Here it is white, or the color that you pick."
        />
      </Cases>
    </Part>
    <Part title="Without this page" note="For one or two pictures, what you have is enough. The names may differ a little from version to version.">
      <Table
        label="Turning an AVIF into a JPG with what is there" heads={['On', 'How', 'Good to know']}
        rows={[
          ['A Mac', 'Open it in Preview: File, Export, JPEG', <>Since macOS Ventura. Several at once, when they are selected at the side (<Out href="https://support.apple.com/guide/preview/convert-image-file-types-prvw1012/mac">Apple</Out>)</>],
          ['Windows', 'Open it in Paint: File, Save as, JPEG picture', 'When both extensions from above are there'],
          ['Any computer', 'Copy the picture in the browser, and paste it where you need it', 'A program gets the picture then, and not the file'],
          ['The website itself', 'Where the address of the picture says avif, write jpg and press Enter', 'Works with many shops and picture services, but not with all'],
        ]}
      />
    </Part>
  </>
);

export const avifToJpg: Own = {
  drop: 'Drop them to get JPG files', parts: <Parts />,
  media: (
    <Media>
      <Sides
        className="aspect-[3/2]" label="The edge between the AVIF and the JPG" says={['photo.avif, 44 KB', 'photo.jpg, 77 KB']}
        left={<img src={file('door.avif')} alt="A door handle in the shape of a bronze lion on a red door, as an AVIF" width={1080} height={720} decoding="async" className="size-full object-cover" />}
        right={<img src={file('door.jpg')} alt="The same photo as a JPG, with no difference to be seen" width={1080} height={720} fetchPriority="high" decoding="async" className="size-full object-cover" />}
      />
      <Note>One photo of 1,080 × 720 pixels, as this tool makes it a JPG. Photo: Mattias Andersson, CC0.</Note>
    </Media>
  ),
  thumb: <Thumb><Photo of="photo-door" large="door.jpg" /><Edge /><Tag className="bottom-[5cqw] left-[5cqw]">AVIF</Tag><Tag className="right-[5cqw] bottom-[5cqw]">JPG</Tag></Thumb>,
};
