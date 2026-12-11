const ApiError = require('./ApiError');

/** Route ids must be positive whole numbers. Anything else can't match a row, so it's a 404. */
function parseId(value, message = 'Not found.') {
  if (!/^\d+$/.test(String(value)) || Number(value) < 1) throw ApiError.notFound(message);
  return Number(value);
}

module.exports = { parseId };
