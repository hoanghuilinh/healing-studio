import { qrMetadata } from '@/components/qr-frame';
import { QrPageView } from '@/components/qr-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { SIZE } from '@/data/qr-pages';
import { SizeMaker } from '@/tools/qr-code/size-maker';

export const metadata = qrMetadata(SIZE);

export default function QrSizePage() {
  return (
    <>
      <SiteHeader cta={false} />
      <QrPageView page={SIZE} how="How to find the size" media={<SizeMaker />} />
      <SiteFooter />
    </>
  );
}
