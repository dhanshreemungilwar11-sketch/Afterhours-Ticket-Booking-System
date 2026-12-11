import { Minus, Plus } from 'lucide-react';

/**
 * Ticket quantity control: − / number / +. The field also accepts typing,
 * so the parent validates whatever ends up in it.
 */
export default function TicketStepper({ value, onChange, max, disabled, error, id = 'ticket-count' }) {
  const current = Number.parseInt(value, 10);
  const safe = Number.isNaN(current) ? 0 : current;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        Tickets
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(String(Math.max(1, safe - 1)))}
          disabled={disabled || safe <= 1}
          className="flex size-11 items-center justify-center rounded-full border border-current/25 disabled:opacity-30"
          aria-label="Remove one ticket"
        >
          <Minus size={18} />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-20 rounded-xl border border-current/25 bg-transparent text-center font-display text-2xl font-extrabold [appearance:textfield] focus-visible:border-flare focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => onChange(String(Math.min(max, safe + 1)))}
          disabled={disabled || safe >= max}
          className="flex size-11 items-center justify-center rounded-full border border-current/25 disabled:opacity-30"
          aria-label="Add one ticket"
        >
          <Plus size={18} />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-[#c2341b]">
          {error}
        </p>
      )}
    </div>
  );
}
