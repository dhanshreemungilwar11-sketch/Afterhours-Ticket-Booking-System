import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';
import LoadingSpinner from './LoadingSpinner';

const VARIANTS = {
  primary: 'bg-flare text-ink hover:bg-flare-hot disabled:bg-dusk-line disabled:text-smoke',
  secondary:
    'border border-dusk-line bg-dusk text-ivory hover:border-smoke disabled:text-smoke disabled:hover:border-dusk-line',
  ink: 'bg-ink text-ivory hover:bg-ink/85 disabled:bg-ink/30 disabled:text-ivory/70',
  ghost: 'text-ivory hover:bg-dusk disabled:text-smoke',
  danger: 'bg-stop text-ink hover:bg-stop/85 disabled:bg-dusk-line disabled:text-smoke',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-[0.95rem]',
  lg: 'h-13 px-7 text-base',
};

/**
 * One button for the whole app. Pass `to` to render a router Link instead.
 * `loading` disables the button and shows a spinner, which also stops
 * accidental double submissions.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  to,
  className,
  children,
  type = 'button',
  ...rest
}) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors',
    'disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <LoadingSpinner size="sm" />}
      {children}
    </button>
  );
}
