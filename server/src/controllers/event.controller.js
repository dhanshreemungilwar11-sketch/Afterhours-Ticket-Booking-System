const { matchedData } = require('express-validator');
const eventService = require('../services/event.service');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/ids');

const NOT_FOUND = 'This event doesn’t exist or was removed.';

async function list(req, res) {
  const { page, limit, includePast } = matchedData(req, { locations: ['query'] });
  const { events, meta } = await eventService.listEvents({ user: req.user, page, limit, includePast: includePast === 'true' });
  return sendSuccess(res, { message: 'Events loaded', data: events, meta });
}

async function search(req, res) {
  // matchedData: only the validated, sanitised filters, never anything extra from the URL.
  const filters = matchedData(req, { locations: ['query'] });
  const { events, meta } = await eventService.searchEvents(filters);
  return sendSuccess(res, { message: 'Search results', data: events, meta });
}

async function getOne(req, res) {
  const event = await eventService.getEvent(parseId(req.params.id, NOT_FOUND));
  return sendSuccess(res, { message: 'Event loaded', data: event });
}

module.exports = { list, search, getOne, NOT_FOUND };
