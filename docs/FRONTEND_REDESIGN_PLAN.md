# Frontend redesign plan (Phase 1)

Written after inspecting `frontend/` and the backend contract, before changing any code.
Goal: replace the current dark "ticket stub" look with the vibrant AFTERHOURS identity from the redesign brief,
keep every working feature and test, and stay exactly on the API contract.

---

## 1. Existing architecture

**Stack:** React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Axios, lucide-react,
self-hosted fonts (Big Shoulders Display, Instrument Sans). Tests: Vitest 5 + React Testing Library.
Plain JavaScript (`.jsx` / `.js`), ~4,300 lines in 75 source files.

```
src/
  App.jsx                 routes (BrowserRouter; HashRouter only for the single-file preview build)
  layouts/                MainLayout (navbar, footer, skip link), AdminLayout (sidebar)
  routes/                 ProtectedRoute, AdminRoute, GuestRoute, navigation.js (links per role)
  context/                AuthContext (session, JWT expiry timer, 401 → logout), ToastContext
  hooks/                  useApi (request state, stale-response guard), useEvents (list vs search, debounced),
                          useBookings, useAdminEvents, useDebounce, useAuth
  services/               httpClient (Axios + token + envelope unwrap), authService, eventService,
                          bookingService, apiError, tokenStorage, config (VITE_API_MODE)
  services/mock/          dev mock of the whole API as an Axios adapter (same contract as the backend)
  utils/                  bookingRules (sold out / started / canBook / canCancel), validators, format, hash
  components/ui/          Button, FormInput, FormSelect, Modal, ConfirmationDialog, Toast, Skeletons,
                          EmptyState, ErrorState, StatusBadge, Logo, LoadingSpinner
  components/events/      EventCard, EventGrid, EventArt (generated SVG posters), SearchBar, CategoryTabs,
                          FilterPanel, AvailabilityBadge
  components/booking/     BookingPanel, BookingModal, TicketStepper, BookingSummary, TicketConfirmation, BookingCard
  components/admin/       AdminEventTable, EventForm, AddSeatsModal, StatCard
  components/layout/      Navbar, AccountMenu, Sidebar, Footer
  pages/                  Landing, Login, Register, Events, EventDetails, MyBookings, Profile, NotFound,
                          admin/ Overview, ManageEvents, EventForm, ManageSeats
```

**Routes:** `/`, `/login`, `/register`, `/events`, `/events/:id`, `/bookings`, `/profile`, `/admin`,
`/admin/events`, `/admin/events/new`, `/admin/events/:id/edit`, `/admin/seats`, `*` (404).

**What's worth keeping as-is:** the service layer, the mock-vs-live switch, AuthContext, route guards,
`bookingRules.js`, validators, the hooks, and the accessible Modal / Toast / FormInput behaviour. The redesign
should replace *presentation*, not this plumbing. All 87 tests exercise this logic and must keep passing.

## 2. Current features (all working, tested, and verified against the live backend)

- Register / login with validation, password toggle, API errors, session expiry → logout
- Discover: debounced name search, category tabs, venue / date range / price range filters in the URL, loading,
  empty and error states
- Event card Book button disabled with a reason when sold out or started; booking modal with stepper, live total,
  double-submit guard, confirmation only from the server response, reload on stale seat errors
- Event details page with booking panel
- My bookings: All / Upcoming / Past / Cancelled, cancel only when allowed, confirmation dialog
- Admin: overview stats, manage events (create / edit without seats / delete with 409 handling), add seats
- Responsive to 390 px, skip link, focus ring, reduced motion respected

## 3. Design problems (why it feels dull)

1. **One mood everywhere.** Every page is the same midnight background with one orange accent. No light sections,
   no rhythm between pages, nothing that signals "festival".
2. **No photography.** Events use generated SVG posters. They're tidy but abstract, and the brief wants real,
   cinematic event photos to carry the experience.
3. **Identical cards.** Every event is the same ivory ticket; nothing is featured, nothing breaks the grid.
4. **Quiet typography.** Condensed display type is used, but at modest sizes, single-coloured, never as a graphic.
5. **Almost no motion.** One hero animation; no page transitions, staggered entrances, scroll reveals or
   micro-interactions.
6. **Landing page lacks energy.** No marquee, no trending row with real images, no "why AFTERHOURS" story, no
   closing CTA.
7. **Details page is thin.** No cover image, no description, and the booking panel looks like the cards.
8. **Admin looks like the customer side.** The brief asks for its own character.

## 4. Recommended redesign plan

### Design system (Phase 2)

| Token | Value | Role |
|---|---|---|
| Midnight Ink | `#111126` | deep sections, admin shell, text on light |
| Electric Violet | `#7357FF` | category accents, links, focus |
| Neon Pink | `#FF4F8B` | category accents, highlights in headings |
| Festival Orange | `#FF713B` | primary actions (Book, Explore events) |
| Acid Lime | `#C8F169` | secondary highlights, "available" states, active chips |
| Warm Cream | `#F5F0E8` | light sections and page backgrounds for breathing space |

- **Rhythm:** alternate cream and midnight sections instead of one dark page. Gradients only on a few hero /
  CTA surfaces, never as a default background.
- **Type:** an expressive, very bold display face for oversized headings (word-level colour highlights as the
  brief asks), a clean grotesque for UI and body. Final pair chosen and checked in Phase 2.
- **Photography:** large cinematic hero, image-led cards with a fixed aspect ratio, gradient overlays for text
  legibility, hover zoom, `loading="lazy"`, a fallback image when a URL fails, meaningful alt text.
- **Motion** (Motion for React): hero text reveal, staggered card entrances, scroll reveals, page transitions,
  modal transitions, animated chips, nav underline, count-up stats. All short, none blocking input, all off
  under `prefers-reduced-motion`.
- **Components:** Navbar with animated underline, marquee, EventCard (standard + featured variants),
  CategoryTile, SectionHeading, Button variants, Badge / Chip, PhotoWithFallback, Reveal wrapper, StatCounter.

### Pages (Phases 3–6)

- **Landing:** hero (oversized headline, photo collage, animated graphic, Explore events + secondary CTA, scroll
  cue), marquee, Trending this week (real events from the API, featured card larger), Explore by experience
  (category tiles), Why AFTERHOURS, final CTA, footer with nav, socials and copyright.
- **Discover:** search by name and venue, category chips, date and price filters, **sort**, clear all, skeletons,
  creative empty state, responsive grid with featured cards.
- **Event details:** full-width cover, title and category, date / time / venue, description, seats left, booking
  panel with quantity, estimated total and a clear summary. The confirmed total always comes from the server.
- **Auth:** split screen, photo one side, form the other. Register always creates a customer.
- **My bookings:** welcome, summary counts, confirmed vs cancelled (cancelled visibly muted), event images,
  reference, tickets, total paid, booking date, status, cancel only when eligible, confirmation dialog.
- **Admin:** its own darker, denser character; count-up stats, event table, create / edit / delete, add seats.

### Process

Keep the logic layer, rebuild components and pages in place, keep the test IDs and accessible names that tests
rely on (or update tests first where the UI changes on purpose), run tests, lint, build and a browser check
(desktop + 390 px) at the end of every phase.

## 5. Dependencies required

| Package | Why |
|---|---|
| `motion` (Motion for React, v15, supports React 19) | animations, page and modal transitions, scroll reveals |
| New `@fontsource/*` display + text fonts | the new type pairing (self-hosted, no external font requests) |

Everything else (React Router, Tailwind 4, lucide-react, Axios, Vitest) is already installed.

## 6. Backend integration requirements and conflicts

The brief's endpoint list matches the backend, plus two endpoints the frontend already uses and keeps:
`GET /api/events/:id` (details page) and `GET /api/events?includePast=true` (admin).
Responses use `{ success, message, data, meta? }`; errors `{ success: false, code, message, errors? }`.

Where the brief asks for something the current API can't provide:

| Brief asks for | API today | Options |
|---|---|---|
| Categories Music, Comedy, Sports, Art & Culture, Food & Drink, Theatre | `concert`, `conference`, `sports`, `theatre` (DB ENUM; the assessment's own example list) | Keep the four; relabel in the UI (concert → Music). Tiles: Music, Conferences, Sports, Theatre (§7.1) |
| A real photo and a description per event | Event has neither field | Add optional `imageUrl` and `description` to the API, built red → green (§7.2) |
| Sort events | Always soonest first | Add `sort` to the API, built red → green (§7.3) |
| "Host an event" CTA | No organiser sign-up exists (admins are seeded) | Links to a "For organisers" section on the landing page (§7.4) |
| Admin "Total bookings" | No endpoint lists all bookings | Show **tickets sold** instead, computed from `totalSeats − seatsAvailable` over all events (real data, no new endpoint) |
| Tagline "The City Is Your Playground." | Frontend copy only | Use it as the main tagline; keep "Discover. Reserve. Experience." as the secondary line |

Rules that stay as they are: totals shown before booking are estimates from the API's `ticketPrice`; the confirmed
total comes from the booking response. Sold-out and started events can't be booked. Cancel only when eligible.
Admin pages stay behind `AdminRoute`, and the backend enforces roles anyway. The mock stays separate and is never
presented as the real backend.

---

## 7. Decisions (confirmed 11 Dec 2026)

**7.1 Categories: keep the API's four.** No backend change. Display labels: concert → **Music**,
conference → **Conferences**, sports → **Sports**, theatre → **Theatre**. Each gets its own colour and photo.
Comedy, Art & Culture and Food & Drink are left out rather than shown as tiles that could never have events.

**7.2 Photos and descriptions: new optional event fields.**
- API: `imageUrl` (https URL, optional) and `description` (up to 2,000 characters, optional) on create, update
  and every event response (`null` when not set). Database: `image_url VARCHAR(500) NULL`, `description TEXT NULL`.
- Admin form: two new optional inputs, with an image preview.
- Seed data: a different, relevant photo and a short description for each sample event.
- Frontend: when `imageUrl` is missing or fails to load, a curated photo for the event's category is shown instead,
  so a card is never blank and never shows an unrelated picture.
- Built test-first in the backend (red → green), then the frontend tests are updated before the UI changes.

**7.3 Sorting: new `sort` query parameter.**
`GET /api/events` and `GET /api/events/search` accept `sort=date` (default, soonest first), `price_asc` or
`price_desc`; anything else is a 422. Ties keep date order. Built red → green; the Discover page keeps the
choice in the URL.

**7.4 "Host an event": a For organisers section.** The hero's secondary CTA scrolls to a landing section that
explains how events get listed and shows a contact email as text with a `mailto:` link. No fake form.

**7.5 Admin "Total bookings".** Shown as **tickets sold**: the sum of `totalSeats − seatsAvailable` over all events
from `GET /api/events?includePast=true&limit=100`. Real data, no new endpoint.

## 8. Open item: photo hosting

This workspace's network blocks `images.unsplash.com`, so photos can't be loaded or screenshot here yet.
Two ways forward:
- **Allow `images.unsplash.com`** in claude.ai Settings → Capabilities, so every photo URL can be checked
  in the browser and screenshots show real images; or
- photos are chosen without loading them here and checked on the developer's machine. The category fallback
  still applies if one fails.

## 9. Progress

| Phase | Status |
|---|---|
| 1 Inspection and plan | Done |
| 2 Design system, navigation, API additions | Done: palette, type, motion, shared components, navbar, footer, page transitions; API `imageUrl`, `description`, `sort` (red → green), seed photos |
| 3 Landing and discovery | Next |

Photos: chosen from Unsplash's search pages (free photos only, Unsplash+ excluded) via the web-fetch tool, since the
build workspace can't load `images.unsplash.com` directly. They are not yet seen rendered in this workspace.
