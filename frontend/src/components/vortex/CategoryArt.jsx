import { useState } from 'react';
import { cn } from '../../utils/format';
import { HEX } from './scene/palette';

/**
 * A category photo with designed fallback art underneath: if the photo is slow or
 * fails, the glow-and-rings art (same as the 3D cards) shows instead of a blank box.
 */
export default function CategoryArt({ item, className, eager = false }) {
  const [failed, setFailed] = useState(false);
  const accent = HEX[item.accent] ?? HEX.violet;
  const art = {
    backgroundImage: [
      `radial-gradient(circle at 75% 22%, ${accent}EE 0%, ${accent}55 30%, transparent 62%)`,
      `repeating-radial-gradient(circle at 75% 22%, transparent 0 34px, ${HEX.cream}1F 34px 36px)`,
      `linear-gradient(160deg, ${HEX.inkRaised}, ${HEX.ink})`,
    ].join(','),
  };
  return (
    <div className={cn('relative overflow-hidden', className)} style={art}>
      {!failed && (
        <img
          src={item.photo}
          alt={item.alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}
