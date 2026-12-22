'use client';

import { GRAPHICS_GONE, whenLost } from '@/lib/context-loss';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { motionOf, showcaseTemplateBySlug } from '@/data/showcase-templates';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { BackgroundPicker } from '@/components/background-picker';
import { NO_WEBGL, ToolPoster } from '@/components/tool-poster';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { isProStyle, loadProPaint } from '@/engine/pro/load';
import { Renderer, videoFormat, whenIdle, withDuration } from '@/engine/renderer';
import { BACKGROUNDS, draftBackground } from '@/lib/backgrounds';
import { drawMotionFrame, type MotionArt } from '@/lib/motion/draw';
import { warmGif } from '@/lib/gif';
import { encodableFormats, encodeGif, encodeVideo, warmEncoder, type VideoFormat } from '@/lib/motion/export';
import { strokeFrames } from '@/lib/motion/strokes';
import { TEMPLATES, TRANSITIONS, VIDEO_SIZES, defaultLogoIntro, defaultMotion, isMotion, newScene, totalSeconds, type Motion, type Scene } from '@/lib/motion/model';
import { keepTrying, whyFailed } from '@/lib/not-loaded';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { logoIntroPageBySlug } from '@/data/logo-intro-pages';
import { useDraft } from '@/state/draft';
import { useWorkingStyle } from '@/state/style-ready';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { canvasFamily, loadCanvasFont, useCanvasFont } from '@/lib/text';
import { IMAGE_ACCEPT, loadImageFile, takeHandOff, useImageDrop, type LoadedImage } from '@/lib/upload';
import type { Design } from '@/state/design';


const PREVIEW_MAX = 960;
const MAX_PICTURES = 10;
export type ShowcaseVariant = 'showcase' | 'logo';
/** One tool, two jobs: a showcase video from screenshots, or a short intro from a logo. */
const VARIANTS = {
  showcase: {
    name: 'Showcase video', poster: '/tools/showcase-video.webp', key: toolKey('showcase', 'draft'), file: 'showcase', kind: 'showcase', defaults: defaultMotion, picture: 'picture',
    /** Shown until the person adds pictures: what the other tools make. */
    samples: ['/tools/screenshot.webp', '/tools/logo-grid.webp', '/tools/app-icon.webp'],
  },
  logo: {
    name: 'Logo intro', poster: '/tools/logo-intro.webp', key: toolKey('logo-intro', 'draft'), file: 'logo-intro', kind: 'logo', defaults: defaultLogoIntro, picture: 'logo',
    samples: ['/favicon.svg'],
  },
} as const;
const VIDEO = typeof window !== 'undefined' ? videoFormat() : null;

const WEIGHTS = '500 700';
const gradientTime = (d: Design, seconds: number) => seconds * (0.2 + d.speed * 2.3);

interface Picture { image: CanvasImageSource; width: number; height: number; name: string; url?: string; svg?: string }

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[13px] text-muted-foreground">{title}</h3>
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
  useEffect(() => {
    if (!location.search) return;
    const from = new URLSearchParams(location.search).get('from');
    history.replaceState(null, '', location.pathname);
    if (template) toast(`${template.title} template ready`);
    // Another tool sent a picture (the mockup studio's "Send to Showcase video").
    if (from) {
      takeHandOff().then(async (file) => {
        if (!file) return;
        const loaded = await loadImageFile(file);
        setUploads((u) => [...u, loaded].slice(-MAX_PICTURES));
        toast('Picture from the mockup studio added');
      }).catch(() => toast('The picture could not be opened'));
    }
  }, [template]);
  const [asked, setSelected] = useState(0);
  const [samples, setSamples] = useState<Picture[]>([]);
  const [time, setTime] = useState(() => motion.scenes[0].duration * 0.6);
  // Opens paused on a good still (into the first scene), like a video player: playing draws every
  // frame, which is heavy while the page is still opening, and some people want no motion at all.
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [format, setFormat] = useState<VideoFormat | 'gif'>('mp4');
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
  const k = Math.min(1, PREVIEW_MAX / Math.max(size.w, size.h));
  const pw = Math.round(size.w * k), ph = Math.round(size.h * k);
  const total = totalSeconds(motion);
  // Undo or a saved version can leave fewer scenes than there were.
  const selected = Math.min(asked, motion.scenes.length - 1), scene = motion.scenes[selected];
  const [noWebgl, setNoWebgl] = useState(false);
  const gradient = useGradient(design, Math.round(pw / 2), Math.round(ph / 2), useCallback(() => setNoWebgl(true), []));

  // Which formats WebCodecs can encode is asked when exporting (per size): the check costs half a
  // second of work on slow machines, too much while the page is opening.
  const sizeKey = `${size.w}x${size.h}`;
  const encodable = checked?.key === sizeKey ? checked.formats : null;
  useEffect(() => {
    // Through loadImageFile, so a sample SVG gets a size like any SVG the person adds.
    let live = true;
    keepTrying(() => Promise.all(cfg.samples.map(async (src) => {
      const blob = await (await fetch(src)).blob();
      const loaded = await loadImageFile(new File([blob], src.split('/').pop() ?? 'sample', { type: blob.type }));
      return { image: loaded.image, width: loaded.width, height: loaded.height, name: 'sample', url: src, svg: loaded.svg };
    })), () => live).then((all) => { if (live && all) setSamples(all); });
    return () => { live = false; };
  }, [cfg.samples]);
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
  const art = useCallback((background: MotionArt['background']): MotionArt => ({
    background, images, font: font?.family ?? canvasFamily(),
  }), [images, font]);

  // Preview: the frame at `time`. While playing, the loop draws straight onto the canvas and only
  // tells React the time a few times a second (the time label and slider), instead of rendering
  // every panel 60 times a second.
  const draw = useRef<(t: number) => void>(() => {});
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !font) return;
    const ctx = c.getContext('2d')!;
    draw.current = (t: number) => drawMotionFrame(ctx, pw, ph, motion, Math.min(t, total), art(gradient));
    draw.current(time);
  }, [motion, time, total, art, gradient, pw, ph, font]);
  useEffect(() => {
    if (!playing || busy) return;
    let raf = 0, last = performance.now(), t = time, shown = performance.now();
    const tick = (now: number) => {
      t += (now - last) / 1000;
      if (t >= total) t = 0;
      last = now;
      draw.current(t);
      if (now - shown > 120) { shown = now; setTime(t); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setTime(t); };
    // The loop starts from the time at Play; it keeps its own time afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total, busy]);

  const update = (patch: Partial<Motion>) => setMotion((m) => ({ ...m, ...patch }));
  const updateScene = (patch: Partial<Scene>) => setMotion((m) => ({ ...m, scenes: m.scenes.map((s, i) => (i === selected ? { ...s, ...patch } : s)) }));
  const startOf = (i: number) => motion.scenes.slice(0, i).reduce((s, x) => s + x.duration, 0);
  const pick = (i: number) => { setSelected(i); setTime(startOf(i) + 0.01); };
  const addScene = () => {
    if (motion.scenes.length >= 20) return;
    const next = variant === 'logo'
      ? newScene({ template: 'logo-blur', image: Math.max(0, scene.image), frame: 'none' })
      : newScene({ image: pictures.length ? (scene.image + 1) % pictures.length : -1 });
    setMotion((m) => ({ ...m, scenes: [...m.scenes.slice(0, selected + 1), next, ...m.scenes.slice(selected + 1)] }));
    setSelected(selected + 1);
  };
  const removeScene = (i: number) => {
    if (motion.scenes.length <= 1) return;
    const before = motion;
    setMotion((m) => ({ ...m, scenes: m.scenes.filter((_, j) => j !== i) }));
    setSelected(Math.max(0, Math.min(i, motion.scenes.length - 2)));
    toast('Scene removed', { action: { label: 'Undo', onClick: () => setMotion(before) } });
  };
  const moveScene = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= motion.scenes.length) return;
    setMotion((m) => { const s = [...m.scenes]; [s[i], s[j]] = [s[j], s[i]]; return { ...m, scenes: s }; });
    setSelected(j);
  };

  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await loadImageFile(file);
      setUploads((u) => (u.length >= MAX_PICTURES ? u : [...u, loaded]));
      toast('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, []);
  useImageDrop(takeFile, setDragging);
  const removePicture = (i: number) => {
    setUploads((u) => { URL.revokeObjectURL(u[i].url); return u.filter((_, j) => j !== i); });
    setMotion((m) => ({ ...m, scenes: m.scenes.map((s) => ({ ...s, image: s.image === i ? -1 : s.image > i ? s.image - 1 : s.image })) }));
    // Steps from before point at pictures by number, and the numbers have moved.
    hist.forget();
  };

  const save = (blob: Blob, ext: string) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${cfg.file}-${motion.size}.${ext}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };

  /** Draws every frame and encodes it: MP4 or WebM through WebCodecs, or a GIF. */
  const exportVideo = async () => {
    setPlaying(false);
    cancelRef.current = false;
    const label = format === 'gif' ? 'Making GIF' : 'Exporting';
    setBusy(`${label} 0%`);
    const job = {
      motion, design, width: size.w, height: size.h,
      art: { images, font: canvasFamily() },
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
      save(blob, ext);
      toast(`Downloaded ${ext.toUpperCase()}, ${total.toFixed(1)} s, ${(blob.size / 1e6).toFixed(1)} MB`);
    } catch (e) {
      toast(e instanceof DOMException && e.name === 'AbortError' ? 'Export stopped' : whyFailed(e, 'Export failed. Try another format.'));
    } finally {
      setBusy(null);
    }
  };

  /** Fallback where WebCodecs is missing: records in real time with MediaRecorder (as long to make as to watch). */
  const recordRealtime = async (mime: string): Promise<Blob> => {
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
    ? <button className={btn} onClick={() => { cancelRef.current = true; }}><Icon name="xmark" />{busy}</button>
    : <button className={btnPrimary} onClick={exportVideo}><Icon name="video" />Export video</button>;
  const chooseButton = (short: boolean) => (
    <button className={`${btn} whitespace-nowrap`} onClick={() => fileRef.current?.click()} disabled={uploads.length >= MAX_PICTURES} aria-label={short ? (variant === 'logo' ? 'Add a logo' : 'Add a picture') : undefined}>
      <Icon name="image" />{short ? 'Add' : variant === 'logo' ? 'Add logo' : 'Add picture'}
    </button>
  );

  const scenesPanel = (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-9 items-center justify-between">
        <h2 className="text-[13px] font-semibold tracking-[0.02em]">Scenes</h2>
        <button className={iconBtn} onClick={addScene} aria-label="Add a scene after this one" title="Add scene" disabled={motion.scenes.length >= 20}><Icon name="plus" /></button>
      </div>
      <ol className="flex flex-col gap-1.5">
        {motion.scenes.map((s, i) => (
          <li key={s.id} className={`flex items-center gap-1 rounded-xl ${i === selected ? 'bg-muted' : ''}`}>
            <button className={`flex min-w-0 flex-1 flex-col items-start rounded-xl px-3 py-2 text-left ${focusRing}`} aria-pressed={i === selected} onClick={() => pick(i)}>
              <span className="text-sm font-medium">{i + 1}. {TEMPLATES.find((t) => t.id === s.template)!.label}</span>
              <span className="w-full truncate text-xs text-muted-foreground">{s.title.trim() || (s.image >= 0 ? `Picture ${s.image + 1}` : 'No picture')} · {s.duration.toFixed(1)} s</span>
            </button>
            {i === selected && (
              <span className="flex flex-none pr-1">
                <button className={iconBtn} onClick={() => moveScene(i, -1)} disabled={i === 0} aria-label="Move scene earlier" title="Earlier"><span className="rotate-180"><Icon name="chevron-down" /></span></button>
                <button className={iconBtn} onClick={() => moveScene(i, 1)} disabled={i === motion.scenes.length - 1} aria-label="Move scene later" title="Later"><Icon name="chevron-down" /></button>
                <button className={iconBtn} onClick={() => removeScene(i)} disabled={motion.scenes.length <= 1} aria-label="Remove scene" title="Remove"><Icon name="trash" /></button>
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
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Scene {selected + 1}</h2>
      <Group title="Motion">
        <Chips label="Motion" value={scene.template} onChange={(template) => updateScene({ template })} options={TEMPLATES.filter((t) => t.kind === cfg.kind || t.kind === 'both').map((t) => ({ id: t.id, label: t.label }))} />
        <p className="text-xs text-muted-foreground">{TEMPLATES.find((t) => t.id === scene.template)!.hint}.</p>
      </Group>
      {scene.template !== 'title' && (
        <Group title={variant === 'logo' ? 'Logo' : 'Picture'}>
          <Chips label={variant === 'logo' ? 'Logo' : 'Picture'} value={scene.image} onChange={(image) => updateScene({ image })}
            options={[{ id: -1, label: 'None' }, ...pictures.map((_, i) => ({ id: i, label: `${i + 1}` }))]} />
          <div className="flex flex-wrap items-center gap-2">{chooseButton(false)}</div>
          <p className="text-xs text-muted-foreground">
            {uploads.length ? `${uploads.length} of ${MAX_PICTURES} ${cfg.picture}s. ` : variant === 'logo' ? 'Showing a sample logo until you add yours. SVG works best. ' : 'Showing samples until you add your own. '}They never leave your device.
          </p>
          {uploads.length > 0 && (
            <ul className="flex flex-col gap-1">
              {uploads.map((u, i) => (
                <li key={u.url} className="flex items-center gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate">{i + 1}. {u.name}</span>
                  <button className={iconBtn} onClick={() => removePicture(i)} aria-label={`Remove ${u.name}`} title="Remove"><Icon name="xmark" /></button>
                </li>
              ))}
            </ul>
          )}
        </Group>
      )}
      <label className="flex flex-col gap-1.5 text-[13px]">
        <span className="text-muted-foreground">Title</span>
        <input className={field} value={scene.title} maxLength={120} onChange={(e) => updateScene({ title: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px]">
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
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Style</h2>
      <Group title="Shape"><Chips label="Video shape" value={motion.size} onChange={(s) => update({ size: s })} options={Object.entries(VIDEO_SIZES).map(([id, v]) => ({ id: id as Motion['size'], label: v.label }))} /></Group>
      <Group title="Text colour"><Chips label="Text colour" value={motion.ink} onChange={(ink) => update({ ink })} options={[{ id: 'light', label: 'White' }, { id: 'dark', label: 'Black' }]} /></Group>
      <Group title="Frame colour"><Chips label="Frame colour" value={motion.chrome} onChange={(chrome) => update({ chrome })} options={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} /></Group>
      <Group title="Export as">
        <Chips label="Export format" value={format} onChange={(f) => { setFormat(f); if (f === 'gif') warmGif(); }} options={[{ id: 'mp4', label: 'MP4' }, { id: 'webm', label: 'WebM' }, { id: 'gif', label: 'GIF' }]} />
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
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <div className="flex items-center gap-3 max-lg:order-last">
              <button className={iconBtn} onClick={() => setPlaying((p) => !p)} disabled={!!busy} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}>
                <Icon name={playing ? 'media-pause' : 'media-play'} />
              </button>
              <input type="range" min={0} max={total} step={0.01} value={Math.min(time, total)} aria-label="Time" disabled={!!busy}
                onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }}
                className={`min-w-0 flex-1 accent-foreground ${focusRing}`} />
              <span className="w-20 text-right text-[13px] text-muted-foreground tabular-nums">{Math.min(time, total).toFixed(1)} / {total.toFixed(1)} s</span>
            </div>
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} width={pw} height={ph} role="img" aria-label="Video preview"
                className="absolute inset-0 m-auto max-h-full max-w-full rounded-lg shadow-[0_0_0_1px_var(--border)]" />
            </div>
          </>
        }
        left={{ id: 'scenes', label: 'Scenes', node: scenesPanel }}
        right={[
          { id: 'scene', label: 'Scene', node: scenePanel },
          { id: 'style', label: 'Style', node: stylePanel },
          { id: 'background', label: 'Background', node: <BackgroundPicker backgrounds={backgrounds} value={motion.bg} onPick={(id) => update({ bg: id })} hasDraft={!!draft} /> },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add {variant === 'logo' ? 'your logo' : 'a picture'}
        </div>
      )}
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
