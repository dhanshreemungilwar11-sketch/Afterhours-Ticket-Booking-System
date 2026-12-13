# AFTERHOURS — Event Ticket Booking System

**Discover. Reserve. Experience.**

**Live demo:** https://verdant-daifuku-cdc6e8.netlify.app (frontend on Netlify, connected to the API below)

**API:** https://afterhours-backend-gwh3.onrender.com/api/health (Render, free plan: the first request after a quiet
period can take about a minute while the server wakes up)

A full-stack event ticket booking system built for the Incubyte TDD kata. Customers discover events, book
tickets and cancel them before the event starts. Administrators create, edit and remove events and add seats.

| | |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios |
| Backend | Node.js, Express 5, **TypeScript** (strict), MySQL 8 (mysql2), JWT, bcrypt, express-validator |
| Tests | Backend: Jest + ts-jest + Supertest on real MySQL (222 tests). Frontend: Vitest + React Testing Library (135 tests) |

---

## Contents

1. [Product overview](#1-product-overview) (with screenshots)
2. [Features](#2-features)
3. [Architecture](#3-architecture)
4. [Folder structure](#4-folder-structure)
5. [Database schema](#5-database-schema)
6. [Setup and running](#6-setup-and-running)
7. [API documentation](#7-api-documentation)
8. [Authentication and authorisation](#8-authentication-and-authorisation)
9. [Business rules](#9-business-rules)
10. [Testing and test results](#10-testing-and-test-results)
11. [Deployment](#11-deployment)
12. [Design decisions](#12-design-decisions)
13. [My AI usage](#13-my-ai-usage)

---

## 1. Product overview

AFTERHOURS presents every event as a printed ticket: poster on top, details in the middle and a tear-off stub with
the price and the Book button. Customers search by name, venue, category, date and price, book with a live total,
receive a confirmation ticket with a booking reference, and manage everything in My bookings. Admins get an
overview of upcoming events, sold-out and low-seat alerts, and tools to manage events and seats.

### Screenshots

Captured from the running app (frontend in live mode, Express API, MySQL with the sample events).

| | |
|---|---|
| **Landing page** ![Landing page](docs/screenshots/01-landing.png) | **Discover events** ![Event cards](docs/screenshots/02-discover-events.png) |
| **Search and filters** (concerts up to ₹900) ![Filters](docs/screenshots/03-search-and-filters.png) | **Choosing tickets** with a live total ![Booking dialog](docs/screenshots/04-book-tickets.png) |
| **Confirmed ticket** from the server's response ![Confirmation](docs/screenshots/05-booking-confirmed.png) | **My bookings**: cancel only where allowed; cancelled stays in history ![My bookings](docs/screenshots/06-my-bookings.png) |
| **Event details** (few seats left) ![Event details](docs/screenshots/07-event-details.png) | **Admin overview** ![Admin overview](docs/screenshots/08-admin-overview.png) |
| **Duplicate event code** rejected by the API ![Duplicate code](docs/screenshots/09-admin-duplicate-code.png) | **Mobile** ![Mobile](docs/screenshots/10-mobile-events.png) |

## 2. Features

**Customers**
- Register and log in (JWT), with session expiry handled automatically
- Browse upcoming events; search by name, venue, category, date range and price range (filters kept in the URL)
- Book tickets with live price × quantity; Book is disabled with a reason when an event is sold out or has started
- Confirmation ticket with a booking reference, shown only after the server confirms
- My bookings: upcoming, past and cancelled; cancel before the event starts

**Admins**
- Overview: total and upcoming events, seats on sale, sold-out events, events that need attention
- Create, edit and delete events; add seats
- Clear errors for duplicate event codes and events that still have bookings

**Engineering**
- Booking and cancellation in MySQL transactions with row locking: no overselling under concurrent requests
- Price snapshot on every booking; totals calculated on the server
- Database constraints as a second line of defence (unique keys, CHECKs, UNSIGNED seats, RESTRICT foreign keys)
- Consistent JSON envelope and error codes; validation errors per field
- Rate-limited auth, helmet, CORS allow-list, no admin sign-up, no secrets in the repository

## 3. Architecture

```
React SPA ── Axios (httpClient: token, envelope unwrap, 401 → logout)
   │
   │  HTTPS /api
   ▼
Express ── routes → validate → authenticate → authorize → controllers → services → repositories
                                                                            │
                                                                            ▼
                                                                    MySQL 8 (InnoDB)
```

- **Frontend:** pages use hooks (`useEvents`, `useBookings`, `useApi`), hooks use services, services use one Axios
  client. Business rules the UI explains early (sold out, started, cancellable) live in `utils/bookingRules.js`.
  A development mock of the whole API (`VITE_API_MODE=mock`) plugs in as an Axios adapter, so the same code runs
  against the mock or the real backend.
- **Backend:** routes only wire middleware; controllers translate HTTP; services hold business rules and
  transactions; repositories hold parameterised SQL. See [server/README.md](server/README.md).

## 4. Folder structure

```
afterhours/
├── frontend/            React app            → frontend/README.md
│   └── src/ components, pages, hooks, services (+ mock), context, routes, utils, __tests__
├── server/              Express API (TypeScript) → server/README.md
│   ├── src/ config, routes, validators, middleware, controllers, services, repositories, utils, types
│   ├── migrations/ 001_initial_schema.sql, 002_event_media.ts (run in order, recorded)
│   ├── database/ migrate.ts, init.ts, seed.ts, setup.sql
│   └── tests/ unit, auth, events, bookings, integration, helpers
├── docs/
│   ├── API_CONTRACT.md            every endpoint, request, response and error
│   ├── BACKEND_INTEGRATION_PLAN.md   how the backend was planned around the existing frontend
│   └── TEST_REPORT.md             actual test results and coverage
└── prompts/             AI chat history, exported unedited
```

## 5. Database schema

```
users (id, name, email UNIQUE, password_hash, role ENUM('customer','admin'), created_at, updated_at)
  │ 1
  │
  │ n
bookings (id, booking_ref UNIQUE, user_id FK, event_id FK, tickets > 0,
          unit_price, total_price, status ENUM('confirmed','cancelled'),
          booking_date, cancelled_at, created_at, updated_at)
  │ n
  │
  │ 1
events (id, event_code UNIQUE, name, venue, category ENUM, event_date (UTC),
        ticket_price DECIMAL ≥ 0, total_seats > 0, available_seats UNSIGNED ≤ total_seats,
        deleted_at, created_at, updated_at)
```

- Money is `DECIMAL`, never `FLOAT`. Times are UTC.
- `available_seats` is `UNSIGNED` and checked against `total_seats`, so the database itself refuses an oversold state.
- Foreign keys use `ON DELETE RESTRICT`; events are soft-deleted (`deleted_at`) so booking history is never orphaned.
- Indexes: event date, category + date, price, name, venue; bookings by user + date and by event + status.

Full DDL: [server/migrations/](server/migrations/). Each numbered migration runs once and is recorded in a
`schema_migrations` table; `npm run db:migrate` applies whatever is pending and is safe to repeat.

Roles are `customer` and `admin` (the assessment's "user" is called `customer` throughout, from the database to the UI).

## 6. Setup and running

### Prerequisites
- Node.js 20 or newer
- MySQL 8.0 or newer (developed against 8.4 on Windows and 8.0 on Linux). The templates assume
  `localhost:3307` and a user `afterhours_user`; change `DB_PORT` / `DB_USER` if yours differ.

### MySQL (once)

```bash
# edit server/database/setup.sql and replace CHANGE_ME with a password
mysql -u root -p < server/database/setup.sql
```

This creates `afterhours`, `afterhours_test` and a user `afterhours_user` limited to those two databases.
If you created the databases and user yourself, make sure the user can `CREATE`, `DROP`, `ALTER`, `INDEX` and
`REFERENCES` on both, because `db:migrate` and the test setup create the tables.

The two databases never mix: tests only run against a name ending in `_test`, and the app refuses to start in
development or production with one.

### Backend

```bash
cd server
npm install
cp .env.example .env               # DB_PASSWORD, JWT_SECRET, ADMIN_NAME/EMAIL/PASSWORD
cp .env.test.example .env.test     # DB_PASSWORD (DB_NAME must end in _test)
npm run db:migrate                 # creates or updates the tables (safe to repeat)
npm run db:seed -- --sample-events # first admin + 15 sample events
npm run dev                        # http://localhost:4000/api/health (TypeScript via tsx)
# production: npm run build && npm start   (compiles to dist/)
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env               # VITE_API_MODE=live to use the backend, mock to run without it
npm run dev                        # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:4000`, so no CORS setup is needed locally.

If the API logs *"needs the server's RSA public key"*, make sure `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` is in
`server/.env` and `server/.env.test` (see [server/README.md](server/README.md)).
Log in with the admin from your `.env`, or register a customer account.

## 7. API documentation

Every endpoint, with request bodies, responses, rules and error codes: **[docs/API_CONTRACT.md](docs/API_CONTRACT.md)**.

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | public |
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/events` | logged in (`?includePast=true` admin only) |
| GET | `/api/events/search` | logged in |
| GET | `/api/events/:id` | logged in |
| POST | `/api/events` | admin |
| PUT | `/api/events/:id` | admin |
| DELETE | `/api/events/:id` | admin |
| POST | `/api/events/:id/add-seats` | admin |
| POST | `/api/events/:id/book` | logged in |
| GET | `/api/bookings/me` | logged in |
| POST | `/api/bookings/:id/cancel` | booking owner |

Every response uses `{ success, message, data, meta? }` or `{ success: false, code, message, errors? }`.

## 8. Authentication and authorisation

- Passwords are hashed with bcrypt. Login returns a JWT (`sub`, `role`, `exp`) signed with `JWT_SECRET`.
- Every protected request verifies the signature and expiry, then reloads the user from the database. A deleted
  user or a changed role takes effect immediately; a role claim in the token is never trusted on its own.
- `authorize('admin')` guards every write on events. Customers get `403`; missing or bad tokens get `401`
  (`TOKEN_EXPIRED` for expired ones, which the frontend turns into a logout).
- Nobody can register as an admin: the register endpoint ignores `role`. The first admin is created by
  `npm run db:seed` from environment variables; there are no admin credentials in the code.
- Login and register are rate limited per IP.

## 9. Business rules

| Rule | Where it's enforced |
|---|---|
| Event codes are unique (trimmed, case-insensitive), on create and update | Service check + `UNIQUE` key |
| Tickets must be a whole number ≥ 1 (`"2"`, `2.5`, `0`, `null` rejected) | Validator; `CHECK (tickets > 0)` |
| Tickets can't exceed seats left; a rejected request changes nothing | Booking transaction with `FOR UPDATE`; `UNSIGNED` seats |
| Events that have started can't be booked, edited, cancelled or given seats | Services (one `hasStarted` rule) |
| Total = price at booking time × tickets, calculated on the server | `unit_price` / `total_price` snapshot |
| Only the owner can cancel, only before the start, only once; seats return exactly once | Cancellation transaction, re-checked under lock |
| Cancelled bookings stay in history | Status change, never a delete |
| Events with confirmed bookings can't be deleted; others are soft-deleted | `409 EVENT_HAS_BOOKINGS`; `deleted_at`; `ON DELETE RESTRICT` |
| Seats change only through add-seats (total and available together) | Update rejects seat fields |

The frontend mirrors these rules to explain problems early (disabled buttons with reasons, inline messages), but it
never relies on them: the backend checks everything again.

## 10. Testing and test results

The backend was built test-first: for each feature the failing tests were committed first (`test: ... (red)`),
then the implementation (`feat: ... (green)`), then any refactor. The git history shows each step.

```bash
cd server && npm test            # 222 tests on the afterhours_test database
cd server && npm run typecheck   # strict TypeScript, no emit
cd server && npm run test:coverage
cd frontend && npm test          # 135 tests
cd frontend && npm run test:coverage
```

| Suite | Tests | Statements | Branches | Lines |
|---|---|---|---|---|
| Backend | 222 passed, 0 failed | 96.36% | 79.86% | 98.02% |
| Frontend | 135 passed, 0 failed | 62.27% | 66.61% | 63.33% |

Frontend coverage is lower because the 3D landing hero draws with WebGL, which the test environment can't run;
its maths and controls are unit-tested and the drawing was checked in a real browser (details in the test report).

Highlights: a contract test checks that every API call in the frontend has a matching backend route;
10 parallel bookings for 5 seats → exactly 5 succeed; a forced failure mid-booking leaves no booking
and no seat change; two parallel cancels return seats once. Removing the row lock makes the concurrency test fail,
which shows the test depends on it.

Full results, per-file breakdown and the end-to-end check: **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)**.

## 11. Deployment

> **Status:** deployed and connected. The frontend is on Netlify
> (https://verdant-daifuku-cdc6e8.netlify.app), built with `VITE_API_MODE=live` and `VITE_API_BASE_URL` pointing at
> the backend on Render (https://afterhours-backend-gwh3.onrender.com), which uses a cloud-hosted MySQL database.
> The backend's `CLIENT_URL` allows the Netlify address. On Render's free plan the first request after a quiet
> period takes about a minute while the server wakes up.

**Demo frontend only (no backend):** `cd frontend && npm run build`, then upload the `dist` folder (Netlify Drop or
Vercel). `_redirects` / `vercel.json` make links like `/events/3` work on refresh.

**Full deployment:**

1. **Database:** create a MySQL 8 database on a hosted provider (for example Aiven, Railway or TiDB Cloud).
   Point the server's `.env` at it and run `npm run db:migrate` and `npm run db:seed` from your machine.
   Set `DB_SSL=true` if the provider requires TLS.
2. **Backend** (for example Render, as a Node web service): root directory `server`, build
   `npm ci && npm run build`, start `npm start`. Environment: `NODE_ENV=production`, `DB_*`, a long `JWT_SECRET`, `JWT_EXPIRES_IN`, and
   `CLIENT_URL` set to the frontend's URL. Check `GET /api/health`.
3. **Frontend** (Vercel): root directory `frontend`, framework Vite. Environment: `VITE_API_MODE=live`,
   `VITE_API_BASE_URL=https://<your-api>/api`. `frontend/vercel.json` sends every path to `index.html`, so links
   like `/events/3` work.
4. Test register → book → cancel and the admin flows on the live URLs.

## 12. Design decisions

| Decision | Why |
|---|---|
| Response envelope `{ success, message, data }` | One shape for every response; the frontend unwraps it in one place (`httpClient.js`) |
| Lowercase roles and statuses everywhere | One vocabulary from the database to the UI, no mapping layer |
| Seats change only through add-seats | Editing seats directly could make total and available seats disagree with bookings |
| Soft delete, refused while confirmed bookings exist | Customers holding tickets keep them; cancelled history keeps its event |
| `GET /events/:id` and `includePast` added to the assessment's endpoint list | The details page needs one event; the admin overview needs past events |
| Booking references like `AH-7F3K2Q` | Customers need something readable; ids alone aren't |
| Search dates sent as the user's local day | "Events on the 20th" should mean the 20th where the user is |
| Optional photo and description on events | Cards and the event page are photo-led; the fields are optional, https-only and validated, and sample events use free Unsplash photos |
| Numbered migrations recorded in `schema_migrations` | Repeatable, safe to re-run, and an existing database is adopted without losing data |
| Demo mode labelled on every page | The public demo uses sample data; nobody should mistake it for the real backend |
| Token in localStorage, short-lived, logout on expiry | Simple and survives refresh; the trade-off (XSS exposure) is noted in `tokenStorage.js` |

The planning behind these: [docs/BACKEND_INTEGRATION_PLAN.md](docs/BACKEND_INTEGRATION_PLAN.md).

## 13. My AI usage

### Tools

- **Claude (Anthropic), Claude Opus 5.5 in claude.ai**, used throughout the project. The complete conversations are
  in [`prompts/`](prompts/), exported unedited. Every commit made with AI help carries a
  `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

### What Claude did

- Turned the assessment PDF into a plan and a list of edge cases.
- Generated the frontend from my design brief (AFTERHOURS identity, pages, components, hooks, dev mock) and the
  frontend tests.
- Inspected the frontend and wrote the backend integration plan, then built the backend test-first: wrote the failing
  tests, ran them to confirm they failed, implemented until they passed, and refactored.
- When I asked for TypeScript, migrated the backend from JavaScript to strict TypeScript step by step, keeping the
  existing tests green throughout, then added the database-separation rule (red → green) and a frontend contract test.
- Installed MySQL in its workspace and ran every test suite there; ran the frontend against the real API in a
  headless browser; produced the coverage numbers and wrote the documentation.

### Decisions and direction that were mine

- The product concept and visual direction (AFTERHOURS, dark midnight and ivory, ticket-style UI), and the
  frontend and backend briefs that set the stack (React + Tailwind, Express + MySQL, then TypeScript) and the
  working method.
- My local MySQL 8.4 setup on Windows (port 3307, `afterhours_user`, separate development and test databases).
- Building the frontend first, removing the demo-data badge, and the integration decisions when asked:
  the `{ success, message, data }` envelope, lowercase roles and statuses, and seats changing only through Add seats.

### Problems found along the way

These came up during the AI-assisted work and were fixed before committing:

- The production build failed because font imports in CSS couldn't be resolved; moved to `main.jsx`.
- A test date with milliseconds would have been flaky, because MySQL rounds fractional seconds on `DATETIME`.
- MySQL reports a different foreign-key error code to a limited-privilege user; the test was adjusted to accept both.
- The tests caught a copy bug ("1 event match your filters").
- A commit message stated the wrong test count; it was corrected.
- To check the concurrency test was meaningful, the row lock was removed temporarily: the test failed as it should.
- TypeScript 7.0 was the latest release, but ts-jest and typescript-eslint didn't support it yet, so the project
  pins TypeScript 6.0.
- During the migration, one test had to switch to `import * as` for the event repository, because TypeScript's named
  exports have no default export.

### What I reviewed, changed and tested myself

I worked on this project step by step because there were quite a few things to understand, especially when connecting the frontend, backend and database.

I started by going through the assessment requirements and understanding what the application was supposed to do from both the customer's and the admin's point of view. I paid particular attention to the complete flow: registering, logging in, discovering events, booking tickets, viewing bookings and cancelling them. I also worked through the admin side, including creating events, updating details and managing available seats.

On the technical side, I spent time understanding how the frontend communicates with the backend and how the backend processes a request before saving anything to MySQL. I focused on the API routes, controllers, services, database queries and migrations rather than looking at the application as just a collection of screens.

One area I found particularly important was the booking logic. Initially, I mainly thought about checking whether enough seats were available and then creating a booking. While working through the implementation, I understood why that is not enough when multiple people try to book tickets at the same time. I learned how database transactions and `SELECT ... FOR UPDATE` help prevent two customers from booking the same remaining seats. I also understood why booking and cancellation operations need to either complete fully or roll back without leaving the database in an inconsistent state.

I also paid attention to keeping the frontend and backend consistent. I worked through decisions such as using a common API response structure, keeping role and booking status values consistent, and handling seat changes separately through the Add Seats functionality rather than allowing them to be changed casually while editing an event.

For the practical setup, I ran the database migrations and seed command from my local environment. I confirmed that the admin account was created and that 15 sample events were added. I also ran the frontend production build, checked the generated build, and opened the application through the local preview to make sure the pages were displaying correctly. I then worked on deploying the frontend through Netlify and the backend through Render.

I did not understand every part of the implementation immediately. There were times when I had to go back to the code, check the terminal output, understand an error and try again. That process was useful because it made me look beyond whether something simply appeared to work on the screen.

### Reflection

AI was a big part of my development process for this project, and I would be honest about that. I used it as a development assistant to help me understand the assessment, plan the application, work through implementation, debug errors and improve the overall structure.

It definitely saved time, especially when I was dealing with unfamiliar backend concepts or trying to connect different parts of the application. Instead of getting stuck on one error for a long time, I could get an explanation, try a solution and move forward.

However, I also realised that getting code generated does not automatically mean that I understand it or that it is correct. There were situations where I had to slow down, check the actual files, compare the frontend and backend behaviour, read build logs and understand why a particular change was needed. I learned that blindly accepting a suggested solution can create more problems later, especially when working with environment variables, database connections and deployment settings.

The most valuable part of this project for me was understanding concepts that I had previously only heard about, such as JWT authentication, database migrations, transactions, row locking and the importance of testing edge cases. I also got a better understanding of why validation should happen on the backend and why the database should protect important business rules as well.

I think the biggest change in the way I worked was that I started asking not just *"How do I make this feature work?"* but also *"Why is it implemented this way, and what could go wrong?"*

If I were starting this project again, I would break the work into smaller milestones from the beginning, maintain clearer Git commits as I go, and make sure I understand and verify each feature before moving to the next one.

Overall, this project taught me that AI can make development faster, but understanding the code, making decisions and taking responsibility for the final result still matter most. I see it as a tool that helped me learn and build, not a replacement for learning the engineering behind the application.
