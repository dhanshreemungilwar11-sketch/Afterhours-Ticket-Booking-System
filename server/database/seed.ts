/*
  Admin bootstrap and optional sample data.

    npm run db:seed                      creates the admin from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD
    npm run db:seed -- --sample-events   also adds a few upcoming sample events (if there are none)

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

type SampleEvent = [code: string, name: string, venue: string, category: Category, date: Date, price: number, seats: number];

/** Sample events, dated relative to today so they're always upcoming. */
function sampleEvents(): SampleEvent[] {
  const at = (days: number, hourUtc: number, minute = 0): Date => {
    const d = new Date(Date.now() + days * DAY);
    d.setUTCHours(hourUtc, minute, 0, 0);
    return d;
  };
  return [
    ['NGP-JAZZ-01', 'Midnight Jazz on the Lake', 'Futala Lake Amphitheatre, Nagpur', 'concert', at(3, 15, 30), 799, 140],
    ['PUN-DEVCON-26', 'DevCon Pune: Shipping AI Products', 'JW Marriott, Pune', 'conference', at(6, 4, 30), 1499, 12],
    ['VCA-T20-FINAL', 'Vidarbha T20 League Final', 'VCA Stadium, Jamtha', 'sports', at(9, 14), 450, 300],
    ['MUM-HAMLET', 'Hamlet, Retold in Bombay', 'Prithvi Theatre, Mumbai', 'theatre', at(12, 13, 30), 650, 86],
    ['NGP-INDIE-NITE', 'Indie Night: Five Bands, One Stage', 'Suresh Bhat Auditorium, Nagpur', 'concert', at(15, 14, 30), 999, 300],
    ['MUM-DESIGNWK', 'Mumbai Design Week Talks', 'NCPA, Mumbai', 'conference', at(19, 5, 30), 0, 220],
    ['PUN-HALFMARA', 'Pune Half Marathon', 'Shaniwar Wada start line, Pune', 'sports', at(24, 0, 30), 1200, 18],
    ['NGP-NATAK-07', 'Ek Sham Natak Ke Naam', 'Vasantrao Deshpande Hall, Nagpur', 'theatre', at(30, 13), 300, 410],
  ];
}

async function ensureSampleEvents(): Promise<number> {
  const [countRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM events');
  if (Number(countRows[0]?.total ?? 0) > 0) return 0;
  const rows = sampleEvents();
  for (const [code, name, venue, category, date, price, seats] of rows) {
    await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [code, name, venue, category, date, price, seats, seats],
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
