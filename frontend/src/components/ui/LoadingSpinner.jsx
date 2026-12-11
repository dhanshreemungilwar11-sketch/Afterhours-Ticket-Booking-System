import { cn } from '../../utils/format';

const SIZE = { sm: 'size-4 border-2', md: 'size-6 border-2', lg: 'size-10 border-3' };

export default function LoadingSpinner({ size = 'md', label, className }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)} role={label ? 'status' : undefined}>
      <span
        aria-hidden="true"
        className={cn('animate-spin rounded-full border-current border-r-transparent', SIZE[size])}
      />
      {label && <span className="text-sm text-smoke">{label}</span>}
    </span>
  );
}
