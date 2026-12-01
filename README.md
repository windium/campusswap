# CampusSwap

A second-hand marketplace for university students: list items, search and filter, save favorites,
and agree on a deal through in-app messages. CMP309 Web Programming final project, Fall 2026–2027.

| Member | Student ID | Role |
| --- | --- | --- |
| Selim Yazıcıoğlu | 230408041 | Backend lead, messaging |
| Ertuğrul Ünal | 240408016 | Frontend lead, favorites and profiles |

## Stack

- **Client:** React 19, Vite, react-router, Context + useReducer (auth), Zustand (shared counters), CSS Modules
- **Server:** Node.js, Express 5 (ES modules), PostgreSQL with `pg`, JWT (`jose`), PBKDF2 password hashing (Web Crypto)
- **Database:** PostgreSQL 16 in Docker

## Run it locally

You need Node.js 20 or newer and Docker.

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

API tests (server running with fresh demo data): `cd server && npm test`.

Demo accounts after `npm run db:seed` (local testing only): `seller@demo.edu.tr`, `buyer@demo.edu.tr`,
`student@demo.edu.tr`, all with the password `campusswap123`.

## Project structure

```
client/                 React app
  src/api/client.js     every request to the API goes through here
  src/context/          AuthContext (to do, task 1 in docs/TASKS.md)
  src/store/            Zustand store
  src/hooks/            useAuth, usePolling
  src/components/       shared components (Navbar, Spinner, ErrorMessage, ...)
  src/pages/            one component per route
server/                 Express API
  db/schema.sql         tables and constraints
  db/seed.js            demo data
  src/app.js            middleware and routers
  src/routes/           one router per resource
  src/storage.js        saves, reads and deletes photo files
docs/TASKS.md           who builds what, and what is left
```

## API

All endpoints are under `/api` and return JSON. Errors look like `{ "error": "message" }`.
Protected endpoints need `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Status |
| --- | --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | No | Done |
| GET | `/auth/me` | Yes | Done |
| GET | `/listings?q=&category=&condition=&minPrice=&maxPrice=&sort=&page=` | No | Done |
| GET | `/listings/mine` | Yes | Done |
| GET | `/listings/:id` | No | Done |
| POST | `/listings` | Yes | Done |
| PATCH | `/listings/:id`, `/listings/:id/status` | Owner | Done |
| DELETE | `/listings/:id` | Owner | Done |
| POST | `/photos` (raw image body) | Yes | Done |
| GET | `/photos/:key` | No | Done |
| GET | `/conversations` | Yes | Done |
| POST | `/conversations` `{ listingId }` | Yes | Done |
| GET, POST | `/conversations/:id/messages` | Participant | Done |
| GET, PUT, DELETE | `/favorites`, `/favorites/:listingId` | Yes | To do (see docs/TASKS.md) |
| GET | `/users/:id` | No | To do |
| PATCH | `/users/me` | Yes | To do |
