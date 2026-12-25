// The page that makes JPG files out of PNG files, with a color behind what was see-through. Its words are in src/data/compressor-pages.ts.
import type { ReactNode } from 'react';
import { Behind, GroundBring, Grounds } from '@/tools/image-compressor/behind';
import { CLEAR, Edge, file, Media, Named, Note, type Own, Photo, size, Tag, Thumb } from './compressor-pieces';
import { Link } from './link';
import { Case, Cases } from './page-code';
import { link, Out, Part, Table } from './page-parts';

/** Six PNG files as they came, and then as a JPG and as a PNG that look the same. */
const SIX = [
  { name: 'Photo', picture: 'photo-cat.jpg', kb: [1131, 86, 342] },
  { name: 'Picture from an AI', picture: 'photo-made.jpg', kb: [1208, 71, 343] },
  { name: 'Product, cut out', picture: 'cup-small.webp', kb: [767, 58, 156] },
  { name: 'Screenshot', picture: 'kind-screenshot.png', kb: [117, 65, 40] },
  { name: 'Drawing', picture: 'kind-drawing.png', kb: [67, 36, 18] },
  { name: 'Logo', picture: 'kind-logo.png', whole: true, kb: [26, 14, 5.6] },
];
const Best = ({ children }: { children: string }) => <strong className="font-semibold">{children}</strong>;
const Cup = ({ className = '' }: { className?: string }) => <img src={file('cup-small.webp')} data-large={file('cup.webp')} alt="" width={480} height={320} loading="lazy" decoding="async" className={`size-full object-contain ${className}`} />;
/** A page with a picture on it, in pink. */
const Pink = ({ children }: { children: ReactNode }) => <span className="absolute inset-0 grid grid-rows-[100%] place-items-center bg-[#F4C7D8]">{children}</span>;
const Shot = () => <img src={file('shot.png')} alt="" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-left-top" />;

const Parts = () => (
  <>
    <Part title="Which PNG gains from it" note="Six files as they came, and as this tool makes them, all looking the same. A JPG is made for photos. With words, lines and flat colors a PNG with few of them is smaller, and sharper.">
      <Table
        label="Six PNG files, as a JPG and as a smaller PNG" heads={['Picture', 'As it came', 'JPG', 'PNG from here']}
        rows={SIX.map(({ name, picture, whole, kb: [came, jpg, png] }) => [<Named key="name" picture={picture} whole={whole}>{name}</Named>, size(came), jpg < png ? <Best key="jpg">{size(jpg)}</Best> : size(jpg), png < jpg ? <Best key="png">{size(png)}</Best> : size(png)])}
      />
      <Note>The cut-out product and the logo are on white as a JPG. Where they have to stay see-through, take the PNG. Pictures: Bastian Greshake Tzovaras, Marc Gilligan and Matt Hoffman, all CC0.</Note>
    </Part>
    <Part title="Who wants a JPG, or nothing see-through" note="As they wrote it in December 2026.">
      <Table
        label="What shops and stores ask for" heads={['Where', 'What it takes', 'What to pick here']}
        rows={[
          [<Out key="a" href="https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/">App Store, screenshots</Out>, 'JPG, or PNG without an alpha channel', 'JPG, or a PNG from here'],
          [<Out key="b" href="https://support.google.com/googleplay/android-developer/answer/9866151">Google Play, screenshots</Out>, 'The same, up to 8\u00a0MB', 'JPG, or a PNG from here'],
          [<Out key="c" href="https://sellercentral.amazon.com/gp/help/external/G75PWC4THA8J269P">Amazon, main picture</Out>, 'Pure white behind the product, best as a JPG', 'White, JPG'],
          [<Out key="d" href="https://help.etsy.com/hc/en-us/articles/115015663347-Requirements-and-Best-Practices-for-Images-in-Your-Etsy-Shop">Etsy</Out>, 'PNG too, but see-through parts turn black', 'Your color, JPG'],
          [<Out key="e" href="https://developer.ebay.com/api-docs/user-guides/static/trading-user-guide/picture-hosting.html">eBay</Out>, 'Nearly every kind, and makes a JPG of it', 'Your color, JPG'],
          ['Forms of offices and schools', 'Often only JPG, and only so many KB', <Link key="kb" href="/tools/image-compressor/compress-image-to-100kb" className={link}>Up to a file size</Link>],
        ]}
      />
      <Note>An alpha channel says how see-through each pixel is. Many programs write one into every PNG, and the app stores turn those away even when nothing is see-through. A JPG has none, and neither has a PNG from here that does not need it.</Note>
    </Part>
    <Part title="What can go wrong on the way">
      <Cases>
        <Case
          bare title="Black where there was nothing" labels={['Elsewhere', 'Here, on white']}
          wrong={<img src={file('cup-black.jpg')} alt="" width={480} height={320} loading="lazy" decoding="async" className="absolute inset-0 size-full bg-black object-contain" />} right={<Cup className="absolute inset-0" />}
          text="See-through pixels have a color as well, and mostly it is black. A program that simply makes them solid brings it out, and a soft shadow turns into a dark slab. Here each pixel is mixed with the color you pick."
        />
        <Case
          bare title="A white box on a colored page" labels={['On white', 'On the color of the page']}
          wrong={<Pink><span className="block aspect-[3/2] w-[84%] bg-white"><Cup /></span></Pink>} right={<Pink><span className="block aspect-[3/2] w-[84%]"><Cup /></span></Pink>}
          text="A JPG is always a full rectangle, and on a page that is not white one sees it. Give it the color of the page, and the box is gone. Where the page has a pattern or a dark version, leave the picture a PNG."
        />
        <Case
          bare title="The best quality, of 100" labels={['At 100, 558 KB', 'Here, 86 KB']} wrong={<Photo of="photo-cat" />} right={<Photo of="photo-cat" />}
          text="Many converters have a slider that ends at 100, and it sounds like the best. It takes more than six times the room, and side by side nobody finds a difference. The tool measures for each picture how far down it can go."
        />
        <Case
          bare title="A screenshot saved as a JPG" labels={['As a JPG, 65 KB', 'As a PNG, 40 KB']} wrong={<Shot />} right={<Shot />}
          text="Words and flat colors are the wrong thing for a JPG: it gets larger than a good PNG, and less sharp. When you bring such a picture, the tool says how small it would be as a PNG, with a button to take that instead."
        />
      </Cases>
    </Part>
  </>
);

export const pngToJpg: Own = {
  drop: 'Drop them to get JPG files', parts: <Parts />, media: <Media><Behind /></Media>,
  around: (page) => <Grounds>{page}</Grounds>, open: (className) => <GroundBring className={className} />,
  thumb: (
    <Thumb className={`${CLEAR} bg-[length:9cqw_9cqw]`}>
      <span className="absolute inset-y-0 right-0 left-1/2 bg-[#FFC83C]" /><Cup className="absolute inset-0" /><Edge />
      <Tag className="bottom-[5cqw] left-[5cqw]">PNG</Tag><Tag className="right-[5cqw] bottom-[5cqw]">JPG</Tag>
    </Thumb>
  ),
};
