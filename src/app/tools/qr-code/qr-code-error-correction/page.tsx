import { qrMetadata } from '@/components/qr-frame';
import { QrPageView } from '@/components/qr-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { REPAIR } from '@/data/qr-pages';
import { HarmMaker } from '@/tools/qr-code/harm-maker';

export const metadata = qrMetadata(REPAIR);

export default function QrRepairPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <QrPageView page={REPAIR} how="How to find the level" media={<HarmMaker />} />
      <SiteFooter />
    </>
  );
}
