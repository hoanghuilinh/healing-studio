// Icons come from the [HL] Icons sprite in src/sprite.ts (mounted once in src/app/layout.tsx).
export type IconName =
  | 'sun' | 'moon' | 'shuffle' | 'magic-wand' | 'undo' | 'redo' | 'keyboard' | 'bookmark' | 'download' | 'expand'
  | 'media-play' | 'media-pause' | 'plus' | 'xmark' | 'trash' | 'copy' | 'check' | 'code'
  | 'image' | 'chevron-down' | 'link' | 'video' | 'eyedropper' | 'search' | 'share' | 'swap' | 'arrow-up' | 'print' | 'camera' | 'circle-info' | 'triangle-warning' | 'file-image' | 'minus' | 'crop';

/** `size` is in pixels at the usual text size; the icon grows with the text around it. */
export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="block flex-none" width={`${size / 16}rem`} height={`${size / 16}rem`} aria-hidden="true" focusable="false">
      <use href={`#i-${name}`} />
    </svg>
  );
}
