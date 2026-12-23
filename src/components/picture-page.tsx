import Image from 'next/image';
import type { ReactNode } from 'react';
import { shortTitle } from '@/lib/seo';
import { TemplatePage, type TemplatePageProps } from './template-page';

interface Picture { src: string; width: number; height: number }
interface PicturePageProps extends Omit<TemplatePageProps, 'media' | 'others'> {
  /** The example, or something of its own in its place. */
  image?: Picture;
  media?: ReactNode;
  others: { slug: string; title: string; image: Picture; /** Fill the frame, for pictures that may be cut. */ cover?: boolean }[];
}

/** A TemplatePage with pictures. It is a file of its own because pages without pictures would load the code for them all the same. */
export function PicturePage({ image, media, others, ...p }: PicturePageProps) {
  return (
    <TemplatePage
      {...p}
      media={media ?? (image && <Image
        src={image.src}
        alt={`${shortTitle(p.title)}: an example made with Healing Studio`}
        width={image.width}
        height={image.height}
        priority
        sizes="(min-width: 1024px) 560px, 100vw"
        style={{ maxWidth: `calc(70svh * ${image.width / image.height})` }}
        className="mx-auto h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
      />)}
      others={others.map(({ image: { src, width, height }, cover, ...o }) => ({
        ...o,
        media: <Image src={src} alt="" width={width} height={height} sizes="(min-width: 640px) 240px, 50vw" className={cover ? 'h-full w-full object-cover' : 'h-full w-auto max-w-full object-contain'} />,
      }))}
    />
  );
}
