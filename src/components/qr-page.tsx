import Link from 'next/link';
import type { ReactNode } from 'react';
import { Case, Cases, Code, Out, Part, Sample, Table, V } from '@/components/page-parts';
import { TemplatePage } from '@/components/template-page';
import type { PageCopy } from '@/data/page-copy';
import { QR_PAGES } from '@/data/qr-pages';
import { SAMPLE_PASSWORD, STARTS } from '@/data/qr-starts';
import { fileSlug } from '@/lib/save';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { PAGE, cardOf, codeOn, pageCard } from '@/tools/qr-code/card';
import { printed, readsFrom } from '@/tools/qr-code/check';
import { drawingOf, sideOf } from '@/tools/qr-code/drawing';
import { LEVELS, encode, type Level } from '@/tools/qr-code/encode';
import { filesOf, listOf, tableOf } from '@/tools/qr-code/list';
import { LOOKS } from '@/tools/qr-code/looks';
import { Maker, ToolLink } from '@/tools/qr-code/maker-parts';
import { CodeMaker, ListMaker, LogoMaker } from '@/tools/qr-code/makers';
import { CARDS, DEFAULTS, paperOf, type Card, type Settings } from '@/tools/qr-code/settings';
import { sheetOf } from '@/tools/qr-code/sheet';
import { SIGNS, signOf, type SignId } from '@/tools/qr-code/signs';
import { svgOf, type Own } from '@/tools/qr-code/svg';
import { chatNumber, said } from '@/tools/qr-code/words';

const TOOL = '/tools/qr-code';
const ogOf = (p: PageCopy) => `/og/qr-code-${p.slug}.jpg`;
export const qrMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

const INK = '#17141F', PINK = '#D6246C';
/** With plain squares, which take the fewest letters in the page: for every code but the one of the maker. */
const flat = (set: Settings): Settings => ({ ...set, ...LOOKS[0].set });
const plain = (set: Partial<Settings>): Settings => flat({ ...DEFAULTS, ...set });

/** A code. `name` keeps it apart from the others on the page. */
function Qr({ set, own, name, className = 'size-full' }: { set: Settings; own?: Own; name: string; className?: string }) {
  return <span className={`block [&>svg]:block [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: svgOf(drawingOf(said(set, '').text, set, own?.ratio)!, set, { own, sign: signOf(set.sign), name }) }} />;
}
/** A card with its code, as high as `className` or `height` says. */
function Print({ set, password = '', name, className = '', height }: { set: Settings; password?: string; name: string; className?: string; height?: string }) {
  const card = set.card!, { w, h } = paperOf(card);
  return (
    <span className={`block flex-none overflow-clip [&>svg]:block [&>svg]:size-full ${card.size === 'label' ? 'rounded-[9.6%/7.68%]' : 'rounded-[1%]'} ${className}`} style={{ aspectRatio: `${w} / ${h}`, height }} dangerouslySetInnerHTML={{ __html: pageCard(set, card, password, drawingOf(said(set, password).text, set)!, signOf(set.sign), name) }} />
  );
}
/** Things to know, each in a few words. */
const Tips = ({ tips }: { tips: { title: string; text: ReactNode }[] }) => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
    {tips.map(({ title, text }) => <li key={title} className="flex flex-col gap-1 rounded-2xl border border-border p-4"><h3 className="font-semibold tracking-tight">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></li>)}
  </ul>
);

/** One card in its sizes, to scale, with the numbers that the maker says. */
function Sizes({ set, password = '', sizes }: { set: Settings; password?: string; sizes: { id: Card['size']; where: string }[] }) {
  const drawing = drawingOf(said(set, password).text, set)!;
  return (
    <div className="@container">
    {/* The widest of them fits its column, however large the text of the browser is. */}
    <ul className="grid grid-cols-2 gap-x-4 [--mm:min(0.044rem,(100cqw_-_1rem)/420)] sm:grid-cols-4 sm:[--mm:min(0.05rem,(100cqw_-_3rem)/840)]">
      {sizes.map(({ id, where }) => {
        const paper = CARDS.find((c) => c.id === id)!, wide = codeOn(cardOf(set, { ...set.card!, size: id }, password, sideOf(drawing, set), PAGE), paper.w);
        return (
          <li key={id} data-size={id} className="row-span-2 mb-8 grid min-w-0 grid-rows-subgrid gap-y-3 sm:mb-0">
            <span aria-hidden="true" className="flex self-end"><Print set={{ ...flat(set), card: { ...set.card!, size: id } }} password={password} name={`size-${id}`} height={`calc(${paper.h} * var(--mm))`} className="shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" /></span>
            <span className="flex flex-col gap-0.5 text-sm">
              <strong className="font-semibold">{paper.label}, {paper.w} × {paper.h} mm</strong>
              <span className="text-muted-foreground">{`${where}. The code is ${wide.toFixed(1)} cm wide, for phones up to ${readsFrom(drawing, set, wide)} m away.`}</span>
            </span>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

/* ---------- Wi-Fi ---------- */

const WIFI = STARTS['wifi-qr-code'];
const WifiParts = () => (
  <>
    <Part title="What your guests do" note="Only the first step differs from one device to the next.">
      <Table label="Joining with a code" heads={['With', 'They open', 'Then']} rows={[
        ['iPhone, iPad', 'The camera', 'A press on the name of the network, then on Join'],
        ['Android', 'The camera, or the sign for scanning in the Wi-Fi settings', 'A press on the name of the network'],
        ['Windows 11', <>The Camera app, <Out href="https://support.microsoft.com/windows/1f881677-b569-0cd5-010d-e3cd3579d263">says Microsoft</Out></>, 'It opens the settings and joins from there'],
        ['Anything else', 'Its list of networks', 'They type the password from the card. That is why it stands there in letters'],
      ]} />
    </Part>
    <Part title="Where to find a password you have forgotten" note="A device that is on the network knows it.">
      <Table label="Where a password is shown" heads={['On', 'Look here']} rows={[
        ['iPhone, iPad', <>The app Passwords, Wi-Fi, from iOS 18 on. <Out href="https://support.apple.com/guide/iphone/find-and-share-your-wi-fi-password-iph96e6aa9bb/ios">Apple shows how</Out></>],
        ['Mac', <>The app Passwords, Wi-Fi. <Out href="https://support.apple.com/guide/passwords/mchl9f8f63cd/mac">Apple shows how</Out></>],
        ['Pixel', <>Settings, Network &amp; internet, Internet, your network, Share. <Out href="https://support.google.com/pixelphone/answer/2819519">Google shows how</Out></>],
        ['Samsung', <>Settings, Connections, Wi-Fi, the gear next to your network. <Out href="https://www.samsung.com/ae/support/mobile-devices/how-to-share-your-wi-fi-password-without-typing-it/">Samsung shows how</Out></>],
        ['Windows 11', <>Settings, Network &amp; internet, the properties of your network, Show. <Out href="https://support.microsoft.com/windows/1f881677-b569-0cd5-010d-e3cd3579d263">Microsoft shows how</Out></>],
        ['The router', 'The sticker on its back or bottom, unless somebody has changed the password since'],
      ]} />
    </Part>
    <Part title="Four sizes, to scale" note="The label sticks on the router or on a table. An A6 card stands on the counter.">
      <Sizes set={WIFI} password={SAMPLE_PASSWORD} sizes={[{ id: 'label', where: 'On the router or a bedside table' }, { id: 'a6', where: 'On a table or the counter' }, { id: 'a5', where: 'At the reception' }, { id: 'a4', where: 'On a door or a wall' }]} />
    </Part>
    <Part title="What the code says" note="It is a line of text that phones understand. The one above reads like this.">
      <div className="flex flex-col gap-4">
        <Code label="The text in a Wi-Fi code">{said(WIFI, SAMPLE_PASSWORD).text}</Code>
        <Table label="The parts of the text" heads={['Part', 'What it is']} rows={[
          [<V key="t">T:WPA</V>, 'The kind of lock. WPA is right for WPA2 and WPA3 too. A network without a password has nopass here'],
          [<V key="s">S:Cafe guests</V>, 'The name of the network, letter by letter'],
          [<V key="p">P:oat-milk-2027</V>, 'The password, for everybody to read who scans the code'],
          [<V key="h">H:true</V>, 'Only for a hidden network'],
          [<V key="b">\;</V>, 'A \\ stands before each ; , : " and \\ in a name or a password, or the phone would take them for the end of a part. This page writes it for you'],
        ]} />
      </div>
    </Part>
    <Part title="Before you print it">
      <Tips tips={[
        { title: 'Give guests their own network', text: 'Most routers have one, often under Guest. Then the card opens the internet and not your printer, your files or your cameras.' },
        { title: 'Choose a password to type', text: 'Some will. A few words with hyphens are easier than x7#Qp, and nobody asks whether that was an O or a zero.' },
        { title: 'Try it as a stranger', text: 'A phone that knows the network joins without the code. Let it forget the network first, then scan the card.' },
      ]} />
    </Part>
  </>
);

/* ---------- a logo ---------- */

/** Of 100 pictures that were read without a logo, how many still were: three codes, 96 pictures of each, six readers. */
const READ = [{ share: 0.16, of: 99 }, { share: 0.24, of: 94 }, { share: 0.28, of: 88 }, { share: 0.36, of: 79 }];
const SITE = { words: { link: 'https://healingstudio.vercel.app' } }, REPAIRS: Record<Level, string> = { L: '7%', M: '15%', Q: '25%', H: '30%' };
const drawnSign = (id: SignId, fill: string): Own['tag'] => ({ x, y, w }) => `<g fill="${fill}" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${w / 18})">${SIGNS.find((s) => s.id === id)!.d.map((d) => `<path d="${d}"/>`).join('')}</g>`;
/** A sign laid over a code, where nothing makes room for it. */
const Over = ({ at, children }: { at: string; children: ReactNode }) => <span className="relative block size-full">{children}<svg viewBox="0 0 18 18" className={`absolute aspect-square w-[25%] ${at}`} fill={PINK} fillRule="evenodd">{SIGNS.find((s) => s.id === 'heart')!.d.map((d) => <path key={d} d={d} />)}</svg></span>;
const Square = ({ children }: { children: ReactNode }) => <span className="absolute inset-y-1 left-1/2 block aspect-square -translate-x-1/2">{children}</span>;
const LogoParts = () => (
  <>
    <Part title="What the size of a logo costs" note="Of every 100 pictures that were read without a logo, so many still were with one of this size. We made them like bad photos, turned, blurred and badly lit, and showed them to six open-source scanners. The cameras of phones were not among those, so try yours.">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {READ.map(({ share, of }) => (
          <li key={share} className="flex min-w-0 flex-col gap-2 text-sm">
            <span aria-hidden="true" className="block overflow-clip rounded-lg bg-white shadow-[0_0_0_1px_rgb(127_127_127/0.25)]"><Qr set={plain({ ...SITE, sign: 'heart', share })} name={`cost-${share * 100}`} /></span>
            <span><strong className="font-semibold">{of} of 100</strong><span className="block text-muted-foreground">{Math.round(share * 100)}% wide</span></span>
          </li>
        ))}
      </ul>
    </Part>
    <Part title="Four things that make the difference">
      <Cases>
        <Case bare title="Not pasted on afterwards" text="A code that was made without a logo repairs too little for one. With a logo pasted over it, 81 of 100 of our pictures were still read, and 88 when the code was made for that logo: with more repair, and with whole squares left out." wrong={<Square><Over at="top-[37.5%] left-[37.5%]"><Qr set={plain({ ...SITE, repair: 'M' })} name="over" /></Over></Square>} right={<Square><Qr set={plain({ ...SITE, sign: 'heart', share: 0.28 })} own={{ ratio: 1, tag: drawnSign('heart', PINK) }} name="room" /></Square>} />
        <Case bare title="A white logo needs a plate" text="On a light ground nobody sees it. A plate in the color of your brand carries it, and is a part of the logo from then on." wrong={<Square><Qr set={plain({ ...SITE, sign: 'heart', share: 0.28 })} own={{ ratio: 1, tag: drawnSign('heart', '#FFFFFF') }} name="white" /></Square>} right={<Square><Qr set={plain({ ...SITE, sign: 'heart', share: 0.28, badge: PINK, corners: 1 })} own={{ ratio: 1, tag: drawnSign('heart', '#FFFFFF') }} name="plate" /></Square>} />
        <Case bare title="The mark, not the whole name" text="A long name gets so small in the middle that nobody reads it, and it takes as much room as a large mark. The name fits better under the code, on the card." wrong={<Square><Qr set={plain({ ...SITE, sign: 'star' })} own={{ ratio: 3.6, tag: ({ x, y, w, h }) => `<text x="${x + w / 2}" y="${y + h * 0.78}" text-anchor="middle" font-family="Georgia, serif" font-size="${h * 0.95}" fill="${INK}" textLength="${w}" lengthAdjust="spacingAndGlyphs">Lotus Studio</text>` }} name="long" /></Square>} right={<Square><Qr set={plain({ ...SITE, sign: 'star' })} own={{ ratio: 1, tag: drawnSign('star', PINK) }} name="short" /></Square>} />
        <Case bare title="Hands off the corner marks" text="The three large squares are what a scanner looks for first, and nothing repairs them. With a logo over one of them, not a single one of our pictures was read." wrong={<Square><Over at="top-[13%] left-[13%]"><Qr set={plain({ ...SITE, repair: 'H' })} name="corner" /></Over></Square>} right={<Square><Qr set={plain({ ...SITE, sign: 'heart' })} own={{ ratio: 1, tag: drawnSign('heart', PINK) }} name="middle" /></Square>} />
      </Cases>
    </Part>
    <Part title="How much a code can repair" note="There are four levels. More of it takes more squares, and more squares are smaller ones. This page takes the lowest that leaves half of the repair for dirt and bad light.">
      <Table label="Levels of repair" heads={['Level', 'May be missing', 'Squares across for a link of 32 letters', 'Good for']} rows={LEVELS.map((l) => [l, REPAIRS[l], encode(SITE.words.link, l)!.size, { L: 'A screen, or a long text', M: 'Print without a logo', Q: 'A small logo', H: 'A logo, or a place where the code gets dirty' }[l]])} />
    </Part>
  </>
);

/* ---------- a contact ---------- */

const CONTACT = STARTS['vcard-qr-code'], WHO = { first: 'Mai', last: 'Tran', tel: CONTACT.words.tel! };
const PEOPLE: { title: string; words: Record<string, string> }[] = [
  { title: 'Name and phone', words: WHO }, { title: 'And an email address', words: { ...WHO, mail: 'mai@example.com' } }, { title: 'And job and company', words: { ...WHO, mail: 'mai@example.com', role: 'Architect', company: 'Lotus Studio' } },
  { title: 'And website and address', words: { ...WHO, mail: 'mai@example.com', role: 'Architect', company: 'Lotus Studio', site: 'example.com', address: '12 Lake Street, London' } },
];
/** The least that a printer and a camera agree on: squares of 0.4 mm, a little more than what GS1 asks for at a till. */
const least = (side: number) => Math.ceil(side * 0.4) / 10;
const ContactParts = () => (
  <>
    <Part title="What it takes on a business card" note={<>Cards of 85 × 55 mm, to scale. The first number is a code that reads at once from 15 cm away. The second is the least, with squares of 0.4 mm, as <Out href="https://www.gs1uk.org/standards-services/get-market-ready/qr-codes-powered-by-gs1/design-guidelines">GS1 asks for at a till</Out>. Both have the room around them.</>}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
        {PEOPLE.map(({ title, words }, i) => {
          const set = plain({ kind: 'contact', words }), d = drawingOf(said(set, '').text, set)!, cm = printed(d, set, 0.15);
          return (
            <li key={title} className="flex min-w-0 flex-col gap-2.5 text-sm">
              <svg viewBox="0 0 85 55" aria-hidden="true" className="block w-full rounded-lg bg-white shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" fill={INK}>
                <text x="5" y={words.role ? 27.5 : 29.5} fontSize="5.4" fontWeight="600" letterSpacing="-0.1">Mai Tran</text>
                {words.role && <text x="5" y="32.6" fontSize="3.1" opacity="0.6">{words.role}</text>}
                <g dangerouslySetInnerHTML={{ __html: svgOf(d, set, { sign: undefined, name: `contact-${i}` }).replace('<svg ', `<svg x="${83.4 - cm * 10}" y="${27.5 - cm * 5}" width="${cm * 10}" height="${cm * 10}" `) }} />
              </svg>
              <span><strong className="font-semibold">{title}</strong><span className="block text-muted-foreground">{cm} cm, at least {least(sideOf(d, set))} cm. {d.code.size} squares across.</span></span>
            </li>
          );
        })}
      </ul>
    </Part>
    <Part title="A contact, or a link to your page?" note="Both fit on a card. What decides is whether your details change.">
      <Table label="A contact and a link beside each other" heads={['', 'Contact', 'Link to a page of yours']} rows={[
        ['Saving you', 'One press', 'By hand, or with a file on that page'], ['Without a network', 'Works', 'Does not open'], ['Your number changes', 'Print new cards', 'Change the page'],
        ['A photo of you', 'Does not fit', 'Yes'], ['Squares', 'More with every line', 'Few, always as many'], ['Who learns of the scan', 'Nobody', 'Your website'],
      ]} />
    </Part>
    <Part title="What the code says, line by line" note="A vCard is a small text file. The one above has these lines.">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Code label="The text in a vCard code" className="">{said({ ...CONTACT, words: PEOPLE[3].words }, '').text.replace(/\r/g, '')}</Code>
        <Table label="The lines of a vCard" heads={['Line', 'What it is']} rows={[
          [<V key="n">N</V>, 'The last name, then the first, for sorting'], [<V key="f">FN</V>, 'The name as it is shown'], [<V key="o">ORG, TITLE</V>, 'The company and the job'],
          [<V key="t">TEL</V>, 'With + and the country code it works from abroad too'], [<V key="e">EMAIL, URL</V>, 'Your address and your page'], [<V key="a">ADR</V>, 'The place. Not every phone takes it over: try it with yours'],
        ]} />
      </div>
    </Part>
  </>
);

/* ---------- a chat ---------- */

const NUMBERS: { typed: string; what: string }[] = [
  { typed: '+44 7700 900123', what: 'No spaces, no +' }, { typed: '+44 (0)7700 900123', what: 'No 0: it is for calls within the country' }, { typed: '0044 7700 900123', what: '00 is the same as +' }, { typed: '+1 (202) 555-0123', what: 'No brackets and no hyphens' },
  { typed: '07700 900123', what: 'The country is missing' },
];
const ChatParts = () => (
  <>
    <Part title="Your number, as the link wants it" note={<>Digits only, country code first, no zeros in front: that is how <Out href="https://faq.whatsapp.com/5913398998672934">WhatsApp describes it</Out>. Type it the way you write it on paper, this page does the rest.</>}>
      <Table label="Numbers as they are typed and as they are in the code" heads={['You type', 'In the code', 'What happened']} rows={NUMBERS.map(({ typed, what }) => [<V key="t">{typed}</V>, chatNumber(typed) ? <V key="n">{chatNumber(typed)}</V> : 'Nothing yet', what])} />
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">Some countries are different. In Italy, Ivory Coast, Benin and Congo the 0 is a part of the number and stays. A mobile number in Argentina gets a 9 after 54 and loses its 15. For Mexico <Out href="https://faq.whatsapp.com/1294841057948784">WhatsApp&rsquo;s help page</Out> asks for a 1 after 52: scan the code once, and add it if the chat does not open.</p>
    </Part>
    <Part title="A first message that says where somebody is" note="People can change it before they send it, but few do. Give each place a code of its own, and the first line of every chat tells you where it comes from.">
      <Table label="First messages" heads={['Where the code is', 'What it writes']} rows={[
        ['On a table', 'Hello from table 7, we would like to order.'], ['In the shop window', 'Hello, is the green jacket in your window still there?'], ['On a flat to let', 'Hello, I am outside 12 Lake Street. When can I see the flat?'],
        ['On a parcel', 'Hello, I have a question about my order '], ['On a machine', 'Hello, the coffee machine on floor 3 needs somebody.'],
      ]} />
    </Part>
    <Part title="A number, a group, or the code of the Business app">
      <Table label="Three kinds of codes for WhatsApp" heads={['', 'Your number, from here', 'A group, from here', 'Short link in the Business app']} rows={[
        ['It opens', 'A chat with you', 'An invitation to join', 'A chat with your business'], ['The first message', 'Is in the code and stays as it is', 'None', 'Can be changed later, in the app'],
        ['It ends', 'When you give the number up', 'When an admin resets the link', 'When you give the number up'], ['How it looks', 'As you like, with a card around it', 'As you like, with a card around it', 'As it comes'],
      ]} />
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">In the Business app it is under Tools, Short link, <Out href="https://faq.whatsapp.com/502291734918768/">says WhatsApp</Out>. Healing Studio has nothing to do with WhatsApp.</p>
    </Part>
  </>
);

/* ---------- a menu ---------- */

const DISHES = [['Pumpkin soup', 'Sage, roasted seeds, sourdough', '6.50'], ['Tomato salad', 'Red onion, basil, old bread', '7.00'], ['Grilled leeks', 'Hazelnut, egg yolk, mustard', '8.50'], ['Potato cakes', 'Apple, sour cream, chives', '7.50'], ['Smoked trout', 'Beetroot, dill, horseradish', '9.80'], ['Lentil stew', 'Carrot, thyme, vinegar', '8.90']];
/** As wide as a phone, cut at the side: the letters are as large as they are there, whatever size the reader has set. */
const PaperMenu = () => (
  <svg viewBox="0 0 390 230" width="390" height="230" className="max-w-none font-serif" fontSize="6.5" fill="currentColor">
    <text x="26" y="40" fontSize="15">Lunch</text>
    {[...DISHES, ...DISHES].map(([name, what, price], i) => {
      const x = 26 + (i % 2) * 179, y = 60 + Math.floor(i / 2) * 25;
      return <g key={i}><text x={x} y={y} fontWeight="700">{name}</text><text x={x} y={y + 9.4}>{what}</text><text x={x + 159} y={y} textAnchor="end">{price}</text></g>;
    })}
  </svg>
);
const PhoneMenu = () => (
  <span className="block min-h-full w-[390px] bg-white p-4 text-base leading-snug text-[#17141F]">
    <span className="mb-1.5 block text-xl font-semibold tracking-tight">Lunch</span>
    {DISHES.slice(0, 3).map(([name, , price]) => <span key={name} className="block border-t border-black/10 py-1.5">{name}<span className="block text-sm opacity-60">{price}</span></span>)}
  </span>
);
const MENU = STARTS['menu-qr-code'];
const MenuParts = () => (
  <>
    <Part title="From a menu to a link that stays" note="The code only knows an address. Choose one that you can go on using when the menu changes.">
      <Table label="Where a menu can be" heads={['Your menu is', 'To change it', 'Good to know']} rows={[
        ['A page of your website', 'Edit the page', 'Best on a phone, and a browser can translate it for guests'],
        ['A PDF on your website', 'Upload the new one under the same name', 'A phone may show the old one until the page is loaded again'],
        ['A PDF in Google Drive', <>Manage versions, then upload the new one. <Out href="https://support.google.com/drive/answer/2409045">Google shows how</Out></>, 'Share it with Anyone with the link, or guests are asked to sign in. Your name is shown with it'],
        ['In an ordering service', 'There', 'The link ends with your contract'],
      ]} />
    </Part>
    <Part title="A menu for paper, and one for a phone">
      <Cases>
        <Case bare title="Six and a half pixels" labels={['An A4 page', 'A page for phones']} text="On a phone an A4 page is as wide as the screen. Text of 10 points becomes 6.5 pixels, as on the left: both pictures are as large as they are in the hand. People zoom, drag, and lose the prices. One column with text of 16 pixels needs none of that." wrong={<PaperMenu />} right={<PhoneMenu />} />
        <li className="row-span-3 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
          <h3 className="font-semibold tracking-tight">If it has to be a PDF</h3>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Make a second one just for phones: a page of 100 × 200 mm with one column.</li>
            <li>Set the text to at least 12 points on that page, which comes to 16 pixels.</li>
            <li>Keep it under 1 MB, without photos across whole pages. Not every table has good reception.</li>
            <li>Put what people ask for first at the top: what there is today, and allergens.</li>
          </ul>
        </li>
      </Cases>
    </Part>
    <Part title="Four sizes, to scale" note="Phones are held close at a table, so a small card is enough there. In the window people stand further away.">
      <Sizes set={MENU} sizes={[{ id: 'label', where: 'On a stand, a tray or the bill' }, { id: 'a6', where: 'On the table' }, { id: 'a5', where: 'At the counter' }, { id: 'a4', where: 'In the window' }]} />
    </Part>
    <Part title="Before it goes on the tables">
      <Tips tips={[
        { title: 'Scan it with your Wi-Fi off', text: 'That is how your guests come in. A link that only opens in your own network, or asks for a password, shows itself right there.' },
        { title: 'One for each table', text: <>If your ordering page wants to know the table, <Link href={`${TOOL}/bulk-qr-code-generator`} className="rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">make all of them at once</Link>, each with its number on it.</> },
        { title: 'Matte, not glossy', text: 'A shiny surface throws the lamps back at the camera, right where the squares are. Matte film keeps the cards dry as well.' },
      ]} />
    </Part>
  </>
);

/* ---------- reviews ---------- */

const REVIEW = STARTS['google-review-qr-code'], asking = (title: string, text: string) => ({ ...flat(REVIEW), card: { ...REVIEW.card!, size: 'square' as const, title, text } });
/** Long, and nothing to copy: on a phone it goes on in the next line. */
const Address = ({ children }: { children: ReactNode }) => <span className="font-mono text-xs wrap-anywhere">{children}</span>;
const Card2 = ({ set, name }: { set: Settings; name: string }) => <span className="absolute inset-0 grid place-items-center"><Print set={set} name={name} className="h-32" /></span>;
const ReviewParts = () => (
  <>
    <Part title="Which link opens what" note="Several links lead to a business on Google. Only one saves people the search for the right button.">
      <Table label="Links to a business on Google" heads={['It looks like', 'It opens', 'Good to know']} rows={[
        [<Address key="a">g.page/r/…/review</Address>, 'The review itself, ready to write', 'This is the one from Get more reviews in your profile'],
        [<Address key="b">search.google.com/local/writereview?placeid=…</Address>, 'The same', 'It works today, but Google promises it nowhere'],
        [<Address key="c">maps.app.goo.gl/…</Address>, 'Your place on the map', 'People have to find the reviews and the button there'],
        [<Address key="d">google.com/search?q=…</Address>, 'A search for your name', 'Everybody sees something else'],
      ]} />
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">Google does not say how its links are built, so copy yours and do not put it together by hand. <Out href="https://support.google.com/business/answer/16816815">Where to find it, in Google&rsquo;s help</Out>.</p>
    </Part>
    <Part title="What the card may say" note={<>Both of these are forbidden by <Out href="https://support.google.com/contributionpolicy/answer/7400114">Google&rsquo;s rules for reviews</Out>. It takes such reviews down.</>}>
      <Cases>
        <Case bare title="Nothing in return" labels={['Forbidden', 'Allowed']} text="No money, no discount and no free coffee for a review, and none for changing or deleting one either. Asking is fine." wrong={<Card2 set={asking('10% off for a review', '')} name="paid" />} right={<Card2 set={asking('How was it?', '')} name="asked" />} />
        <Case bare title="The same question for everybody" labels={['Forbidden', 'Allowed']} text="A card that sends happy guests to Google and the others to you is against the rules as well. Ask a question that both can answer." wrong={<Card2 set={asking('Happy? Review us', '')} name="happy" />} right={<Card2 set={asking('Tell others about it', '')} name="all" />} />
      </Cases>
    </Part>
    <Part title="Where to ask, and what" note="Best right after the good part, when people have a hand free.">
      <Table label="Places for the card" heads={['Where', 'Size', 'Words']} rows={[
        ['At the till', 'Square or A6 card', 'How was it?'], ['In a parcel', 'Label', 'Did it arrive well?'], ['With the bill', 'Label', 'How was your evening?'], ['At the reception', 'A5 sign', 'How did you sleep?'], ['In the waiting room', 'A5 sign', 'How are we doing?'], ['On the van', 'A4 poster', 'Did we do a good job?'],
      ]} />
    </Part>
  </>
);

/* ---------- an event ---------- */

const EVENT = STARTS['event-qr-code'], HOUR = (zone: string) => new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date('2027-06-05T17:00:00Z')).replace(/\s+/g, ' ');
const EventParts = () => (
  <>
    <Part title="Six o’clock there, or at the same moment everywhere" note="A party in London starts at six. This is what the calendars of people elsewhere say after a scan.">
      <Table label="The two kinds of time" heads={['Scanned in', 'As it comes', 'With other time zones']} rows={[['London', 'Europe/London'], ['Paris', 'Europe/Paris'], ['New York', 'America/New_York'], ['Hanoi', 'Asia/Ho_Chi_Minh'], ['Sydney', 'Australia/Sydney']].map(([city, zone]) => [city, HOUR('Europe/London'), HOUR(zone)])} />
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">For a party, a concert or a sale people come to the place, and the first is right: somebody who scans it at home before the trip gets the hour on the invitation. For a call or a live stream turn the other one on.</p>
    </Part>
    <Part title="What lands in the calendar" note="The code holds a small calendar file, which every phone reads.">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Code label="The text in an event code" className="">{said(EVENT, '').text.replace(/\r/g, '')}</Code>
        <Table label="The lines of the event" heads={['Line', 'In the calendar']} rows={[
          [<V key="s">SUMMARY</V>, 'The title'], [<V key="d">DTSTART, DTEND</V>, 'From when to when. A Z at the end makes it the same moment everywhere'], [<V key="l">LOCATION</V>, 'The place, which most calendars open on a map'],
        ]} />
      </div>
    </Part>
    <Part title="A code with the event, or with a link?" note="What is printed stays. If the day may still move, let the code open a page.">
      <Table label="An event and a link beside each other" heads={['', 'The event itself', 'Link to a page']} rows={[
        ['In the calendar', 'After one press', 'If the page offers it'], ['Without a network', 'Works', 'Does not open'], ['The day changes', 'The old one stays in calendars', 'Change the page'], ['Tickets, or yes and no', 'Not possible', 'Yes'], ['Squares', `Many: ${encode(said(EVENT, '').text, 'M')!.size} across for this one`, 'Few'],
      ]} />
    </Part>
    <Part title="On the invitation">
      <Tips tips={[
        { title: 'Say what it does', text: 'Nobody knows what a bare code is for. A few words next to it are enough: Scan to save the date.' },
        { title: 'Print it large enough', text: 'An event is a lot of text for a code. On an invitation give it 4 cm, on a poster a tenth of the way people read it from.' },
        { title: 'Keep the title short', text: 'It is what stands in the calendar on the day. Leave out the year and the exclamation marks.' },
      ]} />
    </Part>
  </>
);

/* ---------- many ---------- */

const BULK = STARTS['bulk-qr-code-generator'], KINDS: { title: string; text: string; list: string }[] = [
  { title: 'Numbers that count by themselves', text: 'The first and the last in braces, wherever they are. One line makes all forty tables.', list: 'Table {1-40}, https://example.com/menu?table={1-40}' },
  { title: 'Two columns of a spreadsheet', text: 'Select them in Excel, Numbers or Google Sheets, copy and paste. The name goes on the label.', list: 'Name\tLink\nMai Tran\thttps://example.com/team/mai\nBen Okafor\thttps://example.com/team/ben\nInes Duarte\thttps://example.com/team/ines' },
  { title: 'Serial numbers', text: 'Without a link the code is just the text. Zeros in front stay, so that all are as long.', list: 'INV-{0001-0250}' },
  { title: 'One poster, many places', text: 'A word at the end of the link tells your statistics which one was scanned.', list: 'Station, https://example.com/?utm_source=station\nLibrary, https://example.com/?utm_source=library\nBakery, https://example.com/?utm_source=bakery' },
];
const labelOf = (e: { name: string; text: string; link: boolean }): Settings => ({ ...flat(BULK), kind: e.link ? 'link' : 'text', words: { [e.link ? 'link' : 'text']: e.text }, card: { ...BULK.card!, title: e.name } });
const LABELS = sheetOf(CARDS[0], 'a4', { label: true });
const BulkParts = () => {
  const zipped = listOf(KINDS[0].list).entries, files = filesOf(zipped, (n) => fileSlug(n, 'code'));
  return (
    <>
      <Part title="Four ways to write the list" note="One code for each line. A name in front of the link is what stands on the label and what the file is called.">
        <Cases>
          {KINDS.map(({ title, text, list }, k) => (
            <Sample key={title} title={title} text={text} code={list} className="h-40 bg-[#ECE8FF]">
              <span className="absolute inset-0 flex items-center justify-center gap-2.5">{listOf(list).entries.slice(0, 3).map((e, i) => <Print key={e.name} set={labelOf(e)} name={`list-${k}-${i}`} className="h-28 shadow-sm" />)}</span>
            </Sample>
          ))}
        </Cases>
      </Part>
      <Part title="What is in the ZIP" note="A file for each code, named after its line, and a table that says which is which.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Code label="The files in the ZIP" className="">{['qr-codes.zip', ...files.slice(0, 3).map((f) => `  ${f}.png`), '  …', `  ${files[files.length - 1]}.png`, '  list.csv'].join('\n')}</Code>
          <Code label="The table in the ZIP" className="">{`${tableOf(zipped.slice(0, 3), files, 'png').replace(/^\ufeff/, '').replace(/\r/g, '')}…`}</Code>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">Programs that fill a layout from a table can take it from there. For Data Merge in InDesign change the name of the last column to @File, which tells it that these are pictures.</p>
      </Part>
      <Part title={`${LABELS.cols * LABELS.rows} labels on a page`}>
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
          <svg viewBox="0 0 210 297" aria-hidden="true" className="h-80 rounded-sm bg-white shadow-[0_0_0_1px_rgb(127_127_127/0.3)]">
            <symbol id="many" viewBox="0 0 29 29"><path d={(({ body, marks }) => body + marks)(drawingOf(zipped[0].text, flat(BULK))!)} fill={INK} /></symbol>
            {Array.from({ length: LABELS.cols * LABELS.rows }, (_, i) => {
              const x = LABELS.card.x + LABELS.step.w * (i % LABELS.cols), y = LABELS.card.y + LABELS.step.h * Math.floor(i / LABELS.cols);
              return <g key={i}><rect x={x} y={y} width={LABELS.card.w} height={LABELS.card.h} rx={3.8} fill="none" stroke="#C9C6D2" strokeWidth=".5" strokeDasharray="2 1.5" /><use href="#many" x={x + 5} y={y + 5} width={30} height={30} /><text x={x + LABELS.card.w / 2} y={y + 43.5} textAnchor="middle" fontSize="6" fontWeight="600" fill={INK}>Table {i + 1}</text></g>;
            })}
          </svg>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[0.9375rem] leading-relaxed">
            <li>Each label is 40 × 50 mm, on A4 and on US Letter, with a thin line to cut along.</li>
            <li>Print at 100%, not at Fit to page, or they come out a little smaller.</li>
            <li>A sheet of sticky paper without cuts is the simplest: print it, then cut.</li>
            <li>The window of the printer saves a PDF too, for a print shop.</li>
          </ul>
        </div>
      </Part>
    </>
  );
};

const MORE: Record<string, () => ReactNode> = {
  'wifi-qr-code': WifiParts, 'qr-code-with-logo': LogoParts, 'vcard-qr-code': ContactParts, 'whatsapp-qr-code': ChatParts, 'menu-qr-code': MenuParts, 'google-review-qr-code': ReviewParts, 'event-qr-code': EventParts, 'bulk-qr-code-generator': BulkParts,
};

/* ---------- pictures ---------- */

const On = ({ ground, children }: { ground: string; children: ReactNode }) => <span className="relative block size-full overflow-clip" style={{ background: ground }}><span className="absolute inset-0 flex items-center justify-center gap-[3%]">{children}</span></span>;
const Lone = ({ slug, ground, password, card }: { slug: string; ground: string; password?: string; card?: Partial<Card> }) => <On ground={ground}><Print set={{ ...flat(STARTS[slug]), card: { ...STARTS[slug].card!, ...card } }} password={password} name={`thumb-${slug}`} className="h-[86%] shadow-lg" /></On>;
/** For the links between the pages. */
const THUMBS: Record<string, () => ReactNode> = {
  'wifi-qr-code': () => <Lone slug="wifi-qr-code" ground="#E4E0FF" password={SAMPLE_PASSWORD} />,
  'qr-code-with-logo': () => <On ground="#FFE3EE"><Qr set={flat({ ...STARTS['qr-code-with-logo'], ink: '#7A0C3C' })} name="thumb-logo" className="aspect-square h-[82%] overflow-clip rounded-[3%] shadow-lg" /></On>,
  'vcard-qr-code': () => (
    <On ground="#DCE7F5">
      <span className="@container block aspect-[85/55] h-[74%] overflow-clip rounded-[1.5%] bg-white text-[#17141F] shadow-lg">
        <span className="flex size-full items-center justify-between pr-[4cqw] pl-[7cqw]">
          <span className="flex flex-col whitespace-nowrap"><span className="text-[8cqw] font-semibold tracking-tight">Mai Tran</span><span className="text-[4cqw] opacity-60">Architect</span></span>
          <Qr set={flat({ ...CONTACT, margin: 2 })} name="thumb-contact" className="aspect-square h-[78%] flex-none" />
        </span>
      </span>
    </On>
  ),
  'whatsapp-qr-code': () => <Lone slug="whatsapp-qr-code" ground="#DDEFDD" />,
  'menu-qr-code': () => <Lone slug="menu-qr-code" ground="#F6E6CF" />,
  'google-review-qr-code': () => <Lone slug="google-review-qr-code" ground="#DDE4FF" card={{ size: 'square', text: '' }} />,
  'event-qr-code': () => <Lone slug="event-qr-code" ground="#FFE2D3" />,
  'bulk-qr-code-generator': () => <On ground="#ECE8FF">{listOf(KINDS[0].list).entries.slice(0, 3).map((e, i) => <Print key={e.name} set={labelOf(e)} name={`thumb-many-${i}`} className="h-[62%] shadow-md" />)}</On>,
};

/** For each kind of code the sizes that suit it best. The rest come after them. */
const LEADS: Record<string, (Card['size'] | 'none')[]> = {
  'wifi-qr-code': ['a6', 'label', 'a5', 'a4', 'letter', 'none'],
  'vcard-qr-code': ['none', 'a6'],
  'whatsapp-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'menu-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'google-review-qr-code': ['a6', 'square', 'label', 'a5', 'a4', 'letter', 'none'],
  'event-qr-code': ['a6', 'square', 'a5', 'a4', 'letter', 'none'],
};
/** The sign in the middle comes along with the page: this maker has no others. */
const makerOf = (slug: string) => (slug === 'qr-code-with-logo' ? <LogoMaker /> : slug === 'bulk-qr-code-generator' ? <ListMaker /> : <CodeMaker lead={LEADS[slug]} sign={signOf(STARTS[slug].sign)} review={slug === 'google-review-qr-code'} />);

/** One row of them, beginning after this one, so that each is linked from as many. */
const others = (p: PageCopy) => { const at = QR_PAGES.indexOf(p); return [...QR_PAGES.slice(at + 1), ...QR_PAGES.slice(0, at)].slice(0, 4); };

export function QrPageView({ page: p }: { page: PageCopy }) {
  const Parts = MORE[p.slug];
  return (
    <Maker start={STARTS[p.slug]} password={p.slug === 'wifi-qr-code' ? SAMPLE_PASSWORD : undefined}>
      <TemplatePage
        tool={{ name: 'QR codes', href: TOOL }} words={{ use: 'Go on in the full tool', more: 'More QR codes', how: 'How to make it' }}
        open={(className, words) => <ToolLink className={className}>{words}</ToolLink>}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
        media={makerOf(p.slug)} tall
        others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{THUMBS[o.slug]()}</span> }))}
      >
        <Parts />
      </TemplatePage>
    </Maker>
  );
}
