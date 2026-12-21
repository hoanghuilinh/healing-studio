import { useMemo, useState, type ReactNode } from 'react';
import { renderThumb, type ImageType } from '@/engine/renderer';
import type { Design } from '@/state/design';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { Icon } from './icon';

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
];

export interface VideoSize extends ExportSize { seconds: number }

export const VIDEO_SIZES: VideoSize[] = [
  { id: 'v720', label: '720p, 6 seconds', w: 1280, h: 720, seconds: 6 },
  { id: 'v1080', label: '1080p, 10 seconds', w: 1920, h: 1080, seconds: 10 },
  { id: 'vphone', label: 'Phone, 10 seconds', w: 1080, h: 1920, seconds: 10 },
];

const FORMATS: { type: ImageType; label: string; ext: string }[] = [
  { type: 'image/png', label: 'PNG', ext: 'png' },
  { type: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { type: 'image/webp', label: 'WebP', ext: 'webp' },
];

// Safari cannot encode WebP from a canvas; it would silently hand back a PNG.
const canWebp = typeof document !== 'undefined' && document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  design: Design;
  /** Pixel size of "Same as canvas". */
  canvasPixels: () => { w: number; h: number };
  fileBase: string;
  busy: string | null;
  canCopyImage: boolean;
  copyShortcut: string;
  /** Video format the browser can record, or null when it cannot. */
  videoExt: string | null;
  css: { css: string; exact: boolean };
  onImage: (w: number, h: number, type: ImageType, name: string) => void;
  onCopyImage: (size: ExportSize) => void;
  onVideo: (size: VideoSize, name: string, loop: boolean) => void;
  onCopyCss: () => void;
}

function SizeList<T extends ExportSize>({ legend, sizes, value, onChange, pixels }: {
  legend: string; sizes: T[]; value: string; onChange: (s: T) => void; pixels: (s: T) => { w: number; h: number };
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{legend}</legend>
      {sizes.map((s) => {
        const { w, h } = pixels(s);
        return (
          <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted has-[:checked]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
            <input type="radio" name={legend} className="accent-foreground" checked={value === s.id} onChange={() => onChange(s)} />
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
    <div className="grid size-[148px] flex-none place-items-center rounded-xl bg-muted">
      {src ? <img src={src} alt="" width={pw} height={ph} className="rounded-md shadow-[0_0_0_1px_var(--border)]" /> : <span style={{ width: pw, height: ph }} className="rounded-md border border-border" />}
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">{children}</div>;
}

export function ExportDialog(p: Props) {
  const [tab, setTab] = useState<'image' | 'video' | 'css'>('image');
  const [size, setSize] = useState<ExportSize>(IMAGE_SIZES[1]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [video, setVideo] = useState<VideoSize>(VIDEO_SIZES[0]);
  // null = follow the size; a string = the person typed their own name.
  const [imageName, setImageName] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [loop, setLoop] = useState(true);

  const px = (s: ExportSize) => (s.w ? { w: s.w, h: s.h } : p.canvasPixels());
  const img = px(size);
  const defaultImageName = `${p.fileBase}-${img.w}x${img.h}`;
  const defaultVideoName = `${p.fileBase}-${video.w}x${video.h}`;
  const formats = FORMATS.filter((f) => f.type !== 'image/webp' || canWebp);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="gap-4 sm:max-w-xl">
        <div className="flex flex-col gap-1">
          <DialogTitle className="text-lg font-semibold">Export</DialogTitle>
          <DialogDescription>Download an image or video, or copy CSS.</DialogDescription>
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className="w-full">
            <TabsTrigger value="image"><Icon name="image" /> Image</TabsTrigger>
            <TabsTrigger value="video"><Icon name="video" /> Video</TabsTrigger>
            <TabsTrigger value="css"><Icon name="code" /> CSS</TabsTrigger>
          </TabsList>

          <TabsContent value="image" className="flex flex-col gap-4 pt-2">
            <div className="flex gap-4 max-sm:flex-col">
              <div className="min-w-0 flex-1">
                <SizeList legend="Size" sizes={IMAGE_SIZES} value={size.id} onChange={(s) => { setSize(s); setImageName(null); }} pixels={px} />
              </div>
              <div className="flex flex-col gap-3 sm:w-[148px]">
                <Frame design={p.design} w={img.w} h={img.h} />
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Format</legend>
                  <div className="flex gap-1 rounded-full bg-muted p-[3px]">
                    {formats.map((f) => (
                      <label key={f.type} className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-full text-xs font-medium text-muted-foreground has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                        <input type="radio" name="format" className="sr-only" checked={format.type === f.type} onChange={() => setFormat(f)} />
                        {f.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
            <NameField value={imageName ?? defaultImageName} ext={format.ext} onChange={setImageName} />
            <Actions>
              {p.canCopyImage && (
                <button className={btn} disabled={!!p.busy} onClick={() => p.onCopyImage(size)} title={`Copies a PNG. ${p.copyShortcut} copies this size again later.`}>
                  <Icon name="copy" /> Copy image
                </button>
              )}
              <button className={btnPrimary} disabled={!!p.busy} onClick={() => p.onImage(img.w, img.h, format.type, (imageName ?? defaultImageName).trim() || defaultImageName)}>
                <Icon name="download" /> {p.busy ?? `Download ${format.label}`}
              </button>
            </Actions>
          </TabsContent>

          <TabsContent value="video" className="flex flex-col gap-4 pt-2">
            {p.videoExt ? (
              <>
                <SizeList legend="Size" sizes={VIDEO_SIZES} value={video.id} onChange={(s) => { setVideo(s); setVideoName(null); }} pixels={px} />
                <p className="text-sm text-muted-foreground">
                  Records the gradient moving, as {p.videoExt === 'mp4' ? 'MP4' : 'WebM'}. Keep this tab open while it records.
                </p>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                  <input type="checkbox" className="mt-0.5 accent-foreground" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
                  <span className="flex flex-col">
                    <span className="font-medium">Seamless loop</span>
                    <span className="text-xs text-muted-foreground">The end flows into the start, so it repeats without a jump. Best for website backgrounds.</span>
                  </span>
                </label>
                <NameField value={videoName ?? defaultVideoName} ext={p.videoExt} onChange={setVideoName} />
                <Actions>
                  <button className={btnPrimary} disabled={!!p.busy} onClick={() => p.onVideo(video, (videoName ?? defaultVideoName).trim() || defaultVideoName, loop)}>
                    <Icon name="download" /> {p.busy ?? 'Record video'}
                  </button>
                </Actions>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">This browser cannot record video. Try Chrome, Edge, Firefox or Safari 18.</p>
            )}
          </TabsContent>

          <TabsContent value="css" className="flex flex-col gap-4 pt-2">
            <p className="text-sm text-muted-foreground">
              {p.css.exact
                ? 'This CSS draws exactly what you see on the canvas.'
                : 'This style is drawn with WebGL, so the CSS is a close match, not an exact copy. Export an image for the exact look.'}
            </p>
            <pre className={`max-h-64 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap ${focusRing}`} tabIndex={0} aria-label="CSS code">{p.css.css}</pre>
            <Actions>
              <button className={btnPrimary} onClick={p.onCopyCss}>
                <Icon name="copy" /> Copy CSS
              </button>
            </Actions>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
