import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { UiSoundsLoader } from './loader';

const description = 'Free UI sound generator: 11 matching interface sounds, from tap to success and error, in 5 characters. WAV files, or a small script with no audio files.';

export const metadata = pageMetadata({
  path: '/tools/ui-sounds',
  title: 'UI sound effects generator: click, success',
  description,
  image: '/og/ui-sounds-tool.jpg',
  alt: 'The outlines of interface sounds, from tap to notify',
  shared: {
    title: 'UI sounds made in your browser',
    description: '11 matching interface sounds in 5 characters, as WAV files or a small script with no audio files. Free, in your browser.',
  },
});

const STEPS = [
  'Press a sound to hear it. Browsers stay silent until you press something, so nothing plays by itself.',
  'Choose what the sounds are made of, from Soft to Arcade, and set pitch, length and volume for the whole set.',
  'Move single sounds higher or lower, leave out the ones you do not need, and play one six times in a row to see if it annoys.',
  'Download all: a WAV for each sound, a small script that makes them in the browser, and a guide for your coding assistant.',
];

const FAQ = [
  { q: 'Can I use the sounds in my product?', a: 'Yes, in personal and commercial work, with no credit needed. They are made from arithmetic in your browser, not taken from a library.' },
  { q: 'WAV files or the script?', a: 'On a website the script is smaller: a few kilobytes for every sound, with nothing to load. For iOS, Android, games and video, use the WAV files.' },
  { q: 'When should an interface make a sound?', a: 'In answer to something the person did, or for news they asked to hear about. Never on page load or on hover, and always with a way to turn it off.' },
  { q: 'Why do I hear nothing?', a: 'Check that your device is not muted. On an iPhone, the silent switch also silences websites. Small phone speakers hardly play low notes, so raise the pitch if a sound is too quiet there.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up and no watermark. Healing Studio is open source under the MIT license.' },
];

export default function UiSoundsPage() {
  return (
    <ToolPage
      slug="ui-sounds" name="ui sounds" description={description} steps={STEPS} faq={FAQ} examples="Examples"
      about={{
        title: 'About UI sounds',
        text: <>
          Good interface sounds are short, quiet and clearly one family. These eleven share one voice and one pitch, so
          changing the character changes them all together.
        </>,
      }}
    >
      <UiSoundsLoader />
    </ToolPage>
  );
}
