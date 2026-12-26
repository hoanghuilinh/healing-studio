'use client';

import { GRAPHICS_GONE, whenLost } from '@/lib/context-loss';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { motionOf, showcaseTemplateBySlug } from '@/data/showcase-templates';
import { Doing } from '@/components/doing';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { BackgroundPicker } from '@/components/background-picker';
import { NO_WEBGL, ToolPoster } from '@/components/tool-poster';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { isProStyle, loadProPaint } from '@/engine/pro/load';
import { Renderer, videoFormat, whenIdle, withDuration } from '@/engine/renderer';
import { BACKGROUNDS, draftBackground } from '@/lib/backgrounds';
import { typeOf, useImageDrop } from '@/lib/drop';
import { drawMotionFrame, type MotionArt } from '@/lib/motion/draw';
import { warmGif } from '@/lib/gif';
import { encodableFormats, encodeGif, encodeVideo, warmEncoder, type VideoFormat } from '@/lib/motion/export';
import { strokeFrames } from '@/lib/motion/strokes';
import { MAX_SCENES, TEMPLATES, TRANSITIONS, VIDEO_SIZES, defaultLogoIntro, defaultMotion, isMotion, lookOf, newScene, pictureOf, sceneAt, startOf, totalSeconds, type Motion, type Scene } from '@/lib/motion/model';
import { keepTrying, whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { logoIntroPageBySlug } from '@/data/logo-intro-pages';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useInTurn } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { useWorkingStyle } from '@/state/style-ready';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { barWords } from '@/lib/ui-tool';
import { canvasFamily, loadCanvasFont, useCanvasFont } from '@/lib/text';
import { IMAGE_ACCEPT, loadImageFile, takeHandOff, type LoadedImage } from '@/lib/upload';
import { saveBlob } from '@/lib/save';
import { mustRead } from '@/lib/reads';
import { say } from '@/lib/say';
import { shareAction } from '@/lib/share-files';
import { frameFor } from '@/tools/screenshot/compose';
import type { Design } from '@/state/design';

/** Pixels on the longer side of the preview: up to twice as many on a dense screen (`useSharp`). */
const PREVIEW = 960;
/** Playing: of this many frames, this many may come later than this many ms after the one before. */
const FRAMES = 30, LATE = 10, LATE_MS = 25;
const MAX_PICTURES = 10;
/** Through loadImageFile, so that a sample SVG gets a size like any SVG the person adds. */
const sampleOf = async (src: string): Promise<Picture> => {
  const blob = await (await fetch(src)).blob();
  const loaded = await loadImageFile(new File([blob], src.split('/').pop() ?? 'sample', { type: blob.type }));
  return { image: loaded.image, width: loaded.width, height: loaded.height, name: 'sample', url: src, svg: loaded.svg };
};
export type ShowcaseVariant = 'showcase' | 'logo';
/** One tool, two jobs: a showcase video from screenshots, or a short intro from a logo. */
const VARIANTS = {
  showcase: {
    name: 'Showcase video', poster: '/tools/showcase-video.webp', key: toolKey('showcase', 'draft'), file: 'showcase', kind: 'showcase', defaults: defaultMotion, picture: 'picture',
    /** Shown until the person adds pictures: a screen of this site, and what two of its tools make. */
    samples: ['/tools/sample-desktop.webp', '/tools/logo-grid.webp', '/tools/app-icon.webp'],
  },
  logo: {
    name: 'Logo intro', poster: '/tools/logo-intro.webp', key: toolKey('logo-intro', 'draft'), file: 'logo-intro', kind: 'logo', defaults: defaultLogoIntro, picture: 'logo',
    samples: ['/favicon.svg'],
  },
} as const;
const VIDEO = typeof window !== 'undefined' ? videoFormat() : null;
const FORMATS: { id: VideoFormat | 'gif'; label: string }[] = [{ id: 'mp4', label: 'MP4' }, { id: 'webm', label: 'WebM' }, { id: 'gif', label: 'GIF' }];

const WEIGHTS = '500 700';
const gradientTime = (d: Design, seconds: number) => seconds * (0.2 + d.speed * 2.3);

interface Picture { image: CanvasImageSource; width: number; height: number; name: string; url?: string; svg?: string }

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[0.8125rem] text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Chips<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

const field = `h-9 w-full rounded-lg border border-border bg-background px-3 text-sm ${focusRing}`;

/** The moving gradient, drawn with WebGL at a small size (it is soft, so it scales up well). */
function useGradient(design: Design, w: number, h: number, onNoWebgl: () => void) {
  const ref = useRef<{ r: Renderer; canvas: HTMLCanvasElement } | null>(null);
  /** Goes up when the browser took WebGL away and drawing starts afresh. */
  const [round, setRound] = useState(0);
  const styleReady = useWorkingStyle(design.style);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    let r: Renderer;
    try { r = new Renderer(canvas, { preserve: true }); } catch {
      if (round) toast(GRAPHICS_GONE); else onNoWebgl();
      return;
    }
    const stop = whenLost(canvas, () => setRound((n) => n + 1));
    ref.current = { r, canvas };
    return () => { stop(); r.dispose(); ref.current = null; };
  }, [onNoWebgl, round]);
  // A new function each time the same moment looks different, so that a still preview is drawn again.
  const look = `${round} ${styleReady}`;
  return useCallback((seconds: number) => {
    const g = look ? ref.current : null;
    if (!g || g.r.lost) return null;
    g.r.render(design, w, h, gradientTime(design, seconds));
    return g.canvas;
  }, [design, w, h, look]);
}

/** Longest side of a GIF, in pixels. */
type GifSide = '360' | '540' | '720';
const GIF_SIDES: { id: GifSide; label: string }[] = [{ id: '360', label: 'Small' }, { id: '540', label: 'Medium' }, { id: '720', label: 'Large' }];

export function ShowcaseTool({ variant = 'showcase' }: { variant?: ShowcaseVariant }) {
  const cfg = VARIANTS[variant];
  const DRAFT_KEY = cfg.key;
  const [theme, setTheme] = useTheme();
  const [uploads, setUploads] = useState<LoadedImage[]>([]);
  // A template page opens the tool with ?template=<slug>: the template's video replaces the draft.
  const [template] = useState(() => (variant === 'showcase' ? showcaseTemplateBySlug : logoIntroPageBySlug)(new URLSearchParams(location.search).get('template')));
  const [motion, setMotion, hist] = useDraft<Motion>(DRAFT_KEY, () => (template ? motionOf(template) : null) ?? readStored(DRAFT_KEY, isMotion) ?? cfg.defaults(), isMotion);
  const [asked, setSelected] = useState(0);
  const [samples, setSamples] = useState<Picture[]>([]);
  const [time, setTime] = useState(() => lookOf(motion, 0));
  // Opens paused on a good still (into the first scene), like a video player: playing draws every
  // frame, which is heavy while the page is still opening, and some people want no motion at all.
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [format, setFormat] = useChosen(DRAFT_KEY.replace('-draft-', '-format-'), oneOf(FORMATS), 'mp4');
  const [gifSide, setGifSide] = useState<GifSide>('720');
  /** Formats this browser encodes frame by frame, per size; empty means real-time recording only. */
  const [checked, setChecked] = useState<{ key: string; formats: VideoFormat[] } | null>(null);
  const [dragging, setDragging] = useState(false);
  const words = motion.scenes.map((s) => s.title + s.subtitle).join('');
  const font = useCanvasFont(WEIGHTS, words);
  const [draft] = useState(draftBackground);
  const backgrounds = useMemo(() => (draft ? [draft, ...BACKGROUNDS] : BACKGROUNDS), [draft]);
  const bg = backgrounds.find((b) => b.id === motion.bg) ?? BACKGROUNDS[0];
  const design = useMemo(() => bg.design(), [bg]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  const size = VIDEO_SIZES[motion.size];
  /** Set when playing did not keep up with the most pixels: smooth comes before sharp then. A still frame is sharp either way. */
  const [slow, setSlow] = useState(false);
  const { w: pw, h: ph, wide, high, ready, shown } = useSharp(canvasRef, size, PREVIEW, playing && slow ? 1 : 2);
  const [opened] = useState({ width: pw, height: ph });
  const total = totalSeconds(motion);
  // Undo or a saved version can leave fewer scenes than there were.
  const selected = Math.min(asked, motion.scenes.length - 1), scene = motion.scenes[selected];
  const [noWebgl, setNoWebgl] = useState(false);
  const gradient = useGradient(design, Math.round(wide / 2), Math.round(high / 2), useCallback(() => setNoWebgl(true), []));

  // Which formats WebCodecs can encode is asked when exporting (per size): the check costs half a
  // second of work on slow machines, too much while the page is opening.
  const sizeKey = `${size.w}x${size.h}`;
  const encodable = checked?.key === sizeKey ? checked.formats : null;
  useEffect(() => {
    let live = true;
    keepTrying(() => Promise.all(cfg.samples.map(sampleOf)), () => live).then((all) => { if (live && all) setSamples(all); });
    return () => { live = false; };
  }, [cfg.samples]);
  /** In a phone every sample is a page on a phone, long enough to scroll. */
  const [phonePage, setPhonePage] = useState<Picture | null>(null), inPhone = !uploads.length && motion.scenes.some((s) => s.frame === 'phone');
  useEffect(() => {
    if (!inPhone || phonePage) return;
    let live = true;
    keepTrying(() => sampleOf('/tools/sample-phone-page.webp'), () => live).then((page) => { if (live && page) setPhonePage(page); });
    return () => { live = false; };
  }, [inPhone, phonePage]);
  // Making the video is what the tool is for: its code comes once the tool has settled.
  useEffect(() => { const t = setTimeout(warmEncoder, 5000); return () => clearTimeout(t); }, []);

  const pictures: Picture[] = uploads.length ? uploads : samples;

  // The Draw motion's frames for each SVG logo, in the text colour: made once per logo and colour.
  const [strokes, setStrokes] = useState<Record<string, ImageBitmap[]>>({});
  const inkColour = motion.ink === 'light' ? '#FFFFFF' : '#111114';
  const pendingStrokes = useRef(new Set<string>());
  useEffect(() => {
    if (variant !== 'logo') return;
    for (const p of pictures) {
      const key = `${p.url}|${inkColour}`;
      if (!p.svg || strokes[key] || pendingStrokes.current.has(key)) continue;
      pendingStrokes.current.add(key);
      // Made once the page has appeared: until then Draw falls back to Wipe.
      const svg = p.svg;
      whenIdle(() => { strokeFrames(svg, inkColour).then((frames) => setStrokes((s) => ({ ...s, [key]: frames }))).catch(() => undefined); }, 2000);
    }
  }, [variant, pictures, inkColour, strokes]);
  const images = useMemo(() => pictures.map((p) => ({ image: p.image, width: p.width, height: p.height, strokes: strokes[`${p.url}|${inkColour}`] })), [pictures, strokes, inkColour]);
  const drawn = useMemo(() => ({ images, inPhone: uploads.length ? undefined : phonePage }), [images, uploads.length, phonePage]);
  const art = useCallback((background: MotionArt['background']): MotionArt => ({
    background, ...drawn, font: font?.family ?? canvasFamily(),
  }), [drawn, font]);

  // Preview: the frame at `time`. While playing, the loop draws straight onto the canvas and only
  // tells React the time a few times a second (the time label and slider), instead of rendering
  // every panel 60 times a second.
  const draw = useRef<(t: number) => void>(() => {});
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !font || !ready) return;
    const ctx = c.getContext('2d')!;
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    draw.current = (t: number) => drawMotionFrame(ctx, pw, ph, motion, Math.min(t, total), art(gradient));
    draw.current(time);
  }, [motion, time, total, art, gradient, pw, ph, font, ready]);
  useEffect(() => {
    if (!playing || busy) return;
    let raf = 0, last = performance.now(), t = time, told = last, frames = 0, late = 0;
    const tick = (now: number) => {
      if (frames++ < FRAMES && now - last > LATE_MS && ++late === LATE) setSlow(true);
      t += (now - last) / 1000;
      if (t >= total) t = 0;
      last = now;
      draw.current(t);
      if (now - told > 120) { told = now; setTime(t); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setTime(t); };
    // The loop starts from the time at Play; it keeps its own time afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total, busy]);

  const update = (patch: Partial<Motion>) => setMotion((m) => ({ ...m, ...patch }));
  const updateScene = (patch: Partial<Scene>) => setMotion((m) => ({ ...m, scenes: m.scenes.map((s, i) => (i === selected ? { ...s, ...patch } : s)) }));
  /** The scene to edit is the one on show. */
  const show = useCallback((i: number, scenes: Scene[]) => { setPlaying(false); setSelected(i); setTime(lookOf({ scenes }, i)); }, []);
  const setScenes = (scenes: Scene[], i: number) => { update({ scenes }); show(i, scenes); followRef.current = true; };
  /** A scene with one of the pictures, in a frame that fits it. Samples fit the frame instead. */
  const withImage = (s: Scene, image: number, from = uploads): Scene => {
    const picture = from[pictureOf({ image }, from.length)];
    return { ...s, image, frame: picture && variant !== 'logo' ? frameFor(s.frame, picture) : s.frame };
  };
  const scrub = (t: number) => { setPlaying(false); setTime(t); setSelected(sceneAt(motion, t).index); };
  const play = () => {
    // From the start of the scene on show, not from the moment that shows it best.
    if (!playing && time === lookOf(motion, selected)) setTime(startOf(motion, selected));
    if (playing) setSelected(sceneAt(motion, time).index);
    setPlaying(!playing);
  };
  const addScene = () => {
    if (motion.scenes.length >= MAX_SCENES) return;
    const next = variant === 'logo'
      ? newScene({ template: 'logo-blur', image: Math.max(0, scene.image), frame: 'none' })
      : withImage(newScene({ frame: scene.frame }), pictures.length ? (scene.image + 1) % pictures.length : -1);
    setScenes([...motion.scenes.slice(0, selected + 1), next, ...motion.scenes.slice(selected + 1)], selected + 1);
  };
  const removeScene = (i: number) => {
    if (motion.scenes.length <= 1) return;
    const before = motion;
    setScenes(motion.scenes.filter((_, j) => j !== i), Math.max(0, Math.min(i, motion.scenes.length - 2)));
    toast('Scene removed', { action: { label: 'Undo', onClick: () => { setMotion(before); show(i, before.scenes); } } });
  };
  const moveScene = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= motion.scenes.length) return;
    const moved = [...motion.scenes];
    [moved[i], moved[j]] = [moved[j], moved[i]];
    setScenes(moved, j);
  };

  // A scene that was added or moved stays in sight in the list.
  const followRef = useRef(false), openRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (followRef.current) { followRef.current = false; openRef.current?.scrollIntoView({ block: 'nearest' }); } }, [motion.scenes, selected]);

  // What is there once a file has been read, which takes a moment.
  const nowRef = useRef({ uploads, motion, selected });
  useEffect(() => { nowRef.current = { uploads, motion, selected }; });
  /** Puts new pictures into the video and shows the first: into the open scene (`here`), into the one that waits for it, or into a scene of its own. */
  const place = useCallback((loaded: LoadedImage[], here: boolean) => {
    const now = nowRef.current, first = now.uploads.length, added = loaded.slice(0, MAX_PICTURES - first);
    if (added.length < loaded.length) toast(`A video holds ${MAX_PICTURES} ${cfg.picture}s`);
    if (!added.length) return;
    let scenes = now.motion.scenes, at = -1;
    if (variant === 'logo') {
      // A new logo takes the place of the one before, everywhere.
      const last = first + added.length - 1;
      scenes = scenes.map((s) => (s.image < 0 ? s : { ...s, image: last }));
      at = now.selected;
    } else {
      added.forEach((picture, k) => {
        const image = first + k, own = here && k === 0;
        let i = own ? now.selected : scenes.findIndex((s) => s.template !== 'title' && s.image === image);
        if (i < 0 && scenes.length < MAX_SCENES) { i = scenes.length; scenes = [...scenes, newScene()]; }
        if (i < 0) return;
        scenes = scenes.map((s, j) => (j === i ? { ...s, image, frame: frameFor(s.frame, picture) } : s));
        if (at < 0) at = i;
      });
    }
    setUploads((u) => [...u, ...added]);
    setMotion((m) => ({ ...m, scenes }));
    // The next ones may be ready before this is drawn.
    nowRef.current = { uploads: [...now.uploads, ...added], motion: { ...now.motion, scenes }, selected: at < 0 ? now.selected : at };
    if (at >= 0) show(at, scenes);
    say(at >= 0 ? `${added.length > 1 ? `${added.length} ${cfg.picture}s` : cfg.picture} added, showing scene ${at + 1}` : `${cfg.picture} added`);
  }, [cfg.picture, setMotion, show, variant]);
  const inTurn = useInTurn();
  const takeFiles = useCallback(async (files: File[], here = false) => {
    const open = async () => {
      const loaded: LoadedImage[] = [];
      for (const file of files) {
        try { loaded.push(await loadImageFile(file)); } catch (e) { toast(e instanceof Error ? e.message : 'That file could not be opened'); }
      }
      return loaded;
    };
    place(await inTurn(open()), here);
  }, [inTurn, place]);
  useImageDrop((file, all) => { const some = all.filter((f) => typeOf(f).startsWith('image/')); takeFiles(some.length ? some : [file]); }, setDragging);
  /** Whether the pictures to be chosen are for the open scene. */
  const hereRef = useRef(false);
  const choose = (here: boolean) => { hereRef.current = here; fileRef.current?.click(); };
  useEffect(() => {
    if (!location.search) return;
    const from = new URLSearchParams(location.search).get('from');
    history.replaceState(null, '', location.pathname);
    if (template) toast(`${template.title.replace(/ maker$/, '')} template ready`);
    // Another tool sent a picture (the mockup studio's "Send to Showcase video").
    if (from) takeHandOff().then(async (file) => { if (file) place([await loadImageFile(file)], false); }).catch(() => toast('The picture could not be opened'));
  }, [template, place]);
  const removePicture = (i: number) => {
    URL.revokeObjectURL(uploads[i].url);
    const left = uploads.filter((_, j) => j !== i);
    setUploads(left);
    // The scenes that had it show the next one.
    setMotion((m) => ({ ...m, scenes: m.scenes.map((s) => (s.image < i ? s : withImage(s, s.image > i ? s.image - 1 : i, left))) }));
    // Steps from before point at pictures by number, and the numbers have moved.
    hist.forget();
  };

  /** Draws every frame and encodes it: MP4 or WebM through WebCodecs, or a GIF. */
  const exportVideo = async () => {
    setPlaying(false);
    cancelRef.current = false;
    const label = format === 'gif' ? 'Making GIF' : 'Exporting';
    setBusy(`${label} 0%`);
    const job = {
      motion, design, width: size.w, height: size.h,
      art: { ...drawn, font: canvasFamily() },
      onProgress: (f: number) => setBusy(`${label} ${Math.round(f * 100)}%`),
      cancelled: () => cancelRef.current,
    };
    try {
      await loadCanvasFont(WEIGHTS, words);
      let blob: Blob, ext: string = format;
      if (format === 'gif') blob = await encodeGif(job, Number(gifSide));
      else {
        const formats = encodable ?? await encodableFormats(size.w, size.h);
        setChecked({ key: sizeKey, formats });
        if (formats.includes(format)) blob = await encodeVideo(job, format);
        else if (VIDEO) { blob = await recordRealtime(VIDEO.mime); ext = VIDEO.ext; }
        else { toast('This browser cannot record video. Try Chrome, Edge or Safari.'); return; }
      }
      const name = `${cfg.file}-${motion.size}.${ext}`;
      saveBlob(blob, name);
      toast(`Downloaded ${ext.toUpperCase()}, ${total.toFixed(1)} s, ${(blob.size / 1e6).toFixed(1)} MB`, shareAction([{ blob, name }]));
    } catch (e) {
      toast(e instanceof DOMException && e.name === 'AbortError' ? 'Export stopped' : whyFailed(e, 'Export failed. Try another format.'));
    } finally {
      setBusy(null);
    }
  };

  /** Fallback where WebCodecs is missing: records in real time with MediaRecorder (as long to make as to watch). */
  const recordRealtime = async (mime: string): Promise<Blob> => {
    mustRead();
    setBusy('Recording 0%');
    if (isProStyle(design.style)) await loadProPaint();
    const W = size.w, H = size.h;
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const ctx = out.getContext('2d')!;
    const glCanvas = document.createElement('canvas');
    const gl = new Renderer(glCanvas, { preserve: true });
    const background = (t: number) => { gl.render(design, Math.round(W / 3), Math.round(H / 3), gradientTime(design, t)); return glCanvas; };
    const a = art(background);
    drawMotionFrame(ctx, W, H, motion, 0, a);
    const stream = out.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.round(W * H * 30 * 0.15) });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });
    rec.start(250);
    const t0 = performance.now();
    await new Promise<void>((res) => {
      const tick = (now: number) => {
        const el = (now - t0) / 1000;
        drawMotionFrame(ctx, W, H, motion, Math.min(el, total), a);
        setBusy(`Recording ${Math.round(Math.min(1, el / total) * 100)}%`);
        if (el < total && !cancelRef.current && !gl.lost) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
    rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    const { lost } = gl;
    gl.dispose();
    if (lost) throw new Error('The browser stopped drawing.');
    if (cancelRef.current) throw new DOMException('Export stopped', 'AbortError');
    const type = mime.split(';')[0], blob = new Blob(chunks, { type });
    return type === 'video/webm' ? withDuration(blob, total) : blob;
  };

  const downloadButton = busy
    ? <button className={btn} onClick={() => { cancelRef.current = true; }} title="Stop"><Icon name="xmark" /><Doing text={busy} /><span className="sr-only">. Press to stop</span></button>
    : <button className={btnPrimary} onClick={exportVideo}><Icon name="video" />Export video</button>;
  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => choose(!short)} {...off(uploads.length >= MAX_PICTURES)} aria-label={short ? (variant === 'logo' ? 'Add a logo' : 'Add a picture') : undefined}>
      <Icon name="image" /><span>{short ? 'Add' : variant === 'logo' ? 'Add logo' : 'Add picture'}</span>
    </button>
  );

  /** Which picture the open scene shows, and what a picture is called. */
  const at = pictureOf(scene, pictures.length), onPhone = scene.frame === 'phone' ? drawn.inPhone : undefined;
  const nameOf = (i: number, { frame } = scene) => (i < 0 ? `No ${cfg.picture}` : uploads.length ? uploads[i].name : variant === 'logo' ? 'Sample logo' : frame === 'phone' ? 'Sample page' : `Sample ${i + 1}`);

  const scenesPanel = (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-9 items-center justify-between">
        <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Scenes</h2>
        <button className={iconBtn} onClick={addScene} aria-label="Add a scene after this one" title="Add scene" {...off(motion.scenes.length >= MAX_SCENES)}><Icon name="plus" /></button>
      </div>
      <ol className="flex flex-col gap-1.5">
        {motion.scenes.map((s, i) => (
          <li key={s.id} className={`flex items-center gap-1 rounded-xl ${i === selected ? 'bg-muted' : ''}`}>
            <button ref={i === selected ? openRef : undefined} className={`flex min-w-0 flex-1 flex-col items-start rounded-xl px-3 py-2 text-left ${focusRing}`} aria-pressed={i === selected} onClick={() => show(i, motion.scenes)}>
              <span className="text-sm font-medium">{i + 1}. {TEMPLATES.find((t) => t.id === s.template)!.label}</span>
              <span className="w-full truncate text-xs text-muted-foreground">{s.title.trim() || (s.template === 'title' ? s.subtitle.trim() || 'No words yet' : nameOf(pictureOf(s, pictures.length), s))} · {s.duration.toFixed(1)} s</span>
            </button>
            {i === selected && (
              <span className="flex flex-none pr-1">
                <button className={iconBtn} onClick={() => moveScene(i, -1)} {...off(i === 0)} aria-label="Move scene earlier" title="Earlier"><span className="rotate-180"><Icon name="chevron-down" /></span></button>
                <button className={iconBtn} onClick={() => moveScene(i, 1)} {...off(i === motion.scenes.length - 1)} aria-label="Move scene later" title="Later"><Icon name="chevron-down" /></button>
                <button className={iconBtn} onClick={() => removeScene(i)} {...off(motion.scenes.length <= 1)} aria-label="Remove scene" title="Remove"><Icon name="trash" /></button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground tabular-nums">{motion.scenes.length === 1 ? '1 scene' : `${motion.scenes.length} scenes`} · {total.toFixed(1)} s</p>
    </div>
  );

  const scenePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Scene {selected + 1}</h2>
      <Group title="Motion">
        <Chips label="Motion" value={scene.template} onChange={(template) => updateScene({ template })} options={TEMPLATES.filter((t) => t.kind === cfg.kind || t.kind === 'both').map((t) => ({ id: t.id, label: t.label }))} />
        <p className="text-xs text-muted-foreground">{TEMPLATES.find((t) => t.id === scene.template)!.hint}.</p>
      </Group>
      {scene.template !== 'title' && (
        <Group title={variant === 'logo' ? 'Logo' : 'Picture'}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={variant === 'logo' ? 'Logo' : 'Picture'}>
            {[-1, ...(onPhone ? [Math.max(at, 0)] : pictures.keys())].map((i) => (
              <button key={i} aria-pressed={i === at} aria-label={i < 0 ? undefined : nameOf(i)} title={nameOf(i)} onClick={() => updateScene(withImage(scene, i))}
                className={`grid size-12 place-items-center overflow-hidden rounded-lg text-xs ${i === at ? 'ring-2 ring-foreground ring-offset-2 ring-offset-card' : 'ring-1 ring-border hover:ring-foreground'} ${variant === 'logo' && i >= 0 ? 'bg-neutral-400 p-1.5' : 'bg-muted'} ${focusRing}`}>
                {i < 0 ? 'None' : <img src={(onPhone ?? pictures[i]).url} alt="" className={`size-full ${variant === 'logo' ? 'object-contain' : 'object-cover'}`} />}
              </button>
            ))}
          </div>
          {at >= 0 && uploads.length > 0 && (
            <p className="flex items-center gap-2 text-xs">
              <span className="min-w-0 flex-1 truncate">{uploads[at].name}, {uploads[at].width}×{uploads[at].height}</span>
              <button className={iconBtn} onClick={() => removePicture(at)} aria-label={`Remove ${uploads[at].name}`} title="Remove"><Icon name="xmark" /></button>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">{chooseButton(false)}</div>
          <p className="text-xs text-muted-foreground">
            {uploads.length ? `${uploads.length} of ${MAX_PICTURES} ${cfg.picture}s. ` : variant === 'logo' ? 'Showing a sample logo until you add yours. SVG works best. ' : 'Showing samples until you add your own. '}They never leave your device.
          </p>
        </Group>
      )}
      <label className="flex flex-col gap-1.5 text-[0.8125rem]">
        <span className="text-muted-foreground">Title</span>
        <input className={field} value={scene.title} maxLength={120} onChange={(e) => updateScene({ title: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1.5 text-[0.8125rem]">
        <span className="text-muted-foreground">Line under the title</span>
        <input className={field} value={scene.subtitle} maxLength={160} onChange={(e) => updateScene({ subtitle: e.target.value })} />
      </label>
      <Slider steps={18} label="Length" value={(scene.duration - 1) / 9} defaultValue={2 / 9} format={() => `${scene.duration.toFixed(1)} s`}
        onChange={(v) => updateScene({ duration: Math.round((1 + v * 9) * 2) / 2 })} />
      {scene.template !== 'title' && !scene.template.startsWith('logo-') && (
        <Group title="Frame">
          <Chips label="Frame" value={scene.frame} onChange={(frame) => updateScene({ frame })} options={[{ id: 'none', label: 'None' }, { id: 'browser', label: 'Browser' }, { id: 'phone', label: 'Phone' }]} />
        </Group>
      )}
      {selected > 0 && (
        <Group title="Comes in with">
          <Chips label="Transition" value={scene.transition} onChange={(transition) => updateScene({ transition })} options={TRANSITIONS} />
        </Group>
      )}
    </div>
  );

  const gifScale = Math.min(1, Number(gifSide) / Math.max(size.w, size.h));
  const stylePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Style</h2>
      <Group title="Shape"><Chips label="Video shape" value={motion.size} onChange={(s) => update({ size: s })} options={Object.entries(VIDEO_SIZES).map(([id, v]) => ({ id: id as Motion['size'], label: v.label }))} /></Group>
      <Group title="Text color"><Chips label="Text color" value={motion.ink} onChange={(ink) => update({ ink })} options={[{ id: 'light', label: 'White' }, { id: 'dark', label: 'Black' }]} /></Group>
      {variant === 'showcase' && <Group title="Frame color"><Chips label="Frame color" value={motion.chrome} onChange={(chrome) => update({ chrome })} options={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} /></Group>}
      <Group title="Export as">
        <Chips label="Export format" value={format} onChange={(f) => { setFormat(f); if (f === 'gif') warmGif(); }} options={FORMATS} />
        {format === 'gif' && <Chips label="GIF size" value={gifSide} onChange={setGifSide} options={GIF_SIDES} />}
        <p className="text-xs text-muted-foreground tabular-nums">
          {format === 'gif'
            ? `GIF at 15 fps, ${Math.round(size.w * gifScale)}×${Math.round(size.h * gifScale)}, loops forever. Best for README files, docs and email. A smaller size makes a much lighter file.`
            : encodable === null || encodable.includes(format)
              ? `${size.w}×${size.h}, 30 fps. Drawn frame by frame, usually faster than the video itself.`
              : `This browser cannot make ${format.toUpperCase()} frame by frame: it records ${VIDEO ? VIDEO.ext.toUpperCase() : 'video'} in real time instead.`}
        </p>
      </Group>
    </div>
  );

  if (noWebgl) return <ToolPoster name={cfg.name} image={cfg.poster} note={NO_WEBGL} />;
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name={cfg.name} history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="max-lg:hidden">{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        multiple={variant === 'showcase'} onChange={(e) => { const chosen = [...e.target.files ?? []]; if (chosen.length) takeFiles(chosen, hereRef.current); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <div className="flex items-center gap-3 max-lg:order-last">
              <button className={iconBtn} onClick={play} {...off(busy)} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}>
                <Icon name={playing ? 'media-pause' : 'media-play'} />
              </button>
              <input type="range" min={0} max={total} step={0.01} value={Math.min(time, total)} aria-label="Time" disabled={!!busy}
                onChange={(e) => scrub(Number(e.target.value))}
                className={`time min-w-0 flex-1 ${focusRing}`} style={{ '--at': Math.min(1, time / total) } as CSSProperties} />
              <span translate="no" className="w-20 text-right text-[0.8125rem] text-muted-foreground tabular-nums">{Math.min(time, total).toFixed(1)} / {total.toFixed(1)} s</span>
            </div>
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} {...opened} role="img" aria-label="Video preview"
                className="absolute inset-0 m-auto rounded-lg shadow-[0_0_0_1px_var(--border)]" style={shown} />
            </div>
          </>
        }
        left={{ id: 'scenes', label: 'Scenes', node: scenesPanel }}
        right={[
          { id: 'scene', label: 'Edit scene', node: scenePanel },
          { id: 'style', label: 'Style', node: stylePanel },
          { id: 'background', label: 'Background', node: <BackgroundPicker backgrounds={backgrounds} value={motion.bg} onPick={(id) => update({ bg: id })} hasDraft={!!draft} /> },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add {variant === 'logo' ? 'your logo' : 'pictures'}
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
