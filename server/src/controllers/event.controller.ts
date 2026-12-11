import type { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import * as eventService from '../services/event.service';
import { sendSuccess } from '../utils/response';
import { parseId } from '../utils/ids';
import { requireUser } from './requireUser';
import type { EventDetails, EventSort, NewEvent } from '../types/models';

const NOT_FOUND = 'This event doesn’t exist or was removed.';

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit, sort, includePast } = matchedData(req, { locations: ['query'] }) as {
    page?: number;
    limit?: number;
    sort?: EventSort;
    includePast?: string;
  };
  const { events, meta } = await eventService.listEvents({ user: requireUser(req), page, limit, sort, includePast: includePast === 'true' });
  sendSuccess(res, { message: 'Events loaded', data: events, meta });
}

export async function search(req: Request, res: Response): Promise<void> {
  // matchedData: only the validated, sanitised filters, never anything extra from the URL.
  const filters = matchedData(req, { locations: ['query'] }) as eventService.SearchQuery;
  const { events, meta } = await eventService.searchEvents(filters);
  sendSuccess(res, { message: 'Search results', data: events, meta });
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const event = await eventService.getEvent(parseId(req.params.id, NOT_FOUND));
  sendSuccess(res, { message: 'Event loaded', data: event });
}

// matchedData(req) returns only the fields listed in the validator, already
// trimmed and normalised. Anything else in the body (id, totalSeats, role...)
// is dropped here, which is what protects against mass assignment.

export async function create(req: Request, res: Response): Promise<void> {
  const event = await eventService.createEvent(matchedData(req, { locations: ['body'] }) as NewEvent);
  sendSuccess(res, { status: 201, message: 'Event created', data: event });
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id, NOT_FOUND);
  const event = await eventService.updateEvent(id, matchedData(req, { locations: ['body'] }) as EventDetails);
  sendSuccess(res, { message: 'Event updated', data: event });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await eventService.deleteEvent(parseId(req.params.id, NOT_FOUND));
  sendSuccess(res, { message: 'Event deleted', data: null });
}

export async function addSeats(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id, NOT_FOUND);
  const { seats } = matchedData(req, { locations: ['body'] }) as { seats: number };
  const event = await eventService.addSeats(id, seats);
  sendSuccess(res, { message: `Added ${seats} seats`, data: event });
}
