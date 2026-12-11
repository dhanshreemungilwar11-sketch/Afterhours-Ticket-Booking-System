import { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/format';
import CategoryArt from './CategoryArt';
import { CARD_SIZE, drawCard, loadPhoto } from './scene/cardTexture';

/**
 * A card drawn exactly as it appears in the 3D ring (same poster drawing), for the
 * open card view and the carousel. Falls back to plain art where canvas isn't available.
 */
export default function PosterCard({ item, className }) {
  const canvasRef = useRef(null);
  const [noCanvas, setNoCanvas] = useState(false);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext?.('2d');
    if (!ctx) {
      setNoCanvas(true);
      return undefined;
    }
    let cancelled = false;
    let image = null;
    const draw = () => !cancelled && drawCard(ctx, item, image);
    draw();
    document.fonts?.ready.then(draw);
    loadPhoto(item.photo).then((loaded) => {
      image = loaded;
      draw();
    });
    return () => {
      cancelled = true;
    };
  }, [item]);

  if (noCanvas) return <CategoryArt item={item} className={cn('aspect-[4/3] rounded-[22px]', className)} />;

  return (
    <canvas
      ref={canvasRef}
      width={CARD_SIZE.width}
      height={CARD_SIZE.height}
      role="img"
      aria-label={`${item.label}: ${item.alt}`}
      className={cn('block aspect-[4/3] w-full', className)}
    />
  );
}
