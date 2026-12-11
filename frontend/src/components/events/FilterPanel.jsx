import FormInput from '../ui/FormInput';

/**
 * Venue, date range and price range filters. Range problems (min above max,
 * end date before start date) are shown right here, before any request is sent.
 */
export default function FilterPanel({ filters, onChange, errors = {} }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });

  return (
    <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <legend className="sr-only">More filters</legend>
      <FormInput label="Venue" placeholder="e.g. Nagpur" value={filters.venue} onChange={set('venue')} className="lg:col-span-1" />
      <FormInput label="From date" type="date" value={filters.from} onChange={set('from')} />
      <FormInput label="To date" type="date" value={filters.to} onChange={set('to')} min={filters.from || undefined} error={errors.to} />
      <FormInput label="Min price (₹)" type="number" inputMode="decimal" min="0" placeholder="0" value={filters.minPrice} onChange={set('minPrice')} error={errors.minPrice} />
      <FormInput label="Max price (₹)" type="number" inputMode="decimal" min="0" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} error={errors.maxPrice} />
    </fieldset>
  );
}

/** Checks the range filters. Returns { field: message } like the form validators. */
export function validateFilters({ from, to, minPrice, maxPrice }) {
  const errors = {};
  if (minPrice !== '' && Number(minPrice) < 0) errors.minPrice = 'Price can’t be negative.';
  if (maxPrice !== '' && Number(maxPrice) < 0) errors.maxPrice = 'Price can’t be negative.';
  if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
    errors.maxPrice = 'Max price must be at least the min price.';
  }
  if (from && to && from > to) errors.to = 'End date must be on or after the start date.';
  return errors;
}
