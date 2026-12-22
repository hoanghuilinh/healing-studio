import { movingBody, styleOf, type Look } from './loaders';

/** A loader at work, in the text colour around it. `name` keeps two loaders on one page apart. */
export function Live({ look, name, size }: { look: Look; name: string; size: number }) {
  return (
    <svg className={name} width={size} height={size} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<style>${styleOf(look, name)}</style>${movingBody(look)}` }} />
  );
}
