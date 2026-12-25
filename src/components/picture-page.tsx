import type { ReactNode } from 'react';
import { shortTitle } from '@/lib/seo';
import { Picture } from './picture';
import { TemplatePage, type TemplatePageProps } from './template-page';

interface PictureFile { src: string; width: number; height: number }
interface PicturePageProps extends Omit<TemplatePageProps, 'media' | 'others'> {
  /** The example, or something of its own in its place. */
  image?: PictureFile;
  media?: ReactNode;
  others: { slug: string; title: string; image: PictureFile; /** Fill the frame, for pictures that may be cut. */ cover?: boolean }[];
}

/** A TemplatePage with pictures. */
export function PicturePage({ image, media, others, ...p }: PicturePageProps) {
  return (
    <TemplatePage
      {...p}
      media={media ?? (image && <Picture
        {...image}
        first
        alt={`${shortTitle(p.title)}: an example made with Healing Studio`}
        sizes="(min-width: 1024px) 560px, 100vw"
        style={{ maxWidth: `calc(70svh * ${image.width / image.height})` }}
        className="mx-auto h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
      />)}
      others={others.map(({ image: { src, width, height }, cover, ...o }) => {
        // They stand in frames of 16:9: a tall picture takes only a part of the width.
        const part = cover ? 1 : Math.min(1, (width * 9) / (height * 16));
        return { ...o, media: <Picture src={src} width={width} height={height} sizes={`(min-width: 640px) ${Math.ceil(240 * part)}px, ${Math.ceil(50 * part)}vw`} className={cover ? 'h-full w-full object-cover' : 'h-full w-auto max-w-full object-contain'} /> };
      })}
    />
  );
}
