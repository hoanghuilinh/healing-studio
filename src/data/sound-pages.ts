// Pages for one use of UI sounds, at /tools/ui-sounds/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { DEFAULTS, type CharacterId, type SoundId, type SoundSettings } from '@/tools/ui-sounds/sounds';
import type { PageCopy } from './page-copy';

/** The tool opens with all its sounds, on this one. */
export interface SoundPage extends PageCopy { sound: SoundId; looks: { set: SoundSettings }[] }

const sound = (length = 1, ...characters: CharacterId[]) => characters.map((character) => ({ set: { ...DEFAULTS, character, length } }));
const soundSteps = [
  'Press Play. Browsers stay silent until you do.',
  'Open it in the tool and set what it is made of, how high and how long it is.',
  'Hear it with the ten other sounds of the set, so that they belong together.',
  'Download the WAV for an app or a video, or copy the script for a website.',
];

export const SOUND_PAGES: SoundPage[] = [
  {
    slug: 'button-click-sound', name: 'button click sound', sound: 'tap', title: 'Button click sound', looks: sound(1, 'wood', 'soft', 'glass', 'arcade'),
    description: 'Free button click sound in five characters. Play it, download a WAV or copy a small script that makes it in the browser. No credit needed, no sign-up.',
    intro: 'A very short tap, under a tenth of a second. It confirms the press and is gone before anyone thinks about it.',
    uses: 'Games, kiosks, timers, calculators and toys.', steps: soundSteps,
    faq: [
      { q: 'Should every button make a sound?', a: 'On most websites none should. It fits where sound is part of the thing, such as a game, or where the finger covers the button, as on a kiosk.' },
      { q: 'Why does my click sound come late?', a: 'Loading a file on the first press takes time. The script makes the sound on the spot. With a file, load it before the first press.' },
    ],
  },
  {
    slug: 'success-sound', name: 'success sound', sound: 'success', title: 'Success sound effect', looks: sound(1, 'soft', 'glass', 'warm', 'arcade'),
    description: 'Free success sound effect: three rising notes in five characters. Play it, download a WAV or copy a small script for your site or app. No credit needed.',
    intro: 'Three notes going up, a major chord one note at a time. It says that the job is done, in well under a second.',
    uses: 'Payments, finished uploads, completed lessons and goals.', steps: soundSteps,
    faq: [
      { q: 'Why does it sound happy?', a: 'The notes rise and form a major chord, which many listeners hear as bright and complete. The error sound of the same set goes down instead.' },
      { q: 'How often should it play?', a: 'For things that matter to the person, a few times a day at most. For small steps use the tap or nothing.' },
    ],
  },
  {
    slug: 'error-sound', name: 'error sound', sound: 'error', title: 'Error sound effect', looks: sound(1, 'soft', 'wood', 'warm', 'arcade'),
    description: 'Free error sound effect: two low, falling notes that say no without startling anyone. Play it, download a WAV or copy a small script. No credit needed.',
    intro: 'Two low notes going down. It says that something did not work, without the harsh buzz that makes people feel told off.',
    uses: 'Failed payments, wrong codes, scanners and quiz answers.', steps: soundSteps,
    faq: [
      { q: 'Can the sound replace the message?', a: 'No. Many people have the sound off or cannot hear it. Say on screen what went wrong and how to fix it, and let the sound only call attention to it.' },
      { q: 'Should an error be louder than the rest?', a: 'No. Errors come when people are already annoyed, and sometimes several in a row. This one is about as loud as the success sound. Volume in the tool changes the whole set together.' },
    ],
  },
  {
    slug: 'notification-sound', name: 'notification sound', sound: 'notify', title: 'Notification sound', looks: sound(1, 'glass', 'soft', 'warm', 'wood'),
    description: 'Free notification sound: two clear notes that carry across a room. Pick from five characters, download a WAV or copy a small script. No credit needed.',
    intro: 'Two high notes, the second one ringing on. It is made to be noticed from another window, so it is the longest sound of the set.',
    uses: 'Messages, reminders, timers and calls for help.', steps: soundSteps,
    faq: [
      { q: 'Can a website play it in the background?', a: 'Only after the person has clicked something on the page since it opened. Until then browsers block sound.' },
      { q: 'How do I use it in a phone app?', a: 'Take the WAV and add it to the app as its notification sound. Check the format the system asks for, as some want it converted.' },
    ],
  },
];

export const soundPageBySlug = (slug: string | null) => SOUND_PAGES.find((p) => p.slug === slug);
