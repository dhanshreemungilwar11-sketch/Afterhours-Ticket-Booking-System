# AFTERHOURS frontend

React single-page app for the AFTERHOURS event ticket booking system.
Customers discover, book and cancel tickets; admins manage events and seats.

## Run it

```bash
cd frontend
cp .env.example .env      # VITE_API_MODE=mock works with no backend
npm install
npm run dev               # http://localhost:5173
```

**Demo accounts (mock mode only)**: buttons on the login page fill these in. They don't exist on the real backend,
where you log in with the admin created by `npm run db:seed` or register a customer.

| Role | Email | Password |
|---|---|---|
| Customer | asha@afterhours.dev | Asha@2026 |
| Admin | admin@afterhours.dev | Admin@2026 |

### Switching to the real backend

1. Start the backend on `http://localhost:4000` (see [server/README.md](../server/README.md)).
2. In `frontend/.env`, set `VITE_API_MODE=live`.
3. Restart `npm run dev`. Vite proxies `/api` to the backend, so there is no CORS setup in development.

For a deployed frontend, set `VITE_API_BASE_URL` to the full backend URL (e.g. `https://afterhours-api.onrender.com/api`).

No component changes are needed: the backend and the mock both follow [`docs/API_CONTRACT.md`](../docs/API_CONTRACT.md),
including the `{ success, message, data }` envelope, which `httpClient.js` unwraps in one place.

## Tests

```bash
npm test                  # 135 tests (Vitest + React Testing Library)
npm run test:coverage     # coverage report in coverage/
```

The component tests render the whole app against the development mock, so they exercise
real routing, auth, services and business rules rather than mocked functions.

## How it's built

```
src/
  services/      HTTP client, auth/event/booking services, token storage, error messages
  services/mock/ development mock API (axios adapter) + demo data
  context/       AuthContext (session, expiry), ToastContext
  hooks/         useAuth, useApi, useDebounce, useEvents, useBookings, useAdminEvents
  utils/         bookingRules (the business rules), validators, formatting
  routes/        ProtectedRoute, AdminRoute, GuestRoute, nav links per role
  layouts/       MainLayout, AdminLayout
  components/    ui/ (design system), events/, booking/, admin/, layout/, landing/, auth/
  pages/         one file per screen, admin/ for admin screens
  __tests__/     user-journey tests
```

- **Pages never call axios directly.** They use hooks, hooks use services, services use one `httpClient`.
- **One switch for mock vs live.** The mock is an axios *adapter*, so every request goes through the
  same interceptors, error handling and services in both modes.
- **Business rules live in one file** (`utils/bookingRules.js`) and are unit tested. The UI uses them to
  explain problems early. The backend enforces them again; the UI never relies on its own checks.

## Design decisions

| Decision | Why |
|---|---|
| Events look like printed tickets | The product is tickets, so the ticket stub is the one memorable visual. Everything around it stays quiet. |
| Generated poster art instead of photos | The assessment's Event model has no image field. Random stock photos would be fake data, so each event gets artwork drawn from its category and code. |
| Filters live in the URL | A search can be shared, bookmarked and survives Back. |
| Success only after the server confirms | The confirmation ticket is built from the API response, never from what the user typed. |
| Book is disabled with a reason | Sold out and started events say why instead of failing on click. |
| Cancelled bookings stay visible | The booking history is a record; cancelling changes the status, not the list. |
| Admin delete is refused if bookings exist | Deleting would silently erase customers' tickets. The API returns 409 and the UI shows its message. |
| Edit keeps old booking prices | Bookings store the price at booking time; the edit page says so. |
| No seats field when editing | Seats change only through Add seats, so total and available seats always match the bookings. |
| Search dates are the user's local day | The picked dates are sent as the start and end of that day in the user's time zone. |
| Token in localStorage, short-lived | Simple and survives refresh. Trade-off: readable by XSS, so the app never renders raw HTML and logs out when the JWT expires. |
| `GET /events/:id` and `?includePast=true` | Small additions to the assessment's endpoint list, needed for the details page and admin overview. Documented in the API contract. |

## Accessibility

Labelled inputs with errors announced (`role="alert"`, `aria-describedby`), a visible focus ring everywhere,
modals that trap focus and close on Escape, toasts in an `aria-live` region, a skip link, status shown in text
(not colour alone), and `prefers-reduced-motion` respected.
