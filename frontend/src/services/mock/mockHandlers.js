/*
  DEVELOPMENT MOCK of the REST API in docs/API_CONTRACT.md.
  It applies the same business rules the real backend must apply, so the UI
  behaves the same way before and after the switch to VITE_API_MODE=live.
*/
import { getDb, nextId, persist } from './mockDb';

const TOKEN_TTL_SECONDS = 2 * 60 * 60;

export class MockHttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const fail = (status, code, message) => {
  throw new MockHttpError(status, code, message);
};

// ---------- helpers ----------

function base64Url(value) {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function issueToken(user) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  return `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url({ sub: user.id, role: user.role, exp })}.mock-signature`;
}

function publicUser({ id, name, email, role }) {
  return { id, name, email, role };
}

function authenticate(headers) {
  const header = headers?.Authorization || headers?.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) fail(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp * 1000 <= Date.now()) fail(401, 'UNAUTHENTICATED', 'Your session has expired. Please log in again.');
    const user = getDb().users.find((u) => u.id === payload.sub);
    if (!user) fail(401, 'UNAUTHENTICATED', 'Please log in to continue.');
    return user;
  } catch (error) {
    if (error instanceof MockHttpError) throw error;
    return fail(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  }
}

function requireAdmin(user) {
  if (user.role !== 'admin') fail(403, 'FORBIDDEN', 'Only administrators can do this.');
}

const isWholeNumber = (value) => typeof value === 'number' && Number.isInteger(value);
const hasStarted = (event) => new Date(event.dateTime).getTime() <= Date.now();
const normaliseCode = (code) => String(code ?? '').trim().toUpperCase();

function findEvent(id) {
  const event = getDb().events.find((e) => e.id === id && !e.deletedAt);
  if (!event) fail(404, 'NOT_FOUND', 'This event doesn’t exist or was removed.');
  return event;
}

function bookingView(booking) {
  const { userId, eventId, ...rest } = booking;
  const { deletedAt, ...event } = getDb().events.find((e) => e.id === eventId);
  return { ...rest, event };
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const SORTS = ['date', 'price_asc', 'price_desc'];

/** Same rules as the API: optional https URL (max 500) and optional description (max 2,000). Blank means null. */
function cleanMedia(body) {
  const { imageUrl, description } = body ?? {};
  let url = null;
  if (imageUrl) {
    if (typeof imageUrl !== 'string') fail(422, 'VALIDATION_ERROR', 'Image URL must be text.');
    url = imageUrl.trim();
    if (url.length > 500) fail(422, 'VALIDATION_ERROR', 'Image URL must be at most 500 characters.');
    let parsed = null;
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    if (!parsed || parsed.protocol !== 'https:') fail(422, 'VALIDATION_ERROR', 'Image URL must be a full https:// link.');
  }
  let text = null;
  if (description) {
    if (typeof description !== 'string') fail(422, 'VALIDATION_ERROR', 'Description must be text.');
    text = description.trim();
    if (text.length > 2000) fail(422, 'VALIDATION_ERROR', 'Description must be at most 2,000 characters.');
    if (text === '') text = null;
  }
  return { imageUrl: url, description: text };
}

function validateEventBody(body, { isEdit }) {
  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = body ?? {};
  if (!normaliseCode(eventCode)) fail(422, 'VALIDATION_ERROR', 'Event code is required.');
  if (!String(name ?? '').trim()) fail(422, 'VALIDATION_ERROR', 'Event name is required.');
  if (!String(venue ?? '').trim()) fail(422, 'VALIDATION_ERROR', 'Venue is required.');
  if (!CATEGORIES.includes(category)) fail(422, 'VALIDATION_ERROR', 'Category must be concert, conference, sports or theatre.');
  if (!dateTime || Number.isNaN(Date.parse(dateTime))) fail(422, 'VALIDATION_ERROR', 'A valid date and time is required.');
  if (new Date(dateTime).getTime() <= Date.now()) fail(422, 'VALIDATION_ERROR', 'The event must be in the future.');
  if (typeof ticketPrice !== 'number' || ticketPrice < 0) fail(422, 'VALIDATION_ERROR', 'Ticket price must be 0 or more.');
  if (isEdit) {
    if (['seatsAvailable', 'totalSeats', 'availableSeats'].some((field) => field in (body ?? {}))) {
      fail(422, 'VALIDATION_ERROR', 'Seats can’t be changed here. Use Add seats instead.');
    }
  } else if (!isWholeNumber(seatsAvailable) || seatsAvailable < 1) {
    fail(422, 'VALIDATION_ERROR', 'A new event needs at least 1 seat.');
  }
}

function assertCodeIsFree(code, exceptId) {
  const taken = getDb().events.some((e) => e.id !== exceptId && normaliseCode(e.eventCode) === code);
  if (taken) fail(409, 'EVENT_CODE_TAKEN', `An event with the code ${code} already exists. Choose a different code.`);
}

function sortByDate(events) {
  return [...events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
}

/** date (default), price_asc or price_desc; ties always fall back to date, as in the API. */
function sortEvents(events, sort = 'date') {
  if (!SORTS.includes(sort)) fail(422, 'VALIDATION_ERROR', `sort must be one of: ${SORTS.join(', ')}.`);
  const byDate = sortByDate(events);
  if (sort === 'date') return byDate;
  const direction = sort === 'price_asc' ? 1 : -1;
  return [...byDate].sort((a, b) => direction * (a.ticketPrice - b.ticketPrice));
}

/** Same pagination as the real API: page / limit (default 50, max 100) with meta. */
function paginate(events, params = {}) {
  const page = params.page === undefined ? 1 : Number(params.page);
  const limit = params.limit === undefined ? 50 : Number(params.limit);
  if (!Number.isInteger(page) || page < 1) fail(422, 'VALIDATION_ERROR', 'page must be a whole number of 1 or more.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) fail(422, 'VALIDATION_ERROR', 'limit must be a whole number from 1 to 100.');
  const sorted = sortEvents(events, params.sort);
  return {
    status: 200,
    data: sorted.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total: sorted.length, totalPages: Math.ceil(sorted.length / limit) },
  };
}

function randomRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let ref = 'AH-';
  for (let i = 0; i < 6; i += 1) ref += alphabet[Math.floor(Math.random() * alphabet.length)];
  return ref;
}

// ---------- handlers ----------

function register({ body }) {
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (name.length < 2) fail(422, 'VALIDATION_ERROR', 'Enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(422, 'VALIDATION_ERROR', 'Enter a valid email address.');
  if (password.length < 8) fail(422, 'VALIDATION_ERROR', 'Password must be at least 8 characters.');

  const db = getDb();
  if (db.users.some((u) => u.email === email)) fail(409, 'EMAIL_TAKEN', 'An account with this email already exists. Log in instead.');

  // Any "role" in the body is ignored on purpose: nobody can sign up as an admin.
  const user = { id: nextId('u'), name, email, password, role: 'customer' };
  db.users.push(user);
  persist();
  return { status: 201, data: { token: issueToken(user), user: publicUser(user) } };
}

function login({ body }) {
  const email = String(body?.email ?? '').trim().toLowerCase();
  const user = getDb().users.find((u) => u.email === email);
  // Same message for unknown email and wrong password, so emails can't be probed.
  if (!user || user.password !== body?.password) fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  return { status: 200, data: { token: issueToken(user), user: publicUser(user) } };
}

function listEvents({ headers, params }) {
  const user = authenticate(headers);
  const includePast = String(params?.includePast) === 'true';
  if (includePast) requireAdmin(user);
  const visible = getDb().events.filter((e) => !e.deletedAt);
  const events = includePast ? visible : visible.filter((e) => !hasStarted(e));
  return paginate(events, params);
}

function searchEvents({ headers, params = {} }) {
  authenticate(headers);
  const { q, venue, category, from, to, minPrice, maxPrice } = params;

  const min = minPrice !== undefined ? Number(minPrice) : undefined;
  const max = maxPrice !== undefined ? Number(maxPrice) : undefined;
  if ([min, max].some((n) => n !== undefined && (Number.isNaN(n) || n < 0))) {
    fail(422, 'VALIDATION_ERROR', 'Prices must be numbers of 0 or more.');
  }
  if (min !== undefined && max !== undefined && min > max) {
    fail(422, 'VALIDATION_ERROR', 'Minimum price can’t be more than maximum price.');
  }
  // Dates arrive as ISO date-times (the frontend sends local-day bounds). Plain YYYY-MM-DD is a UTC day, as in the API.
  const toBound = (value, edge) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`) : new Date(value);
  const fromDate = from ? toBound(from, 'start') : null;
  const toDate = to ? toBound(to, 'end') : null;
  if ([fromDate, toDate].some((d) => d && Number.isNaN(d.getTime()))) fail(422, 'VALIDATION_ERROR', 'Dates must be valid.');
  if (fromDate && toDate && fromDate > toDate) fail(422, 'VALIDATION_ERROR', 'The end date must be on or after the start date.');
  if (category && !CATEGORIES.includes(category)) fail(422, 'VALIDATION_ERROR', 'Unknown category.');

  const contains = (text, part) => text.toLowerCase().includes(String(part).trim().toLowerCase());

  const results = getDb().events.filter((e) => {
    if (e.deletedAt || hasStarted(e)) return false;
    if (q && !contains(e.name, q)) return false;
    if (venue && !contains(e.venue, venue)) return false;
    if (category && e.category !== category) return false;
    if (fromDate && new Date(e.dateTime) < fromDate) return false;
    if (toDate && new Date(e.dateTime) > toDate) return false;
    if (min !== undefined && e.ticketPrice < min) return false;
    if (max !== undefined && e.ticketPrice > max) return false;
    return true;
  });
  return paginate(results, params);
}

function getEvent({ headers, id }) {
  authenticate(headers);
  const { deletedAt, ...event } = findEvent(id);
  return { status: 200, data: event };
}

function createEvent({ headers, body }) {
  requireAdmin(authenticate(headers));
  validateEventBody(body, { isEdit: false });
  const code = normaliseCode(body.eventCode);
  assertCodeIsFree(code);
  const event = {
    id: nextId('ev'),
    eventCode: code,
    name: body.name.trim(),
    venue: body.venue.trim(),
    category: body.category,
    dateTime: new Date(body.dateTime).toISOString(),
    ticketPrice: body.ticketPrice,
    totalSeats: body.seatsAvailable,
    seatsAvailable: body.seatsAvailable,
    ...cleanMedia(body),
  };
  getDb().events.push(event);
  persist();
  return { status: 201, data: event };
}

function updateEvent({ headers, id, body }) {
  requireAdmin(authenticate(headers));
  const event = findEvent(id);
  if (hasStarted(event)) fail(409, 'EVENT_STARTED', 'This event has already started, so it can’t be edited.');
  validateEventBody(body, { isEdit: true });
  const code = normaliseCode(body.eventCode);
  assertCodeIsFree(code, id); // keeping its own code is fine
  Object.assign(event, {
    eventCode: code,
    name: body.name.trim(),
    venue: body.venue.trim(),
    category: body.category,
    dateTime: new Date(body.dateTime).toISOString(),
    ticketPrice: body.ticketPrice,
    ...cleanMedia(body),
  });
  persist();
  return { status: 200, data: { ...event } };
}

function deleteEvent({ headers, id }) {
  requireAdmin(authenticate(headers));
  findEvent(id);
  const db = getDb();
  const activeBookings = db.bookings.filter((b) => b.eventId === id && b.status === 'confirmed').length;
  if (activeBookings > 0) {
    fail(409, 'EVENT_HAS_BOOKINGS', `This event has ${activeBookings} confirmed booking${activeBookings === 1 ? '' : 's'}. They must be cancelled before it can be deleted.`);
  }
  // Soft delete, like the API: cancelled bookings keep their event in the history.
  db.events.find((e) => e.id === id).deletedAt = new Date().toISOString();
  persist();
  return { status: 200, data: null };
}

function addSeats({ headers, id, body }) {
  requireAdmin(authenticate(headers));
  const event = findEvent(id);
  if (hasStarted(event)) fail(409, 'EVENT_STARTED', 'This event has already started, so seats can’t be added.');
  const seats = body?.seats;
  if (!isWholeNumber(seats) || seats < 1) fail(422, 'VALIDATION_ERROR', 'Seats to add must be a whole number of at least 1.');
  event.seatsAvailable += seats;
  event.totalSeats += seats;
  persist();
  return { status: 200, data: { ...event } };
}

function book({ headers, id, body }) {
  const user = authenticate(headers);
  const event = findEvent(id);
  const tickets = body?.tickets;

  // Every check runs before anything changes, so a rejected request never touches seatsAvailable.
  if (!isWholeNumber(tickets)) fail(422, 'VALIDATION_ERROR', 'Tickets must be a whole number.');
  if (tickets < 1) fail(422, 'VALIDATION_ERROR', 'Book at least 1 ticket.');
  if (hasStarted(event)) fail(409, 'EVENT_STARTED', 'This event has already started, so it can’t be booked.');
  if (tickets > event.seatsAvailable) {
    fail(409, 'SEATS_UNAVAILABLE', event.seatsAvailable === 0 ? 'This event is sold out.' : `Only ${event.seatsAvailable} seat${event.seatsAvailable === 1 ? ' is' : 's are'} left for this event.`);
  }

  event.seatsAvailable -= tickets;
  const booking = {
    id: nextId('bk'),
    bookingRef: randomRef(),
    userId: user.id,
    eventId: event.id,
    tickets,
    unitPrice: event.ticketPrice, // price snapshot: later price changes don't affect this booking
    totalPrice: Math.round(event.ticketPrice * tickets * 100) / 100,
    status: 'confirmed',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
  };
  getDb().bookings.push(booking);
  persist();
  return { status: 201, data: bookingView(booking) };
}

function myBookings({ headers }) {
  const user = authenticate(headers);
  const mine = getDb()
    .bookings.filter((b) => b.userId === user.id)
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));
  return { status: 200, data: mine.map(bookingView) };
}

function cancel({ headers, id }) {
  const user = authenticate(headers);
  const booking = getDb().bookings.find((b) => b.id === id);
  if (!booking) fail(404, 'NOT_FOUND', 'This booking doesn’t exist.');
  if (booking.userId !== user.id) fail(403, 'FORBIDDEN', 'You can only cancel your own bookings.');
  if (booking.status === 'cancelled') fail(409, 'ALREADY_CANCELLED', 'This booking is already cancelled.');
  const event = findEvent(booking.eventId);
  if (hasStarted(event)) fail(409, 'EVENT_STARTED', 'The event has started, so this booking can no longer be cancelled.');

  booking.status = 'cancelled';
  booking.cancelledAt = new Date().toISOString();
  event.seatsAvailable += booking.tickets;
  persist();
  return { status: 200, data: bookingView(booking) };
}

/** Route table: [method, path pattern, handler]. ":id" captures one path segment. */
export const routes = [
  ['post', '/auth/register', register],
  ['post', '/auth/login', login],
  ['get', '/events/search', searchEvents],
  ['get', '/events', listEvents],
  ['get', '/events/:id', getEvent],
  ['post', '/events', createEvent],
  ['put', '/events/:id', updateEvent],
  ['delete', '/events/:id', deleteEvent],
  ['post', '/events/:id/add-seats', addSeats],
  ['post', '/events/:id/book', book],
  ['get', '/bookings/me', myBookings],
  ['post', '/bookings/:id/cancel', cancel],
];
