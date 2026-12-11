const { withTransaction } = require('../config/database');
const eventRepository = require('../repositories/event.repository');
const bookingRepository = require('../repositories/booking.repository');
const ApiError = require('../utils/ApiError');
const { toBoundary } = require('../validators/event.validator');

const DEFAULT_LIMIT = 50;

function pageMeta({ page, limit, total }) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function listEvents({ user, page = 1, limit = DEFAULT_LIMIT, includePast = false }) {
  if (includePast && user.role !== 'admin') throw ApiError.forbidden('Only administrators can see past events.');
  const { events, total } = await eventRepository.list({ page, limit, includePast, now: new Date() });
  return { events, meta: pageMeta({ page, limit, total }) };
}

async function searchEvents({ q, venue, category, from, to, minPrice, maxPrice, page = 1, limit = DEFAULT_LIMIT }) {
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
    now: new Date(),
  });
  return { events, meta: pageMeta({ page, limit, total }) };
}

async function getEvent(id) {
  const event = await eventRepository.findById(id);
  if (!event) throw ApiError.notFound('This event doesn’t exist or was removed.');
  return event;
}

const codeTaken = (code) =>
  ApiError.conflict('EVENT_CODE_TAKEN', `An event with the code ${code} already exists. Choose a different code.`);
const notFound = () => ApiError.notFound('This event doesn’t exist or was removed.');
const hasStarted = (event) => new Date(event.dateTime) <= new Date();

async function createEvent(details) {
  if (await eventRepository.isCodeTaken(details.eventCode)) throw codeTaken(details.eventCode);
  try {
    const id = await eventRepository.insert(details);
    return eventRepository.findById(id);
  } catch (error) {
    // Two admins creating the same code at once: the UNIQUE key stops the second.
    if (error.code === 'ER_DUP_ENTRY') throw codeTaken(details.eventCode);
    throw error;
  }
}

/*
  Admin writes run in a transaction that first locks the event row
  (SELECT ... FOR UPDATE). A booking for the same event locks the same row,
  so the two can never interleave: e.g. a delete can't slip in between a
  booking's seat check and its insert.
*/

async function updateEvent(id, details) {
  try {
    return await withTransaction(async (connection) => {
      const event = await eventRepository.findById(id, { connection, forUpdate: true });
      if (!event) throw notFound();
      if (hasStarted(event)) throw ApiError.conflict('EVENT_STARTED', 'This event has already started, so it can’t be edited.');
      if (await eventRepository.isCodeTaken(details.eventCode, { exceptId: id, connection })) throw codeTaken(details.eventCode);
      await eventRepository.updateDetails(id, details, { connection });
      return eventRepository.findById(id, { connection });
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw codeTaken(details.eventCode);
    throw error;
  }
}

/*
  Delete policy:
  - confirmed bookings exist  -> 409, nothing changes (customers hold tickets)
  - otherwise                 -> soft delete: hidden everywhere, but the row
                                 stays so cancelled bookings keep their event
*/
async function deleteEvent(id) {
  return withTransaction(async (connection) => {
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

async function addSeats(id, seats) {
  return withTransaction(async (connection) => {
    const event = await eventRepository.findById(id, { connection, forUpdate: true });
    if (!event) throw notFound();
    if (hasStarted(event)) throw ApiError.conflict('EVENT_STARTED', 'This event has already started, so seats can’t be added.');
    await eventRepository.addSeats(id, seats, { connection });
    return eventRepository.findById(id, { connection });
  });
}

module.exports = { listEvents, searchEvents, getEvent, createEvent, updateEvent, deleteEvent, addSeats };
