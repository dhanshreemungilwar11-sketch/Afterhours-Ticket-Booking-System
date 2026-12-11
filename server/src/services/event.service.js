const eventRepository = require('../repositories/event.repository');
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

module.exports = { listEvents, searchEvents, getEvent };
