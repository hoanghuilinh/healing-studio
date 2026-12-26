import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { TransparentBackgroundLoader } from './loader';

const description = 'Make the background of a logo, a drawing or a signature transparent, with clean edges and no white rim. Free, no sign-up. Pictures never leave your device.';

export const metadata = pageMetadata({
  path: '/tools/transparent-background',
  title: 'Transparent background maker for logos',
  description,
  image: '/og/transparent-background-tool.jpg',
  alt: 'A logo, half on the white it came with, half in white on a gradient',
  shared: {
    title: 'Transparent background maker',
    description: 'Takes the background out from behind a logo, a drawing or a signature, with clean edges. Free, in your browser.',
  },
});

const STEPS = [
  'Drop a logo, a drawing or a photo of a signature on the page, paste it with Cmd/Ctrl+V, or press Choose picture.',
  'Its background goes by itself, also from inside letters such as an \u201co\u201d. Press a part of the picture to take it out, or to bring it back.',
  'From a signature the paper goes, with the shadows on it and the line under the name. Only the ink stays.',
  'Keep the colors, or make it all black, all white or any color, and see it on white, on black or on a color of your own.',
  'Download a PNG with as much room around it as you want, or a ZIP with the versions in color, black and white.',
];

const FAQ = [
  { q: 'Does it work on photos of people?', a: 'No. It takes out an even background: white, another color, a soft gradient or a sheet of paper. A person in front of a street needs a program that knows what a person is.' },
  { q: 'Why is there no white rim around the logo?', a: 'At an edge, each pixel is part logo and part background. Many tools delete the white pixels and leave the ones in between, which show as a light rim on a dark page. Here it is worked out how much of each pixel is logo, and only the color of the logo itself is kept.' },
  { q: 'My logo is a JPG. Does that work?', a: 'Yes. A JPG has faint specks around its edges. They are measured first, so that they go with the background and the logo keeps its shape. The file you download is a PNG, as a JPG cannot be transparent.' },
  { q: 'Is my picture uploaded?', a: 'No. All of it is worked out in your browser, and your picture never leaves your device.' },
  { q: 'How large can the picture be?', a: 'Up to 40 MB. A computer works on 12 million pixels, a phone on 6 million. A larger picture is made smaller first.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function TransparentBackgroundPage() {
  return (
    <ToolPage
      slug="transparent-background" name="transparent background maker" description={description} steps={STEPS} faq={FAQ} examples="What people use it for"
      about={{
        title: 'About transparent backgrounds',
        text: <>
          A logo on a white box looks wrong on anything that is not white. This tool takes the box away and leaves the logo with
          clean edges, ready for a dark page, a slide, a T-shirt or an email. It does the same for drawings, stamps and
          signatures on paper. Everything happens on your device.
        </>,
      }}
    >
      <TransparentBackgroundLoader />
    </ToolPage>
  );
}
