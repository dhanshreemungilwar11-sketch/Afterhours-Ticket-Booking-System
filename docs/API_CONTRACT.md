# AFTERHOURS API

REST API for the AFTERHOURS event ticket booking system. Base path: `/api`. JSON in, JSON out.
This file is the contract the frontend (`frontend/src/services`) and the backend (`server/src`) both follow.

- [Conventions](#conventions)
- [Health](#health)
- [Auth](#auth)
- [Events](#events)
- [Bookings](#bookings)
- [Error codes](#error-codes)

---

## Conventions

### Authentication

Every endpoint except `/health`, `/auth/register` and `/auth/login` needs:

```
Authorization: Bearer <token>
```

The token is a JWT (HS256) with `sub` (user id), `role` and `exp`. It lasts `JWT_EXPIRES_IN` (default 2 hours).
On every request the server reloads the user from the database, so a changed role or deleted account takes
effect immediately, whatever the token says.

### Response envelope

Success:

```json
{ "success": true, "message": "Events loaded", "data": [ ... ], "meta": { "page": 1, "limit": 50, "total": 8, "totalPages": 1 } }
```

`data` is the resource itself (an event, a booking, a list, or `{ token, user }`). `meta` appears on paginated lists only.

Error:

```json
{ "success": false, "code": "VALIDATION_ERROR", "message": "Tickets must be a whole number.", "errors": [ { "field": "tickets", "message": "Tickets must be a whole number." } ] }
```

`errors` appears on validation failures only (one entry per invalid field). `message` is always safe to show
to the user. No stack traces, SQL or configuration are ever returned.

### Data shapes

```jsonc
// User: the password hash is never returned
{ "id": 3, "name": "Asha Rao", "email": "asha@example.com", "role": "customer" }   // role: customer | admin

// Event
{
  "id": 1,
  "eventCode": "NGP-JAZZ-01",            // unique, uppercase, never reused
  "name": "Midnight Jazz on the Lake",
  "venue": "Futala Lake Amphitheatre, Nagpur",
  "category": "concert",                 // concert | conference | sports | theatre
  "dateTime": "2026-12-14T15:30:00.000Z", // start time, UTC
  "ticketPrice": 799,                    // rupees, up to 2 decimals
  "totalSeats": 140,                     // capacity
  "seatsAvailable": 137,
  "imageUrl": "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?auto=format&fit=crop&w=1600&q=80", // or null
  "description": "Saxophones, a double bass and the lake at midnight..."                                         // or null
}

// Booking
{
  "id": 1,
  "bookingRef": "AH-4YDEZP",
  "tickets": 3,
  "unitPrice": 799,                      // ticket price when booked
  "totalPrice": 2397,                    // unitPrice x tickets, calculated by the server
  "status": "confirmed",                 // confirmed | cancelled
  "bookedAt": "2026-12-11T08:31:02.114Z",
  "cancelledAt": null,
  "event": { /* Event, as it is now */ }
}
```

### Pagination

List endpoints accept `page` (≥ 1, default 1) and `limit` (1–100, default 50), and `sort`:

| `sort` | Order |
|---|---|
| `date` (default) | soonest first |
| `price_asc` | cheapest first, ties soonest first |
| `price_desc` | most expensive first, ties soonest first |

Any other `sort` value is a `422`. Every order ends with the id, so pages never overlap.

---

## Health

### `GET /api/health`

No authentication. Reports whether the API can reach the database.

| Status | Body `data` |
|---|---|
| 200 | `{ "status": "ok", "database": "up", "uptimeSeconds": 12, "timestamp": "..." }` |
| 503 | `{ "status": "degraded", "database": "down", ... }` |

---

## Auth

Both auth endpoints are rate limited per client IP (default 20 requests per 15 minutes) → `429 TOO_MANY_REQUESTS`.

### `POST /api/auth/register`

```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "Tickets2026" }
```

| Rule | |
|---|---|
| name | 2–100 characters (trimmed) |
| email | valid address; trimmed and lowercased |
| password | 8–72 characters with at least one letter and one number |
| role | **cannot be set.** Any `role` in the body is ignored; new accounts are always `customer`. |

| Status | Meaning |
|---|---|
| 201 | `data: { token, user }` |
| 409 `EMAIL_TAKEN` | An account with this email exists (case-insensitive) |
| 422 `VALIDATION_ERROR` | One `errors` entry per invalid field |

### `POST /api/auth/login`

```json
{ "email": "asha@example.com", "password": "Tickets2026" }
```

| Status | Meaning |
|---|---|
| 200 | `data: { token, user }` |
| 401 `INVALID_CREDENTIALS` | Wrong password **or** unknown email: the same answer, so emails can't be probed |
| 422 `VALIDATION_ERROR` | Missing email or password |

---

## Events

All event endpoints need a token. Write endpoints need the `admin` role (checked before validation, so a
customer gets `403` without learning which fields were wrong).

### `GET /api/events`

Upcoming events (start time in the future), soonest first. Deleted events are never listed.

| Query | |
|---|---|
| `page`, `limit`, `sort` | see Pagination |
| `includePast=true` | **admin only**: include events that have started (`403` for customers) |

`200` with `data: Event[]` and `meta`.

### `GET /api/events/search`

Upcoming events matching **all** the filters given. Every filter is optional; with none, this is the same as `GET /events`.

| Query | Matches |
|---|---|
| `q` | event name contains the text (case-insensitive). `%` and `_` are literal characters. |
| `venue` | venue contains the text (case-insensitive) |
| `category` | exactly one of `concert`, `conference`, `sports`, `theatre` |
| `from` | starts at or after. `YYYY-MM-DD` = start of that UTC day; or a full ISO date-time |
| `to` | starts at or before. `YYYY-MM-DD` = end of that UTC day; or a full ISO date-time |
| `minPrice`, `maxPrice` | ticket price between, inclusive (numbers ≥ 0) |
| `page`, `limit`, `sort` | see Pagination |

The frontend sends `from` / `to` as ISO date-times for the start and end of the picked day **in the user's own
time zone**, so "events on the 20th" means the 20th where the user is.

| Status | Meaning |
|---|---|
| 200 | `data: Event[]` (possibly empty) and `meta` |
| 422 | unknown category, invalid date, `from` after `to`, negative or non-numeric price, `minPrice` > `maxPrice`, bad `page` / `limit` / `sort` |

### `GET /api/events/:id`

One event, including one that has already started (the details page shows "booking closed").
`404 NOT_FOUND` for an unknown, malformed or deleted id.

### `POST /api/events` (admin)

```json
{
  "eventCode": "NGP-SUNBURN-27",
  "name": "Sunburn Nagpur",
  "venue": "Reshimbagh Ground, Nagpur",
  "category": "concert",
  "dateTime": "2027-02-20T12:30:00.000Z",
  "ticketPrice": 1299,
  "seatsAvailable": 500,
  "imageUrl": "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1600",
  "description": "Three stages, one night."
}
```

| Field | Rule |
|---|---|
| eventCode | 3–20 letters, numbers or dashes; trimmed and uppercased; must be unique (deleted events included) |
| name | 2–150 characters |
| venue | 2–200 characters |
| category | `concert`, `conference`, `sports` or `theatre` |
| dateTime | ISO date-time in the future |
| ticketPrice | a JSON **number**, 0 or more, at most 2 decimals (`"500"` as text is rejected) |
| seatsAvailable | a JSON whole number from 1 to 100,000. Sets both total and available seats. |
| imageUrl | optional. A full `https://` URL, at most 500 characters. Missing, `null` or `""` means no photo. |
| description | optional. Text, at most 2,000 characters, trimmed. Missing, `null` or blank means no description. |

Any other field (`id`, `totalSeats`, `deletedAt`, ...) is ignored.

| Status | Meaning |
|---|---|
| 201 | `data: Event` |
| 409 `EVENT_CODE_TAKEN` | The code is already used |
| 422 `VALIDATION_ERROR` | |

### `PUT /api/events/:id` (admin)

Same body as create, **without seats**. It replaces the details: leaving out `imageUrl` or `description` clears it. Sending `seatsAvailable`, `totalSeats` or `availableSeats` is a `422`:
seats only change through [add-seats](#post-apieventsidadd-seats-admin), so total and available seats always stay
consistent with existing bookings. Bookings keep the price they were booked at.

| Status | Meaning |
|---|---|
| 200 | `data: Event` |
| 404 | unknown or deleted event |
| 409 `EVENT_CODE_TAKEN` | another event has this code (keeping the event's own code is fine) |
| 409 `EVENT_STARTED` | the event has started; it can no longer be edited |
| 422 | invalid field, or a seat field was sent |

### `DELETE /api/events/:id` (admin)

| Situation | Result |
|---|---|
| The event has **confirmed** bookings | `409 EVENT_HAS_BOOKINGS`; nothing changes |
| Otherwise | `200`. **Soft delete**: the event disappears from every endpoint, but its row stays, so cancelled bookings still show their event in the customer's history |
| Unknown or already deleted | `404` |

Hard deletes are impossible at the database level (`ON DELETE RESTRICT`).

### `POST /api/events/:id/add-seats` (admin)

```json
{ "seats": 50 }
```

Adds to **both** total and available seats in one statement. `seats` must be a JSON whole number from 1 to 100,000.

| Status | Meaning |
|---|---|
| 200 | `data: Event` |
| 404 | unknown or deleted event |
| 409 `EVENT_STARTED` | the event has started |
| 422 | invalid `seats` (0, negative, decimal, text, missing) |

---

## Bookings

### `POST /api/events/:id/book`

```json
{ "tickets": 2 }
```

Books for the logged-in user (any `userId`, `unitPrice` or `totalPrice` in the body is ignored).
Runs in one database transaction:

1. Lock the event row (`SELECT ... FOR UPDATE`). Other bookings for the same event wait here.
2. Check: the event exists, hasn't started, and has enough seats.
3. Take the current price as `unitPrice` and compute `totalPrice` on the server.
4. Insert the booking and take the seats.
5. Commit. If anything fails, both writes are rolled back.

| Status | Meaning |
|---|---|
| 201 | `data: Booking` (its `event.seatsAvailable` is the new count) |
| 404 | unknown or deleted event |
| 409 `SEATS_UNAVAILABLE` | "This event is sold out." or "Only 3 seats are left for this event." |
| 409 `EVENT_STARTED` | the event has started |
| 422 `VALIDATION_ERROR` | `tickets` is not a JSON whole number ≥ 1 (`0`, `-2`, `2.5`, `"2"`, `null`, `true`, missing) |

A rejected request never changes the seat count.

### `GET /api/bookings/me`

The logged-in user's bookings, newest first: confirmed and cancelled, including bookings for events that were
later deleted. `200` with `data: Booking[]`. Never includes anyone else's bookings.

### `POST /api/bookings/:id/cancel`

No body. Runs in one transaction that locks the event row, then the booking row (the same order as booking,
which avoids deadlocks), re-checks everything under the lock, sets the status to `cancelled` and returns the tickets
to the event exactly once. The booking is kept, not deleted.

| Status | Meaning |
|---|---|
| 200 | `data: Booking` with `status: "cancelled"` and `cancelledAt` |
| 403 `FORBIDDEN` | not your booking (admins can't cancel customers' bookings either) |
| 404 | unknown or malformed id |
| 409 `ALREADY_CANCELLED` | already cancelled; seats are not returned again |
| 409 `EVENT_STARTED` | the event has started |

---

## Error codes

| HTTP | Code | When |
|---|---|---|
| 400 | `INVALID_JSON` | The body isn't valid JSON |
| 401 | `UNAUTHENTICATED` | Missing, malformed or invalid token, or the user no longer exists |
| 401 | `TOKEN_EXPIRED` | The token has expired |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `FORBIDDEN` | Not an admin, or not the booking's owner |
| 404 | `NOT_FOUND` | Unknown route, event or booking |
| 409 | `EMAIL_TAKEN` | Email already registered |
| 409 | `EVENT_CODE_TAKEN` | Event code already used |
| 409 | `EVENT_STARTED` | Booking, cancelling, editing or adding seats after the event started |
| 409 | `SEATS_UNAVAILABLE` | Sold out or not enough seats |
| 409 | `ALREADY_CANCELLED` | Booking already cancelled |
| 409 | `EVENT_HAS_BOOKINGS` | Deleting an event with confirmed bookings |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 10 kB |
| 422 | `VALIDATION_ERROR` | Invalid input; see `errors` |
| 429 | `TOO_MANY_REQUESTS` | Too many login / register attempts |
| 500 | `INTERNAL_ERROR` | Unexpected server error (details are only logged on the server) |
