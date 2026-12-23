import { ToolPage } from '@/components/tool-page';
import { pageMetadata } from '@/lib/seo';
import { QrCodeLoader } from './loader';

const description = 'Free QR code generator with your logo, colors, gradients and dots, for links, Wi-Fi, contacts and more. Checks that it scans. PNG and SVG, no sign-up.';

export const metadata = pageMetadata({
  path: '/tools/qr-code',
  title: 'QR Code Generator with Logo and Colors',
  description,
  image: '/og/qr-code-tool.jpg',
  alt: 'A Wi-Fi card with a QR code, and four QR codes in different shapes and colors',
});

const STEPS = [
  'Choose what the code does: open a link, join a Wi-Fi, save a contact, start an email, a call or a chat, add an event, show a place or a text.',
  'Fill in the fields. The line under the code says what happens when somebody scans it.',
  'Pick a style and colors, and put your logo in the middle if you have one.',
  'Put it on a card if it should not stand alone: a table card, a label, a sign or a slide, with a title and a line of yours.',
  'Look at what the check under the code says. A press on its button fixes what is in the way.',
  'Try the code on the screen with your own phone, then print the card, or download SVG for print and PNG for everything else.',
];

const FAQ = [
  { q: 'Do these codes stop working some day?', a: 'No. Your link, text or contact is in the code itself, with nothing in between. There is no account, no trial and no address of ours in it, so it works for as long as your page does.' },
  { q: 'Can I change the link after printing?', a: 'Not in the code: what is printed stays. Let it open a page of your own instead, such as example.com/menu, and change what is on that page or where it leads.' },
  { q: 'How large may the logo be?', a: 'It covers a part of the code, which the code repairs. This tool counts how much of the weakest part is gone, takes the level of repair that leaves half of it unused, and says so when a logo asks for more. Smaller is still safer: in our test photos, every step up cost a few readings.' },
  { q: 'Which design scans best?', a: 'Dark squares on something light, with square corner marks and four squares of room around it. The shape of the small squares matters much less. Rounded corner marks were no trouble for four of the six scanners we tried, while the two of OpenCV, found in small scanning programs, often missed them. Circles, leaves and light on dark were missed by three of the six.' },
  { q: 'Can I print a card for a table or a wall?', a: 'Yes. "Put it on a card" adds a title and a line, and can write the network and its password, the link or the date in plain letters too. There are labels, A6, A5, A4, US Letter, squares and slides. Say which paper is in your printer and as many as fit go on a page, four A6 cards on A4, with lines to cut along. The same window saves a PDF.' },
  { q: 'Can I make many codes at once?', a: 'Yes, up to 1,000. The page "Bulk QR code" takes a list from a spreadsheet, or counts by itself from Table 1 to Table 40, and gives you a ZIP or pages of labels with the names on them.' },
  { q: 'Is my Wi-Fi password safe?', a: 'The code is made in your browser and nothing is sent anywhere. The password is not kept, and a link you share leaves it out. Whoever scans the code can read it, so a network for guests is a good idea.' },
  { q: 'PNG or SVG?', a: 'SVG for print, signs and cutting machines, as it is sharp at any size. PNG for documents, chats and websites. Its squares are always a whole number of pixels, so they have clean edges.' },
  { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' },
];

export default function QrCodePage() {
  return (
    <ToolPage
      slug="qr-code" name="QR codes" description={description} steps={STEPS} faq={FAQ} examples="One kind of code at a time"
      about={{
        title: 'About the QR codes',
        text: <>
          A QR code is often the first thing people see of a menu, a poster or a business card. Here it gets your colors, your logo and a shape that suits
          you, and stays a code that works: the check under it comes from thousands of test photos read by six open-source scanners. The cameras of
          phones were not among them, so try the finished code with yours before you print it.
        </>,
      }}
    >
      <QrCodeLoader />
    </ToolPage>
  );
}
