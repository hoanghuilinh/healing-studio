'use client';

import { GRAPHICS_GONE, whenLost } from '@/lib/context-loss';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { mockupTemplateBySlug } from '@/data/mockup-templates';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { BackgroundPicker } from '@/components/background-picker';
import { NO_WEBGL, ToolPoster } from '@/components/tool-poster';
import { ShareButton } from '@/components/share-button';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { whenIdle, type ImageType } from '@/engine/renderer';
import { useImageDrop } from '@/lib/drop';
import { IMAGE_FORMATS } from '@/lib/image-formats';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { keepTrying, whyFailed } from '@/lib/not-loaded';
import { drawStill, findBackground, pickerProps, stillBackgrounds } from '@/lib/pattern-backgrounds';
import { DEVICE_COLOURS, type Picture } from '@/lib/mockup/devices';
import { Perspective } from '@/lib/mockup/perspective';
import { OUTPUT_SIZES, SCENES, defaultMockup, drawMockup, inOrder, isMockup, pictureFor, placeOf, sampleOn, sceneById, withPicture, type MockupSettings } from '@/lib/mockup/scene';
import { off } from '@/lib/off';
import { say } from '@/lib/say';
import { openPicture } from '@/lib/sample';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useInTurn } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { useStill } from '@/state/still';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, type LoadedImage } from '@/lib/upload';
import { canvasBlob, saveBlob } from '@/lib/save';

const DRAFT_KEY = toolKey('mockup', 'draft');
/** Pixels on the longer side of the preview: up to twice as many on a dense screen (`useSharp`). */
const PREVIEW = 1000;

async function sample(src: string): Promise<Picture> {
  const img = await openPicture(src);
  return { image: img, width: img.naturalWidth, height: img.naturalHeight };
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <div className="flex flex-col gap-2.5"><h3 className="text-[0.8125rem] text-muted-foreground">{title}</h3>{children}</div>;
}
function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  );
}

/** -45..45 degrees on a 0..1 slider. */
const toDeg = (v: number) => Math.round((v - 0.5) * 90);
const fromDeg = (d: number) => d / 90 + 0.5;

export function MockupTool() {
  const [theme, setTheme] = useTheme();
  // A scene page opens the tool with ?template=<slug>: its scene, the person's other settings.
  const [template] = useState(() => mockupTemplateBySlug(new URLSearchParams(location.search).get('template')));
  const [m, setM, hist] = useDraft<MockupSettings>(DRAFT_KEY, () => {
    const saved = readStored(DRAFT_KEY, isMockup) ?? defaultMockup();
    return template ? { ...saved, scene: template.scene, tilt: 0, turn: 0, spin: 0 } : saved;
  }, isMockup);
  useEffect(() => {
    if (!location.search) return;
    history.replaceState(null, '', location.pathname);
    if (template) toast(`${template.title.replace(/ generator$/, '')} ready`);
  }, [template]);
  const [uploads, setUploads] = useState<LoadedImage[]>([]);
  /** The picture somebody wants on the first device of a scene, where that is not the one that would go there. */
  const [first, setFirst] = useState<{ scene: string; picture: LoadedImage } | null>(null);
  const [samples, setSamples] = useState<Record<string, Picture>>({});
  const [format, setFormat] = useChosen(toolKey('mockup', 'format'), oneOf(IMAGE_FORMATS), 'image/png');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [offer] = useState(() => stillBackgrounds(BACKGROUNDS));
  const bg = findBackground(offer, m.bg) ?? BACKGROUNDS[0];
  const size = OUTPUT_SIZES[m.size];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { w: pw, h: ph, ready: measured, shown } = useSharp(canvasRef, size, PREVIEW);
  // Set once here, then with each drawing: the last picture stays until the next one is there.
  const [opened] = useState({ width: pw, height: ph });
  const fileRef = useRef<HTMLInputElement>(null);
  const glRef = useRef<Perspective | null>(null);

  const update = (patch: Partial<MockupSettings>) => setM((x) => ({ ...x, ...patch }));
  // The 3D renderer and the samples start once the page has appeared: the poster covers until then.
  const [ready, setReady] = useState(false);
  /** Goes up when the browser took WebGL away and drawing starts afresh. */
  const [round, setRound] = useState(0);
  const [noWebgl, setNoWebgl] = useState(false);
  useEffect(() => {
    let gl: Perspective | null = null, stop = () => {};
    const cancel = whenIdle(() => {
      try { gl = new Perspective(); } catch {
        if (round) toast(GRAPHICS_GONE); else setNoWebgl(true);
        return;
      }
      stop = whenLost(gl.canvas, () => { setReady(false); setRound((n) => n + 1); });
      glRef.current = gl;
      setReady(true);
    });
    return () => { cancel(); stop(); gl?.dispose(); glRef.current = null; };
  }, [round]);
  const scene = sceneById(m.scene), alone = scene.items.length === 1;
  /** The samples this scene waits for, and the ones that take so long that its devices are drawn without them. */
  const missing = uploads.length ? '' : scene.items.map(sampleOn).filter((name) => !samples[name]).join(' '), [late, setLate] = useState('');
  useEffect(() => {
    if (!ready || !missing) return;
    let live = true;
    const names = missing.split(' '), timer = setTimeout(() => setLate(missing), 1000);
    keepTrying(() => Promise.all(names.map((name) => sample(`/tools/${name}.webp`))), () => live)
      .then((all) => { if (live && all) setSamples((had) => ({ ...had, ...Object.fromEntries(names.map((name, i) => [name, all[i]])) })); });
    return () => { live = false; clearTimeout(timer); };
  }, [ready, missing]);
  const background = useStill(`${bg.id}|${pw}x${ph}`, () => drawStill(bg, pw, ph, { soft: 0.5 }), ready && measured);

  const added = useMemo(() => {
    const fitting = inOrder(scene, uploads);
    return first && first.scene === scene.id && first.picture === fitting[1] ? [fitting[1], fitting[0]] : fitting;
  }, [scene, uploads, first]);
  const picturesReady = !missing || late === missing;
  /** Nothing to export until the 3D renderer runs and there is a picture for the screens. */
  const waiting = busy || !ready || !!missing;
  useEffect(() => {
    const c = canvasRef.current, gl = glRef.current;
    // Draw once everything is here (the gradient, and the samples unless pictures were added):
    // each draw of a scene is heavy, and drawing half a scene first is wasted.
    if (!c || !gl || gl.lost || !ready || background === undefined || !picturesReady) return;
    c.width = pw; c.height = ph;
    drawMockup(c.getContext('2d')!, pw, ph, m, background, (it) => pictureFor(it, added, samples), gl, 1.1);
  }, [ready, picturesReady, m, background, pw, ph, added, samples]);

  const inTurn = useInTurn();
  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await inTurn(loadImageFile(file));
      setUploads((u) => withPicture(u, loaded));
      // Whatever its shape, the one just added is the one to see.
      setFirst(alone ? { scene: m.scene, picture: loaded } : null);
      say('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [alone, inTurn, m.scene]);
  useImageDrop(takeFile, setDragging);

  const renderFull = async (type: ImageType) => {
    const gl = glRef.current!;
    const c = document.createElement('canvas');
    c.width = size.w; c.height = size.h;
    const ctx = c.getContext('2d')!;
    if (type === 'image/jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, size.w, size.h); }
    const bitmap = await drawStill(bg, size.w, size.h, { soft: 0.5 });
    drawMockup(ctx, size.w, size.h, m, bitmap, (it) => pictureFor(it, added, samples), gl);
    if (gl.lost) throw new Error('The browser stopped drawing.');
    return canvasBlob(c, type);
  };
  const fileName = () => `mockup-${m.scene}`;
  const fileType = IMAGE_FORMATS.find((x) => x.id === format)!;
  const makeFile = async () => ({ blob: await renderFull(format), name: `${fileName()}.${fileType.ext}` });
  const download = async () => {
    setBusy(true);
    try {
      const { blob, name } = await makeFile();
      saveBlob(blob, name);
      toast(`Downloaded ${size.w}×${size.h} ${fileType.label}`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another format.'));
    } finally {
      setBusy(false);
    }
  };
  const copyImage = async () => {
    setBusy(true);
    await copyPicture(renderFull('image/png'), 'Image copied. Paste it anywhere');
    setBusy(false);
  };
  const sendToShowcase = async () => {
    setBusy(true);
    try {
      if (!(await handOffImage(await renderFull('image/png'), `${fileName()}.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
      window.location.assign(new URL('/tools/showcase-video?from=mockup', window.location.href));
    } catch (e) {
      toast(whyFailed(e, 'Could not pass the picture on. Download it instead.'));
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => fileRef.current?.click()} aria-label={short ? 'Add a picture' : undefined}>
      <Icon name="image" /><span>{short ? 'Add' : 'Add picture'}</span>
    </button>
  );
  const copyButton = canCopyPicture && (
    <button className={barIcon} onClick={copyImage} {...off(waiting)} aria-label="Copy image" title="Copy image">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = <ShareButton label="Share picture" disabled={waiting} make={async () => [await makeFile()]} />;
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(waiting)}><Icon name="download" />{busy ? 'Working…' : 'Download'}</button>;

  const scenesPanel = (
    <div className="flex flex-col gap-3">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Scene</h2>
      <ul className="flex flex-col gap-1">
        {SCENES.map((s) => (
          <li key={s.id}>
            <button className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${m.scene === s.id ? 'bg-foreground font-medium text-background' : 'hover:bg-muted'} ${focusRing}`}
              aria-pressed={m.scene === s.id} onClick={() => update({ scene: s.id, tilt: 0, turn: 0, spin: 0 })}>
              {s.name}
              <span className={`text-xs ${m.scene === s.id ? '' : 'text-muted-foreground'}`}>{s.items.length > 1 ? `${s.items.length} devices` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  const picturesPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Pictures</h2>
      <div className="flex flex-wrap items-center gap-2">{chooseButton(false)}</div>
      <p className="text-xs text-muted-foreground">
        {!uploads.length && <>Showing samples. Add one or two screenshots or designs<span className="pointer-coarse:hidden">: drop, paste or choose</span>. </>}
        {uploads.length === 1 && !alone && 'Both devices show it. Add another one for the second device. '}
        They never leave your device.
      </p>
      {added.length > 0 && (
        <ul className="flex flex-col gap-2">
          {added.map((u, i) => (
            <li key={u.url} className="flex items-center gap-2.5 text-xs">
              <img src={u.url} alt="" className="size-9 flex-none rounded-md bg-muted object-cover shadow-[0_0_0_1px_var(--border)]" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate">{u.name}, {u.width}×{u.height}</span>
                <span className="text-muted-foreground">{added.length === 1 && !alone ? 'On both devices' : placeOf(scene, i)}</span>
              </span>
              <button className={iconBtn} onClick={() => { URL.revokeObjectURL(u.url); setUploads((x) => x.filter((y) => y !== u)); }} aria-label={`Remove ${u.name}`} title="Remove"><Icon name="xmark" /></button>
            </li>
          ))}
        </ul>
      )}
      {added.length === 2 && (
        <button className={`${btn} self-start`} onClick={() => setFirst({ scene: m.scene, picture: added[1] })}><Icon name="swap" />{alone ? 'Show the other one' : 'Swap them'}</button>
      )}
    </div>
  );

  const devicePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Device</h2>
      <Group title="Color"><Chips label="Device color" value={m.colour} onChange={(colour) => update({ colour })} options={DEVICE_COLOURS.map((c) => ({ id: c.id, label: c.label }))} /></Group>
      <Slider steps={90} label="Turn" value={fromDeg(m.turn)} defaultValue={0.5} format={() => `${m.turn}°`} onChange={(v) => update({ turn: toDeg(v) })} />
      <Slider steps={90} label="Tilt" value={fromDeg(m.tilt)} defaultValue={0.5} format={() => `${m.tilt}°`} onChange={(v) => update({ tilt: toDeg(v) })} />
      <Slider steps={90} label="Spin" value={fromDeg(m.spin)} defaultValue={0.5} format={() => `${m.spin}°`} onChange={(v) => update({ spin: toDeg(v) })} />
      <Slider label="Depth" value={m.depth / 100} defaultValue={0.4} onChange={(v) => update({ depth: Math.round(v * 100) })} />
      <Slider label="Shadow" value={m.shadow / 100} defaultValue={0.55} onChange={(v) => update({ shadow: Math.round(v * 100) })} />
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Shape"><Chips label="Picture shape" value={m.size} onChange={(s) => update({ size: s })} options={Object.entries(OUTPUT_SIZES).map(([id, v]) => ({ id: id as MockupSettings['size'], label: v.label }))} /></Group>
      <p className="text-xs text-muted-foreground tabular-nums">{size.w}×{size.h} px</p>
      <Group title="Format"><Chips label="Format" value={format} onChange={setFormat} options={IMAGE_FORMATS} /></Group>
      <Group title="Post it">
        <button className={`${btn} self-start`} onClick={sendToShowcase} {...off(waiting)}><Icon name="video" />Send to Showcase video</button>
      </Group>
    </div>
  );

  if (noWebgl) return <ToolPoster name="Mockup studio" image="/tools/mockup.webp" note={NO_WEBGL} />;
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Mockup studio" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{SCENES.find((s) => s.id === m.scene)?.name}</strong>
              <span className="text-[0.8125rem] text-muted-foreground tabular-nums">{size.w}×{size.h}</span>
            </p>
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} {...opened} role="img" aria-label="Mockup preview"
                className="absolute inset-0 m-auto rounded-lg shadow-[0_0_0_1px_var(--border)]" style={shown} />
            </div>
          </>
        }
        left={{ id: 'scene', label: 'Scene', node: scenesPanel }}
        right={[
          { id: 'pictures', label: 'Pictures', node: picturesPanel },
          { id: 'device', label: 'Device', node: devicePanel },
          { id: 'background', label: 'Background', node: <BackgroundPicker {...pickerProps(offer)} value={m.bg} onPick={(id) => update({ bg: id })} /> },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add a picture
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
