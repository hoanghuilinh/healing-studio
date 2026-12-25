// The page that makes PNG files out of JPG files. Its words are in src/data/compressor-pages.ts, and the question what for in src/tools/image-compressor/what-for.tsx.
import { PurposeBring, Purposes, WhatFor } from '@/tools/image-compressor/what-for';
import { Close, Edge, Media, Named, Note, type Own, Photo, size, Tag, Thumb, Unknown } from './compressor-pieces';
import { Link } from './link';
import { Case, Cases } from './page-code';
import { link, Out, Part, Table } from './page-parts';

/** Six pictures saved as a JPG at a quality of 85, and then as a PNG: from here, looking the same and with every pixel as it is, and from ImageMagick. */
const SIX = [
  { name: 'Photo of a bell', picture: 'photo-bell.jpg', kb: [85, 273, 508, 560] },
  { name: 'Photo of a cat', picture: 'photo-cat.jpg', kb: [115, 318, 706, 858] },
  { name: 'Picture from an AI', picture: 'photo-made.jpg', kb: [109, 347, 621, 759] },
  { name: 'Screenshot', picture: 'kind-screenshot.png', kb: [92, 75, 241, 299] },
  { name: 'Drawing', picture: 'kind-drawing.png', kb: [55, 54, 204, 220] },
  { name: 'Logo', picture: 'kind-logo.png', whole: true, kb: [24, 12, 94, 101] },
];
const Logo = ({ boxed }: { boxed?: boolean }) => <span className="absolute inset-0 grid grid-rows-[100%] place-items-center bg-[#F2C894]"><span className={`grid w-[88%] place-items-center py-2 ${boxed ? 'bg-white' : ''}`}><img src="/cut/logo.webp" alt="" width={1024} height={521} loading="lazy" decoding="async" className="h-auto w-[94%]" /></span></span>;

const Parts = () => (
  <>
    <Part title="What a PNG changes, and what it does not">
      <Cases>
        <Case
          bare title="It does not get sharper" labels={['A poor JPG, close up', 'The PNG of it']} wrong={<Close src="petal-blocks.png" />} right={<Close src="petal-blocks.png" />}
          text="What a JPG has left out is gone, and a PNG keeps its squares just as they are. For a better picture go back to the original, or to the largest copy of it that you can find."
        />
        <Case
          bare title="It does not get see-through" labels={['The PNG of a JPG', 'Its background taken out']} wrong={<Logo boxed />} right={<Logo />}
          text={<>A JPG has a color in every pixel, also where there is nothing, and the PNG keeps it. For a logo, a drawing or a signature <Link href="/tools/transparent-background/remove-white-background" className={link}>Transparent background</Link> takes it out, and the edges stay clean.</>}
        />
        <Case
          bare title="What you add stays sharp" labels={['Saved as a JPG', 'Saved as a PNG']} wrong={<Close src="note-jpg.png" />} right={<Close src="note-png.png" />}
          text="Write on a photo and save it as a JPG, and specks gather around the letters. In a PNG every edge stays as it was drawn. So work on a PNG, and make a JPG of it only at the end."
        />
        <Case
          bare title="A new name is not enough" labels={['Renamed to photo.png', 'Turned into a PNG']} wrong={<Unknown className="w-full [&>span]:left-1/2 [&_svg]:size-10"><span className="text-[0.6875rem] leading-tight whitespace-nowrap">Not a PNG file</span></Unknown>} right={<Photo of="photo-bell" />}
          text="With .png at its end a JPG is still a JPG. Many programs look inside and open it all the same, others call it damaged, and a form may turn it away. The tool makes a real PNG of it."
        />
      </Cases>
    </Part>
    <Part title="How large the PNG gets" note="A JPG leaves out what eyes miss. A PNG writes down every pixel, and that takes room.">
      <Table
        label="Six JPG files as a PNG" heads={['Picture', 'JPG', 'PNG that looks the same', 'Lossless PNG', 'PNG elsewhere']}
        rows={SIX.map(({ name, picture, whole, kb: [jpg, same, exact, theirs] }) => [<Named key="name" picture={picture} whole={whole}>{name}</Named>, size(jpg), <strong key="same" className="font-semibold">{size(same)}</strong>, size(exact), size(theirs)])}
      />
      <Note>The first two PNG files are from here. Elsewhere means ImageMagick, which many converters are built on. For a website, an email or a phone that is full, photos are better off <Link href="/tools/image-compressor/compress-jpeg" className={link}>as a smaller JPG</Link>. Photos: Joanna M and Bastian Greshake Tzovaras, both CC0.</Note>
    </Part>
    <Part title="Without this page" note="For one or two pictures, what you have is enough. The names may differ a little from version to version.">
      <Table
        label="Turning a JPG into a PNG with what is there" heads={['On', 'How', 'Good to know']}
        rows={[
          ['A Mac', 'In the Finder, right-click the file: Quick Actions, Convert Image', <>As PNG, several at once (<Out href="https://support.apple.com/guide/mac-help/perform-quick-actions-in-the-finder-on-mac-mchl97ff9142/mac">Apple</Out>)</>],
          ['An iPhone or iPad', 'In Files, touch and hold the file: Quick Actions, Convert Image', 'Since iOS 16'],
          ['Windows', 'Open it in Paint: File, Save as, PNG picture', 'One at a time'],
        ]}
      />
      <Note>All of them keep every color, so a photo gets about as large as in “PNG elsewhere” above.</Note>
    </Part>
  </>
);

export const jpgToPng: Own = {
  drop: 'Drop them to get PNG files', parts: <Parts />, media: <Media><WhatFor /></Media>,
  around: (page) => <Purposes>{page}</Purposes>, open: (className) => <PurposeBring className={className} />,
  thumb: <Thumb><Photo of="photo-bell" large="bell.jpg" /><Edge /><Tag className="bottom-[5cqw] left-[5cqw]">JPG</Tag><Tag className="right-[5cqw] bottom-[5cqw]">PNG</Tag></Thumb>,
};
