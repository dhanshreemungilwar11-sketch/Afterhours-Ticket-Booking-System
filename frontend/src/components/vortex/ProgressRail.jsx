import { cn } from '../../utils/format';
import { HEX } from './scene/palette';

/** One marker per card, down the right edge. Click a marker to travel to that card. */
export default function ProgressRail({ items, active, onGo, className }) {
  return (
    <nav aria-label="Vortex progress" className={className}>
      <ol className="flex flex-col items-end gap-2.5">
        {items.map((item, i) => (
          <li key={item.key}>
            <button
              type="button"
              onClick={() => onGo(i)}
              aria-label={`Go to ${item.label}: ${item.line}`}
              aria-current={i === active ? 'true' : undefined}
              className="group flex items-center gap-3 py-0.5 focus-visible:outline-none"
            >
              <span className="pointer-events-none whitespace-nowrap text-xs font-medium text-cream/0 transition-colors group-hover:text-cream/80 group-focus-visible:text-cream/80">
                {item.label}
              </span>
              <span
                className={cn(
                  'h-[3px] rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-lime group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-ink',
                  i === active ? 'w-9' : 'w-4 bg-cream/30 group-hover:bg-cream/70',
                )}
                style={i === active ? { backgroundColor: HEX[item.accent] } : undefined}
              />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
