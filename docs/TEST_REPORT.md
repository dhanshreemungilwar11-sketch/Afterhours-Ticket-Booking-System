# Test report

Results below were produced by actually running the suites on **11 December 2026**, in the development
workspace used to build the project:

| | |
|---|---|
| Node.js | v22.23.5 |
| Backend language | TypeScript 6.0 (strict), run by ts-jest |
| Database | MySQL 8.0.46 (Ubuntu package), separate `afterhours_test` database |
| Backend runner | Jest 30 + Supertest, `--runInBand` |
| Frontend runner | Vitest 5 + React Testing Library (jsdom) |

To reproduce, see [Running the tests](#running-the-tests). Numbers will be the same; timings will differ.

## Summary

| Suite | Files | Tests | Passed | Failed | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|---|---|
| Backend (`server/`) | 17 | 195 | 195 | 0 | 96.33% | 78.81% | 100% | 98.00% |
| Frontend (`frontend/`) | 11 | 87 | 87 | 0 | 83.10% | 76.31% | 83.55% | 86.64% |

ESLint and `tsc --noEmit` (strict): no errors in `server/`.

## Backend tests by file

All backend tests except `tests/unit` run against real MySQL: the schema is rebuilt once per run and every table
is emptied before each test. The test config refuses to start unless the database name ends in `_test`.

| File | Tests | What it proves |
|---|---|---|
| `integration/schema.test.ts` | 11 | The database itself rejects bad data: duplicate email / event code, unknown category, negative price, available > total seats, seats below zero, zero tickets, missing foreign keys, hard delete of a booked event, cancelled without `cancelled_at` |
| `integration/health.test.ts` | 4 | Health check reports DB status without leaking config; 404 and bad-JSON envelope; security headers |
| `integration/seed.test.ts` | 7 | Admin bootstrap from env values only, idempotent, refuses weak/missing details; sample events only once |
| `integration/frontendContract.test.ts` | 13 | Every API call in `frontend/src/services` (12) reaches a real backend route and answers in the envelope. Renaming one backend route made it fail, so it catches drift |
| `unit/databaseSeparation.test.ts` | 7 | Tests only run against a `_test` database; development and production refuse one, so the two never overlap |
| `unit/pricing.test.ts` | 7 | Totals without floating-point error (0.1 × 3 = 0.3, 333.33 × 3 = 999.99); booking reference format |
| `auth/register.test.ts` | 14 | Customer by default, role in body ignored, bcrypt hash stored, JWT claims, email normalised, duplicate 409, 7 invalid inputs → 422 |
| `auth/login.test.ts` | 6 | Token + safe user, admin role, case-insensitive email, identical 401 for wrong password and unknown email |
| `auth/authorization.test.ts` | 10 | Missing / malformed / wrong-secret / garbage / expired / orphaned tokens → 401; customers → 403; DB role beats a stale token role |
| `auth/rateLimit.test.ts` | 1 | 429 after the configured number of login attempts |
| `events/listEvents.test.ts` | 19 | Upcoming only, soonest first, deleted hidden, field shape, pagination + validation, `includePast` admin-only, get one (past allowed, 404s) |
| `events/searchEvents.test.ts` | 17 | Name, venue, category, date range (days and exact times), price range, combined filters, pagination, every validation error, SQL injection and LIKE wildcards treated as text |
| `events/manageEvents.test.ts` | 41 | Create / update / delete / add-seats: admin-only, mass assignment ignored, duplicate codes, 13 invalid create inputs, seats refused on update, booking prices unchanged by edits, no edits after start, soft delete policy, add-seats validation |
| `bookings/bookTickets.test.ts` | 19 | Confirmed booking shape, seats taken, server-side total ignoring client totals, userId in body ignored, 8 invalid ticket values change nothing, over-capacity / sold out / started / unknown / deleted |
| `bookings/concurrency.test.ts` | 3 | **10 parallel requests for 5 seats → exactly 5 succeed**; 3 × 3 tickets for 5 seats → exactly 1; **rollback** when the seat update fails after the booking insert |
| `bookings/myBookings.test.ts` | 4 | Only my bookings, newest first, with event details; cancelled and deleted-event history kept |
| `bookings/cancelBooking.test.ts` | 12 | Seats returned, row kept, other users and admins refused, no double cancel, no cancel after start, **two parallel cancels return seats once**, cancel racing new bookings keeps `available + booked = total` |

### Checking the concurrency test really tests the lock

A passing concurrency test only means something if it fails without the protection. As a one-off check (not
committed), `FOR UPDATE` was removed from the event lookup and the concurrency suite re-run:

```
Expected length: 5
Received length: 2
Received array:  [201, 201]
Tests:       1 failed, 2 passed, 3 total
```

Without the row lock, the parallel transactions collided and only 2 of the 5 possible bookings survived, so the test
correctly fails. With the lock restored, the full suite passed three runs in a row.

## Frontend tests by file

The component tests render the whole app (routing, auth, services) against the development mock, which follows the
same contract as the API.

| File | Tests | Covers |
|---|---|---|
| `utils/__tests__/bookingRules.test.js` | 27 | Started / sold out / few seats / closed, canBook, ticket count validation, canCancel |
| `utils/__tests__/validators.test.js` | 14 | Login, registration and admin event form validation (seats ignored on edit) |
| `__tests__/auth.test.jsx` | 7 | Login and registration validation, API errors, password toggle |
| `__tests__/routes.test.jsx` | 6 | Protected routes, expired token, admin-only pages, role-based navigation |
| `__tests__/events.test.jsx` | 6 | Search, category filter, URL filters, invalid price range, empty state |
| `__tests__/booking.test.jsx` | 8 | Sold-out and started events blocked, quantity validation, live total, confirmation only after the server confirms |
| `__tests__/bookings.test.jsx` | 5 | Cancel eligibility, confirmation dialog, cancelled history, API error on double cancel |
| `__tests__/admin.test.jsx` | 6 | Duplicate code on the field, create, delete blocked by bookings, seat validation, no seats field on edit |
| `__tests__/apiError.test.js` | 4 | Error envelope, network failure, status fallbacks |
| `__tests__/httpClient.test.js` | 2 | Unwrapping the `{ success, message, data }` envelope |
| `__tests__/eventService.test.js` | 2 | Search params, local-day date bounds |

## End-to-end check against the real backend

The frontend was run with `VITE_API_MODE=live` against the API on a freshly seeded MySQL database, and driven
through these flows in Chromium (Playwright script, not part of the committed suites). It was run twice: once
against the original JavaScript backend and again against the compiled TypeScript build (`npm run build && npm start`),
with identical results:

| Flow | Result |
|---|---|
| Register a new customer | Logged in, 8 events listed |
| Search "jazz" | 1 event matches |
| Ask for 500 tickets | "Only 140 seats are left for this event." |
| Book 3 tickets at ₹799 | Confirmed, reference shown, total ₹2,397, seats 140 → 137 |
| Cancel that booking | Status Cancelled, kept in history |
| Customer opens `/admin` | "Admins only" |
| Admin overview | 8 total, 8 upcoming, 1,486 seats on sale, 0 sold out |
| Create event with an existing code (lowercase) | "An event with the code NGP-JAZZ-01 already exists." |
| Create, edit price, add 50 seats, delete | All succeed; edit page has no seats field; 550 seats after adding |

The only browser console entry was the network log of the expected 409 from the duplicate-code step.

## Running the tests

```bash
# Backend (needs MySQL; see server/README.md)
cd server
cp .env.test.example .env.test      # set DB_PASSWORD; DB_NAME must end in _test
npm install
npm test                            # or: npm run test:coverage

# Frontend (no backend needed)
cd frontend
npm install
npm test                            # or: npm run test:coverage
```

## TypeScript migration

The backend was first written in JavaScript, then moved to strict TypeScript without changing behaviour.
The order was: toolchain, then the tests, then the source and database scripts. All 175 tests that existed at the
time passed after every step, with `tsc` and ESLint clean. The new rules added afterwards (database separation,
contract check) went through red → green as usual.

## Not covered

- Deployment to a hosted MySQL and a public URL has not been tested yet.
- Coverage gaps are mostly rare race branches (two admins creating the same code at the same instant, a booking
  reference collision) and environment-variable error paths.
