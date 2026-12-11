/*
  Admin bootstrap and optional sample data.

    npm run db:seed                      creates the admin from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD
    npm run db:seed -- --sample-events   also adds fifteen upcoming sample events (if there are none)

  There are no built-in admin credentials anywhere in the code. The first
  admin exists only because whoever runs this script chose its details.
  Safe to run more than once: an existing account is never changed.
*/
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2';
import config from '../src/config/environment';
import { pool } from '../src/config/database';
import type { Category, Role } from '../src/types/models';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DAY = 24 * 60 * 60 * 1000;

export interface AdminDetails {
  name?: string;
  email?: string;
  password?: string;
}

function checkAdminDetails({ name, email, password }: AdminDetails): { name: string; email: string; password: string } {
  if (!email || !EMAIL.test(email.trim())) throw new Error('ADMIN_EMAIL must be a valid email address.');
  if (!password || password.length < 12 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters with a letter and a number.');
  }
  return { name: (name || 'Administrator').trim(), email: email.trim().toLowerCase(), password };
}

async function ensureAdmin(details: AdminDetails): Promise<{ created: boolean; email: string; role: Role }> {
  const { name, email, password } = checkAdminDetails(details);
  const [existing] = await pool.query<RowDataPacket[]>('SELECT id, role FROM users WHERE email = ?', [email]);
  if (existing[0]) {
    return { created: false, email, role: existing[0].role as Role };
  }
  const hash = await bcrypt.hash(password, config.bcryptRounds);
  // The one place the admin role is ever written.
  await pool.query("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')", [name, email, hash]);
  return { created: true, email, role: 'admin' };
}

type SampleEvent = [
  code: string,
  name: string,
  venue: string,
  category: Category,
  date: Date,
  price: number,
  seats: number,
  photoId: string,
  description: string,
];

// Free Unsplash photos, the same ones the frontend's dev mock uses (frontend/src/assets/photos.js).
const photo = (id: string): string => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

/** Sample events, dated relative to today so they're always upcoming. */
function sampleEvents(): SampleEvent[] {
  const at = (days: number, hourUtc: number, minute = 0): Date => {
    const d = new Date(Date.now() + days * DAY);
    d.setUTCHours(hourUtc, minute, 0, 0);
    return d;
  };
  return [
    ['NGP-JAZZ-01', 'Midnight Jazz on the Lake', 'Futala Lake Amphitheatre, Nagpur', 'concert', at(3, 15, 30), 799, 140, 'photo-1415201364774-f6f0bb35f28f', 'Saxophones, a double bass and the lake at midnight. Three local jazz trios play back-to-back sets on the open-air amphitheatre steps.'],
    ['PUN-DEVCON-26', 'DevCon Pune: Shipping AI Products', 'JW Marriott, Pune', 'conference', at(6, 4, 30), 1499, 12, 'photo-1540575467063-178a50c2df87', 'A day of talks from teams who have shipped AI features to real users: what worked, what broke and what they would do differently. Lunch included.'],
    ['VCA-T20-FINAL', 'Vidarbha T20 League Final', 'VCA Stadium, Jamtha', 'sports', at(9, 14), 450, 300, 'photo-1675693303492-9a5bc898bf94', 'The league decider under lights. Two unbeaten sides, one trophy, and a stadium that has been sold out for weeks.'],
    ['MUM-HAMLET', 'Hamlet, Retold in Bombay', 'Prithvi Theatre, Mumbai', 'theatre', at(12, 13, 30), 650, 86, 'photo-1503095396549-807759245b35', "Shakespeare's tragedy moved to 1970s Bombay, performed in English and Hindustani. Ninety minutes, no interval."],
    ['NGP-INDIE-NITE', 'Indie Night: Five Bands, One Stage', 'Suresh Bhat Auditorium, Nagpur', 'concert', at(15, 14, 30), 999, 300, 'photo-1506157786151-b8491531f063', "Five of the city's best independent bands on one stage, from math-rock to synth-pop. Doors open an hour early for the food stalls."],
    ['MUM-DESIGNWK', 'Mumbai Design Week Talks', 'NCPA, Mumbai', 'conference', at(19, 5, 30), 0, 220, 'photo-1505373877841-8d25f7d46678', 'Short talks from product, type and spatial designers on how they work. Free entry, but seats are limited, so book to be sure.'],
    ['PUN-HALFMARA', 'Pune Half Marathon', 'Shaniwar Wada start line, Pune', 'sports', at(24, 0, 30), 1200, 18, 'photo-1452626038306-9aae5e071dd3', '21.1 km through the old city at sunrise, starting at Shaniwar Wada. Timing chip, medal and breakfast for every finisher.'],
    ['NGP-NATAK-07', 'Ek Sham Natak Ke Naam', 'Vasantrao Deshpande Hall, Nagpur', 'theatre', at(30, 13), 300, 410, 'photo-1579539760267-b2e78d9d735e', 'An evening of three short Marathi and Hindi plays by new writers, followed by a conversation with the directors.'],
    ['PUN-FOUNDERS-AM', "Founders' Breakfast, Pune", 'Hyatt Regency, Pune', 'conference', at(5, 3), 499, 22, 'photo-1775163560631-6ff15eb2fa1f', 'Coffee, poha and an hour of honest conversation with founders who have raised, hired and failed in Pune. Small tables, no slides.'],
    ['NGP-CITY-DERBY', 'Nagpur City Derby', 'Yashwant Stadium, Nagpur', 'sports', at(8, 12, 30), 250, 640, 'photo-1762013315117-1c8005ad2b41', "The city's two oldest football clubs, ninety minutes under the floodlights. Bring a scarf; the east stand sings from kick-off."],
    ['MUM-FOLK-RAJ', 'Songs of the Desert: Rajasthani Folk', 'Kala Ghoda Arts Precinct, Mumbai', 'concert', at(10, 14), 600, 95, 'photo-1782407439539-b86498ab28c4', 'Kamaicha, dholak and voices that carry. A Manganiyar ensemble plays an open-air evening of songs passed down for generations.'],
    ['MUM-RAGA-AM', 'Sunday Morning Ragas', 'Shanmukhananda Hall, Mumbai', 'concert', at(17, 1, 30), 400, 9, 'photo-1646765495885-8a61595cb9cf', 'Early ragas for an early hour: a sitar recital with tabla accompaniment, followed by masala chai in the foyer.'],
    ['MUM-TUGHLAQ', 'Tughlaq, at the Experimental', 'Experimental Theatre, NCPA Mumbai', 'theatre', at(21, 14), 750, 64, 'photo-1741681001273-db60e15e623d', "Girish Karnad's play about a brilliant, impossible sultan, staged in the round with a cast of twelve. Runs two hours with an interval."],
    ['NGP-WIT-PANEL', 'Women in Tech, Nagpur', 'Hotel Centre Point, Nagpur', 'conference', at(27, 4, 30), 0, 150, 'photo-1772690445981-78b22eacda4b', 'A panel of engineers, founders and hiring managers from Nagpur, then open tables for questions, CV reviews and introductions. Free to attend.'],
    ['NGP-KUSHTI', 'Kushti Dangal at the Akhada', 'Ganesh Akhada, Mahal, Nagpur', 'sports', at(34, 10, 30), 150, 380, 'photo-1771238113598-c4b3ffd37e4c', 'Traditional mud wrestling, bout after bout, as the light goes. Wrestlers from twelve akhadas across Vidarbha.'],
  ];
}

async function ensureSampleEvents(): Promise<number> {
  const [countRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM events');
  if (Number(countRows[0]?.total ?? 0) > 0) return 0;
  const rows = sampleEvents();
  for (const [code, name, venue, category, date, price, seats, photoId, description] of rows) {
    await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats, image_url, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [code, name, venue, category, date, price, seats, seats, photo(photoId), description],
    );
  }
  return rows.length;
}

export async function seedDatabase({
  admin,
  sampleEvents: withSamples = false,
}: {
  admin: AdminDetails;
  sampleEvents?: boolean;
}): Promise<{ admin: { created: boolean; email: string; role: Role }; eventsCreated: number }> {
  const adminResult = await ensureAdmin(admin);
  const eventsCreated = withSamples ? await ensureSampleEvents() : 0;
  return { admin: adminResult, eventsCreated };
}

// Run from the command line: npm run db:seed [-- --sample-events]
if (require.main === module) {
  const withSamples = process.argv.includes('--sample-events');
  seedDatabase({
    admin: { name: process.env.ADMIN_NAME, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    sampleEvents: withSamples,
  })
    .then(({ admin, eventsCreated }) => {
      console.log(admin.created ? `Admin ${admin.email} created.` : `${admin.email} already exists (${admin.role}); left unchanged.`);
      if (withSamples) console.log(eventsCreated ? `${eventsCreated} sample events added.` : 'Events already exist; no samples added.');
    })
    .catch((error: Error) => {
      console.error(`Seed failed: ${error.message}`);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
