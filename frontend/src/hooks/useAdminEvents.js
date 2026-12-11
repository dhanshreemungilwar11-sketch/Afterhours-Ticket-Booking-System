import { listEvents } from '../services/eventService';
import { useApi } from './useApi';

/** Every event, past ones included. Admin-only on the backend. */
export function useAdminEvents() {
  const { data, ...rest } = useApi(() => listEvents({ includePast: true }), []);
  return { events: data ?? [], ...rest };
}
