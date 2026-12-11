import { CATEGORIES, cn } from '../../utils/format';

/** All / Concerts / Conferences / Sports / Theatre, as toggle buttons. */
export default function CategoryTabs({ value, onChange }) {
  const options = [{ value: '', label: 'All' }, ...CATEGORIES];
  return (
    <div role="group" aria-label="Filter by category" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
              active ? 'border-ivory bg-ivory text-ink' : 'border-dusk-line text-smoke hover:border-smoke hover:text-ivory',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
