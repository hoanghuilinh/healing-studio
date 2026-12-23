import { CheckParts, FLYER_SHOWN } from '@/components/qr-check';
import { QrFrame, qrMetadata } from '@/components/qr-frame';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { CHECKER } from '@/data/qr-pages';
import { CheckedCode } from '@/tools/qr-code/checked-code';
import { ScanButtons, ScanPage, Scanner } from '@/tools/qr-code/scanner';

export const metadata = qrMetadata(CHECKER);

export default function QrCheckerPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <ScanPage sample={FLYER_SHOWN} says="A sample with three mistakes. Choose a picture to check yours." code={CheckedCode} want="check">
        <QrFrame page={CHECKER} how="How to check one" open={(className) => <ScanButtons className={className} />} media={<Scanner />}><CheckParts /></QrFrame>
      </ScanPage>
      <SiteFooter />
    </>
  );
}
