import ApiError from './ApiError';

/** Route ids must be positive whole numbers. Anything else can't match a row, so it's a 404. */
export function parseId(value: unknown, message = 'Not found.'): number {
  if (!/^\d+$/.test(String(value)) || Number(value) < 1) throw ApiError.notFound(message);
  return Number(value);
}
