/*
  DEVELOPMENT MOCK DATA — not real events.

  Used only when VITE_API_MODE=mock, so the frontend can be built and
  demonstrated before the backend exists. Dates are relative to "now" so the
  demo always has upcoming events. Persisted to localStorage so bookings
  survive a page refresh; "Reset demo data" on the Profile page clears it.
*/

const STORAGE_KEY = 'afterhours.mockdb.v2'; // v2: lowercase roles/statuses, totalSeats, soft delete
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function at(daysFromNow, hour, minute = 0) {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function seed() {
  const events = [
    { id: 'ev_1', eventCode: 'NGP-JAZZ-01', name: 'Midnight Jazz on the Lake', venue: 'Futala Lake Amphitheatre, Nagpur', category: 'concert', dateTime: at(3, 21), ticketPrice: 799, seatsAvailable: 140, totalSeats: 150 },
    { id: 'ev_2', eventCode: 'PUN-DEVCON-26', name: 'DevCon Pune: Shipping AI Products', venue: 'JW Marriott, Pune', category: 'conference', dateTime: at(6, 10), ticketPrice: 1499, seatsAvailable: 12, totalSeats: 200 },
    { id: 'ev_3', eventCode: 'VCA-T20-FINAL', name: 'Vidarbha T20 League Final', venue: 'VCA Stadium, Jamtha', category: 'sports', dateTime: at(9, 19, 30), ticketPrice: 450, seatsAvailable: 0, totalSeats: 300 },
    { id: 'ev_4', eventCode: 'MUM-HAMLET', name: 'Hamlet, Retold in Bombay', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', dateTime: at(12, 19), ticketPrice: 650, seatsAvailable: 86, totalSeats: 120 },
    { id: 'ev_5', eventCode: 'NGP-INDIE-NITE', name: 'Indie Night: Five Bands, One Stage', venue: 'Suresh Bhat Auditorium, Nagpur', category: 'concert', dateTime: at(15, 20), ticketPrice: 999, seatsAvailable: 300, totalSeats: 300 },
    { id: 'ev_6', eventCode: 'MUM-DESIGNWK', name: 'Mumbai Design Week Talks', venue: 'NCPA, Mumbai', category: 'conference', dateTime: at(19, 11), ticketPrice: 0, seatsAvailable: 220, totalSeats: 250 },
    { id: 'ev_7', eventCode: 'PUN-HALFMARA', name: 'Pune Half Marathon', venue: 'Shaniwar Wada start line, Pune', category: 'sports', dateTime: at(24, 5, 30), ticketPrice: 1200, seatsAvailable: 18, totalSeats: 500 },
    { id: 'ev_8', eventCode: 'NGP-NATAK-07', name: 'Ek Sham Natak Ke Naam', venue: 'Vasantrao Deshpande Hall, Nagpur', category: 'theatre', dateTime: at(30, 18, 30), ticketPrice: 300, seatsAvailable: 410, totalSeats: 450 },
    { id: 'ev_past', eventCode: 'NGP-QUIZ-NIGHT', name: 'Nagpur Quiz Night', venue: 'Cafe Ruhaniyat, Nagpur', category: 'conference', dateTime: at(-4, 19), ticketPrice: 200, seatsAvailable: 6, totalSeats: 40 },
  ];

  const users = [
    { id: 'u_admin', name: 'Riya Admin', email: 'admin@afterhours.dev', password: 'Admin@2026', role: 'admin' },
    { id: 'u_asha', name: 'Asha Rao', email: 'asha@afterhours.dev', password: 'Asha@2026', role: 'customer' },
  ];

  const bookings = [
    { id: 'bk_1', bookingRef: 'AH-7F3K2Q', userId: 'u_asha', eventId: 'ev_1', tickets: 2, unitPrice: 799, totalPrice: 1598, status: 'confirmed', bookedAt: at(-2, 13), cancelledAt: null },
    { id: 'bk_2', bookingRef: 'AH-P9X41M', userId: 'u_asha', eventId: 'ev_4', tickets: 1, unitPrice: 650, totalPrice: 650, status: 'cancelled', bookedAt: at(-6, 9), cancelledAt: at(-5, 18) },
    { id: 'bk_3', bookingRef: 'AH-Q2W8ZD', userId: 'u_asha', eventId: 'ev_past', tickets: 3, unitPrice: 200, totalPrice: 600, status: 'confirmed', bookedAt: at(-10, 11), cancelledAt: null },
  ];

  return { events, users, bookings, nextId: 100 };
}

let db = null;

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getDb() {
  if (db) return db;
  try {
    const saved = storage()?.getItem(STORAGE_KEY);
    db = saved ? JSON.parse(saved) : seed();
  } catch {
    db = seed();
  }
  return db;
}

export function persist() {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage full or blocked: the demo still works for this session.
  }
}

export function resetDb() {
  db = seed();
  persist();
}

export function nextId(prefix) {
  const current = getDb();
  current.nextId += 1;
  persist();
  return `${prefix}_${current.nextId}`;
}
