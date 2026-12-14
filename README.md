# CampusSwap

A second-hand marketplace for university students: list items, search and filter, save favorites,
and agree on a deal through in-app messages. CMP309 Web Programming final project, Fall 2026–2027.

**Live:** https://campusswap.windium.workers.dev

| Member | Student ID | Role |
| --- | --- | --- |
| Selim Yazıcıoğlu | 230408041 | Backend lead, messaging |
| Ertuğrul Ünal | 240408016 | Frontend lead, favorites and profiles |

## Features

- Sign up with a university email (`.edu.tr`), log in, stay logged in, log out
- Post listings with 1–4 photos; edit, delete, and mark them Active, Reserved or Sold
- Browse, search by keyword, filter by category, condition and price, sort, page through results
- Listing detail with photo gallery and seller info
- Favorites (heart button) and a saved listings page
- Messaging between buyer and seller, inbox with unread counts
- My listings dashboard, public seller profiles, profile editing
- Responsive layout from 360 px phones to desktop

## Stack

- **Client:** React 19, Vite, react-router, Context + useReducer (auth), Zustand (favorites, unread count), CSS Modules
- **Server:** Node.js, Express 5 (ES modules), PostgreSQL with `pg`, JWT (`jose`), PBKDF2 password hashing (Web Crypto)
- **Database:** PostgreSQL 16 in Docker

## Run it locally

You need Node.js 20 or newer and PostgreSQL 16. The easiest way is Docker; without Docker, install
PostgreSQL (for example Postgres.app) and create a user and database named `campusswap` with the password
`campusswap`.

```bash
# 1. Database
docker compose up -d

# 2. Server (http://localhost:3000)
cd server
cp .env.example .env
npm install
npm run db:init     # create the tables
npm run db:seed     # optional: demo users, listings and a conversation (deletes existing data)
npm run dev

# 3. Client (http://localhost:5173), in a second terminal
cd client
npm install
npm run dev
```

Checks:

- API tests (server running with fresh demo data): `cd server && npm test`
- Lint: `cd client && npm run lint`

Demo accounts after `npm run db:seed` (local testing only): `seller@demo.edu.tr`, `buyer@demo.edu.tr`,
`student@demo.edu.tr`, all with the password `campusswap123`.

## Deployment (Cloudflare)

The live site runs as one Cloudflare Worker (proposal Part 3.9):

- **Workers Static Assets** serves the React build, with single-page-app fallback.
- Requests to `/api/*` run the same Express app inside the Worker (`server/src/worker.js`, `nodejs_compat`).
- **Neon PostgreSQL** through **Hyperdrive** (query caching off), and **R2** for photos (`storage.js` switches to R2).
- The JWT secret is a Worker secret; nothing secret is in the repository.

```bash
cd server
npx wrangler login
npm run deploy              # builds the client, then wrangler deploy (config: server/wrangler.jsonc)
npx wrangler secret put JWT_SECRET   # only once
```

## Project structure

```
client/                 React app
  src/api/client.js     every request to the API goes through here
  src/context/          AuthContext (Context + useReducer)
  src/store/            Zustand store (favorites, unread count)
  src/hooks/            useAuth, useListings, useResource, useDebounce, usePolling
  src/components/       shared components (Navbar, ListingCard, FilterPanel, PhotoUploader, ...)
  src/pages/            one component per route
server/                 Express API
  db/schema.sql         tables and constraints
  db/seed.js            demo data
  src/app.js            middleware and routers
  src/routes/           one router per resource
  src/storage.js        saves, reads and deletes photo files
  tests/                API tests (node --test)
docs/TASKS.md           who built what
```

## API

All endpoints are under `/api` and return JSON. Errors look like `{ "error": "message" }`.
Protected endpoints need `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | No | Create an account / log in, returns a token |
| GET | `/auth/me` | Yes | Current user |
| GET | `/users/:id` | No | Public profile and active listings |
| PATCH | `/users/me` | Yes | Update own profile |
| GET | `/listings?q=&category=&condition=&minPrice=&maxPrice=&sort=&page=` | No | Browse and search |
| GET | `/listings/mine` | Yes | Own listings, all statuses |
| GET | `/listings/:id` | No | One listing with photos and seller |
| POST | `/listings` | Yes | Create a listing |
| PATCH | `/listings/:id`, `/listings/:id/status` | Owner | Edit a listing, change its status |
| DELETE | `/listings/:id` | Owner | Delete a listing and its photos |
| POST | `/photos` (raw image body) | Yes | Upload one photo, returns its key |
| GET | `/photos/:key` | No | Get a photo |
| GET | `/favorites` | Yes | Saved listings |
| PUT, DELETE | `/favorites/:listingId` | Yes | Save / unsave a listing |
| GET | `/conversations` | Yes | Inbox with unread counts |
| POST | `/conversations` `{ listingId }` | Yes | Open (or reuse) a conversation |
| GET, POST | `/conversations/:id/messages` | Participant | Read / send messages |
