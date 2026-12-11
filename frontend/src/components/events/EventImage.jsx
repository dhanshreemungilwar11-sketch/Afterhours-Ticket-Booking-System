import { useEffect, useState } from 'react';
import { categoryMeta, eventPhoto } from '../../utils/categories';
import { cn } from '../../utils/format';

/**
 * An event's photo, filling its box. Falls back to a category photo if the
 * event's own image fails, and to a coloured panel if that fails too, so a
 * card is never empty. Lazy-loaded unless `priority` is set (hero images).
 */
export default function EventImage({ event, width = 1200, className, imgClassName, priority = false, decorative = false }) {
  const photo = eventPhoto(event, width);
  const [src, setSrc] = useState(photo.src);
  const [failed, setFailed] = useState(false);

  // A different event (or a changed imageUrl) starts again from its own photo.
  useEffect(() => {
    setSrc(photo.src);
    setFailed(false);
  }, [photo.src]);

  function handleError() {
    if (photo.fallback && src !== photo.fallback) setSrc(photo.fallback);
    else setFailed(true);
  }

  const { tint } = categoryMeta(event.category);

  return (
    <div className={cn('relative overflow-hidden bg-ink-raised', className)}>
      {failed ? (
        <div className={cn('absolute inset-0 bg-gradient-to-br to-ink', tint)} aria-hidden="true" />
      ) : (
        <img
          src={src}
          alt={decorative ? '' : photo.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={handleError}
          className={cn('absolute inset-0 size-full object-cover', imgClassName)}
        />
      )}
    </div>
  );
}
