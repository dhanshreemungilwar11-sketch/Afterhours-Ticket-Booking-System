import { httpClient } from './httpClient';

/**
 * Upcoming events (the API returns up to 50 per page by default).
 * Admins can pass includePast to see everything; the overview asks for the maximum page size.
 */
export async function listEvents({ includePast = false } = {}) {
  const { data } = await httpClient.get('/events', { params: includePast ? { includePast: true, limit: 100 } : undefined });
  return data;
}

/** Drops empty values so the URL only carries filters the user actually set. */
function cleanParams(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== ''),
  );
}

export function hasActiveFilters(filters) {
  return Object.keys(cleanParams(filters)).length > 0;
}

/**
 * The filters as API query params. Picked dates ("2026-12-20") become the
 * start and end of that day in the user's own time zone, sent as UTC ISO
 * strings, so "events on the 20th" means the 20th where the user is.
 */
export function toSearchParams(filters) {
  const params = cleanParams(filters);
  if (params.from) params.from = new Date(`${params.from}T00:00:00`).toISOString();
  if (params.to) params.to = new Date(`${params.to}T23:59:59.999`).toISOString();
  return params;
}

/** Search by name (q), venue, category, date range (from/to) and price range (minPrice/maxPrice). */
export async function searchEvents(filters) {
  const { data } = await httpClient.get('/events/search', { params: toSearchParams(filters) });
  return data;
}

export async function getEvent(id) {
  const { data } = await httpClient.get(`/events/${id}`);
  return data;
}

export async function createEvent(event) {
  const { data } = await httpClient.post('/events', event);
  return data;
}

export async function updateEvent(id, event) {
  const { data } = await httpClient.put(`/events/${id}`, event);
  return data;
}

export async function deleteEvent(id) {
  await httpClient.delete(`/events/${id}`);
}

export async function addSeats(id, seats) {
  const { data } = await httpClient.post(`/events/${id}/add-seats`, { seats });
  return data;
}
