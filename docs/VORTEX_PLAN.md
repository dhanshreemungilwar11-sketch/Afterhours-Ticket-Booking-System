# Event Vortex plan (Phase 1: inspection)

The signature landing-page experience: real event cards on a 3D spiral around a glowing centre, travelled through by
scrolling. Written after inspecting the current frontend, before any code changes.

> The "Redline Works — Motorsport Vortex Hero" reference brief mentioned in the prompt was not attached.
> This plan follows the prompt's own description; the reference can refine Phase 2 (design) if it's shared.

---

## 1. Existing architecture (relevant parts)

| Area | Today |
|---|---|
| Framework | React 19, Vite 8, React Router 7 (BrowserRouter), plain JavaScript, Tailwind 4 |
| Design system | AFTERHOURS tokens (ink, violet, pink, orange, lime, cream), Unbounded + Onest, `display-*` type scale, Motion for React already installed and wrapped in `MotionConfig reducedMotion="user"` |
| Shared pieces to reuse | `EventImage` / `eventPhoto()` (event photo or category fallback), `categoryMeta()` (labels + accent per category), `Marquee`, `Reveal`, `Chip`, `Modal` (dialog semantics, focus trap, Escape) |
| Data | `useEvents()` → `listEvents()` / `searchEvents()` through the Axios `httpClient` (envelope unwrapped); dev mock via `VITE_API_MODE=mock` |
| Event details | `/events/:id` page using `GET /api/events/:id` (exists in the backend and the contract) with the booking panel |
| Auth | **Every `/api/events*` endpoint needs a login** (`router.use(authenticate)` in `server/src/routes/event.routes.ts`), matching the assessment's "Events (Protected)" |

## 2. Existing landing page

`src/pages/LandingPage.jsx` (183 lines): text hero with search and a decorative ticket stack (`HeroTicket`),
category tiles (`#categories`), upcoming / selling-fast events **for logged-in users only**, a sign-up prompt for guests,
How booking works (`#about`) and For organisers (`#organisers`). The vortex replaces the hero; the other sections
are rebuilt around it in the landing-page phase.

## 3. Libraries

Installed: react 19.3, react-router-dom 7, motion 15 (DOM animation), lucide-react, axios, tailwindcss 4.
Needed: **`three` 0.187** (only this). Main bundle today: 537 kB (174 kB gzipped).

## 4. Recommended 3D architecture

**Plain Three.js in one imperative class, wrapped by a thin React component.** Not React Three Fiber:

- The brief asks to keep React state and the render loop separate. A `VortexScene` class owns the renderer, camera,
  meshes and loop; React talks to it through a few methods (`setProgress`, `setHovered`, `select`, `setAccent`,
  `dispose`). Scroll position is passed through a ref, so scrolling causes **zero React re-renders**; React state
  changes only when the current event index changes.
- No extra reconciler or helper library: one dependency instead of three (`three`, `@react-three/fiber`, `drei`).
- **Lazy-loaded** with `React.lazy`, so Three.js (~150 kB gzipped) loads only on the landing page, after the
  headline has painted. Other pages never download it.

```
src/components/vortex/
  VortexHero.jsx            sticky hero section: scroll track, overlay UI, fallback switch
  VortexCanvas.jsx          mounts the scene in a <canvas>, passes props/refs, cleans up
  scene/VortexScene.js      Three.js: renderer, camera, cards, light, background, loop, pause, dispose
  scene/spiral.js           pure maths: card position / rotation / scale / opacity for a progress value
  scene/cardTexture.js      draws photo + gradient + text onto a canvas → CanvasTexture (one per card)
  scene/supportsWebGL.js    feature detection
  EventPreviewPanel.jsx     dialog: large image, details from the API, View event / Book tickets, prev/next/close
  EventIndexPanel.jsx       floating list of featured events, jump to / open
  ProgressRail.jsx          one marker per event, hover name, click to travel
  VortexInfo.jsx            bottom-left: n / total, category, name, date, venue, hint
  VortexCarousel.jsx        fallback: horizontal snap carousel (no WebGL, error, or low-power choice)
  VortexAccessibleList.jsx  visually hidden list of buttons mirroring the cards, for keyboard and screen readers
src/hooks/useFeaturedEvents.js
```

**How the pieces work**

- **Spiral:** card *i* sits at angle `θ = i·Δθ − progress·Δθ`, radius shrinking and depth increasing as
  `i − progress` grows, so cards converge on the light. Cards are slightly curved planes (one shared
  `PlaneGeometry` with bent vertices), so every card reuses the same geometry.
- **Scroll:** the hero is a tall section (about one screen per event) with a `position: sticky` stage inside.
  Motion's `useScroll` gives a 0–1 progress for that section only, smoothed with a spring for frame-rate-independent
  movement. Nothing outside the hero is affected.
- **Cards:** each card's texture is drawn once on a 2D canvas (photo, accent gradient, name, category, date, venue,
  price) and uploaded once. Photos load with `crossOrigin="anonymous"`; Unsplash sends CORS headers. Until a photo
  arrives, the card shows its accent gradient. A failed photo falls back to the category photo, then the gradient.
- **Lighting:** an additive radial glow sprite and two thin rotating rings at the centre, blending violet, pink and
  orange, tinted towards the current event's accent; fog for depth; card edge light done in the material (rim tint),
  not with real-time shadows.
- **Hover:** raycast on pointer move (desktop only): card eases forward and straightens, image zoom, a glint band
  sweeps across (shader uniform), and a DOM pill "EVENT NAME · EXPLORE" follows the card.
- **Select:** the card animates to the camera; at the end of the move a DOM `EventPreviewPanel` (dialog semantics,
  focus trap, Escape) fades in over it, so text stays crisp and accessible. Close reverses it.
- **Data:** every field shown comes from the API response. Book tickets goes to `/events/:id`, which runs the
  existing booking flow; nothing is booked from the vortex itself.

## 5. Files that will change

| File | Change |
|---|---|
| `src/pages/LandingPage.jsx` | hero replaced by `<VortexHero>`; rest of the page rebuilt in the landing phase |
| `src/components/landing/HeroTicket.jsx` | removed (replaced by the vortex) |
| `src/components/vortex/*` | new (above) |
| `src/hooks/useFeaturedEvents.js` | new: loads featured events through the existing service layer |
| `package.json` | add `three` |
| `src/__tests__/vortex*.test.jsx`, `src/components/vortex/scene/__tests__/*` | new tests |
| `docs/*`, `README.md` | design notes, screenshots, test report |

No backend file changes are needed unless decision 6.1 or 6.2 below says otherwise.

## 6. Decisions needed

**6.1 Guests can't load events.** The events API requires a login (as the assessment specifies), but the landing page
is public.
- *A (recommended):* guests see the vortex with **experience cards** (Music, Conferences, Sports, Theatre with real
  photos, no prices or dates, because those would be invented) leading to sign-in; after logging in, the vortex
  shows **real upcoming events**.
- *B:* make `GET /api/events` and `GET /api/events/:id` public (read-only). Simpler for the vortex, but it changes
  the assessment's "Events (Protected)" endpoints.

**6.2 What counts as "featured".** The API has no featured flag.
- *A (recommended):* the next upcoming events (soonest first, up to 12 on desktop, 8 on tablet, 6 on mobile). Real
  data, no backend change.
- *B:* add a `featured` flag to events (backend test-first, admin form checkbox).

**6.3 Categories in the brief** (comedy, art, food, nightlife) don't exist in the API. Cards only show the four real
categories, per the earlier decision.

## 7. Performance risks and how they're handled

| Risk | Mitigation |
|---|---|
| Three.js bundle | lazy-loaded chunk, landing page only, loaded after first paint |
| Texture memory (one 1024 px texture per card) | cap card count per device, 1024×640 max, `dispose()` on unmount / data change |
| GPU on laptops and phones | DPR capped at 1.75 (1.5 on mobile), no real-time shadows, no post-processing, fog instead of blur |
| Rendering when not visible | IntersectionObserver + `visibilitychange` pause the loop |
| Allocations per frame | reuse vectors / matrices; no objects created inside the loop |
| Scroll jank | scroll value read through a ref; React re-renders only when the current index changes |
| Weak devices / no WebGL / context loss | detect and switch to `VortexCarousel`; never a blank hero |
| Reduced motion | no automatic drift, glint or parallax; transitions become cross-fades; everything still works |

## 8. Testing approach

- **Pure maths, test-first:** `spiral.js` (positions for a progress value, convergence, card count adapts) and the
  progress → current-event mapping.
- **Components in jsdom** (no WebGL there): the fallback carousel renders the real events; the index panel, progress
  rail, preview dialog (Escape, focus, prev/next, View event link) and keyboard navigation all work; loading, error
  and empty states.
- **Real browser (Chromium with software WebGL):** the scene renders, scrolling advances the counter, clicking a
  card opens the preview, closing returns, and memory doesn't grow after repeated open/close.
- **Limit:** event photos can't load in this workspace (`images.unsplash.com` is blocked), so browser checks here use
  the gradient fallback. The photos themselves need a look on a normal machine.

## 9. Delivery risk

The submission is due on 13 December. The vortex is the largest single piece of frontend work so far, and pages
from the redesign (discover, details, auth, bookings, admin) are still in their pre-redesign layouts. Section 10
offers a scope choice so the core assessment work isn't put at risk.

## 10. Phases (from the prompt)

1 Inspect (this document) → 2 Design → 3 3D scene → 4 Interactions → 5 Data → 6 Responsive → 7 Quality checks.

## 11. Decisions (confirmed 11 Dec 2026)

| Question | Decision |
|---|---|
| What guests see | **Experience cards** for Music, Conferences, Sports and Theatre, with real photos and no prices or dates, leading to sign-in. Logged-in visitors see **real upcoming events**. The events API stays protected. |
| Which events are "featured" | **The next upcoming events**, soonest first: up to 12 on desktop, 8 on tablet, 6 on mobile. No backend change. |
| 3D stack | **Plain Three.js** in one `VortexScene` class, lazy-loaded on the landing page only. |
| Scope | **Core vortex first:** spiral, scroll travel, hover, preview panel, index, progress rail, fallback carousel and reduced motion. Extra polish (glints, light rays, film grain) comes later if time allows. |

## 12. Change of direction: a category vortex (11 Dec 2026)

After the plan above, the vortex was changed to show **the four categories instead of events**:
three photos per category, twelve cards on wide screens and eight on tablets and phones.

- **Why:** categories never change, so the vortex needs no upkeep, never looks empty, and works the
  same for guests and logged-in visitors without touching the protected events API.
- **What each card does:** opens a preview of the category with a link to Discover filtered to it.
  Guests are asked to log in first and land on that page afterwards.
- **What it loses:** real event names, dates and prices aren't in the hero. They're on Discover.

### Status: core vortex built

Spiral and scroll travel (lingering on each card), hover lift with a following label, click to
preview, progress rail, index of every card, current-card counter, category-tinted centre glow,
dust and rings, carousel fallback without WebGL, reduced motion, phone and tablet layouts.
Three.js loads lazily as its own chunk (135 kB gzipped), only on the landing page.

Checked: 27 unit and component tests (spiral maths, card data, hero, fallback, preview, rail,
index), plus a real-browser run in Chromium with software WebGL at 1440x900 and 390x844 (scene
renders, scroll advances the counter, hover label, click opens the preview, Escape closes, rail
travel, canvas removed on leaving the page, reduced motion, no-WebGL fallback).

Not checked here: real photos on the cards (images.unsplash.com is blocked in this workspace and
in the claude.ai preview), so screenshots show the fallback art. Not built yet: glints, light rays
and film grain.
