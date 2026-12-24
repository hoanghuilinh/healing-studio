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
      <ScanPage
        sample={FLYER_SHOWN} says="A sample with three mistakes. Choose a picture to check yours." code={CheckedCode} want="check"
        lost="If all of this is as it should be, others will hardly read it either: too much of it is hidden, or its colors are too much alike."
        ways={[{ slug: 'qr-code-scanner', words: 'What is in it?' }, { slug: 'qr-code-to-vector', words: 'As a vector file' }]}
      >
        <QrFrame page={CHECKER} how="How to check one" open={(className) => <ScanButtons className={className} />} media={<Scanner />}><CheckParts /></QrFrame>
      </ScanPage>
      <SiteFooter />
    </>
  );
}
