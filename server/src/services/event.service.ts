import { withTransaction } from '../config/database';
import * as eventRepository from '../repositories/event.repository';
import * as bookingRepository from '../repositories/booking.repository';
import ApiError from '../utils/ApiError';
import { toBoundary } from '../validators/event.validator';
import { hasStarted } from '../utils/time';
import { isDuplicateKey } from '../utils/dbErrors';
import type { Category, Event, EventDetails, EventSort, NewEvent, PageMeta, PublicUser } from '../types/models';

const DEFAULT_LIMIT = 50;

function pageMeta({ page, limit, total }: { page: number; limit: number; total: number }): PageMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function listEvents({
  user,
  page = 1,
  limit = DEFAULT_LIMIT,
  sort = 'date',
  includePast = false,
}: {
  user: PublicUser;
  page?: number;
  limit?: number;
  sort?: EventSort;
  includePast?: boolean;
}): Promise<{ events: Event[]; meta: PageMeta }> {
  if (includePast && user.role !== 'admin') throw ApiError.forbidden('Only administrators can see past events.');
  const { events, total } = await eventRepository.list({ page, limit, sort, includePast, now: new Date() });
  return { events, meta: pageMeta({ page, limit, total }) };
}

export interface SearchQuery {
  q?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
  sort?: EventSort;
}

export async function searchEvents({
  q,
  venue,
  category,
  from,
  to,
  minPrice,
  maxPrice,
  page = 1,
  limit = DEFAULT_LIMIT,
  sort = 'date',
}: SearchQuery): Promise<{ events: Event[]; meta: PageMeta }> {
  const { events, total } = await eventRepository.search({
    q,
    venue,
    category,
    from: from ? toBoundary(from, 'start') : undefined,
    to: to ? toBoundary(to, 'end') : undefined,
    minPrice,
    maxPrice,
    page,
    limit,
    sort,
    now: new Date(),
  });
  return { events, meta: pageMeta({ page, limit, total }) };
}

const notFound = () => ApiError.notFound('This event doesn’t exist or was removed.');
const codeTaken = (code: string) =>
  ApiError.conflict('EVENT_CODE_TAKEN', `An event with the code ${code} already exists. Choose a different code.`);

export async function getEvent(id: number): Promise<Event> {
  const event = await eventRepository.findById(id);
  if (!event) throw notFound();
  return event;
}

/** Re-reads a row we just wrote. It can only be missing if something is badly wrong. */
function mustExist(event: Event | null): Event {
  if (!event) throw new Error('Event disappeared during the transaction.');
  return event;
}

export async function createEvent(details: NewEvent): Promise<Event> {
  if (await eventRepository.isCodeTaken(details.eventCode)) throw codeTaken(details.eventCode);
  try {
    const id = await eventRepository.insert(details);
    return mustExist(await eventRepository.findById(id));
  } catch (error) {
    // Two admins creating the same code at once: the UNIQUE key stops the second.
    if (isDuplicateKey(error)) throw codeTaken(details.eventCode);
    throw error;
  }
}

/*
  Admin writes run in a transaction that first locks the event row
  (SELECT ... FOR UPDATE). A booking for the same event locks the same row,
  so the two can never interleave: e.g. a delete can't slip in between a
  booking's seat check and its insert.
*/

export async function updateEvent(id: number, details: EventDetails): Promise<Event> {
  try {
    return await withTransaction(async (connection) => {
      const event = await eventRepository.findById(id, { connection, forUpdate: true });
      if (!event) throw notFound();
      if (hasStarted(event.dateTime)) throw ApiError.conflict('EVENT_STARTED', 'This event has already started, so it can’t be edited.');
      if (await eventRepository.isCodeTaken(details.eventCode, { exceptId: id, connection })) throw codeTaken(details.eventCode);
      await eventRepository.updateDetails(id, details, { connection });
      return mustExist(await eventRepository.findById(id, { connection }));
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw codeTaken(details.eventCode);
    throw error;
  }
}

/*
  Delete policy:
  - confirmed bookings exist  -> 409, nothing changes (customers hold tickets)
  - otherwise                 -> soft delete: hidden everywhere, but the row
                                 stays so cancelled bookings keep their event
*/
export async function deleteEvent(id: number): Promise<void> {
  await withTransaction(async (connection) => {
    const event = await eventRepository.findById(id, { connection, forUpdate: true });
    if (!event) throw notFound();
    const confirmed = await bookingRepository.countConfirmedForEvent(id, { connection });
    if (confirmed > 0) {
      throw ApiError.conflict(
        'EVENT_HAS_BOOKINGS',
        `This event has ${confirmed} confirmed booking${confirmed === 1 ? '' : 's'}. They must be cancelled before it can be deleted.`,
      );
    }
    await eventRepository.softDelete(id, { connection });
  });
}

export async function addSeats(id: number, seats: number): Promise<Event> {
  return withTransaction(async (connection) => {
    const event = await eventRepository.findById(id, { connection, forUpdate: true });
    if (!event) throw notFound();
    if (hasStarted(event.dateTime)) throw ApiError.conflict('EVENT_STARTED', 'This event has already started, so seats can’t be added.');
    await eventRepository.addSeats(id, seats, { connection });
    return mustExist(await eventRepository.findById(id, { connection }));
  });
}
