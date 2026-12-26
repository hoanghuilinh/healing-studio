// Runs on every page before React takes over what the server wrote (a file name of Next.js).
import { keepPlace } from '@/lib/keep-place';
import { keepTranslated } from '@/lib/translated';

keepTranslated();
keepPlace();
