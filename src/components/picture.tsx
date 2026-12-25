import type { ComponentProps } from 'react';

/** For a picture 1600 pixels wide that goes across a phone: its half is as sharp as an eye can see there. */
export const ACROSS = '(min-width: 480px) 100vw, 55vw';

interface PictureProps extends ComponentProps<'img'> {
  /** A WebP from public/, with the size of the file itself. */
  src: string;
  width: number;
  height: number;
  sizes: string;
  /** At the top of the page: load it at once. */
  first?: boolean;
}

/**
 * A picture of the site itself. Beside each lies one half as wide (`npm run images` writes both), and the
 * browser takes what the screen needs. Not next/image: on Vercel's free plan its service stops after 5,000
 * pictures a month, and every new one after that stays empty.
 */
export function Picture({ src, width, height, sizes, first = false, alt = '', ...rest }: PictureProps) {
  // `src` comes last: a browser starts to load as soon as it is set, with what it knows by then.
  return (
    <img
      loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async" alt={alt} width={width} height={height} {...rest}
      sizes={sizes} srcSet={`${src.replace('.webp', '.half.webp')} ${Math.round(width / 2)}w, ${src} ${width}w`} src={src}
    />
  );
}
