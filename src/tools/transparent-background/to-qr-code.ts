// The way into the QR tool with a logo of one's own. Apart, as the settings of that tool come with it.
import { toCode } from '@/lib/share';
import { DEFAULTS } from '../qr-code/settings';

export const QR_WITH_LOGO = `/tools/qr-code#s=${toCode({ ...DEFAULTS, sign: 'own' })}`;
