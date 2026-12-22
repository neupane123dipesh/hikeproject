# TrailAtlas

TrailAtlas is a modern hiking trail discovery and tracking platform for Nepal and beyond. It combines a polished React web app, a production-minded Express/MongoDB REST API, a shared package layer, and an Expo mobile foundation in one npm-workspaces monorepo.

## What you can do

- **Discover trails** — search, filter by difficulty, region, route type, and duration, switch between grid and map views, and sort by rating, distance, elevation, or popularity.
- **Explore route details** — maps with route lines and waypoints, distance, elevation, max altitude, duration, best season, permits, getting-there notes, safety guidance, highlights, tags, photo galleries, and community reviews.
- **Share local knowledge** — publish new trails with a live preview, edit or delete your own routes, upload photos, and keep private drafts.
- **Save and plan** — save favourite trails, write reviews with 1–5 star ratings, and see rating distributions update live.
- **Track adventures** — log hikes with distance, elevation, duration, notes, and linked trails; dashboard statistics aggregate your totals automatically.
- **Manage your profile** — update your name, location, bio, and avatar.

## Tech stack

- **Web:** React 19, Vite, React Router 7, MapLibre GL, shared design system in plain CSS
- **API:** Node.js, Express 5, Mongoose 9, Zod 4 validation, JWT auth, bcrypt, Multer uploads
- **Mobile:** React Native, Expo, Expo Router (foundation — web and API are the primary surfaces)
- **Shared packages:** `@trail-atlas/shared`, `@trail-atlas/validation`, `@trail-atlas/api-client`
- **Tooling:** npm workspaces, ESLint, Node test runner

## Repository layout

```text
TrailAtlas/
├── apps/
│   ├── web/                 # React + Vite web app
│   ├── mobile/              # Expo Router mobile foundation
│   └── api/                 # Express REST API + seed script + tests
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

Set a real `JWT_SECRET` in `.env`, then seed the database with 12 Nepal trails, reviews, and demo users:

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
| `VITE_API_URL` | `http://localhost:4000` | API base URL for web |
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

### Trails

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/trails` | — | List/search/filter/sort/paginate published trails |
| `GET` | `/api/trails/featured` | — | Top featured trails |
| `GET` | `/api/trails/meta` | — | Filter facets and aggregate statistics |
| `GET` | `/api/trails/:idOrSlug` | Optional | Trail detail + viewer favourite/review state |
| `POST` | `/api/trails` | Bearer | Create a trail |
| `PATCH` | `/api/trails/:idOrSlug` | Owner | Update a trail |
| `DELETE` | `/api/trails/:idOrSlug` | Owner | Delete a trail and related data |
| `POST` | `/api/trails/:idOrSlug/photos` | Owner | Upload an image (`photo` form field) |
| `DELETE` | `/api/trails/:idOrSlug/photos` | Owner | Remove a photo by URL |

Query parameters for `GET /api/trails`: `search`, `difficulty`, `country`, `region`, `routeType`, `tag`, `minDistance`, `maxDistance`, `minElevation`, `maxElevation`, `maxDuration`, `sort` (`newest`, `rating`, `popular`, `distance-asc`, `distance-desc`, `elevation-asc`, `elevation-desc`), `featured`, `page`, `limit`.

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
- **Domain services:** trail filtering, rating recalculation, favourite counts, and cascading deletes live in `services/`.
- **Security baseline:** security headers, CORS allow-list, NoSQL-key sanitisation, auth rate limiting, API rate limiting, password hashing (bcrypt cost 12), ownership checks on mutations, and production secret enforcement.
- **Image handling:** typed and size-limited uploads stored under `/uploads` and served statically; relative URLs are supported end-to-end.
- **Denormalised ratings:** review changes recalculate `ratingAverage`/`ratingCount`; favourites maintain `favouriteCount`.
- **Shared client:** `@trail-atlas/api-client` throws typed `ApiError` instances with status and field details.

See [`docs/architecture.md`](docs/architecture.md) for more detail.

## Testing and quality

```bash
npm test          # 7 API unit tests (filters, validation, geo, slugs)
npm run lint:web  # ESLint, clean
npm run build:web # Production build verified
```

## Mobile app

`apps/mobile` contains an Expo Router shell with SecureStore-backed auth and API wrappers against the same backend. The web app and API are the most complete surfaces; the mobile screens are the next natural expansion.

## Production notes

- Set a strong `JWT_SECRET` and `NODE_ENV=production`.
- Use MongoDB Atlas or a managed MongoDB with backups.
- Put the API behind HTTPS and a reverse proxy; configure `WEB_ORIGIN` to your production web domain(s).
- For multi-instance deployments, move uploads to object storage (S3/Cloudinary) and rate limiting to Redis.
- Trail images in the seed script and live preview use remote Unsplash URLs; self-hosted uploads work through `/uploads`.
