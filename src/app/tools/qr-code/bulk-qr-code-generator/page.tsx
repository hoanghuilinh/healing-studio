import { qrMetadata } from '@/components/qr-frame';
import { QrPageView } from '@/components/qr-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { BULK } from '@/data/qr-pages';
import { ListMaker } from '@/tools/qr-code/list-maker';

export const metadata = qrMetadata(BULK);

export default function BulkQrPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <QrPageView page={BULK} media={<ListMaker />} />
      <SiteFooter />
    </>
  );
}
