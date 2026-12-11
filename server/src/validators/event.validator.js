const { query } = require('express-validator');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** "2099-03-15" -> start or end of that UTC day; full ISO date-times are used as they are. */
function toBoundary(value, edge) {
  if (DATE_ONLY.test(value)) return new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`);
  return new Date(value);
}

const paginationRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a whole number of 1 or more.').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be a whole number from 1 to 100.').toInt(),
];

const listRules = [
  ...paginationRules,
  query('includePast').optional().isIn(['true', 'false']).withMessage('includePast must be true or false.'),
];

const textFilter = (field, label) =>
  query(field).optional().isString().trim().isLength({ max: 150 }).withMessage(`${label} is too long.`);

const priceFilter = (field) =>
  query(field).optional().isFloat({ min: 0 }).withMessage(`${field} must be a number of 0 or more.`).toFloat();

const dateFilter = (field) =>
  query(field)
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${field} must be a date like 2026-12-31 or an ISO date-time.`);

const searchRules = [
  ...paginationRules,
  textFilter('q', 'Search text'),
  textFilter('venue', 'Venue'),
  query('category').optional().isIn(CATEGORIES).withMessage(`category must be one of: ${CATEGORIES.join(', ')}.`),
  dateFilter('from'),
  dateFilter('to')
    .bail()
    .custom((to, { req }) => {
      const from = req.query.from;
      if (from && toBoundary(from, 'start') > toBoundary(to, 'end')) throw new Error('The end date must be on or after the start date.');
      return true;
    }),
  priceFilter('minPrice'),
  priceFilter('maxPrice')
    .bail()
    .custom((max, { req }) => {
      const min = req.query.minPrice;
      if (min !== undefined && Number(min) > Number(max)) throw new Error('maxPrice must be at least minPrice.');
      return true;
    }),
];

module.exports = { CATEGORIES, listRules, searchRules, toBoundary };
