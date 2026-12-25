'use client';

// The camera, until it sees a code. Pictures of it are looked at one after another and thrown away; the one with a code in it is shown.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Icon } from '@/components/icon';
import { whyFailed } from '@/lib/not-loaded';
import { mustRead } from '@/lib/reads';
import { canvasBlob } from '@/lib/save';
import { btn } from '@/lib/ui';
import { VIEW } from './frames';
import { forget, scan } from './scan';
import type { Shown } from './scanner';

/** Enough for a code that fills a quarter of what it sees, and quick enough to hold it there for a moment only. */
const WIDE = 1280;
const WHY: Record<string, string> = {
  NotAllowedError: 'Your browser may not use the camera here. Allow it next to the address of this page, or take a photo and choose it.',
  NotFoundError: 'There is no camera here. Take a photo with your phone, or make a screenshot, and choose it.',
  NotReadableError: 'Another app is using the camera. Close it and try again.',
};

export function Camera({ onFound, onEnd }: { onFound: (next: Shown) => void; onEnd: (why?: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null), [cameras, setCameras] = useState<{ all: string[]; now: number }>({ all: [], now: 0 }), [chosen, setChosen] = useState<string>(), [mirrored, setMirrored] = useState(false);
  const found = useEffectEvent(onFound), end = useEffectEvent(onEnd);
  useEffect(() => {
    const video = videoRef.current!;
    let live = true, stream: MediaStream | undefined;
    forget();
    const off = () => stream?.getTracks().forEach((t) => t.stop()), stop = () => { live = false; off(); };
    const away = () => { if (document.hidden) end(); };
    const look = async () => {
      mustRead(); // Else it would be on, and never see anything.
      const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
      stream = await navigator.mediaDevices.getUserMedia({ video: chosen ? { deviceId: { exact: chosen }, ...size } : { facingMode: { ideal: 'environment' }, ...size } });
      if (!live) { stop(); return; }
      video.srcObject = stream;
      await video.play();
      const track = stream.getVideoTracks()[0].getSettings(), all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').map((d) => d.deviceId);
      if (!live) return;
      // One that looks at the person is shown as a mirror would: the hand goes the way it looks.
      setMirrored(track.facingMode !== 'environment');
      setCameras({ all, now: all.indexOf(track.deviceId ?? '') });
      const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })!;
      while (live) {
        const { videoWidth: w, videoHeight: h } = video, k = Math.min(1, WIDE / Math.max(w, h, 1));
        if (w && h) {
          canvas.width = Math.round(w * k);
          canvas.height = Math.round(h * k);
          g.drawImage(video, 0, 0, canvas.width, canvas.height);
          const codes = await scan(g.getImageData(0, 0, canvas.width, canvas.height), { most: 700, quick: true });
          if (!live) return;
          if (codes.length) {
            off();
            const file = await canvasBlob(canvas, 'image/jpeg');
            // Somebody may have dropped a picture meanwhile, and that one counts.
            if (live) found({ file, src: URL.createObjectURL(file), width: canvas.width, height: canvas.height, found: codes });
            return;
          }
        }
        await new Promise((done) => setTimeout(done, 60));
      }
    };
    look().catch((e: Error) => { if (!live) return; stop(); end(WHY[e.name] ?? whyFailed(e, 'The camera did not start. Take a photo and choose it.')); });
    document.addEventListener('visibilitychange', away);
    return () => { stop(); document.removeEventListener('visibilitychange', away); };
  }, [chosen]);
  return (
    <div className="flex flex-col gap-3">
      <video ref={videoRef} playsInline muted aria-label="What the camera sees" className={`${VIEW} object-cover ${mirrored ? '-scale-x-100' : ''}`} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => onEnd()}><Icon name="xmark" />Stop the camera</button>
        {cameras.all.length > 1 && <button type="button" className={btn} onClick={() => setChosen(cameras.all[(cameras.now + 1) % cameras.all.length])}><Icon name="swap" />Another camera</button>}
      </div>
    </div>
  );
}
