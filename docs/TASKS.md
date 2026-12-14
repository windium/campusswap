# Tasks

Who built what, following Part 5 of our proposal. Each of us committed our own work from our own
GitHub account, so the commit history shows who did what.

## Selim Yazıcıoğlu (backend lead) — done

- Repository, Docker PostgreSQL, schema and seed data
- Server: authentication API with password hashing and JWT middleware (F1–F3)
- Listings and photo upload API, storage module (F4, F5)
- Search, filter, sort and pagination API, listing detail API (F6–F8)
- `GET /api/listings/mine` for the dashboard (F11)
- Messaging end to end: API, inbox and conversation pages, polling (F10)
- Client base: Vite app, routing, `api/client.js`, Navbar, Zustand store, `usePolling`, StatusBadge
- API tests (`server/tests`)
- Deployment on Cloudflare: Worker, Hyperdrive + Neon PostgreSQL, R2, secrets (proposal 3.9)

## Ertuğrul Ünal (frontend lead) — done

- Login and sign-up pages, AuthContext (Context + useReducer), ProtectedRoute (F1–F3)
- Client ESLint setup
- Favorites end to end: API, Zustand store, FavoriteButton, favorites page (F9)
- Users and profile API, public profile and edit profile pages (F12)
- Browse page with URL filters, sorting, pagination, ListingCard, FilterPanel, `useListings`, `useDebounce` (F6, F7)
- Listing detail with PhotoGallery, Message seller, owner controls (F8)
- Shared ListingForm, PhotoUploader, sell and edit pages, delete with ConfirmDialog (F4, F5)
- My listings dashboard with status tabs (F11)
- Responsive layout and shared loading, error and empty states

## Together (Week 14)

- [x] API tests and bug fixing
- [x] README update and demo data
- [ ] Presentation rehearsal
