'use client';

// The pages that read codes: from a picture, or in front of the camera. What a code does is said before anything of it is opened, or how well
// others will read it. Reading is code of its own (scan.ts), and so is the camera: each comes when it is first asked for.
import dynamic from 'next/dynamic';
import { createContext, use, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
import { Icon } from '@/components/icon';
import { Link } from '@/components/link';
import { card } from '@/components/maker';
import { useImageAccept, useImageDrop } from '@/lib/drop';
import { whyFailed } from '@/lib/not-loaded';
import { dropPassedText, passText, passedText } from '@/lib/pass-text';
import { btn } from '@/lib/ui';
import { Frames, VIEW } from './frames';
import type { Scanned, Want } from './scan';

/** As high while it is on its way: else what is below keeps its place on the screen, and pushes the camera out at the top. */
const Camera = dynamic(() => import('./camera').then((m) => m.Camera), { ssr: false, loading: () => <div className="flex flex-col gap-3"><div className={VIEW} /><div className="h-9" /></div> });

export interface Shown {
  src: string;
  width: number;
  height: number;
  /** Null while it is being read. */
  found: Scanned[] | null;
  /** The one that is there at the start. */
  sample?: boolean;
  /** What somebody chose, or what the camera saw. */
  file?: Blob;
}
/** What a page does with the codes: `says` stands under its sample, `code` shows one. `want`: what else to find out about them. `itself`: a single one shows itself, and needs no picture above it. `withCamera`: only where the rules of the site allow it (next.config.ts). `lost`: one more thing to say when no code is found. `ways`: other pages about codes that can go on with the same picture. */
interface Job { says: string; code: ComponentType<{ code: Scanned; number?: number }>; want?: Want; itself?: boolean; withCamera?: boolean; lost?: ReactNode; ways?: { slug: string; words: string }[] }
interface Scanning extends Job { shown: Shown; camera: boolean; failed: string; choose: () => void; openCamera: () => void; closeCamera: (why?: string) => void; show: (next: Shown) => void; stageRef: RefObject<HTMLElement | null> }
const Scan = createContext<Scanning | null>(null);
/** A picture on its way to another of these pages. It stays in the memory of this tab. */
let passed: Blob | null = null;

/** Around the page: the buttons stand beside its title, the picture next to them. */
export function ScanPage({ sample, children, ...job }: Job & { sample: Shown; children: ReactNode }) {
  const { want } = job;
  const [shown, setShown] = useState(sample), [camera, setCamera] = useState(false), [failed, setFailed] = useState(''), turn = useRef(0), inputRef = useRef<HTMLInputElement>(null), stageRef = useRef<HTMLElement>(null);
  const show = useCallback((next: Shown) => {
    setShown((old) => { if (!old.sample && old.src !== next.src) URL.revokeObjectURL(old.src); return next; });
    setCamera(false);
    setFailed('');
  }, []);
  // On a phone the picture is below the words.
  useEffect(() => {
    if (shown.sample && !camera) return;
    const { top } = stageRef.current!.getBoundingClientRect();
    if (top < 0 || top > innerHeight / 3) stageRef.current!.scrollIntoView();
  }, [shown, camera]);
  const take = useCallback(async (file: Blob) => {
    const mine = ++turn.current;
    try {
      const [{ loadImageFile }, { pixelsOf, scan }] = await Promise.all([import('@/lib/upload'), import('./scan')]), { image, url, width, height } = await loadImageFile(file instanceof File ? file : new File([file], 'code', { type: file.type }));
      if (mine !== turn.current) { URL.revokeObjectURL(url); return; }
      // Most pictures are read at once. One that takes longer is shown meanwhile.
      const soon = setTimeout(() => { if (mine === turn.current) show({ file, src: url, width, height, found: null }); }, 200);
      const found = await scan(pixelsOf(image, width, height), { want }).finally(() => clearTimeout(soon));
      if (mine === turn.current) show({ file, src: url, width, height, found });
    } catch (e) {
      if (mine !== turn.current) return;
      setCamera(false);
      setFailed(whyFailed(e, (e as Error).message));
    }
  }, [show, want]);
  useImageDrop(take);
  useEffect(() => {
    const file = passed;
    passed = null;
    if (file) queueMicrotask(() => void take(file));
  }, [take]);
  const startCamera = useCallback(() => {
    turn.current++;
    setFailed('');
    setCamera(true);
  }, []);
  const openCamera = () => {
    // Only this page of the site may ask for the camera, and whoever came here from another one still has the rules of that one.
    const rules = (document as { featurePolicy?: { allowsFeature: (what: string) => boolean } }).featurePolicy;
    if (rules && !rules.allowsFeature('camera') && passText('camera')) location.reload(); else startCamera();
  };
  useEffect(() => {
    if (passedText() !== 'camera') return;
    dropPassedText();
    queueMicrotask(startCamera);
  }, [startCamera]);
  return (
    <Scan value={{ ...job, shown, camera, failed, choose: () => inputRef.current?.click(), openCamera, closeCamera: (why = '') => { setCamera(false); setFailed(why); }, show, stageRef }}>
      {children}
      <input ref={inputRef} type="file" accept={useImageAccept()} className="hidden" aria-label="A picture with a QR code" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
    </Scan>
  );
}

export function ScanButtons({ className }: { className: string }) {
  const { choose, openCamera, withCamera } = use(Scan)!;
  return (
    <>
      <button type="button" className={className} onClick={choose}><Icon name="image" />Choose a picture</button>
      {withCamera && <button type="button" className={`${btn} h-11 px-5`} onClick={openCamera}><Icon name="camera" />Use the camera</button>}
    </>
  );
}

const many = (n: number) => (n ? `${n} QR code${n > 1 ? 's' : ''} in this picture` : 'No QR code found in this picture');

export function Scanner() {
  const { shown, camera, failed, choose, closeCamera, show, stageRef, says, code: Code, itself, lost, ways } = use(Scan)!, { src, width, height, found, sample, file } = shown;
  return (
    <section ref={stageRef} aria-labelledby="scanner-name" className={`scroll-mt-4 ${card}`}>
      <span id="scanner-name" hidden>Scanner</span>
      {camera ? <Camera onFound={show} onEnd={closeCamera} /> : !(itself && found?.length === 1) && <Picture shown={shown} key={src} ratio={width / height} />}
      <div className="flex flex-col gap-1">
        <p role="status" className="text-sm font-medium"><span className="block">{failed || (camera ? 'Hold a QR code in front of the camera' : !found ? 'Reading the picture' : sample ? says : many(found.length))}</span></p>
        {!camera && <p className="text-xs text-muted-foreground"><span className="pointer-coarse:hidden">Drop a picture anywhere on this page, or paste one with Cmd/Ctrl+V. </span>It is read on your device and goes nowhere.</p>}
      </div>
      {!camera && !!found?.length && (
        <>
          <h2 id="codes" className="sr-only">Codes in the picture</h2>
          <ol className="flex flex-col gap-3" aria-labelledby="codes">{found.map((code, i) => <Code key={`${src}-${i}`} code={code} number={found.length > 1 ? i + 1 : undefined} />)}</ol>
          {file && ways && <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><span className="mr-1">Go on with this picture</span>{ways.map(({ slug, words }) => <Link key={slug} href={`/tools/qr-code/${slug}`} className={btn} onNavigate={() => { passed = file; }}>{words}</Link>)}</p>}
        </>
      )}
      {!camera && !failed && found && !found.length && (
        <div className="flex flex-col items-start gap-3 text-sm">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-muted-foreground">
            <li>At least two of its three corner squares have to be in the picture, whole.</li>
            <li>Cut the picture so that the code fills most of it, or go closer.</li>
            <li>Tilt it a little when it shines. Behind foil and glass a lamp hides many squares.</li>
            <li>It has to be a QR code. Bars, Data Matrix, Aztec and Micro QR codes are not read here.</li>
            {lost && <li>{lost}</li>}
          </ul>
          <button type="button" className={btn} onClick={choose}><Icon name="image" />Another picture</button>
        </div>
      )}
    </section>
  );
}

/** What was read, with a frame around each code. */
function Picture({ shown: { src, width, height, found }, ratio }: { shown: Shown; ratio: number }) {
  return (
    <div className="flex justify-center rounded-xl bg-muted">
      {/* No higher than half of the screen, and a small one not blown up to that. */}
      <div className="@container relative overflow-clip rounded-xl forced-color-adjust-none" style={{ aspectRatio: ratio, width: `min(100%, ${(52 * ratio).toFixed(1)}svh, ${Math.max(320, width * 2)}px)` }}>
        <img src={src} width={width} height={height} alt={found ? 'The picture, with a frame around each code' : 'The picture'} className={`block size-full ${found ? '' : 'opacity-60'}`} />
        <Frames codes={found ?? []} />
      </div>
    </div>
  );
}
