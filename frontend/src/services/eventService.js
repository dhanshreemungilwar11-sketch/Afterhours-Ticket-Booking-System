import { httpClient } from './httpClient';

/** Upcoming events. Admins can pass includePast to see everything. */
export async function listEvents({ includePast = false } = {}) {
  const { data } = await httpClient.get('/events', { params: includePast ? { includePast: true } : undefined });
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

/** Search by name (q), venue, category, date range (from/to) and price range (minPrice/maxPrice). */
export async function searchEvents(filters) {
  const { data } = await httpClient.get('/events/search', { params: cleanParams(filters) });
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
