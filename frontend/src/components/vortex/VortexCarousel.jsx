import CategoryArt from './CategoryArt';

/**
 * Used instead of the 3D scene when WebGL isn't available or fails:
 * the same cards in a swipeable row, so the hero is never empty.
 */
export default function VortexCarousel({ items, onOpen }) {
  return (
    <ul
      aria-label="Categories"
      className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:thin]"
    >
      {items.map((item, i) => (
        <li key={item.key} className="w-[68vw] max-w-[280px] shrink-0 snap-start">
          <button
            type="button"
            onClick={() => onOpen(i)}
            aria-label={`${item.label}: ${item.line}`}
            className="group relative block aspect-[3/4] w-full overflow-hidden rounded-[20px] border border-cream/15 text-left"
          >
            <span className="absolute inset-0">
              <CategoryArt item={item} className="size-full transition-transform duration-500 group-hover:scale-105" />
            </span>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 to-transparent p-5 pt-20">
              <span className="block font-display text-2xl font-extrabold text-cream">{item.label}</span>
              <span className="mt-1 block text-cream/80">{item.line}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
