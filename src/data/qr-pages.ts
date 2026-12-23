// The pages under /tools/qr-code/<slug>: one kind of code each, with a small maker on the page. What
// stands between the maker and the steps is in src/components/qr-page.tsx; the tool does not load
// these texts.
import type { PageCopy } from './page-copy';

const FREE = { q: 'Is it free?', a: 'Yes, also for commercial work, with no sign-up. Healing Studio is open source under the MIT license.' };
const EXPIRY = 'No. What you typed is in the squares themselves. No address of ours stands in between that could be switched off, and nobody counts who scans it.';

export const QR_PAGES: PageCopy[] = [
  {
    slug: 'wifi-qr-code', name: 'Wi-Fi QR code', title: 'Wi-Fi QR code generator',
    description: 'Turn your network and its password into a QR code that phones join by themselves. Print it as a card for the table or the wall. Made in your browser. Free.',
    intro: 'Guests point their phone at the code and they are online. Type your network and its password: the card is drawn as you type, and neither of them leaves this page.',
    uses: 'Cafés, holiday homes, waiting rooms, offices, the fridge at home.',
    steps: [
      'Type the name of your network as phones list it, with the same capitals and spaces.',
      'Type the password. WPA, WPA2 and WPA3 are one choice, right for almost every home.',
      'Choose a size and colors, and change the words if you like.',
      'Print it, or download the PNG or the SVG. Join with it once yourself before your guests do.',
    ],
    faq: [
      { q: 'Is my password safe here?', a: 'It is drawn into the code by your own browser. It is not sent to us, not kept, and not part of a link you share. But it is in the code in plain letters: whoever scans the card, or a photo of it, can read it. Give guests a network of their own if your router has one.' },
      { q: 'Does it work with iPhone and Android?', a: 'Yes. The camera of an iPhone or iPad reads it since iOS 11. Android has a scanner in its Wi-Fi settings since version 10, and most camera apps read it too. Anyone else types the password from the card, which is why it is there in letters.' },
      { q: 'It says that it cannot join. What is wrong?', a: 'Most often a letter: Cafe and cafe are two networks, and a space at the end of a name counts. Look at the name in the list of a phone and type it again. If the password was changed since, the card needs to be made again.' },
      { q: 'What about a hidden network?', a: 'Open the full tool and turn on A hidden network. Not every phone joins one from a code: Apple has said that the iPhone does not. A network that shows its name is the safer choice for guests.' },
      { q: 'Does the code expire?', a: `${EXPIRY} It works until you change the name of the network or its password.` },
      { q: 'Can I leave the password off the card?', a: 'Yes, turn off the letters. The code still has to contain it, or no phone could join.' },
      FREE,
    ],
  },
  {
    slug: 'qr-code-with-logo', name: 'QR code with logo', title: 'QR code generator with logo',
    description: 'Put your logo in the middle of a QR code and see at once how much of it can still be repaired. PNG and SVG, made in your browser, no sign-up. Free.',
    intro: 'Choose your logo, or one of twelve signs, and set how large it is. The squares make room for it, and the numbers next to it say what that costs.',
    uses: 'Packaging, business cards, posters, shop windows, slides.',
    steps: [
      'Type the link that the code opens. A short one leaves more room for the logo.',
      'Press Your logo, or drop a picture on the page. An SVG stays an SVG in the file you get.',
      'Set how large it is. The line below says how much of the repair it uses up.',
      'Download the SVG for print, or the PNG for everything else, and scan it with two different phones.',
    ],
    faq: [
      { q: 'How can a code work with a hole in it?', a: 'It says more than it has to: between 7% and 30% of it may be missing, and a scanner works out the rest. A logo in the middle uses up some of that on purpose.' },
      { q: 'How large may the logo be?', a: 'Up to about a quarter of the width it costs little. What counts is how much of the repair is used, not the percentage alone: a logo that is fine in a code with few squares can be too much in another.' },
      { q: 'My logo is white. What do I do?', a: 'Turn on the plate: it puts a color of its own behind the logo, and that color can be the one of your brand.' },
      { q: 'Which file should my logo be?', a: 'An SVG if you have one, as it stays sharp on a poster. A PNG with a see-through background is the next best. A photo works too, with round corners.' },
      { q: 'Is my logo uploaded?', a: 'No. It is opened by your own browser and drawn there. It is not kept either: after closing the page you choose it again.' },
      { q: 'Does the code expire?', a: EXPIRY },
      FREE,
    ],
  },
  {
    slug: 'vcard-qr-code', name: 'vCard QR code', title: 'vCard QR code generator',
    description: 'A QR code that saves you as a contact: name, phone, email and more, without a page in between. See how large it has to be on a business card. Free.',
    intro: 'One scan, one tap, and you are in their contacts. Fill in what matters: every line you leave out makes the squares larger and the code easier to read.',
    uses: 'Business cards, name badges, the last slide of a talk, an email signature.',
    steps: [
      'Type your name and the one or two ways you want to be reached.',
      'Look at the size below the code: it is what your business card needs room for.',
      'Choose colors. Dark squares on a light ground are read best.',
      'Download the SVG for the printer. For a name badge choose the A6 card.',
    ],
    faq: [
      { q: 'What happens when somebody scans it?', a: 'The phone shows a contact with everything you typed, and one button to save it. No app, no page and no network are needed for that.' },
      { q: 'Can I add my photo?', a: 'Not in a code. The largest one there is holds 2,953 bytes, and even a small photo is several times that. Put the photo on a page and make a code of its link.' },
      { q: 'Can I change my number later?', a: 'Not in a printed vCard: the number itself is in the squares. If yours changes often, make a code of a link to your own page, which you can edit at any time.' },
      { q: 'What is the difference to MECARD?', a: 'MECARD is a shorter form from Japanese phones of the early 2000s, without a job title. This page writes vCard 3.0, a standard since 1998 that address books on every system open.' },
      { q: 'How large does it have to be on a business card?', a: 'With a name, a phone number and an email address 3.5 cm, or 1.4 in, reads at once, and 2.2 cm is the least. This page shows both for other contents too.' },
      { q: 'Is my data stored?', a: 'Not by us: the code is made in your browser. Whoever has the card has what is on it, as with any business card.' },
      FREE,
    ],
  },
  {
    slug: 'whatsapp-qr-code', name: 'WhatsApp QR code', title: 'WhatsApp QR code generator',
    description: 'A QR code that opens a chat with you on WhatsApp, with the first message already written. For a number or a group. Print it as a card or download it. Free.',
    intro: 'People scan it and write to you, without typing your number or saving it first. Add the first message, and you know at once what it is about.',
    uses: 'Shop windows, menus, flyers, parcels, the door of a workshop.',
    steps: [
      'Type your number with + and your country code. This page takes out what the link does not want.',
      'Write the first message, or take a ready one. People can change it before they send it.',
      'For a group paste its invitation link in the place of the number.',
      'Print the card, or download the code. Scan it once with a phone that is not yours.',
    ],
    faq: [
      { q: 'Does the message send itself?', a: 'No. It stands in the field, ready, and the person presses send. Until then you know nothing of the scan.' },
      { q: 'Do I need WhatsApp Business?', a: 'No, any number with WhatsApp works. The Business app has a QR code of its own under Short link, with a message that you can change later without printing again. The code from here keeps the message it was made with.' },
      { q: 'Can people see my number?', a: 'Yes, as in any chat. If it should not be your private one, use the number of your business.' },
      { q: 'How do I make one for a group?', a: 'Open the group, tap its name, then Invite via link, and copy the link into the first field. The code works until an admin resets that link: then the old one is gone for good.' },
      { q: 'Why does my link say that the number is not on WhatsApp?', a: 'Usually because of a zero. +44 (0)7700 900123 has to become 447700900123: the country code, then the number without the zero that is only for calls within the country.' },
      { q: 'Is this made by WhatsApp?', a: 'No. Healing Studio has nothing to do with WhatsApp or Meta. The code contains a wa.me link, which WhatsApp describes in its help pages for everyone to use.' },
      { q: 'Does the code expire?', a: `${EXPIRY} It works for as long as you keep your number.` },
      FREE,
    ],
  },
  {
    slug: 'menu-qr-code', name: 'menu QR code', title: 'Menu QR code generator',
    description: 'Put your menu on every table: a QR code for the link, on a card or a label with your colors, ready to print. Change the menu later, keep the code. Free.',
    intro: 'Paste the link to your menu and print the cards for the tables, four or twenty on a page. When the menu changes, the code stays: it only knows the address.',
    uses: 'Restaurants, cafés, bars, food trucks, hotel rooms, room service.',
    steps: [
      'Put your menu online, as a page or a PDF, at an address that stays the same.',
      'Paste that link. The shorter it is, the larger the squares.',
      'Choose a card for the table, a label or a poster, and your colors.',
      'Print a page of them, cut along the lines, and scan one with a phone that does not know your Wi-Fi.',
    ],
    faq: [
      { q: 'How do I change the menu without printing again?', a: 'Change what the address shows, not the address. On your own site replace the page or the file under the same name. In Google Drive use Manage versions and upload the new PDF there: the link stays the one you have.' },
      { q: 'Do I need a monthly service for this?', a: 'Not for a code that opens your menu. Services like that put an address of their own in the code and send people on from there, so many of those codes stop working when somebody stops paying. This one opens your address directly.' },
      { q: 'Can each table have a code of its own?', a: 'Yes, if your site or your ordering system tells them apart, as with /menu?table=7. The page for many codes at once makes all of them from one line.' },
      { q: 'How large should it be?', a: 'On the table a code of 3 to 4 cm is plenty, as phones are held close. In the window it takes 9 cm or more. The size under the card says how far away it is read.' },
      { q: 'Will it stand spilled drinks?', a: 'The code repairs up to 15% of itself, so a stain is no problem. Paper is one: have the cards laminated matte, as gloss reflects the lamps right where the camera looks.' },
      { q: 'Should I still print some menus?', a: 'Yes, a few. Some guests have no phone with them, an empty battery or trouble with small screens, and they are hungry too.' },
      { q: 'Does the code expire?', a: EXPIRY },
      FREE,
    ],
  },
  {
    slug: 'google-review-qr-code', name: 'Google review QR code', title: 'Google review QR code generator',
    description: 'Make a QR code that opens the review form of your business on Google, on a card for the counter or the parcel. With what Google lets you ask for. Free.',
    intro: 'Happy guests mean to write a review and forget it at the door. A small card on the counter opens the form right there. Paste your link: this page tells you whether it is the right one.',
    uses: 'The counter, the bill, a parcel, the reception desk, a van.',
    steps: [
      'Open your Business Profile on a computer, choose Read reviews, then Get more reviews, and copy the link.',
      'Paste it here. If it only opens your place and not the review, a line below says so.',
      'Write a question that anybody can answer, not only happy people.',
      'Print the cards and lay one where people wait or pay.',
    ],
    faq: [
      { q: 'Where do I find the link for reviews?', a: 'In your Business Profile: Read reviews, then Get more reviews. Google shows the link there, and a plain QR code too. That one can only be made on a computer, as its help page says.' },
      { q: 'May I offer a discount for a review?', a: 'No. Google forbids payment, discounts and free things in return for a review, for changing one or for taking one down.' },
      { q: 'May I ask only happy customers?', a: 'No. Its rules name that too: asking for good reviews only, or keeping people from writing bad ones. Give the card to everybody.' },
      { q: 'Do people need a Google account?', a: 'Yes, to write a review they have to be signed in to one.' },
      { q: 'May I put the Google logo on the card?', a: 'Google has rules for that, and this page stays away from it: the card says in words where the review goes. A star is all it needs.' },
      { q: 'Does the code expire?', a: `${EXPIRY} It works for as long as your profile has that link.` },
      FREE,
    ],
  },
  {
    slug: 'event-qr-code', name: 'event QR code', title: 'Event QR code generator',
    description: 'A QR code that puts your event in the calendar: title, start, end and place. Print it on the invitation or the poster as a save the date. Free.',
    intro: 'People photograph a poster and never look at the photo again. A code with the event in it puts it in their calendar, with the hour and the place.',
    uses: 'Invitations, posters, tickets, notice boards, the last slide.',
    steps: [
      'Type what it is, when it starts and ends, and where.',
      'If people scan it far away from where it happens, turn on the other time zones.',
      'Choose a size. The day and the place stand on the card in letters too.',
      'Print it, or download the code for your own invitation, and add the event to your own calendar once.',
    ],
    faq: [
      { q: 'What happens when somebody scans it?', a: 'The phone shows the event and asks whether to add it to the calendar. Nothing is sent to you, and nobody is on a guest list.' },
      { q: 'What if the date changes?', a: 'The one in the calendar stays as it was: the code is a copy of the event, not a link to it. For something that may still move, make a code of a page with the details.' },
      { q: 'Why does it show the wrong hour abroad?', a: 'A plain time means nine o\u2019clock wherever you are. That is right for people at the place. Turn on People scan it in other time zones, and the code says the moment instead: each calendar turns it into the hour of its own place.' },
      { q: 'Can it have a reminder or guests?', a: 'Not from a code. The calendar adds the reminder that its owner has set for new events, if there is one. For an invitation with answers send one from your own calendar by email.' },
      { q: 'Can it be a whole day?', a: 'Give it the hours when things happen, such as 9:00 to 18:00. That says more in a calendar than a day without a time.' },
      { q: 'Does the code expire?', a: 'No, but the event does. A scan after the date still adds it, in the past.' },
      FREE,
    ],
  },
  {
    slug: 'bulk-qr-code-generator', name: 'bulk QR codes', title: 'Bulk QR code generator',
    description: 'Paste a list of links, names or numbers and get up to 1,000 QR codes at once: PNG or SVG in a ZIP, or labels ready to print. Your list stays with you. Free.',
    intro: 'One line, one code. Paste a list from a spreadsheet, or write Table {1-40} and let it count. You get a ZIP with a file for each, or pages of labels with the names on them.',
    uses: 'Tables, seats, rooms, name badges, stock, tickets, machines.',
    steps: [
      'Paste your list, or open a CSV file. A line is a link, or a name and a link.',
      'For numbers write the first and the last in braces, as in {1-40}. {001-250} keeps the zeros.',
      'Choose whether you want labels with the names or only the codes, and the colors.',
      'Download the ZIP, or print the labels, and scan the first and the last one.',
    ],
    faq: [
      { q: 'How many can I make at once?', a: 'Up to 1,000 from one list. There is no limit to how often you do it.' },
      { q: 'Is my list uploaded?', a: 'No. It is read and drawn in your browser, and gone when you close the page.' },
      { q: 'What are the files called?', a: 'After the names on your list: Table 7 becomes table-7.png. Two with the same name get a number. A table called list.csv says which file belongs to which line.' },
      { q: 'Can I copy it from Excel or Google Sheets?', a: 'Yes. Select the two columns, copy, and paste them here. If the first row has the names of the columns, it is left out.' },
      { q: 'Can they be something other than links?', a: 'Yes. A line without a link becomes a code with just that text, such as a serial number. For networks, contacts and events use the full tool.' },
      { q: 'Can I count how often each one is scanned?', a: 'Your own website can. Add something to each link that tells them apart, such as ?utm_source=table-7, and look at the visits in your statistics. The codes themselves count nobody.' },
      FREE,
    ],
  },
];

export const qrPageBySlug = (slug: string) => QR_PAGES.find((p) => p.slug === slug);
