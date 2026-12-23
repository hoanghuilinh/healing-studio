// The scanner of the device itself, where the browser lends it to pages: Chrome on Android phones, Macs and Chromebooks.
interface Scanner { detect: (from: CanvasImageSource) => Promise<{ rawValue: string }[]> }
interface Scanners { new (what: { formats: string[] }): Scanner; getSupportedFormats: () => Promise<string[]> }

let asked: Promise<Scanner | null> | undefined;
const scanner = () => (asked ??= (async () => {
  const Made = (window as { BarcodeDetector?: Scanners }).BarcodeDetector;
  return Made && (await Made.getSupportedFormats()).includes('qr_code') ? new Made({ formats: ['qr_code'] }) : null;
})().catch(() => null));

/** Whether it reads the code as a camera sees it: small, turned a little, on something gray. Null when there is none to ask. */
export async function readBack(draw: () => Promise<HTMLCanvasElement>): Promise<boolean | null> {
  const eye = await scanner();
  if (!eye) return null;
  const code = await draw(), c = document.createElement('canvas'), g = c.getContext('2d');
  if (!g) return null;
  c.width = c.height = Math.round(code.width * 1.4);
  g.fillStyle = '#8D8D8D';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(0.12);
  g.drawImage(code, -code.width / 2, -code.height / 2);
  try { return (await eye.detect(c)).some((r) => r.rawValue !== ''); } catch { return null; }
}
