import { cn } from '../../utils/format';

/**
 * Endless scrolling band of phrases. The list is rendered twice and moved by
 * half its width, so the loop is seamless. Pauses on hover; with reduced
 * motion it simply stands still. Decorative copy, so screen readers get it once.
 * Words listed in `highlight` are filled in ember; the others are drawn as outlines.
 */
export default function Marquee({ items, highlight, className, speed = 32 }) {
  const row = (hidden) => (
    <ul className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={item} className="flex items-center gap-8 whitespace-nowrap">
          <span
            className={cn(
              highlight && (highlight.includes(item) ? 'text-orange' : 'text-transparent [-webkit-text-stroke:1.5px_var(--color-cream)]'),
            )}
          >
            {item}
          </span>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
            <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="currentColor" />
          </svg>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={cn('group overflow-hidden', className)}>
      <div className="flex w-max group-hover:[animation-play-state:paused]" style={{ animation: `marquee ${speed}s linear infinite` }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
