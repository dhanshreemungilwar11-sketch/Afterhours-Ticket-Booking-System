# Backend integration plan (Phase 1)

Written after inspecting the existing frontend in `frontend/src`, before any backend code.
Goal: a Node + Express + MySQL backend in `server/` that the React app can switch to with
`VITE_API_MODE=live` and as few frontend changes as possible.

---

## 1. What the frontend already expects

### 1.1 Endpoints it calls

All requests go through one axios client (`frontend/src/services/httpClient.js`) with base URL `/api`.

| Service file | Method + path | Body / query | Frontend reads from the response |
|---|---|---|---|
| authService | `POST /auth/register` | `{ name, email, password }` | `{ token, user }` |
| authService | `POST /auth/login` | `{ email, password }` | `{ token, user }` |
| eventService | `GET /events` | `?includePast=true` (admin overview only) | `Event[]` |
| eventService | `GET /events/search` | `q, venue, category, from, to, minPrice, maxPrice` (empty ones omitted) | `Event[]` |
| eventService | `GET /events/:id` | – | `Event` |
| eventService | `POST /events` | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | `Event` |
| eventService | `PUT /events/:id` | same as create | `Event` |
| eventService | `DELETE /events/:id` | – | nothing |
| eventService | `POST /events/:id/add-seats` | `{ seats }` | `Event` |
| bookingService | `POST /events/:id/book` | `{ tickets }` | `Booking` |
| bookingService | `GET /bookings/me` | – | `Booking[]` |
| bookingService | `POST /bookings/:id/cancel` | – | `Booking` |

`GET /events/:id` and `includePast` are not in the assessment's list. They were added because the
details page needs one event and the admin overview needs past events. Both are kept.

### 1.2 Fields the components actually use

- **Event:** `id`, `eventCode`, `name`, `venue`, `category` (`concert | conference | sports | theatre`),
  `dateTime` (ISO string), `ticketPrice` (number), `seatsAvailable` (number).
- **Booking:** `id`, `bookingRef`, `tickets`, `totalPrice`, `status`, `bookedAt`, `cancelledAt`,
  and a nested `event` with at least `id`, `name`, `venue`, `dateTime`.
- **User:** `id`, `name`, `email`, `role`.

### 1.3 Authentication

- Token sent as `Authorization: Bearer <jwt>` on every request.
- The frontend decodes the JWT payload and reads only `exp` (to log out when it expires).
- Any `401` from a non-auth route logs the user out.

### 1.4 Errors

- `frontend/src/services/apiError.js` reads `response.data.error.message` and `response.data.error.code`.
- Error codes with special handling:
  - `SEATS_UNAVAILABLE`, `EVENT_STARTED`, `NOT_FOUND` on booking → the event is reloaded.
  - `EVENT_CODE_TAKEN` on the admin form → shown under the event code field.

---

## 2. Conflicts between the backend brief and the frontend

| # | Topic | Backend brief says | Frontend does now | Proposed resolution |
|---|---|---|---|---|
| 1 | Response format | `{ success, message, data }`, errors `{ success:false, message, code }` | Reads raw data, errors at `error.code` / `error.message` | Envelope; frontend unwraps it in one place (§3.1) |
| 2 | Role and status values | `customer` / `admin`, `confirmed` / `cancelled` | `USER` / `ADMIN`, `CONFIRMED` / `CANCELLED` | Lowercase everywhere (§3.2) |
| 3 | Seats on event update | Total and available seats must stay consistent; never overwrite seat info silently | Edit form sends `seatsAvailable` | Seats change only through Add seats (§3.3) |
| 4 | Pagination on `GET /events` | Required | Expects the full list | Add `page` and `limit` (default 50, max 100). The frontend keeps working with the first page. |
| 5 | Search name field | "search by event name" | Sends it as `q` | Keep `q` (no frontend change). Documented in the API docs. |
| 6 | Field naming | DB columns are snake_case | camelCase | Repositories map rows to camelCase objects. The database and the API each use their own convention. |
| 7 | Booking history fields | Flat fields (event name, code, venue, date) | Nested `booking.event` | Return the nested `event` object. It contains every field the brief lists. |
| 8 | Booking reference | Not mentioned | Shows `bookingRef` everywhere | Add a unique `booking_ref` column (e.g. `AH-7F3K2Q`). |
| 9 | Error codes | Example uses `INSUFFICIENT_SEATS` | Reacts to `SEATS_UNAVAILABLE` | Keep the frontend's codes. The brief's code was an example. |
| 10 | Delete with bookings | Explicit policy, never orphan history | Expects `409 EVENT_HAS_BOOKINGS` | Confirmed bookings → `409`. Otherwise **soft delete** (`deleted_at`), so cancelled bookings keep their event. No hard deletes; foreign keys use `ON DELETE RESTRICT`. |
| 11 | Folder name | `server/` | Root README says `backend/` | Use `server/` and update the README. |

---

## 3. Decisions (confirmed 11 Dec 2026)

**3.1 Response format: envelope.**
Success: `{ "success": true, "message": "...", "data": <resource> }` (`data` is the event, booking,
list or `{ token, user }` itself). Lists also get `meta: { page, limit, total }`.
Error: `{ "success": false, "message": "...", "code": "SEATS_UNAVAILABLE" }`, plus `errors: [{ field, message }]`
for validation failures.
Frontend change: `httpClient.js` unwraps `data` once, `apiError.js` reads `message`/`code`,
and the dev mock answers in the same shape. No page or component changes.

**3.2 Roles and statuses: lowercase everywhere.**
`customer` / `admin` and `confirmed` / `cancelled`, from the database to the UI.
Frontend change: the role and status comparisons, the mock and the tests.

**3.3 Seats: only through Add seats.**
`PUT /events/:id` ignores seat fields (it can't make total and available seats disagree).
`POST /events/:id/add-seats` raises `total_seats` and `available_seats` together.
Frontend change: the edit form hides the seats field and links to Add seats.

**3.4 Where tests run.**
Planned for the developer's laptop. In the end MySQL 8.0 was available in the build workspace through Ubuntu's
packages, so the suites were run there (see [TEST_REPORT.md](TEST_REPORT.md)); they run the same way locally.

---

## 4. Architecture

```
server/
  src/
    config/        environment.js (reads and checks .env), database.js (mysql2 pool)
    routes/        URL + middleware chain only
    controllers/   read req, call a service, send the response
    services/      business rules (booking, cancellation, auth)
    repositories/  SQL only, parameterised, rows -> camelCase objects
    middleware/    authenticate, authorize(role), validate, errorHandler, rate limit
    validators/    express-validator rules per endpoint
    utils/         ApiError, asyncHandler, response helpers
    app.js         builds the Express app (no listen, so tests can import it)
    server.js      starts listening
  database/        schema.sql, init.js (creates DB + tables), seed.js (admin + sample events)
  tests/           auth/, events/, bookings/, integration/ (+ helpers)
```

Request flow: `route → validate → authenticate → authorize → controller → service → repository → MySQL`.
Services never touch `req`/`res`; repositories never make business decisions.

---

## 5. Database draft (finalised in Phase 2)

- **users:** `id`, `name`, `email` UNIQUE, `password_hash`, `role` ENUM('customer','admin') default customer, timestamps.
- **events:** `id`, `event_code` UNIQUE, `name`, `venue`, `category` ENUM, `event_date` DATETIME (UTC),
  `ticket_price` DECIMAL(10,2) CHECK ≥ 0, `total_seats` and `available_seats` INT CHECK
  `0 ≤ available_seats ≤ total_seats`, `deleted_at` NULL, timestamps.
  Indexes: `event_date`, `category`, `ticket_price`, `name`, `venue`.
- **bookings:** `id`, `booking_ref` UNIQUE, `user_id` FK, `event_id` FK (both `ON DELETE RESTRICT`),
  `tickets` CHECK > 0, `unit_price` and `total_price` DECIMAL(10,2) (the price snapshot),
  `status` ENUM, `booked_at`, `cancelled_at` NULL, timestamps.
  Indexes: `(user_id, booked_at)`, `event_id`.

Money is `DECIMAL`, never `FLOAT`. All times are stored in UTC and sent as ISO strings ending in `Z`.

---

## 6. Booking and cancellation: transactions and locking

**Booking** (`POST /events/:id/book`)
1. Validate `tickets` before touching the database (whole number, ≥ 1).
2. `BEGIN`
3. `SELECT … FROM events WHERE id = ? AND deleted_at IS NULL FOR UPDATE`: locks this event's row.
   A second booking for the same event waits here until the first one commits.
4. Check the event exists, hasn't started, and has enough seats.
5. Compute `total = ticket_price × tickets` on the server.
6. `INSERT` the booking, then `UPDATE events SET available_seats = available_seats - ?`.
7. `COMMIT`. On any error: `ROLLBACK`, so no partial booking and no seat change.

**Cancellation** (`POST /bookings/:id/cancel`)
1. Read the booking (no lock) to find its `event_id`.
2. `BEGIN`
3. Lock the **event** row first, then the **booking** row (`FOR UPDATE`).
4. Check: exists, owned by this user, still confirmed, event not started.
5. Set the status to cancelled, add the tickets back to `available_seats`, `COMMIT`.

Both operations lock **event, then booking**. Taking locks in the same order everywhere avoids deadlocks.

**Proof:** a test fires 10 parallel requests for 1 ticket at an event with 5 seats and asserts exactly
5 succeed, 5 fail and `available_seats` ends at 0. Another fires two cancels of the same booking at once
and asserts the seats come back exactly once.

---

## 7. Testing strategy

- Jest + Supertest against the Express `app` (no running server needed).
- A **separate MySQL database** (`afterhours_test`), named in `.env.test`. A guard refuses to run tests
  unless the database name ends in `_test`, so cleanup can never hit the development database.
- Tables are emptied before each test; tests run one file at a time (`--runInBand`) to stay independent.
- Unit tests for pure logic (validation, price calculation, token handling); integration tests for every
  endpoint and the transaction/concurrency cases.
- Coverage with `jest --coverage`; the summary goes in the README's test report.

**Where tests run:** Docker Hub was blocked in the build workspace, but MySQL 8.0 installed from Ubuntu's packages,
so every MySQL-backed test was actually run there. Only executed results are reported.

---

## 8. Phase plan

| Phase | Output | Commits |
|---|---|---|
| 2 Database | schema.sql, init + seed scripts, connection check | `feat(db): …` |
| 3 Auth | register, login, JWT middleware, roles, rate limit | `test:` red → `feat:` green → `refactor:` |
| 4 Events | list, search, get, create, update, delete, add seats | red → green → refactor per feature |
| 5 Booking | transactional booking + concurrency test | red → green → refactor |
| 6 Cancellation | transactional cancel + race test | red → green → refactor |
| 7 Frontend | switch to live, apply the decisions in §3 | `feat(frontend): …` |
| 8 Testing | full run, coverage, test report | `test:` / `docs:` |
| 9 Docs | README, API docs, My AI Usage | `docs:` |
| 10 Audit | checklist against the PDF | – |

Every commit with AI help ends with the co-author trailer, and commit messages describe who did what accurately.
