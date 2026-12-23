// The page under /tools/qr-code about codes that do not expire: what it says besides its words (src/data/qr-pages.ts).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Case, Cases, Out, Part, Sample, Table, V } from '@/components/page-parts';
import { Qr, Tips, plain } from '@/components/qr-parts';
import { drawingOf } from '@/tools/qr-code/drawing';
import type { Settings } from '@/tools/qr-code/settings';
import { svgOf } from '@/tools/qr-code/svg';
import { said } from '@/tools/qr-code/words';

const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const scanner = (words: string) => <Link href="/tools/qr-code/qr-code-scanner" className={link}>{words}</Link>;
const OWN: Settings = plain({ words: { link: 'https://example.com' }, margin: 1 }), THEIRS: Settings = plain({ words: { link: 'https://qr.example/a1B2' }, margin: 1 });

/** For the links between the pages: one that was switched off, and one that nobody can. */
export const Lasting = () => (
  <span className="flex size-full items-center justify-center gap-[6%] bg-[#E3F1EC] [container-type:size]">
    <span className="relative block h-[64%] flex-none">
      <span className="block aspect-square h-full overflow-clip rounded-[4%] bg-white opacity-45 grayscale"><Qr set={plain({ words: { link: 'https://qr.example/a1B2' }, ink: '#6B7280', margin: 2 })} name="thumb-ended" /></span>
      <span className="absolute top-1/2 left-1/2 -translate-1/2 -rotate-6 rounded-full bg-[#17141F] px-[1em] py-[0.35em] text-[7cqh] leading-none font-semibold whitespace-nowrap text-white">Trial ended</span>
    </span>
    <Qr set={plain({ words: { link: 'https://example.com' }, ink: '#0F5132', margin: 2 })} name="thumb-lasting" className="aspect-square h-[78%] flex-none overflow-clip rounded-[4%] shadow-lg" />
  </span>
);

/** A code, and the way that somebody who scans it goes. A drawing, words and all, so that it fits its frame at every size of text. */
const Way = ({ set, name, stops }: { set: Settings; name: string; stops: string[] }) => (
  <svg viewBox="0 0 170 130" className="absolute inset-0 size-full" fontSize="12">
    <g transform="translate(6 40)" dangerouslySetInnerHTML={{ __html: svgOf(drawingOf(said(set, '').text, set)!, set, { sign: undefined, name, width: 50 }) }} />
    {stops.map((text, i) => <text key={text} x="65" y={69 + (i * 2 - stops.length + 1) * 15} fontWeight={i ? 400 : 600}>{text}{i > 0 && <tspan x="65" dy="-15" fillOpacity="0.5">↓</tspan>}</text>)}
  </svg>
);

const SENT: { title: string; text: string; code: string }[] = [
  { title: 'Netlify, Cloudflare Pages', text: 'In a file called _redirects, among the files that are published.', code: '/go/menu  /menu-summer.pdf  302' },
  { title: 'Apache, and most web hosts', text: 'In the file .htaccess, in the main folder of the site.', code: 'Redirect 302 /go/menu /menu-summer.pdf' },
  { title: 'nginx', text: 'In the server block of your site.', code: 'location = /go/menu { return 302 /menu-summer.pdf; }' },
  { title: 'Squarespace', text: 'In the settings, in the field called URL mappings.', code: '/go/menu -> /menu-summer 302' },
  { title: 'Vercel', text: 'In the file vercel.json, at the top of your project.', code: `{
  "redirects": [{
    "source": "/go/menu",
    "destination": "/menu-summer.pdf",
    "permanent": false
  }]
}` },
  { title: 'Any site that shows HTML', text: 'In a page at go/menu/index.html. This works on GitHub Pages too, which has none of the others.', code: `<!doctype html>
<title>Menu</title>
<meta http-equiv="refresh"
  content="0; url=/menu-summer.pdf">
<a href="/menu-summer.pdf">Menu</a>` },
];

const SAY: [name: string, says: ReactNode][] = [
  ['QR Code Generator', <>Static codes go on. The dynamic ones of a trial are switched off <Out href="https://support.qr-code-generator.com/hc/en-us/articles/7665046137613-What-happens-to-my-account-and-QR-Codes-when-the-trial-expires">when it ends</Out>, until you pay. Whoever scans one gets to a page of the service</>],
  ['QRStuff', <>Dynamic codes of a free account work for <Out href="https://www.qrstuff.com/pricing.html">30 days</Out>. After a paid plan they end <Out href="https://www.qrstuff.com/en-gb/faqs">30 days or a year later</Out></>],
  ['The QR Code Generator', <>Static codes stay. When a subscription ends, the dynamic codes of the account <Out href="https://docs.the-qrcode-generator.com/en/articles/13009388-what-happens-to-qr-codes-when-my-subscription-or-trial-expires-and-can-i-reactivate-them">stop working</Out></>],
  ['Uniqode', <>One renewal that is missed <Out href="https://www.uniqode.com/blog/qr-code-basics/qr-codes-expiry">can switch off</Out> every dynamic code of an account. Whoever scans one sees an error page</>],
];

export const LastingParts = () => (
  <>
    <Part title="Why some codes stop working" note="Both of these open the same menu today. Only one of them needs somebody else for it.">
      <Cases>
        <Case bare title="Your address, or theirs" labels={['A dynamic code', 'A static code, as made here']} wrong={<Way set={THEIRS} name="way-theirs" stops={['qr.example/a1B2', 'the service', 'your page']} />} right={<Way set={OWN} name="way-own" stops={['example.com', 'your page']} />}
          text="In a dynamic code stands an address of the service that made it. It sends people on to your page for as long as you have an account there. In a static one stands your own address." />
        <li className="row-span-3 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h3 className="font-semibold tracking-tight">How to tell which one you have</h3>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Point the camera of your phone at it, or {scanner('read a picture of it here')}, and do not open the link yet.</li>
            <li>Look at the address. If it is yours, the code is static, and nobody can switch it off.</li>
            <li>If it is a short one that you have never seen, it belongs to the service, and people only get to you while the service sends them on.</li>
            <li>To get away from there, make a new code of your own address before you print again. The one that is printed cannot be changed.</li>
          </ol>
        </li>
      </Cases>
    </Part>
    <Part title="Static and dynamic side by side">
      <Table label="Static and dynamic codes" heads={['', 'Static, as made here', 'Dynamic, from a service']} rows={[
        ['In the squares', 'Your address, or the Wi-Fi or contact itself', 'An address of the service'],
        ['When you stop paying', 'There is nothing to pay', 'It leads nowhere, or to a page of the service'],
        ['When the service closes', 'Nothing changes', 'It leads nowhere'],
        ['Another target', 'On your own site, see below', 'In your account there'],
        ['Counting scans', 'In the statistics of your own site', 'In your account there'],
        ['Without a network', 'Wi-Fi, contacts and texts work', 'Nothing works'],
        ['How many squares', 'More, when your address is long', 'Few, as its address is short'],
      ]} />
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">A dynamic code is the better choice when many people of a team change many codes every week, and somebody pays for the service for as long as the codes hang there.</p>
    </Part>
    <Part title="What services say about the end" note="From their own help pages, as of December 2026. Read the current ones before you print something for years.">
      <Table label="What services say" heads={['Service', 'What becomes of the codes']} rows={SAY} />
    </Part>
    <Part title="Change where it leads, on your own site" note={<>Put an address of yours into the code that is there for nothing else, such as <V>example.com/go/menu</V>. Your site sends people on from there, and you change where to in one line. Use the temporary kind, 302 or 307: a browser may remember a 301 and go to the old place for good.</>}>
      <Cases>{SENT.map((s) => <Sample key={s.title} {...s} />)}</Cases>
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">WordPress has free plugins for it, such as Redirection. And where there is no such setting, or only the permanent kind, make a page at that address and change what it shows.</p>
    </Part>
    <Part title="What can still end">
      <Tips tips={[
        { title: 'The page behind it', text: 'A file in a cloud that is moved or no longer shared, a profile that gets another name. Take an address that you decide about.' },
        { title: 'The name of your site', text: 'If you let the domain go, somebody else can have it, with all the codes that lead there. Renew it for as long as something with the code is around.' },
        { title: 'The ink', text: 'The sun takes color out of a print, and red goes first. For a sign outside use black on white, behind glass or laminated.' },
      ]} />
    </Part>
  </>
);
