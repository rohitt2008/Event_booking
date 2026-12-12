# Stubs: Event Ticket Booking System

[![CI](https://github.com/rohitt2008/Event_booking/actions/workflows/ci.yml/badge.svg)](https://github.com/rohitt2008/Event_booking/actions/workflows/ci.yml)

A full-stack (MERN) app for booking event tickets, built test-first for the Incubyte
Software Craftsperson kata. People sign up, browse and search upcoming events, book
seats and cancel bookings. Admins manage the event catalogue.

![Events dashboard](docs/screenshots/events.png)

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Running locally](#running-locally)
- [Running the tests](#running-the-tests)
- [API reference](#api-reference)
- [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
- [Screenshots](#screenshots)
- [Test report](#test-report)
- [My AI Usage](#my-ai-usage)

## Features

**Everyone (signed in)**
- Register and sign in (JWT, passwords hashed with bcrypt)
- Dashboard of upcoming events, soonest first
- Search by name, venue/city, category, date range and price range
- Book tickets with a quantity picker and live total; the Book button is disabled
  (and says why) when an event is sold out or has already started
- "My bookings": upcoming bookings with a Cancel button, plus cancelled and past ones

**Admins**
- Add, edit and delete events
- Add seats to an event

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Node.js, Express 5, Mongoose 9, MongoDB |
| Auth | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| Backend tests | Jest, Supertest, mongodb-memory-server |
| Frontend | React 19, React Router, Tailwind CSS 4, Vite |
| Frontend tests | Vitest, React Testing Library, user-event, jsdom |
| CI | GitHub Actions (unit, API, integration and frontend tests on every push) |

## Architecture

```
event_booking/
├── backend/
│   ├── src/
│   │   ├── app.js            # Express app: routes + middleware, dependencies injected
│   │   ├── container.js      # Composition root: wires services to repositories
│   │   ├── server.js         # Production entry point (MongoDB)
│   │   ├── domain/           # Validation rules for events
│   │   ├── services/         # AuthService, EventService, BookingService, TokenService
│   │   ├── routes/           # Thin HTTP adapters over the services
│   │   ├── middleware/       # authenticate / requireAdmin / error handling
│   │   └── repositories/
│   │       ├── memory/       # In-memory repositories (fast tests)
│   │       └── mongo/        # Mongoose models + repositories (production)
│   ├── scripts/seed.js       # Creates an admin account and sample events
│   └── tests/
│       ├── unit/             # Service rules, tested in isolation
│       ├── api/              # HTTP behaviour through Supertest
│       ├── contracts/        # Shared specs every repository must pass
│       └── integration/      # Contracts + an end-to-end flow on real MongoDB
└── frontend/
    └── src/
        ├── lib/              # API client, formatting and availability helpers
        ├── context/          # AuthProvider (session + API client)
        ├── components/       # Ticket, dialogs, filters, nav
        └── pages/            # Login, Register, Events dashboard, My bookings
```

Design decisions:

- **Layers.** Routes only translate HTTP to service calls. Services hold the business
  rules and know nothing about Express or MongoDB. Repositories hide the database.
- **Dependency injection.** `createApp` and the services receive their collaborators,
  so the same code runs on MongoDB in production and on in-memory repositories in tests.
  The clock is injected too, which keeps "event has started" rules deterministic in tests.
- **Repository contracts.** `tests/contracts/repositoryContracts.js` runs the same specs
  against the in-memory and Mongo repositories. That proves the fast test doubles behave
  like the real database.
- **Errors.** Services throw domain errors (`ValidationError`, `ConflictError`, …) that
  carry an HTTP status. One middleware turns them into `{ "error": "message" }` responses.
- **Concurrency.** Seats are taken with a single conditional update
  (`seatsAvailable >= tickets`), and cancellation flips `confirmed → cancelled`
  atomically. Two simultaneous requests can't oversell an event or return seats twice.

## Running locally

### Prerequisites

- Node.js 20 or newer (developed on Node 22)
- A MongoDB database: a local `mongod`, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone

```bash
git clone https://github.com/rohitt2008/Event_booking.git
cd Event_booking
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

| Variable | Example | Notes |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/event-booking` | Or your Atlas connection string, with a database name such as `/event-booking` |
| `JWT_SECRET` | a long random string | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `1d` | Optional |
| `PORT` | `5000` | Optional |
| `CORS_ORIGIN` | `http://localhost:5173` | Frontend origin |

Create an admin account and some sample events, then start the API:

```bash
npm run seed      # admin: admin@eventbooking.dev / Admin@123 (override with ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev       # http://localhost:5000, restarts on file changes
```

New accounts created through the app are always regular users. The seed script is
the only way to create or promote an admin.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```

During development, Vite forwards `/api` requests to `http://localhost:5000`, so no
frontend configuration is needed. For a deployed frontend, set `VITE_API_URL` to the
backend's public URL (see `frontend/.env.example`).

## Running the tests

```bash
# Backend: services + HTTP API on in-memory repositories, with coverage
cd backend && npm run test:coverage

# Backend: repository contracts and an end-to-end flow against a real MongoDB.
# The first run downloads a MongoDB binary (about 100 MB).
cd backend && npm run test:integration

# Frontend: components and pages
cd frontend && npm run test:coverage
```

## API reference

All endpoints except register/login need `Authorization: Bearer <token>`.
Errors always look like `{ "error": "Human-readable message" }`.

| Method | Path | Who | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | Signed in | Upcoming events, soonest first |
| GET | `/api/events/search` | Signed in | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | Signed in | One event |
| POST | `/api/events` | Admin | Create: `{ code, name, venue, category, dateTime, price, seatsAvailable, description? }` |
| PUT | `/api/events/:id` | Admin | Update any of the fields above |
| DELETE | `/api/events/:id` | Admin | `204` |
| POST | `/api/events/:id/add-seats` | Admin | `{ seats: 50 }` |
| POST | `/api/events/:id/book` | Signed in | `{ tickets: 2 }` → `201` booking |
| GET | `/api/bookings/me` | Signed in | Your bookings, newest first, each with `canCancel` |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancels and returns the seats |

Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `workshop`.

Status codes: `400` invalid input, `401` missing or invalid token, `403` not allowed,
`404` not found, `409` conflict (duplicate code or email, already cancelled).

## Business rules and how they are enforced

| Rule | Where | Tests |
| --- | --- | --- |
| Unique event code on create and update (case-insensitive) | `EventService.ensureCodeIsFree` plus a unique index in MongoDB | `eventService.test.js`, `events.test.js`, integration |
| Tickets must be a whole number ≥ 1 and ≤ seats available; seats unchanged on failure | `BookingService.book` + conditional decrement | `bookingService.test.js`, `bookings.test.js` |
| Past or started events can't be booked | `BookingService.book` (injected clock) | `bookingService.test.js` |
| Booking stores user, event, tickets, total (price at booking time × tickets), booked-at time and status | `BookingService.book` | `bookingService.test.js` |
| Only the booker can cancel, only before the event starts, never twice; seats are returned | `BookingService.cancel` + atomic status flip | `bookingService.test.js`, `bookings.test.js`, integration |

## Screenshots

| | |
| --- | --- |
| Sign in ![Sign in](docs/screenshots/login.png) | Booking dialog ![Booking dialog](docs/screenshots/book.png) |
| My bookings ![My bookings](docs/screenshots/bookings.png) | Admin: add event ![Admin add event form](docs/screenshots/admin-form.png) |

Mobile:

<img src="docs/screenshots/mobile.png" alt="Events dashboard on a phone" width="300">

## Test report

190 tests pass: 127 backend unit/API tests, 12 MongoDB integration tests and 51 frontend tests.
Backend line coverage is about 96% and frontend line coverage about 86%.
The full report, with every test name and per-file coverage, is in
[docs/test-report.md](docs/test-report.md).

## My AI Usage

### Tools I used

- **Claude (Anthropic)** for planning, backend TDD implementation, debugging, frontend UI, and documentation.

### How I used it

- **Planning.** Shared the kata specification to align on the MERN stack, layered folder architecture (`routes` → `services` → `repositories`), and a red-green-refactor commit workflow.
- **Backend & TDD.** Drafted unit, API, and repository contract specs test-first, then implemented the domain rules, Express routes, and MongoDB repositories to make each suite pass.
- **Debugging.** Diagnosed the MongoDB integration test failure in CI (`Missing required sub-document 'driver'`) caused by the MongoDB driver dynamically importing `os` inside Jest's sandbox, and fixed it by passing `os` explicitly in `backend/src/db.js`.
- **Frontend.** Built the React + Tailwind CSS ticket-booking UI, responsive filters, and Vitest/Testing Library component and page tests.

The unedited AI chat history / share links are tracked in the [`prompts/`](prompts/) folder.

### Reflection

Using an AI assistant accelerated scaffolding, boilerplate, and exhaustive edge-case test writing (such as concurrent booking/cancellation and date-range edge cases), letting me focus on verifying business rules, architecture boundaries, and UI behavior. Reviewing each red-green step and running repository contracts against real MongoDB caught integration issues early that pure mocks would have missed.
