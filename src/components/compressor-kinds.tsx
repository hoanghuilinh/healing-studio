// The pages under /tools/image-compressor that make one kind of file out of another. The pictures in public/compress were made by the tool itself, and by the
// programs it is compared with; the numbers were measured (docs/nhat-ky.md says how).
import { avifToJpg } from './compressor-avif';
import { heicToJpg } from './compressor-heic';
import { jfifToJpg } from './compressor-jfif';
import { jpgToPng } from './compressor-jpg-to-png';
import type { Own } from './compressor-pieces';
import { pngToJpg } from './compressor-png-to-jpg';
import { webpToJpg, webpToPng } from './compressor-webp';

export const KINDS: Record<string, Own> = { 'heic-to-jpg': heicToJpg, 'png-to-jpg': pngToJpg, 'jpg-to-png': jpgToPng, 'webp-to-jpg': webpToJpg, 'avif-to-jpg': avifToJpg, 'jfif-to-jpg': jfifToJpg, 'webp-to-png': webpToPng };
