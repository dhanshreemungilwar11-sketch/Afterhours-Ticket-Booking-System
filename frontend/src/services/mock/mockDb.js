import { SAMPLE_EVENT_PHOTOS, unsplash } from '../../assets/photos';

/*
  DEVELOPMENT MOCK DATA — not real events.

  Used only when VITE_API_MODE=mock, so the frontend can be built and
  demonstrated before the backend exists. Dates are relative to "now" so the
  demo always has upcoming events. Persisted to localStorage so bookings
  survive a page refresh; "Reset demo data" on the Profile page clears it.
*/

const STORAGE_KEY = 'afterhours.mockdb.v4'; // v4: fifteen upcoming sample events
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function at(daysFromNow, hour, minute = 0) {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function seed() {
  const events = [
    { id: 'ev_1', eventCode: 'NGP-JAZZ-01', name: 'Midnight Jazz on the Lake', venue: 'Futala Lake Amphitheatre, Nagpur', category: 'concert', dateTime: at(3, 21), ticketPrice: 799, seatsAvailable: 140, totalSeats: 150, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-JAZZ-01'], 1600), description: 'Saxophones, a double bass and the lake at midnight. Three local jazz trios play back-to-back sets on the open-air amphitheatre steps.' },
    { id: 'ev_2', eventCode: 'PUN-DEVCON-26', name: 'DevCon Pune: Shipping AI Products', venue: 'JW Marriott, Pune', category: 'conference', dateTime: at(6, 10), ticketPrice: 1499, seatsAvailable: 12, totalSeats: 200, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['PUN-DEVCON-26'], 1600), description: 'A day of talks from teams who have shipped AI features to real users: what worked, what broke and what they would do differently. Lunch included.' },
    { id: 'ev_3', eventCode: 'VCA-T20-FINAL', name: 'Vidarbha T20 League Final', venue: 'VCA Stadium, Jamtha', category: 'sports', dateTime: at(9, 19, 30), ticketPrice: 450, seatsAvailable: 0, totalSeats: 300, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['VCA-T20-FINAL'], 1600), description: 'The league decider under lights. Two unbeaten sides, one trophy, and a stadium that has been sold out for weeks.' },
    { id: 'ev_4', eventCode: 'MUM-HAMLET', name: 'Hamlet, Retold in Bombay', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', dateTime: at(12, 19), ticketPrice: 650, seatsAvailable: 86, totalSeats: 120, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['MUM-HAMLET'], 1600), description: "Shakespeare's tragedy moved to 1970s Bombay, performed in English and Hindustani. Ninety minutes, no interval." },
    { id: 'ev_5', eventCode: 'NGP-INDIE-NITE', name: 'Indie Night: Five Bands, One Stage', venue: 'Suresh Bhat Auditorium, Nagpur', category: 'concert', dateTime: at(15, 20), ticketPrice: 999, seatsAvailable: 300, totalSeats: 300, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-INDIE-NITE'], 1600), description: "Five of the city's best independent bands on one stage, from math-rock to synth-pop. Doors open an hour early for the food stalls." },
    { id: 'ev_6', eventCode: 'MUM-DESIGNWK', name: 'Mumbai Design Week Talks', venue: 'NCPA, Mumbai', category: 'conference', dateTime: at(19, 11), ticketPrice: 0, seatsAvailable: 220, totalSeats: 250, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['MUM-DESIGNWK'], 1600), description: 'Short talks from product, type and spatial designers on how they work. Free entry, but seats are limited, so book to be sure.' },
    { id: 'ev_7', eventCode: 'PUN-HALFMARA', name: 'Pune Half Marathon', venue: 'Shaniwar Wada start line, Pune', category: 'sports', dateTime: at(24, 5, 30), ticketPrice: 1200, seatsAvailable: 18, totalSeats: 500, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['PUN-HALFMARA'], 1600), description: '21.1 km through the old city at sunrise, starting at Shaniwar Wada. Timing chip, medal and breakfast for every finisher.' },
    { id: 'ev_8', eventCode: 'NGP-NATAK-07', name: 'Ek Sham Natak Ke Naam', venue: 'Vasantrao Deshpande Hall, Nagpur', category: 'theatre', dateTime: at(30, 18, 30), ticketPrice: 300, seatsAvailable: 410, totalSeats: 450, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-NATAK-07'], 1600), description: 'An evening of three short Marathi and Hindi plays by new writers, followed by a conversation with the directors.' },
    { id: 'ev_9', eventCode: 'PUN-FOUNDERS-AM', name: "Founders' Breakfast, Pune", venue: 'Hyatt Regency, Pune', category: 'conference', dateTime: at(5, 8, 30), ticketPrice: 499, seatsAvailable: 22, totalSeats: 60, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['PUN-FOUNDERS-AM'], 1600), description: 'Coffee, poha and an hour of honest conversation with founders who have raised, hired and failed in Pune. Small tables, no slides.' },
    { id: 'ev_10', eventCode: 'NGP-CITY-DERBY', name: 'Nagpur City Derby', venue: 'Yashwant Stadium, Nagpur', category: 'sports', dateTime: at(8, 18), ticketPrice: 250, seatsAvailable: 640, totalSeats: 800, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-CITY-DERBY'], 1600), description: "The city's two oldest football clubs, ninety minutes under the floodlights. Bring a scarf; the east stand sings from kick-off." },
    { id: 'ev_11', eventCode: 'MUM-FOLK-RAJ', name: 'Songs of the Desert: Rajasthani Folk', venue: 'Kala Ghoda Arts Precinct, Mumbai', category: 'concert', dateTime: at(10, 19, 30), ticketPrice: 600, seatsAvailable: 95, totalSeats: 180, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['MUM-FOLK-RAJ'], 1600), description: 'Kamaicha, dholak and voices that carry. A Manganiyar ensemble plays an open-air evening of songs passed down for generations.' },
    { id: 'ev_12', eventCode: 'MUM-RAGA-AM', name: 'Sunday Morning Ragas', venue: 'Shanmukhananda Hall, Mumbai', category: 'concert', dateTime: at(17, 7), ticketPrice: 400, seatsAvailable: 9, totalSeats: 400, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['MUM-RAGA-AM'], 1600), description: 'Early ragas for an early hour: a sitar recital with tabla accompaniment, followed by masala chai in the foyer.' },
    { id: 'ev_13', eventCode: 'MUM-TUGHLAQ', name: 'Tughlaq, at the Experimental', venue: 'Experimental Theatre, NCPA Mumbai', category: 'theatre', dateTime: at(21, 19, 30), ticketPrice: 750, seatsAvailable: 64, totalSeats: 90, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['MUM-TUGHLAQ'], 1600), description: "Girish Karnad's play about a brilliant, impossible sultan, staged in the round with a cast of twelve. Runs two hours with an interval." },
    { id: 'ev_14', eventCode: 'NGP-WIT-PANEL', name: 'Women in Tech, Nagpur', venue: 'Hotel Centre Point, Nagpur', category: 'conference', dateTime: at(27, 10), ticketPrice: 0, seatsAvailable: 150, totalSeats: 180, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-WIT-PANEL'], 1600), description: 'A panel of engineers, founders and hiring managers from Nagpur, then open tables for questions, CV reviews and introductions. Free to attend.' },
    { id: 'ev_15', eventCode: 'NGP-KUSHTI', name: 'Kushti Dangal at the Akhada', venue: 'Ganesh Akhada, Mahal, Nagpur', category: 'sports', dateTime: at(34, 16), ticketPrice: 150, seatsAvailable: 380, totalSeats: 400, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-KUSHTI'], 1600), description: 'Traditional mud wrestling, bout after bout, as the light goes. Wrestlers from twelve akhadas across Vidarbha.' },
    { id: 'ev_past', eventCode: 'NGP-QUIZ-NIGHT', name: 'Nagpur Quiz Night', venue: 'Cafe Ruhaniyat, Nagpur', category: 'conference', dateTime: at(-4, 19), ticketPrice: 200, seatsAvailable: 6, totalSeats: 40, imageUrl: unsplash(SAMPLE_EVENT_PHOTOS['NGP-QUIZ-NIGHT'], 1600), description: 'Teams of up to four, six rounds, one very competitive quizmaster.' },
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
