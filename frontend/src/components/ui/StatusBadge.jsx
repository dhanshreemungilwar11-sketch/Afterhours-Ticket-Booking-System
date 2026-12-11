import { cn } from '../../utils/format';

const TONES = {
  go: 'bg-lime text-ink',
  amber: 'bg-warning text-ink',
  stop: 'bg-danger text-ink',
  muted: 'bg-ink-line text-cream',
  ink: 'bg-ink/10 text-ink',
  inkStop: 'bg-danger/20 text-[#a3121a]',
  inkGo: 'bg-lime text-ink',
  inkAmber: 'bg-warning/30 text-[#7a4a00]',
  violet: 'bg-violet text-white',
  pink: 'bg-pink text-ink',
};

/** Small coloured pill. The meaning never relies on colour alone: the label is always text. */
export default function StatusBadge({ tone = 'muted', children, className }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap', TONES[tone], className)}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
