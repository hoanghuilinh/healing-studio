// Icons come from the [HL] Icons sprite in src/sprite.ts (mounted once in src/app/layout.tsx).
export type IconName =
  | 'sun' | 'moon' | 'shuffle' | 'magic-wand' | 'undo' | 'redo' | 'keyboard' | 'bookmark' | 'download' | 'expand'
  | 'media-play' | 'media-pause' | 'plus' | 'xmark' | 'trash' | 'copy' | 'check' | 'code'
  | 'image' | 'chevron-down' | 'link' | 'video' | 'eyedropper' | 'search';

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="block flex-none" width={size} height={size} aria-hidden="true" focusable="false">
      <use href={`#i-${name}`} />
    </svg>
  );
}
