# Tasks

Who builds what, following Part 5 of our proposal. Each of us commits our own work from our own
GitHub account, so the commit history shows who did what.

## Done (Selim)

- Repository, Docker PostgreSQL, schema, seed data
- Server: auth (F1–F3), listings and photo upload API (F4–F8), search, filters, sorting, pagination,
  `GET /api/listings/mine` (F11 API), messaging API (F10)
- Client base: Vite app, routing, `api/client.js` (stores the token with `tokenStore`), Navbar (search box
  and unread badge), Zustand store, `usePolling`, StatusBadge, first versions of Spinner / ErrorMessage /
  EmptyState (owned by Ertuğrul, see task 11)
- Messaging pages (F10): inbox and conversation, polling every 10 seconds

Every page below still shows a "This page is not built yet" placeholder (`ComingSoon` in `client/src/App.jsx`).
Replace it with the real page.

## To do (Ertuğrul)

Read `client/src/api/client.js` and `server/src/routes/listings.js` first: they show how requests and
validation work. Start with task 1: until login exists, the messaging pages only show "Please log in".

### 1. Login, sign-up, AuthContext and ProtectedRoute (F1–F3, client side)

- `context/AuthContext.jsx` with **Context + useReducer**: on page load, if `tokenStore.get()` has a token,
  call `GET /api/auth/me`; `login` calls `POST /api/auth/login`, `register` calls `POST /api/auth/register`,
  both save the returned token with `tokenStore.set()`; `logout` clears it. Wrap `<App />` in the provider in `main.jsx`.
- Replace the placeholder in `hooks/useAuth.js` so it reads the context. Keep the same shape (written at the top of
  that file): Navbar and the messaging pages already use it.
- `components/ProtectedRoute.jsx`: while loading show `Spinner`; visitors go to `/login` with
  `state={{ from: location.pathname }}`; then wrap the protected routes in `App.jsx` (there is a TODO).
- `/login` and `/register` pages: field errors under each input, same rules as the server (`.edu.tr` email,
  password at least 8 characters); after success go back to `state.from` or `/`.
- **Done when** you can sign up, log in, refresh and stay logged in, log out, and `/messages` sends visitors to `/login`.

### 2. Client ESLint setup

- Add ESLint for the client (flat config with the React hooks plugin) and an `npm run lint` script.
- **Done when** `npm run lint` passes.

### 3. Favorites API (F9): `server/src/routes/favorites.js`

| Method | Endpoint | Returns |
| --- | --- | --- |
| GET | `/api/favorites` | `{ items: [card, ...] }`, newest saved first |
| PUT | `/api/favorites/:listingId` | `204`; saving twice is fine; `404` if the listing does not exist |
| DELETE | `/api/favorites/:listingId` | `204` |

- All three need `requireAuth`. The `favorites` table already exists (see `server/db/schema.sql`).
- Reuse `CARD_COLUMNS` and `toCard` from `routes/listings.js` so cards look the same everywhere.
- Mount the router in `server/src/app.js` (there is a TODO line).
- **Done when** the endpoints work with curl or Postman, including 401 without a token.

### 4. Users and profile API (F12): `server/src/routes/users.js`

| Method | Endpoint | Returns |
| --- | --- | --- |
| GET | `/api/users/:id` | `{ user: { id, name, department, createdAt }, listings: [card, ...] }`, Active and Reserved only |
| PATCH | `/api/users/me` | Updates `name`, `department`, `phone` (optional, may be cleared); returns `{ user }` |

- Never return `email`, `password_hash` or `phone` from `GET /api/users/:id`.
- Register `/me` before `/:id` in the router.
- **Done when** both work and the validation errors are 400.

### 5. Browse page (F6, F7): route `/`

- Components: `ListingCard`, `ListingGrid`, `FilterPanel` (category, condition, min/max price, sort), `Pagination`, `PriceTag`.
- Keep all filters in the URL with `useSearchParams` (the navbar search already sets `?q=`).
- Hooks: `useListings` (fetches `GET /api/listings` for the current URL; cancel with AbortController), `useDebounce` (400 ms for typed price fields).
- Show Spinner while loading, ErrorMessage with retry, EmptyState for "No listings match your filters".
- **Done when** refreshing a filtered page keeps the filters, and the back button works.

### 6. Listing detail (F8): route `/listings/:id`

- `PhotoGallery` (big photo + thumbnails), title, `PriceTag`, `StatusBadge`, category, condition, meeting point, date, description, seller (link to `/users/:id`).
- Visitors and buyers: **Message seller** calls `api.post('/conversations', { listingId })`, then `navigate('/messages/' + id)`. Send visitors to `/login` first. Also a `FavoriteButton`.
- Owner: **Edit** (to `/listings/:id/edit`) and a status select (`PATCH /api/listings/:id/status`).

### 7. Sell and edit forms (F4, F5): routes `/sell`, `/listings/:id/edit`

- One `ListingForm` for both, with field checks matching the server (title 3–100, description 10–2000, price 0–100000, category, condition, meeting point).
- `PhotoUploader`: pick 1–4 JPG/PNG/WebP files up to 5 MB, upload each one with `api.uploadPhoto(file)` (returns `{ key, url }`), show previews, allow removing. Send the keys as `photoKeys`.
- Edit page: load the listing, only the owner may open it, add **Delete** with a `ConfirmDialog`.

### 8. Favorites (F9): store, button and page

- In `client/src/store/useAppStore.js`: `favoriteIds`, `loadFavorites()`, `toggleFavorite(listingId)`.
- `FavoriteButton` (heart) on cards and the detail page shows the same state everywhere.
- Route `/favorites`: grid of saved listings with an empty state linking back to Browse.

### 9. My listings dashboard (F11): route `/my-listings`

- `GET /api/listings/mine`, tabs Active / Reserved / Sold, actions Edit, Change status, Delete (with `ConfirmDialog`).

### 10. Profile pages (F12): routes `/users/:id` and `/profile`

- Public profile: name, department, member since, grid of their listings.
- Edit profile: name, department, phone. After saving call `updateUser(user)` from `useAuth()` so the navbar updates.

### 11. Responsive pass and shared states

- Check every page at 360 px wide and on desktop.
- You own the shared loading, error and empty states (proposal 5.1). Selim added first versions of
  `Spinner`, `ErrorMessage` and `EmptyState` for the messaging pages; review them, restyle or extend them,
  and make sure every page uses them the same way.

## Together (Week 14)

- API tests with Postman/curl and bug fixing
- README update, demo data, presentation rehearsal
