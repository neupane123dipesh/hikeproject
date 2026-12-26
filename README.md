# TrailAtlas

TrailAtlas is a modern hiking trail discovery and tracking platform for Nepal and beyond. It combines a polished React web app, a React Native/Expo mobile app, a production-minded Express/MongoDB REST API, and shared packages in one npm-workspaces monorepo.

## What you can do

- **Discover trails** — search, filter by difficulty, region, route type, duration, and accessibility/amenity features, find trails near your current location with distance-away labels, switch between grid and map views, and sort by rating, distance, elevation, or popularity.
- **Plan with confidence** — elevation profiles, named waypoints on interactive maps with street/terrain/satellite/dark layers, 5-day trailhead weather from Open-Meteo, and community trail-condition reports.
- **Explore route details** — maps with route lines and named waypoints, distance, elevation, max altitude, duration, best season, permits, getting-there notes, safety guidance, highlights and features, tags, photo galleries, GPX downloads, sharing, and community reviews.
- **Trek Mode** — start a trail and track live GPS position, route progress, recorded track, moving time, distance and elevation gain; pause/resume, auto-tick waypoint stops, and save the finished trek as an activity with XP.
- **Local guide & safety** — browse best-reviewed stays, food stops, activities and region tips by trail; build a custom bucket list with one-tap guide picks; open SOS tools with GPS logging, shareable message, your emergency contact, and Nepal emergency numbers.
- **Share local knowledge** — publish new trails with a live preview, features, and waypoint parsing, edit or delete your own routes, upload photos, and keep private drafts.
- **Save and plan** — save favourite trails, write reviews with 1–5 star ratings, and see rating distributions update live.
- **Track adventures** — log hikes with distance, elevation, duration, notes, and linked trails; dashboard statistics aggregate your totals automatically.
- **Comfortable everywhere** — light/dark themes, per-page titles, installable PWA manifest, and an offline app-shell/public-trail cache.
- **Manage your profile** — update your name, location, bio, avatar, and emergency contact, and change your password.
- **Hike from your phone** — the Expo app mirrors discovery, route details, saving, sign-in, and your dashboard with the same API.

## Tech stack

- **Web:** React 19, Vite, React Router 7, MapLibre GL, shared design system in plain CSS
- **API:** Node.js, Express 5, Mongoose 9, Zod 4 validation, JWT auth, bcrypt, Multer uploads
- **Mobile:** React Native, Expo, Expo Router, SecureStore
- **Shared packages:** `@trail-atlas/shared`, `@trail-atlas/validation`, `@trail-atlas/api-client`
- **Weather & offline:** Open-Meteo forecast API (no API key), service worker cache for the app shell and public trail reads
- **Tooling:** npm workspaces, ESLint, Node test runner

## Repository layout

```text
TrailAtlas/
├── apps/
│   ├── web/                 # React + Vite web app
│   ├── mobile/              # Expo Router mobile app (iOS, Android, web)
│   └── api/                 # Express REST API + Dockerfile + seed script + tests
├── packages/
│   ├── shared/              # Constants, formatters, difficulty metadata
│   ├── validation/          # Cross-platform validation helpers
│   └── api-client/          # Fetch client with structured ApiError handling
├── docs/
│   └── architecture.md
├── .env.example
└── package.json
```

## Quick start

Prerequisites: Node.js 20.19+, npm 10+, and MongoDB running locally or a MongoDB Atlas URI.

```bash
npm install
cp .env.example .env
```

Set a real `JWT_SECRET` in `.env`, then seed the database with 20 Nepal trails, features, waypoints, elevation profiles, condition reports, reviews, 31 local guide places, and demo users:

```bash
npm run seed
```

Start the API and web app in two terminals:

```bash
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:5173
```

### Demo account

After seeding:

- Email: `demo@trailatlas.app`
- Password: `demo12345`

The login page also has a **Fill demo login** button.

## Scripts (from repository root)

| Command | Purpose |
| --- | --- |
| `npm run dev:api` | Start the API with nodemon |
| `npm run start:api` | Start the API with Node |
| `npm run dev:web` | Start the Vite dev server |
| `npm run build:web` | Production build of the web app |
| `npm run lint:web` | Lint the web app |
| `npm run seed` | Seed trails, reviews, and demo users |
| `npm test` | Run API unit tests (Node test runner) |
| `npm run dev:mobile` | Start Expo |
| `npm run export:mobile` | Export Expo bundles for iOS, Android, and web |

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_PORT` | `4000` | API listening port |
| `NODE_ENV` | `development` | Runtime mode |
| `MONGODB_URI` | — | MongoDB connection URI |
| `JWT_SECRET` | dev fallback | Token signing secret (required in production) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `WEB_ORIGIN` | `http://localhost:5173` | Comma-separated CORS origins |
| `UPLOAD_DIR` | `apps/api/uploads` | Local image upload directory |
| `MAX_UPLOAD_BYTES` | `8388608` | Max upload size (8 MB) |
| `VITE_API_URL` | `http://localhost:4000` | API base URL for web (empty in Docker to use same-origin proxy) |
| `WEB_PORT` | `8080` | Host port for the Dockerized web app |
| `EXPO_PUBLIC_API_URL` | `http://localhost:4000` | API base URL for mobile |

Never commit `.env` or real credentials.

## API overview

All responses use `{ success, ... }`. Errors include `{ success: false, message, details? }`.

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | — | Create account, returns JWT |
| `POST` | `/api/auth/login` | — | Sign in, returns JWT |
| `GET` | `/api/auth/me` | Bearer | Current user |
| `PATCH` | `/api/auth/me` | Bearer | Update profile |
| `PATCH` | `/api/auth/password` | Bearer | Change password (requires current password) |

### Trails

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/trails` | — | List/search/filter/sort/paginate published trails |
| `GET` | `/api/trails/featured` | — | Top featured trails |
| `GET` | `/api/trails/meta` | — | Filter facets and aggregate statistics |
| `GET` | `/api/trails/:idOrSlug` | Optional | Trail detail + viewer favourite/review state |
| `GET` | `/api/trails/:idOrSlug/gpx` | Optional | Download the trail as a GPX file (route points + waypoints) |
| `GET` | `/api/trails/:idOrSlug/weather` | Optional | Cached 5-day Open-Meteo forecast for the trailhead |
| `GET` | `/api/trails/:idOrSlug/guide` | Optional | Best-reviewed local stays, food, activities, region tips, and emergency contacts |
| `GET` | `/api/trails/:idOrSlug/reports` | Optional | Recent condition reports + summary counts |
| `POST` | `/api/trails/:idOrSlug/reports` | Bearer | Post a trail condition report (`clear`, `muddy`, `snowy`, `overgrown`, `closed`, `hazard`) |
| `DELETE` | `/api/trails/:idOrSlug/reports/:reportId` | Author/owner/admin | Delete a condition report |
| `POST` | `/api/trails` | Bearer | Create a trail |
| `PATCH` | `/api/trails/:idOrSlug` | Owner | Update a trail |
| `DELETE` | `/api/trails/:idOrSlug` | Owner | Delete a trail and related data |
| `POST` | `/api/trails/:idOrSlug/photos` | Owner | Upload an image (`photo` form field) |
| `DELETE` | `/api/trails/:idOrSlug/photos` | Owner | Remove a photo by URL |

Query parameters for `GET /api/trails`: `search`, `difficulty`, `country`, `region`, `routeType`, `tag`, `features` (comma-separated, all must match), `minDistance`, `maxDistance`, `minElevation`, `maxElevation`, `maxDuration`, `lat`, `lng`, `radiusKm` (nearby search via the 2dsphere index), `sort` (`newest`, `rating`, `popular`, `distance-asc`, `distance-desc`, `elevation-asc`, `elevation-desc`), `featured`, `page`, `limit`.

### Trek Mode

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/treks/active` | Bearer | Active/paused trek session (optionally filtered by `trail`) |
| `POST` | `/api/treks` | Bearer | Start or resume a trek for a trail with a bucket list |
| `GET` | `/api/treks/:id` | Owner | Trek session detail + recorded track |
| `PATCH` | `/api/treks/:id` | Owner | Pause/resume, sync checklist, track points, distance, elevation, and progress |
| `POST` | `/api/treks/:id/complete` | Owner | Finish the trek, create a linked activity, and return XP |
| `POST` | `/api/treks/:id/sos` | Owner | Log an SOS with the latest GPS position |

### Reviews, favourites, activities, users

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/trails/:idOrSlug/reviews` | — | Reviews + rating distribution |
| `POST` | `/api/trails/:idOrSlug/reviews` | Bearer | Create or update your review |
| `DELETE` | `/api/trails/:idOrSlug/reviews/:reviewId` | Owner/author | Delete a review |
| `GET` | `/api/favourites` | Bearer | Saved trails |
| `PUT` | `/api/favourites/:trailId` | Bearer | Save a trail |
| `DELETE` | `/api/favourites/:trailId` | Bearer | Remove a saved trail |
| `GET` | `/api/activities` | Bearer | Your activities + summary stats |
| `POST` | `/api/activities` | Bearer | Log an activity |
| `PATCH` | `/api/activities/:id` | Bearer | Update an activity |
| `DELETE` | `/api/activities/:id` | Bearer | Delete an activity |
| `GET` | `/api/users/me/trails` | Bearer | All trails you created (incl. drafts) |
| `GET` | `/api/users/:id` | — | Public profile, trails, and stats |
| `GET` | `/api/health` | — | Service + database status |

## Architecture highlights

- **Validation first:** Zod schemas validate every request body/query/params; errors return structured `details`.
- **Clean errors:** a single error middleware normalises HTTP, Zod, Mongoose, duplicate-key, JWT, and Multer errors.
- **Domain services:** trail filtering, waypoint/elevation-profile normalisation, rating recalculation, favourite counts, report counts, GPX generation, cached weather forecasts, and cascading deletes live in `services/`.
- **Shared domain vocabulary:** features, waypoint types, condition types, guide categories, emergency contacts, route projection/checklist helpers, `haversineKm`, and `relativeTime` live in `@trail-atlas/shared` and are reused by API validators, models, seed, and web UI.
- **Security baseline:** security headers, CORS allow-list, NoSQL-key sanitisation, auth rate limiting, API rate limiting, password hashing (bcrypt cost 12), ownership checks on mutations, and production secret enforcement.
- **Image handling:** typed and size-limited uploads stored under `/uploads` and served statically; relative URLs are supported end-to-end.
- **Denormalised ratings:** review changes recalculate `ratingAverage`/`ratingCount`; favourites maintain `favouriteCount`.
- **Shared client:** `@trail-atlas/api-client` throws typed `ApiError` instances with status and field details.
- **Web resilience:** pages are code-split with `React.lazy`, MapLibre loads only when a map renders, an error boundary catches UI failures, weather failures degrade gracefully, and the app degrades gracefully when a route fails to load.
- **PWA & theming:** manifest + service worker cache the app shell, hashed assets, and public trail GETs (network-first); theme preference persists in `localStorage` and respects `prefers-color-scheme`.

See [`docs/architecture.md`](docs/architecture.md) for more detail.

## Testing and quality

```bash
npm test              # 20 API unit tests (filters, geo, validation, GPX, weather, trek helpers, shared helpers)
npm run lint:web      # ESLint, clean
npm run build:web     # Production build, code-split by route
npm run export:mobile # Expo export for iOS, Android, and web
```

## Mobile app

`apps/mobile` is an Expo Router app with SecureStore-backed auth and the same backend:

- Home screen with featured routes and hero actions.
- Explore list with debounced search, difficulty filters, pull-to-refresh, and pagination.
- Route details with cover image, stats, planning notes, highlights, save/favourite toggle, and **Open in Maps**.
- Sign in and registration screens.
- Personal dashboard with aggregate stats, saved trails, recent hikes, shared trails, and sign-out.

Point `EXPO_PUBLIC_API_URL` at your API (use your machine's LAN IP when testing on a physical device). Start with `npm run dev:mobile`, then press `i`, `a`, or `w` for iOS, Android, or web.

## Docker

Run MongoDB, the API, and the nginx-served web app with one command:

```bash
cp .env.example .env   # set a strong JWT_SECRET
docker compose up --build -d
docker compose exec api npm run seed
```

Open `http://localhost:8080`. The web container proxies `/api` and `/uploads` to the API container, so no CORS or API URL configuration is needed. Change `WEB_PORT` in `.env` to use another host port.

Useful commands:

```bash
docker compose logs -f api
docker compose down          # stop services
docker compose down -v       # stop and remove MongoDB/uploads volumes
```

## CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`:

- API tests (`npm test`)
- Web lint and production build (`npm run lint:web`, `npm run build:web`)
- Expo export for all platforms (`npm run export:mobile`)

## Production notes

- Set a strong `JWT_SECRET` and `NODE_ENV=production`.
- Use MongoDB Atlas or a managed MongoDB with backups.
- Put the web container (or API) behind HTTPS and configure `WEB_ORIGIN` to your production web domain(s). The included compose stack serves the SPA and proxies `/api` and `/uploads` on one origin.
- For multi-instance deployments, move uploads to object storage (S3/Cloudinary), rate limiting to Redis, and weather caching to a shared store (weather forecasts are cached in-memory for 30 minutes per API instance).
- Trail images in the seed script and live preview use remote Unsplash URLs; self-hosted uploads work through `/uploads` and persist in the `api-uploads` volume.
- Build the web image with `--build-arg VITE_API_URL=https://api.example.com` when the API lives on a separate origin.
