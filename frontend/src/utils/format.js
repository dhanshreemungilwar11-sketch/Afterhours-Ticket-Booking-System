// Display helpers. The API stores dates in UTC; these show them in the
// viewer's local time zone, which is what people expect on a ticket.

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatPrice(amount) {
  return priceFormatter.format(Number(amount) || 0);
}

export function formatDate(iso, options = {}) {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatDateTime(iso) {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** Day and month split apart, for the big date block on a ticket stub. */
export function dateParts(iso) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: d.toLocaleDateString('en-IN', { month: 'short' }),
    weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
  };
}

export const CATEGORIES = [
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function categoryLabel(value) {
  const match = CATEGORIES.find((c) => c.value === value);
  return match ? match.label.replace(/s$/, '') : value;
}

/** Joins class names, skipping falsy values. Keeps JSX conditionals readable. */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

/** ISO date -> the 'YYYY-MM-DD' and 'HH:mm' values a date/time input expects, in local time. */
export function toDateInputs(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}
