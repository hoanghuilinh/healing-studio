// A showcase video as plain data: scenes played one after another over a moving gradient.
// Pictures are not part of it (they are never stored); a scene points at one by index.
import type { Frame, Ink } from '@/tools/screenshot/compose';

export type TemplateId = 'rise' | 'kenburns' | 'scroll' | 'tilt' | 'title' | 'logo-pop' | 'logo-wipe' | 'logo-shine' | 'logo-blur' | 'logo-spin' | 'logo-draw';
/** Which tool offers a motion: the showcase video, the logo intro, or both. */
export type TemplateKind = 'showcase' | 'logo' | 'both';
export type Transition = 'cut' | 'fade' | 'slide' | 'zoom';
export type VideoSize = 'landscape' | 'square' | 'story';

export const TEMPLATES: { id: TemplateId; label: string; hint: string; needsImage: boolean; kind: TemplateKind }[] = [
  { id: 'rise', label: 'Rise', hint: 'The picture rises into place', needsImage: true, kind: 'showcase' },
  { id: 'kenburns', label: 'Slow zoom', hint: 'A slow zoom and drift, like a documentary', needsImage: true, kind: 'showcase' },
  { id: 'scroll', label: 'Scroll', hint: 'A tall page scrolls inside its frame', needsImage: true, kind: 'showcase' },
  { id: 'tilt', label: 'Tilt', hint: 'The picture swings in from an angle', needsImage: true, kind: 'showcase' },
  { id: 'logo-draw', label: 'Draw', hint: 'The lines of an SVG logo are drawn, then it fills in (other files are wiped in)', needsImage: true, kind: 'logo' },
  { id: 'logo-pop', label: 'Pop', hint: 'The logo springs in, then the words', needsImage: true, kind: 'logo' },
  { id: 'logo-wipe', label: 'Wipe', hint: 'The logo is revealed from left to right', needsImage: true, kind: 'logo' },
  { id: 'logo-shine', label: 'Shine', hint: 'A light sweeps across the logo', needsImage: true, kind: 'logo' },
  { id: 'logo-blur', label: 'Focus', hint: 'The logo comes into focus', needsImage: true, kind: 'logo' },
  { id: 'logo-spin', label: 'Spin', hint: 'The logo turns into place', needsImage: true, kind: 'logo' },
  { id: 'title', label: 'Title card', hint: 'Just the words, line by line', needsImage: false, kind: 'both' },
];
export const TRANSITIONS: { id: Transition; label: string }[] = [
  { id: 'fade', label: 'Fade' }, { id: 'slide', label: 'Slide' }, { id: 'zoom', label: 'Zoom' }, { id: 'cut', label: 'Cut' },
];
export const VIDEO_SIZES: Record<VideoSize, { label: string; w: number; h: number }> = {
  landscape: { label: '16:9', w: 1920, h: 1080 },
  square: { label: '1:1', w: 1080, h: 1080 },
  story: { label: '9:16', w: 1080, h: 1920 },
};

export interface Scene {
  id: string;
  template: TemplateId;
  /** Seconds, 1 to 10. */
  duration: number;
  /** Which of the pictures added this visit, from 0 (see pictureOf); -1 for none. */
  image: number;
  title: string;
  subtitle: string;
  frame: Frame;
  /** How this scene comes in after the one before. */
  transition: Transition;
}

export interface Motion {
  size: VideoSize;
  /** Background id from src/lib/backgrounds.ts; the gradient moves while the video plays. */
  bg: string;
  chrome: Ink;
  ink: Ink;
  scenes: Scene[];
}

/** Seconds a transition takes; a scene shorter than twice this gets a quicker one. */
export const TRANSITION_SECONDS = 0.6;

let n = 0;
export const sceneId = () => `s${Date.now().toString(36)}${(n++).toString(36)}`;

export function newScene(patch: Partial<Scene> = {}): Scene {
  return { id: sceneId(), template: 'rise', duration: 3, image: -1, title: '', subtitle: '', frame: 'browser', transition: 'fade', ...patch };
}

export function defaultMotion(): Motion {
  return {
    size: 'landscape', bg: 'mesh-gradient', chrome: 'light', ink: 'light',
    scenes: [
      newScene({ template: 'title', duration: 2.5, title: 'Introducing your product', subtitle: 'One line about what it does', transition: 'cut' }),
      newScene({ template: 'rise', duration: 3.5, image: 0, title: 'Built for speed' }),
      newScene({ template: 'kenburns', duration: 3, image: 1 }),
    ],
  };
}

/** A short logo intro: the logo pops in with its name, then an end card. */
export function defaultLogoIntro(): Motion {
  return {
    size: 'landscape', bg: 'aurora-gradient', chrome: 'light', ink: 'light',
    scenes: [
      newScene({ template: 'logo-draw', duration: 3.5, image: 0, title: 'Your brand', subtitle: 'A line about what you do', frame: 'none', transition: 'cut' }),
      newScene({ template: 'logo-shine', duration: 2.5, image: 0, title: 'yourbrand.com', frame: 'none', transition: 'fade' }),
    ],
  };
}

export const MAX_SCENES = 20;

export const totalSeconds = (m: Pick<Motion, 'scenes'>) => m.scenes.reduce((s, x) => s + x.duration, 0);
/** When a scene starts, in seconds. */
export const startOf = (m: Pick<Motion, 'scenes'>, i: number) => totalSeconds({ scenes: m.scenes.slice(0, i) });
/** A moment at which a scene has come in whole: what it looks like. */
export const lookOf = (m: Pick<Motion, 'scenes'>, i: number) => startOf(m, i) + m.scenes[i].duration * 0.6;

/** Which of `count` pictures a scene shows, -1 for none. With fewer than its number they go round: a video of one picture has no empty scenes. */
export const pictureOf = (s: Pick<Scene, 'image'>, count: number) => (s.image >= 0 && count ? s.image % count : -1);

/** The scene playing at `time` seconds, with its index and how far into it we are (0 to 1). */
export function sceneAt(m: Pick<Motion, 'scenes'>, time: number) {
  let start = 0;
  for (let i = 0; i < m.scenes.length; i++) {
    const d = m.scenes[i].duration;
    if (time < start + d || i === m.scenes.length - 1) return { index: i, start, local: Math.min(1, Math.max(0, (time - start) / d)) };
    start += d;
  }
  return { index: 0, start: 0, local: 0 };
}

const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
const TRANSITION_IDS = TRANSITIONS.map((t) => t.id);
const text = (v: unknown) => typeof v === 'string' && v.length <= 160;
function isScene(v: unknown): v is Scene {
  const s = v as Scene;
  return !!s && typeof s === 'object' && typeof s.id === 'string' && TEMPLATE_IDS.includes(s.template) && typeof s.duration === 'number'
    && s.duration >= 1 && s.duration <= 10 && Number.isInteger(s.image) && s.image >= -1 && text(s.title) && text(s.subtitle)
    && ['none', 'browser', 'phone'].includes(s.frame) && TRANSITION_IDS.includes(s.transition);
}
export function isMotion(v: unknown): v is Motion {
  const m = v as Motion;
  return !!m && typeof m === 'object' && Object.hasOwn(VIDEO_SIZES, m.size) && typeof m.bg === 'string' && ['light', 'dark'].includes(m.chrome)
    && ['light', 'dark'].includes(m.ink) && Array.isArray(m.scenes) && m.scenes.length >= 1 && m.scenes.length <= MAX_SCENES && m.scenes.every(isScene);
}
