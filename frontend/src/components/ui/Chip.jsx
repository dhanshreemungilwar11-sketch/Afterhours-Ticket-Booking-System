import { motion } from 'motion/react';
import { cn } from '../../utils/format';

/**
 * A toggle chip (filters, categories). The active background slides between
 * chips of the same `group` using a shared layout animation.
 */
export default function Chip({ active, onClick, children, group = 'chips', activeClass = 'bg-lime text-ink', tone = 'dark' }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'relative isolate shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
        tone === 'dark'
          ? active
            ? 'text-ink'
            : 'border-[1.5px] border-ink-line text-ink-muted hover:border-ink-muted hover:text-cream'
          : active
            ? 'text-ink'
            : 'border-[1.5px] border-ink/15 text-ink-soft hover:border-ink/40 hover:text-ink',
      )}
    >
      {active && (
        <motion.span
          layoutId={`chip-${group}`}
          className={cn('absolute inset-0 -z-10 rounded-full', activeClass)}
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      )}
      {children}
    </button>
  );
}
