import { body, query } from 'express-validator';
import type { Category, EventSort } from '../types/models';

export const CATEGORIES: Category[] = ['concert', 'conference', 'sports', 'theatre'];
export const SORTS: EventSort[] = ['date', 'price_asc', 'price_desc'];
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** "2099-03-15" -> start or end of that UTC day; full ISO date-times are used as they are. */
export function toBoundary(value: string, edge: 'start' | 'end'): Date {
  if (DATE_ONLY.test(value)) return new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`);
  return new Date(value);
}

const paginationRules = [
  query('sort').optional().isIn(SORTS).withMessage(`sort must be one of: ${SORTS.join(', ')}.`),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a whole number of 1 or more.').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be a whole number from 1 to 100.').toInt(),
];

export const listRules = [
  ...paginationRules,
  query('includePast').optional().isIn(['true', 'false']).withMessage('includePast must be true or false.'),
];

const textFilter = (field: string, label: string) =>
  query(field).optional().isString().trim().isLength({ max: 150 }).withMessage(`${label} is too long.`);

const priceFilter = (field: string) =>
  query(field).optional().isFloat({ min: 0 }).withMessage(`${field} must be a number of 0 or more.`).toFloat();

const dateFilter = (field: string) =>
  query(field)
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${field} must be a date like 2026-12-31 or an ISO date-time.`);

export const searchRules = [
  ...paginationRules,
  textFilter('q', 'Search text'),
  textFilter('venue', 'Venue'),
  query('category').optional().isIn(CATEGORIES).withMessage(`category must be one of: ${CATEGORIES.join(', ')}.`),
  dateFilter('from'),
  dateFilter('to')
    .bail()
    .custom((to: string, { req }) => {
      const from = req.query?.from;
      if (typeof from === 'string' && toBoundary(from, 'start') > toBoundary(to, 'end')) {
        throw new Error('The end date must be on or after the start date.');
      }
      return true;
    }),
  priceFilter('minPrice'),
  priceFilter('maxPrice')
    .bail()
    .custom((max: number, { req }) => {
      const min = req.query?.minPrice;
      if (min !== undefined && Number(min) > Number(max)) throw new Error('maxPrice must be at least minPrice.');
      return true;
    }),
];

// ---------- request bodies (admin) ----------

const MAX_PRICE = 9999999.99;
const MAX_SEATS = 100000;

const isWholeNumber = (value: unknown, min: number, max: number): boolean =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** A JSON number >= 0 with at most 2 decimals. Text like "500" is rejected: the client must send a number. */
function isMoney(value: unknown): boolean {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_PRICE) return false;
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

const eventDetailsRules = [
  body('eventCode')
    .exists({ values: 'falsy' })
    .withMessage('Enter an event code.')
    .bail()
    .isString()
    .trim()
    .matches(/^[A-Za-z0-9-]{3,20}$/)
    .withMessage('Event code must be 3–20 letters, numbers or dashes.')
    .customSanitizer((code: string) => code.toUpperCase()),
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Enter the event name.')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Event name must be 2–150 characters.'),
  body('venue')
    .exists({ values: 'falsy' })
    .withMessage('Enter the venue.')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Venue must be 2–200 characters.'),
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}.`),
  body('dateTime')
    .exists({ values: 'falsy' })
    .withMessage('Choose a date and time.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('dateTime must be an ISO date-time, like 2026-12-31T19:30:00.000Z.')
    .bail()
    .custom((value: string) => {
      if (new Date(value) <= new Date()) throw new Error('The event must be in the future.');
      return true;
    }),
  body('ticketPrice').custom(isMoney).withMessage('Ticket price must be a number of 0 or more, with up to 2 decimals.'),
  // Optional. Missing, null or "" means "no photo"; otherwise a secure (https) link only.
  body('imageUrl')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Image URL must be text.')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Image URL must be at most 500 characters.')
    .bail()
    .isURL({ protocols: ['https'], require_protocol: true, require_valid_protocol: true })
    .withMessage('Image URL must be a full https:// link.'),
  // Optional. Blank after trimming counts as no description.
  body('description')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Description must be text.')
    .bail()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be at most 2,000 characters.')
    .customSanitizer((text: string) => (text === '' ? null : text)),
];

export const createEventRules = [
  ...eventDetailsRules,
  body('seatsAvailable')
    .custom((value: unknown) => isWholeNumber(value, 1, MAX_SEATS))
    .withMessage(`A new event needs a whole number of seats from 1 to ${MAX_SEATS}.`),
];

// Seats can't be set on update: total and available seats must stay in step with bookings.
const SEAT_FIELD_MESSAGE = 'Seats can’t be changed here. Use Add seats instead.';
export const updateEventRules = [
  ...eventDetailsRules,
  body('seatsAvailable').not().exists().withMessage(SEAT_FIELD_MESSAGE),
  body('totalSeats').not().exists().withMessage(SEAT_FIELD_MESSAGE),
  body('availableSeats').not().exists().withMessage(SEAT_FIELD_MESSAGE),
];

export const addSeatsRules = [
  body('seats')
    .custom((value: unknown) => isWholeNumber(value, 1, MAX_SEATS))
    .withMessage(`Seats to add must be a whole number from 1 to ${MAX_SEATS}.`),
];
