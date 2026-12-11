import { cn } from '../../utils/format';

const TONES = {
  go: 'bg-go/15 text-go',
  amber: 'bg-amber/15 text-amber',
  stop: 'bg-stop/15 text-stop',
  muted: 'bg-smoke/15 text-smoke',
  ink: 'bg-ink/10 text-ink',
  inkStop: 'bg-stop/15 text-[#b3261e]',
  inkGo: 'bg-go/20 text-[#17694a]',
  inkAmber: 'bg-amber/25 text-[#8a5a00]',
};

/** Small coloured pill. The dot means the meaning never relies on colour alone: the label is always text. */
export default function StatusBadge({ tone = 'muted', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
