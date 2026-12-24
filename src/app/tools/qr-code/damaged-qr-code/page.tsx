import { DamagedParts, WORN_SHOWN } from '@/components/qr-damaged';
import { QrFrame, qrMetadata } from '@/components/qr-frame';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { DAMAGED } from '@/data/qr-pages';
import { RescuedCode } from '@/tools/qr-code/rescued-code';
import { ScanButtons, ScanPage, Scanner } from '@/tools/qr-code/scanner';

export const metadata = qrMetadata(DAMAGED);

export default function DamagedQrPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <ScanPage
        sample={WORN_SHOWN} says="A sample that has been through a lot. Choose a picture to read yours." code={RescuedCode} want="traced" itself
        lost="When only one corner square is left, or half of the code is gone, nobody can read it any more. Look for the address in print beside it, or for the same code somewhere else."
        ways={[{ slug: 'qr-code-checker', words: 'Will others read it?' }]}
      >
        <QrFrame page={DAMAGED} how="How to read one" open={(className) => <ScanButtons className={className} />} media={<Scanner />}><DamagedParts /></QrFrame>
      </ScanPage>
      <SiteFooter />
    </>
  );
}
