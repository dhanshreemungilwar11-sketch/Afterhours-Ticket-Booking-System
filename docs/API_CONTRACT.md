# AFTERHOURS API contract

The frontend was built before the backend, so this file is the agreement between the two.
The development mock (`frontend/src/services/mock`) follows it exactly, and the real
backend must match it so that switching `VITE_API_MODE` from `mock` to `live` needs no code changes.

All endpoints are prefixed with `/api`. Request and response bodies are JSON.
Protected endpoints need the header `Authorization: Bearer <token>`.

## Data shapes

```jsonc
// User (never includes the password hash)
{ "id": "u_1", "name": "Asha Rao", "email": "asha@example.com", "role": "USER" }  // role: USER | ADMIN

// Event
{
  "id": "ev_1",
  "eventCode": "NGP-JAZZ-01",          // unique, stored trimmed and uppercase
  "name": "Midnight Jazz on the Lake",
  "venue": "Futala Amphitheatre, Nagpur",
  "category": "concert",               // concert | conference | sports | theatre
  "dateTime": "2026-12-20T14:30:00.000Z", // ISO 8601, UTC
  "ticketPrice": 799,                  // rupees, up to 2 decimals
  "seatsAvailable": 120
}

// Booking
{
  "id": "bk_1",
  "bookingRef": "AH-7F3K2Q",           // short, human-readable reference
  "tickets": 2,
  "unitPrice": 799,                    // ticket price at the moment of booking
  "totalPrice": 1598,                  // unitPrice x tickets, never recalculated later
  "status": "CONFIRMED",               // CONFIRMED | CANCELLED
  "bookedAt": "2026-12-11T05:10:00.000Z",
  "cancelledAt": null,
  "event": { /* Event, as it is now */ }
}
```

## Error format

Every error response uses the same shape, so the UI can show `error.message` directly:

```json
{ "error": { "code": "SEATS_UNAVAILABLE", "message": "Only 3 seats are left for this event." } }
```

| Status | When |
|---|---|
| 400 | Validation failed (`VALIDATION_ERROR`), event already started (`EVENT_STARTED`), not enough seats (`SEATS_UNAVAILABLE`) |
| 401 | Missing, invalid or expired token (`UNAUTHENTICATED`), wrong email or password (`INVALID_CREDENTIALS`) |
| 403 | Logged in but not allowed: not an admin, or not the booking owner (`FORBIDDEN`) |
| 404 | Event or booking does not exist (`NOT_FOUND`) |
| 409 | Duplicate email (`EMAIL_TAKEN`), duplicate event code (`EVENT_CODE_TAKEN`), booking already cancelled (`ALREADY_CANCELLED`), event has active bookings (`EVENT_HAS_BOOKINGS`) |

## Endpoints

### Auth
| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | `201 { token, user }` |
| POST | `/auth/login` | `{ email, password }` | `200 { token, user }` |

- Any `role` sent to register is ignored. Admins are created by the seed script only.
- Tokens are JWTs with an `exp` claim. The frontend reads `exp` to log out expired sessions.

### Events (all need a token)
| Method | Path | Who | Success |
|---|---|---|---|
| GET | `/events` | any user | `200 Event[]`, upcoming only, soonest first |
| GET | `/events?includePast=true` | admin | `200 Event[]` including past events (for the admin overview) |
| GET | `/events/search?q=&venue=&category=&from=&to=&minPrice=&maxPrice=` | any user | `200 Event[]`, upcoming only. `q` matches name, `venue` matches venue (both partial, case-insensitive). `from`/`to` are `YYYY-MM-DD`, inclusive. `minPrice > maxPrice` or `from > to` → 400 |
| GET | `/events/:id` | any user | `200 Event` |
| POST | `/events` | admin | `201 Event` |
| PUT | `/events/:id` | admin | `200 Event` |
| DELETE | `/events/:id` | admin | `204`. Rejected with 409 if the event has confirmed bookings |
| POST | `/events/:id/add-seats` | admin | body `{ seats }`, positive whole number → `200 Event` |

`GET /events/:id` and `includePast` are small additions to the assessment's endpoint list:
the details page needs one event, and the admin overview needs past events too.

### Bookings (all need a token)
| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/events/:id/book` | `{ tickets }` | `201 Booking` |
| GET | `/bookings/me` | – | `200 Booking[]`, newest first, cancelled ones included |
| POST | `/bookings/:id/cancel` | – | `200 Booking` with status `CANCELLED` |

## Business rules (enforced by the backend, mirrored in the UI)

1. Event codes are unique (compared trimmed and case-insensitive), on create **and** update.
   Updating an event while keeping its own code is allowed.
2. `tickets` must be a whole number ≥ 1 and ≤ `seatsAvailable`. Strings like `"2"` are rejected.
   A rejected booking never changes `seatsAvailable`.
3. An event whose `dateTime` has passed cannot be booked.
4. A booking stores the price at booking time; later price changes don't touch it.
5. Only the owner can cancel, only before the event starts, and only once.
   Cancelling returns the tickets to `seatsAvailable`.
