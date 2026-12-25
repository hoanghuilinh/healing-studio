import type { ReactNode } from 'react';
import { Breadcrumb, Facts, Out } from '@/components/page-parts';
import { pageMetadata, wayFacts } from '@/lib/seo';
import { REPORT_URL } from '@/lib/site';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const WAY = [{ name: 'Privacy', path: '/privacy' }];

export const metadata = pageMetadata({
  path: '/privacy',
  title: 'Privacy',
  description: 'Healing Studio runs in your browser: no uploads, no account, no cookie. What stays on your device, what is counted, and how to check it yourself.',
  image: '/og.jpg',
  alt: 'Healing Studio over a gradient',
});

const SECTIONS: { title: string; body: ReactNode[] }[] = [
  {
    title: 'Your files',
    body: [
      'Pictures, logos, fonts and text are read and drawn on your device. They are not uploaded, and there is no server here that would take them. When you close the page, your pictures and files are gone from it.',
      'One page can use your camera, the one that reads QR codes, and only once you press its button. What the camera sees is looked at on your device and thrown away. Nothing is recorded, and the camera goes off as soon as a code is read or you leave the page.',
      'Some browsers, such as LibreWolf and Tor Browser, hide from a page what it has drawn, because pages can use that to recognize a device, and ask you before they show it. Here it is how a file is made: the picture is drawn on your device, read back and saved. It is used for nothing else, and not sent anywhere.',
      'You do not have to take our word for it. Every page tells your browser, with a Content Security Policy, to refuse any connection to another server. And you can look: open the developer tools of your browser, choose Network, and add a picture. Nothing is sent.',
    ],
  },
  {
    title: 'What stays on your device',
    body: [
      'Your settings, the words you type, the versions you save, and your choice of light or dark are kept in the storage of your browser, so your work is there when you come back. Your pictures and files are never part of it, and neither is the password of a Wi-Fi you make a QR code for. When you pass a picture, a text or such a password on to another tool, it waits in the storage of that tab and is deleted as soon as it arrives.',
      'To remove everything, clear the data of this site in the settings of your browser.',
    ],
  },
  {
    title: 'Links you share',
    body: [
      'A link to your work carries the settings themselves, and the words you typed, after the # sign. Browsers do not send that part to a server, and it is taken off before a visit is counted. Whoever has the link can open what you made; nobody else can find it. Pictures and Wi-Fi passwords are never in a link.',
    ],
  },
  {
    title: 'What is counted',
    body: [
      <>Visits are counted with Vercel Web Analytics: which page, which site you came from, roughly where you are (country, region and city), and the kind of browser and device. It uses no cookies, and does not follow you to other sites. Visitors are told apart by a code made from the request, which is thrown away after 24 hours. <Out href="https://vercel.com/docs/analytics/privacy-policy">How Vercel describes it</Out>.</>,
      'Vercel also hosts the site. Like any web host, it sees the internet address a request comes from.',
    ],
  },
  {
    title: 'What there is none of',
    body: ['No account, no cookies, no advertising, and no fonts or scripts from other sites.'],
  },
  {
    title: 'Questions and problems',
    body: [
      <>The code is open, so anyone can read what it does: <Out href="https://github.com/hoanghuilinh/healing-studio">Healing Studio on GitHub</Out>. If something here is unclear, <Out href={REPORT_URL}>ask there</Out>.</>,
      'When a tool stops with an error, it offers a link to report it. Follow it, and GitHub gets the page, the error and the name of your browser, in a form for you to read before you send it.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 pt-8 sm:px-6 lg:pt-12">
        <Breadcrumb way={WAY} />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Privacy</h1>
        <p className="mt-3 text-lg text-muted-foreground">The tools run in your browser. Your files stay with you.</p>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>
            {s.body.map((p, i) => <p key={i} className="mt-3 text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">{p}</p>)}
          </section>
        ))}
        <p className="mt-10 text-sm text-muted-foreground">Last changed on 25 December 2026.</p>
      </main>
      <SiteFooter />
      <Facts of={[wayFacts(WAY)]} />
    </>
  );
}
