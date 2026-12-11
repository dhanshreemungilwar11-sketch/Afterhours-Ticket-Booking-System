import PosterCard from './PosterCard';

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
        <li key={item.key} className="w-[78vw] max-w-[380px] shrink-0 snap-start">
          <button
            type="button"
            onClick={() => onOpen(i)}
            aria-label={`${item.label}: ${item.line}`}
            className="block w-full transition-transform duration-300 hover:-translate-y-1"
          >
            <PosterCard item={item} />
          </button>
        </li>
      ))}
    </ul>
  );
}
