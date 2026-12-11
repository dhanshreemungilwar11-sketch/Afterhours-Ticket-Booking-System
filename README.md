# AFTERHOURS — Event Ticket Booking System

Discover. Reserve. Experience.

A full-stack event ticket booking system built for the Incubyte TDD kata.
Customers find events, book tickets and cancel them before the event starts.
Admins create, update and delete events and add seats.

> **Status:** frontend complete (running on a development mock of the API). Backend in progress.

## Repository layout

| Folder | What's in it |
|---|---|
| `frontend/` | React + Vite + Tailwind SPA. See [frontend/README.md](frontend/README.md). |
| `backend/` | REST API (coming next). |
| `docs/API_CONTRACT.md` | Endpoints, data shapes, error format and business rules both sides follow. |
| `prompts/` | AI chat history, exported unedited. |

## Run the frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Sections still to write

- Backend setup
- Screenshots
- Test report (backend + frontend)
- My AI Usage
