import { formatPrice } from '../../utils/format';

/** Price × tickets = total. Shows a dash for the total while the count is invalid. */
export default function BookingSummary({ unitPrice, tickets, valid }) {
  const count = valid ? Number(tickets) : 0;
  const total = Math.round(unitPrice * count * 100) / 100;

  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="opacity-70">Price per ticket</dt>
        <dd>{unitPrice === 0 ? 'Free' : formatPrice(unitPrice)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="opacity-70">Tickets</dt>
        <dd>{valid ? `× ${count}` : '–'}</dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-current/15 pt-3">
        <dt className="font-semibold">Total</dt>
        <dd className="font-display text-3xl font-extrabold" aria-live="polite" data-testid="booking-total">
          {valid ? formatPrice(total) : '–'}
        </dd>
      </div>
    </dl>
  );
}
