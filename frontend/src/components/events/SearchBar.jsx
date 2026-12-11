import { Search } from 'lucide-react';
import LoadingSpinner from '../ui/LoadingSpinner';

/** The big search field. Shows a spinner while a search is in flight. */
export default function SearchBar({ value, onChange, onSubmit, loading = false, placeholder = 'Search events by name', label = 'Search events' }) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
      className="relative"
    >
      <label htmlFor="event-search" className="sr-only">
        {label}
      </label>
      <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-smoke" aria-hidden="true" />
      <input
        id="event-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="field h-14 rounded-full pl-12 pr-12 text-base"
        autoComplete="off"
      />
      {loading && (
        <span className="absolute right-5 top-1/2 -translate-y-1/2 text-flare">
          <LoadingSpinner size="sm" />
          <span className="sr-only">Searching</span>
        </span>
      )}
    </form>
  );
}
