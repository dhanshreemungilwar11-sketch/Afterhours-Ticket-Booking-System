# AFTERHOURS API (server)

Node.js + Express + **TypeScript** (strict) + MySQL backend for AFTERHOURS.
Endpoint reference: [docs/API_CONTRACT.md](../docs/API_CONTRACT.md).

## Set up MySQL (once)

You need MySQL 8.0 or newer running locally. The templates assume `localhost:3307` and the user `afterhours_user`.

1. Open `database/setup.sql` and replace `CHANGE_ME` with a password of your choice.
2. Run it as the MySQL root user:

   ```bash
   mysql -u root -p < database/setup.sql
   ```

   This creates two databases, `afterhours` (development) and `afterhours_test` (tests only), plus a user
   `afterhours_user` that can only touch those two databases. Already set up by hand? Check the user has
   `SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, INDEX, REFERENCES` on both.

**The two databases never mix.** `.env` is read in development, `.env.test` only by the tests. Tests refuse a
database whose name doesn't end in `_test`, and development / production refuse one that does
(`src/config/databaseSeparation.ts`).

## Configure and run

```bash
cd server
npm install
cp .env.example .env              # fill in DB_PASSWORD, JWT_SECRET, ADMIN_* (see comments in the file)
cp .env.test.example .env.test    # same DB_PASSWORD
npm run db:migrate                # create or update the tables (safe to repeat)
npm run db:seed -- --sample-events   # create the admin from ADMIN_* and 15 sample events
npm run dev                       # http://localhost:4000/api/health
```

**`DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`** (already in the templates) is needed for a local MySQL 8 without TLS.
MySQL's default login method, `caching_sha2_password`, needs the server's RSA key after every MySQL restart, and the
`mysql2` driver won't fetch it unless allowed. Without it you'd see *"needs the server's RSA public key"* after
restarting MySQL or your PC. For a hosted database, set `DB_SSL=true` (verified TLS) instead and leave this off.

**Migrations.** The schema is a series of numbered files in `migrations/` (`001_initial_schema.sql`,
`002_event_media.ts`). `npm run db:migrate` runs the ones not yet applied, in order, and records each in a
`schema_migrations` table, so running it again does nothing. The first two are written to be safe on a database
created by the earlier setup script, so an existing database is adopted with its data kept. To add a change, add the
next numbered file (`003_….sql`, or `.ts` exporting `up(connection)`); never edit one that has already run.
`npm run db:init` still works and does the same thing.

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Run the TypeScript source with auto-restart (tsx) |
| `npm run build` | Compile `src/` to `dist/` |
| `npm start` | Run the compiled API from `dist/` |
| `npm run typecheck` | Strict type-check of source, scripts and tests, no output |
| `npm run db:migrate` | Apply pending migrations (`-- --reset` drops every table and starts again; refused in production). `db:init` is the same command |
| `npm run db:seed` | Create the first admin from `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` (`-- --sample-events` adds demo events) |
| `npm test` | Run all tests against `afterhours_test` |
| `npm run test:coverage` | Tests + coverage report in `coverage/` |
| `npm run lint` | ESLint |

## How a request flows

```
route → validate → authenticate → authorize → controller → service → repository → MySQL
```

| Layer | Folder | Job |
|---|---|---|
| Routes | `src/routes` | URL + the middleware chain. Nothing else. |
| Validators | `src/validators` | express-validator rules; failures become a 422 listing each field |
| Middleware | `src/middleware` | JWT check, role check, rate limit, central error handler |
| Controllers | `src/controllers` | Read the request, call one service, send the response envelope |
| Services | `src/services` | Business rules and transactions. Never see `req` / `res`. |
| Repositories | `src/repositories` | Parameterised SQL only; rows → camelCase objects |

Express 5 forwards errors from `async` handlers to the error handler by itself, so there is no `asyncHandler`
wrapper.

Shared shapes live in `src/types/models.ts` (`Event`, `Booking`, `PublicUser`, ...). Each repository has a row
interface for its table and maps rows to those types, so snake_case never leaks past the repository layer.

## The database

Defined by `migrations/`. Three tables (plus `schema_migrations`):

- **users**: unique email, bcrypt `password_hash`, `role` ENUM (`customer` default, `admin`).
- **events**: unique `event_code`, `category` ENUM, `event_date` (UTC), `ticket_price` DECIMAL(10,2) ≥ 0,
  `total_seats` > 0, `available_seats` UNSIGNED and ≤ `total_seats`, `deleted_at` for soft delete,
  indexes on date, category + date, price, name and venue.
- **bookings**: unique `booking_ref`, foreign keys to users and events with `ON DELETE RESTRICT`,
  `tickets` > 0, `unit_price` and `total_price` as the price snapshot, `status` ENUM, and a CHECK that
  `cancelled_at` is set exactly when the status is `cancelled`.

The application validates everything first; the constraints are a second line of defence if a bug ever gets
past it. All times are stored in UTC (the pool sets `time_zone = '+00:00'` on every connection).

## Transactions and locking, explained

**The problem.** Two people try to buy the last seat at the same moment. Without protection, both requests read
"1 seat left", both pass the check, and both insert a booking: the event is oversold.

**The fix: lock the event row.** Booking runs inside a transaction and starts with:

```sql
SELECT ... FROM events WHERE id = ? AND deleted_at IS NULL FOR UPDATE
```

`FOR UPDATE` locks that one row until the transaction ends. The second request stops at this line and waits.
When the first commits (seats now 0), the second continues, reads 0, and is refused with `409 SEATS_UNAVAILABLE`.
Only that event's row is locked, so bookings for other events don't wait.

**All or nothing.** Inside the same transaction the service inserts the booking and then decrements the seats.
`withTransaction()` in `src/config/database.ts` commits only if everything succeeded, otherwise it rolls back, so
there can never be a booking without its seats taken, or seats taken without a booking. The rollback test forces
the seat update to fail after the insert and checks that no booking remains.

**Cancellation** locks the event row and then the booking row, in that order, and re-checks owner, status and
start time *after* taking the locks. Two cancels of the same booking at once: the second waits, then sees
`cancelled` and gets `409`, so seats are returned exactly once.

**Why the order matters.** If booking locked event → booking but cancellation locked booking → event, each could
hold one lock while waiting for the other: a deadlock. Locking in the same order everywhere prevents that.

## Security notes

- Passwords: bcrypt (12 rounds by default); 8–72 characters with a letter and a number.
- JWT: HS256, secret from the environment (at least 32 characters in production), expiry from `JWT_EXPIRES_IN`.
  The user is reloaded from the database on every request, so the token's role claim is never trusted on its own.
- No `role` can be set through the API; the only way to create an admin is `npm run db:seed`.
- Controllers pass only validated fields (`matchedData`) to services, so extra body fields are dropped.
- All SQL uses `?` placeholders. Search text escapes LIKE wildcards.
- helmet headers, CORS limited to `CLIENT_URL`, 10 kB JSON limit, rate limit on `/api/auth`.
- Errors: clients get a code and a safe message; stack traces and SQL are only logged on the server.
- The database user has rights on the two AFTERHOURS databases only.
