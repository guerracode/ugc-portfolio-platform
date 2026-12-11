import { Icon } from './icons';
import type { Media } from './cms-types';

export function MediaPreview({ media, api, controls = false }: { media: Media | undefined; api: string; controls?: boolean }) {
  if (!media || media.state !== 'ready') return <div className="media-placeholder"><Icon name="media" size={30}/><span>{media ? 'Archivo no disponible' : 'Tu próxima historia'}</span></div>;
  const src = `${api}/api/private/cms/media/${media.id}/content`;
  return media.kind === 'image'
    ? <img src={src} alt={media.alt || media.filename} crossOrigin="use-credentials" loading="lazy"/>
    : <video src={src} aria-label={media.alt || media.filename} crossOrigin="use-credentials" controls={controls} muted={!controls} playsInline preload="metadata"/>;
}
