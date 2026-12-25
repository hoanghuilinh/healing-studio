// Runs on every page before React takes over what the server wrote (a file name of Next.js).
import { keepTranslated } from '@/lib/translated';

keepTranslated();
