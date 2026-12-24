import { QrFrame, qrMetadata } from '@/components/qr-frame';
import { page } from '@/components/qr-parts';
import { SAMPLE_SHOWN, ScanParts } from '@/components/qr-scan';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { SCANNER } from '@/data/qr-pages';
import { FoundCode } from '@/tools/qr-code/found-code';
import { ScanButtons, ScanPage, Scanner } from '@/tools/qr-code/scanner';

export const metadata = qrMetadata(SCANNER);

export default function QrScannerPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <ScanPage
        sample={SAMPLE_SHOWN} says="A sample with two codes. Choose a picture to read yours." code={FoundCode} withCamera
        lost={<>Is it torn, stained or faded? {page('damaged-qr-code', 'What helps then')}.</>}
        ways={[{ slug: 'qr-code-checker', words: 'Will others read it?' }, { slug: 'qr-code-to-vector', words: 'As a vector file' }]}
      >
        <QrFrame page={SCANNER} how="How to scan one" open={(className) => <ScanButtons className={className} />} media={<Scanner />}><ScanParts /></QrFrame>
      </ScanPage>
      <SiteFooter />
    </>
  );
}
