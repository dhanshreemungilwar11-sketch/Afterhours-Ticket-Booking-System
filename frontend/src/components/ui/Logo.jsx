import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';

/** The AFTERHOURS wordmark: a crescent-and-star mark (after hours = night) and the name. */
export default function Logo({ to = '/', tone = 'light', className }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="AFTERHOURS home">
      <svg viewBox="0 0 36 36" className="size-9 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="11" fill="#7357ff" />
        <path d="M22.5 8.5a10 10 0 1 0 5 17.6A8 8 0 0 1 22.5 8.5z" fill="#c8f169" />
        <path d="M26 7l.9 2.6L29.5 10.5l-2.6.9L26 14l-.9-2.6-2.6-.9 2.6-.9z" fill="#ff4f8b" />
      </svg>
      <span className={cn('font-display text-[1.05rem] font-extrabold tracking-tight', tone === 'light' ? 'text-cream' : 'text-ink')}>
        AFTERHOURS
      </span>
    </Link>
  );
}
