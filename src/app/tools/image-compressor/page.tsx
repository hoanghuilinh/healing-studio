import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { ImageCompressorLoader } from './loader';

const description = 'Free image compressor: makes JPG, PNG and WebP smaller without a visible difference, many at once, or down to a size in KB. Pictures never leave your device.';

export const metadata = pageMetadata({
  path: '/tools/image-compressor',
  title: 'Image compressor for JPG, PNG and WebP',
  description,
  image: '/og/image-compressor-tool.jpg',
  alt: 'A landscape with an edge down its middle: 1.2 MB on the left, 325 KB on the right, and no difference to be seen',
  shared: {
    description: 'JPG, PNG and WebP as small as they get before you would see it, many at once. Free, in your browser, nothing is uploaded.',
  },
});

const STEPS = [
  'Drop pictures on the page, paste one with Cmd/Ctrl+V, or press Choose pictures. Up to 200 at a time.',
  'Pull the edge to compare each one with what it was, and press the picture to see it at 100%.',
  'Say how small they are to be: lossless, looks the same, smaller, or at most so many kilobytes.',
  'If you like, save them as another kind of file, make them smaller in pixels too, or take several widths of each for a website.',
  'Download them under the names they had. Several come as one ZIP.',
];

const FAQ = [
  { q: 'Will I see a difference?', a: 'Not with “Looks the same”: side by side at 100%, you cannot tell the two apart. The tool measures each picture the way eyes see it, and stops before a difference shows. One fixed quality for all is too much for one photo and too little for the next.' },
  { q: 'How do I get a picture under 100 KB?', a: 'Pick “Up to a file size” and type 100. You get the best picture that fits. If it would look bad at its size, it is made smaller in pixels as well, and the tool says so.' },
  { q: 'Are my pictures uploaded?', a: 'No. Everything is worked out in your browser, and your pictures never leave your device. It also works on a slow connection, as nothing has to be sent.' },
  { q: 'What is hidden in a photo?', a: 'Often the place it was taken at, to a few meters, with the day, the phone and sometimes its serial number. The tool shows what is in yours and takes it out. If you like, the day and the camera stay, so that your photos keep their order, or everything does.' },
  { q: 'Do the colors of a photo stay the same?', a: 'Yes, also the strong ones that only newer screens show. Phones and Macs say what their colors mean in a profile (Display P3). A photo that has such colors takes its profile along into the JPG, PNG or WebP. A profile that is not needed is left out, which makes a file up to 3 KB smaller.' },
  { q: 'Does it take the HEIC photos of an iPhone?', a: 'Yes, and makes JPG files of them, which open everywhere. It is your device that opens them, not a website: that works in Safari, and in Chrome on nearly every phone, Mac and Windows computer. Edge on Windows needs the HEVC extension of the Microsoft Store, and Firefox cannot do it yet. Where it does not work, the tool says so.' },
  { q: 'Which kind of file is the smallest?', a: 'WebP, in most cases. Without that: JPG for photos, and PNG for screenshots, logos and drawings. A photo saved as a PNG is often ten times as large as it has to be, and the tool tells you.' },
  { q: 'Can it make several sizes for a website?', a: 'Yes. Tick “Several widths, for a website” and say how wide the picture gets on your page. You get a file for each kind of screen, and the HTML with srcset and sizes that lets the browser take the right one.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function ImageCompressorPage() {
  return (
    <ToolPage
      slug="image-compressor" name="image compressor" description={description} steps={STEPS} faq={FAQ} examples="What people use it for"
      about={{
        title: 'About the image compressor',
        text: <>
          Large pictures are the first thing that makes a page slow. This tool makes JPG, PNG and WebP files as small as they get
          before you would see it, and shows both beside each other. It writes its own JPG and PNG files, smaller than those of a
          browser, and does all of it on your device.
        </>,
      }}
    >
      <ImageCompressorLoader />
    </ToolPage>
  );
}
