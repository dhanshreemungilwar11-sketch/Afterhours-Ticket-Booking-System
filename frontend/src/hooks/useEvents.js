import { hasActiveFilters, listEvents, searchEvents } from '../services/eventService';
import { useApi } from './useApi';
import { useDebounce } from './useDebounce';

/**
 * Upcoming events for the given filters. With no filters it calls
 * GET /api/events; with any filter it calls GET /api/events/search.
 * Text filters are debounced so typing doesn't fire a request per key.
 */
export function useEvents(filters = {}) {
  const debounced = useDebounce(filters, 350);
  const key = JSON.stringify(debounced);
  const searching = hasActiveFilters(debounced);

  const result = useApi(() => (searching ? searchEvents(debounced) : listEvents()), [key]);
  const pending = key !== JSON.stringify(filters); // user typed, debounce not finished yet

  return { ...result, events: result.data ?? [], searching, loading: result.loading || pending };
}
