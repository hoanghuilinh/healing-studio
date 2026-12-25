/** Apps that open a link in a browser of their own, by what they add to its name. The first that fits counts: all of Facebook's apps carry its mark. */
const APPS: [string, RegExp][] = [
  ['Messenger', /MessengerForiOS|Orca-Android/],
  ['Instagram', /Instagram/],
  ['Threads', /Barcelona/],
  ['Facebook', /FBA[NV]|FB_IAB/],
  ['LinkedIn', /LinkedInApp/],
  ['Zalo', /Zalo/],
  ['TikTok', /musical_ly|Bytedance/],
  ['X', /Twitter/],
  ['WeChat', /MicroMessenger/],
  ['LINE', /\bLine\//],
  ['KakaoTalk', /KAKAOTALK/],
  ['WhatsApp', /\bWA(iOS|4A)\//],
  ['Pinterest', /Pinterest/],
  ['Reddit', /Reddit\//],
];

/** "The LinkedIn app" when that app shows the page, "This app" when it does not say which one it is, nothing in a browser that people open themselves. */
export function appAround(name: string): string | null {
  const known = APPS.find(([, mark]) => mark.test(name));
  if (known) return `The ${known[0]} app`;
  // Android marks such browsers (Opera Mini is one that people open), and on an iPhone only they leave Safari out.
  return (/; wv\)/.test(name) && !/OPR\//.test(name)) || (/iPhone|iPad/.test(name) && !/Safari\//.test(name)) ? 'This app' : null;
}
