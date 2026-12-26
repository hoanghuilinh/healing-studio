import { useId, useMemo, useState, type ReactNode } from 'react';
import { renderThumb, type ImageType } from '@/engine/renderer';
import { canWebp } from '@/lib/image-formats';
import type { VideoFormat } from '@/lib/motion/export';
import { off } from '@/lib/off';
import { passText } from '@/lib/pass-text';
import { oneOf, useChosen } from '@/state/chosen';
import type { Design } from '@/state/design';
import { useStyleReady } from '@/state/style-ready';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import type { Made } from '@/lib/share-files';
import { Doing } from './doing';
import { Icon } from './icon';
import { ShareButton } from './share-button';

/** What makes a video comes when it is needed: it is asked for as soon as somebody looks at that tab. */
const warmVideo = () => { import('@/lib/motion/export').then((m) => m.warmEncoder()).catch(() => undefined); };

/**
 * Upper bound of a 16-bit RGB PNG: 6 bytes a pixel before compression. Smooth gradients
 * compress only a little at 16 bits (2048 x 2048 Kasane: 21 MB of 25), so this is close.
 */
const deepMb = (w: number, h: number) => {
  const mb = (w * h * 6) / 1e6;
  return mb < 10 ? `${mb.toFixed(1)} MB` : `${Math.round(mb)} MB`;
};

export interface ExportSize {
  id: string;
  label: string;
  /** 0 means "same as the canvas on screen". */
  w: number;
  h: number;
}

export const IMAGE_SIZES: ExportSize[] = [
  { id: 'canvas', label: 'Same as canvas', w: 0, h: 0 },
  { id: 'hd', label: 'Desktop', w: 1920, h: 1080 },
  { id: 'phone', label: 'Phone', w: 1179, h: 2556 },
  { id: 'square', label: 'Square', w: 2048, h: 2048 },
  { id: '4k', label: '4K', w: 3840, h: 2160 },
  { id: '5k', label: '5K', w: 5120, h: 2880 },
  { id: 'igpost', label: 'Instagram post', w: 1080, h: 1350 },
  { id: 'igstory', label: 'Instagram story', w: 1080, h: 1920 },
];

export interface VideoSize extends ExportSize { seconds: number }

export const VIDEO_SIZES: VideoSize[] = [
  { id: 'v720', label: '720p, 6 seconds', w: 1280, h: 720, seconds: 6 },
  { id: 'v1080', label: '1080p, 10 seconds', w: 1920, h: 1080, seconds: 10 },
  { id: 'vphone', label: 'Phone, 10 seconds', w: 1080, h: 1920, seconds: 10 },
  { id: 'vsquare', label: 'Square, 10 seconds', w: 1080, h: 1080, seconds: 10 },
];

const onPhone = () => navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600;
const FITTING: Record<string, [image: string, video: string]> = { '16:9': ['hd', 'v720'], '1:1': ['square', 'vsquare'], '9:16': ['igstory', 'vphone'] };

/** The sizes to start with: in the shape the canvas is set to, so the file looks like the canvas. A free canvas: one for this device. */
export function sizesFor(shape: string) {
  const [image, video] = FITTING[shape] ?? (onPhone() ? ['phone', 'vphone'] : FITTING['16:9']);
  return { image: IMAGE_SIZES.find((s) => s.id === image)!, video: VIDEO_SIZES.find((s) => s.id === video)! };
}

const VIDEO_LABEL: Record<VideoFormat, string> = { mp4: 'MP4', webm: 'WebM' };

/** `svg` wraps the rendered PNG in an SVG file. */
export type ImageFormat = ImageType | 'image/svg+xml';

const FORMATS: { id: ImageFormat; label: string; ext: string }[] = [
  { id: 'image/png', label: 'PNG', ext: 'png' },
  { id: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { id: 'image/webp', label: 'WebP', ext: 'webp' },
  { id: 'image/svg+xml', label: 'SVG', ext: 'svg' },
];

const CSS_TOOL = '/tools/css-gradient';

export type CodeKind = 'css' | 'html' | 'react' | 'json';
const CODES: { id: CodeKind; label: string; ext: string; text: string }[] = [
  { id: 'css', label: 'CSS', ext: 'css', text: '' },
  { id: 'html', label: 'HTML', ext: 'html', text: 'A ready web page: the gradient fills the window, picture included, nothing else to host.' },
  { id: 'react', label: 'React', ext: 'tsx', text: 'One component with no dependencies. It paints the gradient as a background and holds whatever you put inside it.' },
  { id: 'json', label: 'JSON', ext: 'json', text: 'The design as data: style, dials, and every color in hex, RGB and OKLCH, with a link to open it again.' },
];

/** The picture to make: `name` is without its extension. */
export interface ImageJob { w: number; h: number; type: ImageFormat; name: string; bits: 8 | 16 }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  design: Design;
  /** The shape the canvas is set to, such as 1:1 or free. */
  shape: string;
  /** Pixel size of "Same as canvas". */
  canvasPixels: () => { w: number; h: number };
  fileBase: string;
  busy: string | null;
  canCopyImage: boolean;
  copyShortcut: string;
  /** Video formats this browser can make; empty when it cannot make any. */
  videoFormats: VideoFormat[];
  /** The video is recorded as it plays, instead of drawn frame by frame. */
  videoRealtime: boolean;
  css: { css: string; exact: boolean };
  /**
   * 16-bit PNG: 'ready' when it can be made, the name of the Finish dial that blocks it (Soften,
   * Noise), or null for styles without it.
   */
  png16: 'ready' | 'Soften' | 'Noise' | null;
  onImage: (job: ImageJob) => void;
  /** The same picture, for the share sheet of a phone. */
  imageToShare: (job: ImageJob) => Promise<Made[]>;
  onCode: (kind: Exclude<CodeKind, 'css'>, name: string) => void;
  onCopyImage: (size: ExportSize) => void;
  onVideo: (size: VideoSize, name: string, loop: boolean, format: VideoFormat) => void;
  onStopVideo: () => void;
  /** Opens the wallpaper tool with this gradient. */
  onWallpapers: () => void;
  onCopyCss: () => void;
}

function SizeList<T extends ExportSize>({ legend, sizes, value, onChange, pixels }: {
  legend: string; sizes: T[]; value: string; onChange: (s: T) => void; pixels: (s: T) => { w: number; h: number };
}) {
  // The image and video lists are both there for a moment when the tab changes: one name each, or they take each other's choice.
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{legend}</legend>
      {sizes.map((s) => {
        const { w, h } = pixels(s);
        return (
          <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted has-[:checked]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
            <input type="radio" name={name} className="size-4 flex-none accent-foreground" checked={value === s.id} onChange={() => onChange(s)} />
            <span className="flex-1">{s.label}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{w}×{h}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

function NameField({ value, ext, onChange }: { value: string; ext: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">File name</span>
      <span className="flex h-9 items-center rounded-full bg-muted px-3.5 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
        <input className="min-w-0 flex-1 bg-transparent outline-none" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
        <span className="text-muted-foreground">.{ext}</span>
      </span>
    </label>
  );
}

/** The chosen frame drawn to scale, so odd shapes (phone, square) are clear before exporting. */
function Frame({ design, w, h }: { design: Design; w: number; h: number }) {
  const box = 132;
  const k = box / Math.max(w, h);
  const pw = Math.max(8, Math.round(w * k)), ph = Math.max(8, Math.round(h * k));
  const src = useMemo(() => {
    try { return renderThumb(design, pw * 2, ph * 2); } catch { return ''; }
  }, [design, pw, ph]);
  return (
    <div className="grid size-[9.25rem] flex-none place-items-center rounded-xl bg-muted">
      {src ? <img src={src} alt="" width={pw} height={ph} className="rounded-md shadow-[0_0_0_1px_var(--border)]" /> : <span style={{ width: pw, height: ph }} className="rounded-md border border-border" />}
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">{children}</div>;
}

export function ExportDialog(p: Props) {
  const [tab, setTab] = useState<'image' | 'video' | 'code'>('image');
  const [codeId, setCode] = useChosen('gs-code-format-v1', oneOf(CODES), 'css'), code = CODES.find((c) => c.id === codeId)!;
  const [codeName, setCodeName] = useState<string | null>(null);
  // A size picked here holds until the canvas gets another shape.
  const [picked, setPicked] = useState<{ shape: string; image?: ExportSize; video?: VideoSize }>({ shape: p.shape });
  const { image: size, video } = { ...sizesFor(p.shape), ...(picked.shape === p.shape && picked) };
  const pick = (s: { image: ExportSize } | { video: VideoSize }) => setPicked({ ...(picked.shape === p.shape && picked), shape: p.shape, ...s });
  const formats = FORMATS.filter((f) => f.id !== 'image/webp' || canWebp);
  const [type, setFormat] = useChosen('gs-image-format-v1', oneOf(formats), 'image/png'), format = formats.find((f) => f.id === type)!;
  // null = follow the size; a string = the person typed their own name.
  const [imageName, setImageName] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [videoType, setVideoType] = useChosen<VideoFormat>('gs-video-format-v1', (v): v is VideoFormat => p.videoFormats.some((f) => f === v), p.videoFormats[0] ?? 'mp4');
  const [loop, setLoop] = useState(true);
  const [bits, setBits] = useChosen<8 | 16>('gs-png-depth-v1', (v): v is 8 | 16 => v === 8 || v === 16, 16);

  const px = (s: ExportSize) => (s.w ? { w: s.w, h: s.h } : p.canvasPixels());
  const img = px(size);
  const defaultImageName = `${p.fileBase}-${img.w}x${img.h}`;
  const defaultVideoName = `${p.fileBase}-${video.w}x${video.h}`;
  const isPng = type === 'image/png';
  const depth = isPng && p.png16 === 'ready' ? bits : 8;
  const job: ImageJob = { ...img, type, name: (imageName ?? defaultImageName).trim() || defaultImageName, bits: depth };
  const styleReady = useStyleReady(p.design.style);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="gap-4 max-[20rem]:p-4 sm:max-w-xl">
        <div className="flex flex-col gap-1">
          <DialogTitle className="text-lg font-semibold">Export</DialogTitle>
          <DialogDescription>Download an image or video, or take the gradient as code.</DialogDescription>
        </div>
        <Tabs value={tab} onValueChange={(v) => { setTab(v as typeof tab); if (v === 'video') warmVideo(); }}>
          <TabsList className="w-full max-[20rem]:[&_svg]:hidden">
            <TabsTrigger value="image"><Icon name="image" /> Image</TabsTrigger>
            <TabsTrigger value="video"><Icon name="video" /> Video</TabsTrigger>
            <TabsTrigger value="code"><Icon name="code" /> Code</TabsTrigger>
          </TabsList>

          <TabsContent value="image" className="flex flex-col gap-4 pt-2">
            <div className="flex gap-4 max-sm:flex-col">
              <div className="min-w-0 flex-1">
                <SizeList legend="Size" sizes={IMAGE_SIZES} value={size.id} onChange={(image) => { pick({ image }); setImageName(null); }} pixels={px} />
              </div>
              <div className="flex flex-col gap-3 sm:w-[9.25rem]">
                <Frame key={String(styleReady)} design={p.design} w={img.w} h={img.h} />
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Format</legend>
                  <div className="flex gap-1 rounded-full bg-muted p-[3px]">
                    {formats.map((f) => (
                      <label key={f.id} className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-full text-xs font-medium text-muted-foreground has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                        <input type="radio" name="format" className="sr-only" checked={type === f.id} onChange={() => setFormat(f.id)} />
                        {f.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
            {isPng && p.png16 === 'ready' && (
              <fieldset className="flex items-center justify-between gap-3 max-[20rem]:flex-col max-[20rem]:items-stretch">
                <legend className="sr-only">Color depth</legend>
                <span className="text-sm">
                  Depth
                  <span className="block text-xs text-muted-foreground">
                    16-bit keeps smooth ramps free of banding when you edit the file.
                    {bits === 16 && ` At this size the file can be up to about ${deepMb(img.w, img.h)}.`}
                  </span>
                </span>
                <div className="flex w-[9.25rem] shrink-0 gap-1 max-[20rem]:w-auto rounded-full bg-muted p-[3px]">
                  {([16, 8] as const).map((b) => (
                    <label key={b} className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-full text-xs font-medium text-muted-foreground has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                      <input type="radio" name="depth" className="sr-only" checked={bits === b} onChange={() => setBits(b)} />
                      {b}-bit
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {isPng && (p.png16 === 'Soften' || p.png16 === 'Noise') && (
              <p className="text-sm text-muted-foreground">{p.png16} is an 8-bit finish, so this PNG is 8-bit. Set {p.png16} to 0 for a true 16-bit file.</p>
            )}
            <NameField value={imageName ?? defaultImageName} ext={format.ext} onChange={setImageName} />
            <Actions>
              <button className={`${btn} sm:mr-auto`} {...off(p.busy)} onClick={p.onWallpapers} title="This gradient for your phone, tablet and computer, in one ZIP"><Icon name="image" /> Make wallpapers</button>
              {p.canCopyImage && (
                <button className={btn} {...off(p.busy)} onClick={() => p.onCopyImage(size)} title={`Copies a PNG${depth === 16 ? ' (8-bit: the clipboard keeps 8 bits per channel; download for 16-bit)' : ''}. ${p.copyShortcut} copies this size again later.`}>
                  <Icon name="copy" /> Copy image
                </button>
              )}
              <ShareButton label="Share image" disabled={!!p.busy} make={() => p.imageToShare(job)}>Share</ShareButton>
              <button className={btnPrimary} {...off(p.busy)} onClick={() => p.onImage(job)}>
                <Icon name="download" /> {p.busy ? <Doing text={p.busy} /> : `Download ${depth === 16 ? '16-bit ' : ''}${format.label}`}
              </button>
            </Actions>
          </TabsContent>

          <TabsContent value="video" className="flex flex-col gap-4 pt-2">
            {p.videoFormats.length ? (
              <>
                <SizeList legend="Size" sizes={VIDEO_SIZES} value={video.id} onChange={(v) => { pick({ video: v }); setVideoName(null); }} pixels={px} />
                <p className="text-sm text-muted-foreground">
                  {p.videoRealtime
                    ? `Records the gradient as it moves, as ${VIDEO_LABEL[videoType]}. It waits while you are in another tab.`
                    : 'Drawn frame by frame, so no frame is dropped, even on a slow machine. It goes on while you are in another tab.'}
                </p>
                {p.videoFormats.length > 1 && (
                  <fieldset className="flex items-center justify-between gap-3 max-[20rem]:flex-col max-[20rem]:items-stretch">
                    <legend className="sr-only">Video format</legend>
                    <span className="text-sm">
                      Format
                      <span className="block text-xs text-muted-foreground">{videoType === 'mp4' ? 'MP4 opens almost everywhere: phones, social apps, editors.' : 'WebM is an open format for websites.'}</span>
                    </span>
                    <div className="flex w-[9.25rem] shrink-0 gap-1 max-[20rem]:w-auto rounded-full bg-muted p-[3px]">
                      {p.videoFormats.map((f) => (
                        <label key={f} className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-full text-xs font-medium text-muted-foreground has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                          <input type="radio" name="video-format" className="sr-only" checked={videoType === f} onChange={() => setVideoType(f)} />
                          {VIDEO_LABEL[f]}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                  <input type="checkbox" className="mt-0.5 size-4 flex-none accent-foreground" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
                  <span className="flex flex-col">
                    <span className="font-medium">Seamless loop</span>
                    <span className="text-xs text-muted-foreground">The end flows into the start, so it repeats without a jump. Best for website backgrounds.</span>
                  </span>
                </label>
                <NameField value={videoName ?? defaultVideoName} ext={videoType} onChange={setVideoName} />
                <Actions>
                  {p.busy && <button className={btn} onClick={p.onStopVideo}><Icon name="xmark" /> Stop</button>}
                  <button className={btnPrimary} {...off(p.busy)} onClick={() => p.onVideo(video, (videoName ?? defaultVideoName).trim() || defaultVideoName, loop, videoType)}>
                    <Icon name="download" /> {p.busy ? <Doing text={p.busy} /> : p.videoRealtime ? 'Record video' : `Download ${VIDEO_LABEL[videoType]}`}
                  </button>
                </Actions>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">This browser cannot record video. Try Chrome, Edge, Firefox or Safari 18.</p>
            )}
          </TabsContent>

          <TabsContent value="code" className="flex flex-col gap-4 pt-2">
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Format</legend>
              <div className="flex gap-1 rounded-full bg-muted p-[3px]">
                {CODES.map((c) => (
                  <label key={c.id} className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-full text-xs font-medium text-muted-foreground has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                    <input type="radio" name="code" className="sr-only" checked={code.id === c.id} onChange={() => setCode(c.id)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {code.id === 'css' ? (<>
            <p className="text-sm text-muted-foreground">
              {p.css.exact
                ? 'This CSS draws exactly what you see on the canvas.'
                : 'This style is drawn with WebGL, so the CSS is a close match, not an exact copy. Export an image for the exact look.'}
            </p>
            <pre translate="no" className={`max-h-64 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap ${focusRing}`} tabIndex={0} aria-label="CSS code">{p.css.css}</pre>
            {/* A plain link: the other tool takes the text up as it starts. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            {p.css.exact && <p className="text-sm text-muted-foreground">For text, a border, a photo or Tailwind, <a href={CSS_TOOL} onClick={() => passText(p.css.css)} className={`rounded-sm text-foreground underline underline-offset-2 ${focusRing}`}>open it in CSS gradient</a>.</p>}
            <Actions>
              <button className={btnPrimary} onClick={p.onCopyCss}>
                <Icon name="copy" /> Copy CSS
              </button>
            </Actions>
            </>) : (<>
              <p className="text-sm text-muted-foreground">{code.text}</p>
              <NameField value={codeName ?? p.fileBase} ext={code.ext} onChange={setCodeName} />
              <Actions>
                <button className={btnPrimary} {...off(p.busy)} onClick={() => p.onCode(code.id as Exclude<CodeKind, 'css'>, (codeName ?? p.fileBase).trim() || p.fileBase)}>
                  <Icon name="download" /> {p.busy ? <Doing text={p.busy} /> : `Download ${code.label}`}
                </button>
              </Actions>
            </>)}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
