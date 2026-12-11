import { cn } from '../../utils/format';

/**
 * A thin vertical line with one dash per card, down the right edge.
 * The current card's dash is ember. Click a dash to travel to that card.
 */
export default function ProgressRail({ items, active, onGo, className }) {
  return (
    <nav aria-label="Vortex progress" className={cn('border-r border-cream/30 pr-2', className)}>
      <ol className="flex flex-col items-end gap-3 py-2">
        {items.map((item, i) => (
          <li key={item.key} className="flex">
            <button
              type="button"
              onClick={() => onGo(i)}
              aria-label={`Go to ${item.label}: ${item.line}`}
              aria-current={i === active ? 'true' : undefined}
              title={item.label}
              className="group flex h-4 items-center focus-visible:outline-none"
            >
              <span
                className={cn(
                  'block h-[2px] rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-lime',
                  i === active ? 'w-3.5 bg-orange' : 'w-2 bg-cream/40 group-hover:bg-cream',
                )}
              />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
