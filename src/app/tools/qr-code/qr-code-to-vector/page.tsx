import { QrFrame, qrMetadata } from '@/components/qr-frame';
import { MAIL_SHOWN, VectorParts } from '@/components/qr-vector';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { VECTOR } from '@/data/qr-pages';
import { ScanButtons, ScanPage, Scanner } from '@/tools/qr-code/scanner';
import { TracedCode } from '@/tools/qr-code/traced-code';

export const metadata = qrMetadata(VECTOR);

export default function QrVectorPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <ScanPage sample={MAIL_SHOWN} says="A sample, as small as pictures come by mail. Choose a picture to draw yours." code={TracedCode} want="traced" itself ways={[{ slug: 'qr-code-checker', words: 'Will others read it?' }]}>
        <QrFrame page={VECTOR} how="How to get the file" open={(className) => <ScanButtons className={className} />} media={<Scanner />}><VectorParts /></QrFrame>
      </ScanPage>
      <SiteFooter />
    </>
  );
}
