import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';
import LoadingSpinner from './LoadingSpinner';

/*
  Variants:
    primary  festival orange, the main action on a page (ink text: white on orange fails contrast)
    lime     acid lime, highlight actions
    violet   electric violet (white text)
    ink      dark button, for cream / light surfaces
    secondary / outline  quiet button on dark surfaces
    outlineDark          quiet button on cream surfaces
    ghost    text-only
    danger   destructive confirmation
*/
const VARIANTS = {
  primary: 'bg-orange text-ink hover:bg-orange-hot shadow-[0_6px_0_-1px_rgba(17,17,38,0.35)]',
  lime: 'bg-lime text-ink hover:brightness-105 shadow-[0_6px_0_-1px_rgba(17,17,38,0.35)]',
  violet: 'bg-violet text-white hover:bg-violet-deep',
  ink: 'bg-ink text-cream hover:bg-ink-raised',
  secondary: 'border-[1.5px] border-ink-line bg-ink-raised text-cream hover:border-ink-muted',
  outline: 'border-[1.5px] border-cream/40 text-cream hover:border-cream hover:bg-cream/5',
  outlineDark: 'border-[1.5px] border-ink/25 text-ink hover:border-ink hover:bg-ink/5',
  ghost: 'text-current hover:bg-current/10',
  danger: 'bg-danger text-ink hover:brightness-110',
};

const SIZES = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[0.95rem]',
  lg: 'h-14 px-7 text-base',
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
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap',
    'transition-[transform,background-color,border-color,filter,box-shadow] duration-200 ease-out',
    'hover:-translate-y-0.5 active:translate-y-0',
    'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 disabled:shadow-none',
    VARIANTS[variant] ?? VARIANTS.primary,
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
