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

// matchedData(req) returns only the fields listed in the validator, already
// trimmed and normalised. Anything else in the body (id, totalSeats, role...)
// is dropped here, which is what protects against mass assignment.

async function create(req, res) {
  const event = await eventService.createEvent(matchedData(req, { locations: ['body'] }));
  return sendSuccess(res, { status: 201, message: 'Event created', data: event });
}

async function update(req, res) {
  const id = parseId(req.params.id, NOT_FOUND);
  const event = await eventService.updateEvent(id, matchedData(req, { locations: ['body'] }));
  return sendSuccess(res, { message: 'Event updated', data: event });
}

async function remove(req, res) {
  await eventService.deleteEvent(parseId(req.params.id, NOT_FOUND));
  return sendSuccess(res, { message: 'Event deleted', data: null });
}

async function addSeats(req, res) {
  const id = parseId(req.params.id, NOT_FOUND);
  const { seats } = matchedData(req, { locations: ['body'] });
  const event = await eventService.addSeats(id, seats);
  return sendSuccess(res, { message: `Added ${seats} seats`, data: event });
}

module.exports = { list, search, getOne, create, update, remove, addSeats, NOT_FOUND };
