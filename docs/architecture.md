# TrailAtlas Architecture

## Overview

TrailAtlas is a three-client monorepo: a React/Vite web app, a React Native/Expo mobile app, and an Express REST API backed by MongoDB. Web and mobile share transport and formatting behavior through workspace packages.

```text
React/Vite web        Expo mobile
       │                   │
       └──── REST /api ────┘
                 │
          Express API
                 │
   routes → controllers → services → models
                 │
              MongoDB
```

## API layers

- **`config/`** — validated environment loading (`env.js`) and Mongoose connection/status helpers (`database.js`).
- **`middleware/`**
  - `auth.js` — `requireAuth`, `optionalAuth`, `requireAdmin`; loads the user and exposes `req.user`/`req.userId`.
  - `validate.js` — Zod validation for body, query, and params; parsed values are exposed via `req.validatedBody/Query/Params`.
  - `security.js` — security headers, request sanitisation (strips `$`/dotted keys), and in-memory rate limiting.
  - `upload.js` — Multer disk storage with MIME allow-list and size limits from env.
  - `errorHandler.js` — normalises HttpError, Zod, Mongoose, duplicate key, JWT, and Multer errors.
- **`validators/`** — Zod schemas for auth, trails, reviews, reports, and activities.
- **`routes/`** — thin HTTP wiring only; every handler is wrapped with `asyncHandler`.
- **`controllers/`** — request/response logic and ownership/permission checks.
- **`services/`** — reusable domain logic:
  - trail filtering (including geospatial radius and feature `$all` matching), sorting, pagination, facets, creation/update, waypoint/elevation normalisation, cascading deletion;
  - rating aggregation recalculation;
  - favourite count recalculation;
  - GPX export (`gpx.service.js`);
  - Open-Meteo forecast fetching, parsing, and 30-minute in-memory cache (`weather.service.js`);
  - owner/admin draft access (`trailAccess.js`).
- **`models/`** — Mongoose schemas: `User`, `Trail`, `Review`, `TrailReport`, `Favourite`, `Activity`.

## Data model

### User

`name`, `email` (unique), `passwordHash` (select: false), `avatarUrl`, `bio`, `location`, `role` (`user`/`admin`). Passwords are hashed with bcrypt cost 12 via `setPassword`.

### Trail

Core: `name`, `slug` (unique), `summary`, `description`, `country`, `region`, `difficulty`, `distanceKm`, `elevationGainM`, `maxAltitudeM`, `estimatedDurationMinutes`, `routeType`, `bestSeason`, `permits`, `gettingThere`, `safetyNotes`, `highlights`, `tags`, `features`, `waypoints` (`name`, `type`, `description`, `latitude`, `longitude`, `elevation`), `elevationProfile` (`distanceKm`, `elevationM` series), `coordinates`, `coverImageUrl`, `photos`, `published`, `featured`, `createdBy`.

Derived/maintained: `startLocation` (GeoJSON Point, 2dsphere-indexed), `ratingAverage`, `ratingCount`, `favouriteCount`, `viewCount`, and a `coverImage` virtual.

Indexes: unique slug, text index on name/summary/description/region/country, 2dsphere start location, rating, distance, created date, region, difficulty, tags, features, published, featured, createdBy.

### Review

`user`, `trail`, `rating` (1–5), `title`, `comment`; unique per `(user, trail)`. Creating/updating/deleting a review recalculates the trail's average and count.

### TrailReport

`user`, `trail`, `condition` (`clear`/`muddy`/`snowy`/`overgrown`/`closed`/`hazard`), and optional `note`. Indexed by `(trail, createdAt)`; reports cascade-delete with their trail.

### Favourite

`user`, `trail`; unique per `(user, trail)`, with the trail's `favouriteCount` kept in sync.

### Activity

`user`, optional `trail`, `title`, `notes`, `startedAt`, `endedAt`, `distanceKm`, `elevationGainM`, `durationSeconds`, GPS `coordinates`, and timestamps. Dashboard summaries are computed from the user's activities.

## Web architecture

- `src/pages/` — Home, Explore (`/routes`), Trail detail, Create/Edit trail, Login/Register, Dashboard, Profile, 404.
- `src/components/` — design-system pieces: `TrailCard`, `TrailMap` (base styles + waypoint popups), `ElevationProfile`, `WeatherCard`, `TrailForm`, `FavouriteButton`, `Stars`, `Toast`, `AuthShell`, `EmptyState`, `ErrorBoundary`, icons, logo.
- `src/hooks/` — `AuthProvider` + `useAuth`, `useToast`, `ThemeProvider` + `useTheme`, `usePageTitle`.
- `src/services/api.js` — typed API surface built on `@trail-atlas/api-client`; handles tokens, multipart uploads, query strings, and asset URLs.
- `src/index.css` — complete responsive design system (forest/clay/sand palette, Fraunces + Inter typography).

### UX behavior

- Explore filters (including accessibility/feature chips) sync with the URL and debounce search; a **Use my location** control requests browser geolocation, queries the API's radius filter, and shows distance-away labels on cards.
- Pages are lazy-loaded with `React.lazy` inside a `Suspense` boundary in the layout, splitting route code and MapLibre into separate chunks.
- A top-level `ErrorBoundary` shows a recovery screen if rendering fails.
- Trail detail shows gallery, multi-style map with route line/waypoints, elevation profile, trailhead weather, condition reports with a post/delete form, stats, planning notes, reviews with rating distribution, share, GPX download, and owner controls.
- The trail editor provides live card + map preview, feature chips, coordinate parsing (`lat, lng[, elevation]`), and waypoint parsing (`Name | type | lat, lng[, elevation] | description`).
- Toasts confirm user actions; loaders, skeleton states, and graceful weather fallbacks cover async paths.
- Theme toggle persists light/dark preference; page titles/descriptions update per route; a PWA manifest and service worker cache the shell, hashed assets, and public trail GETs.
- All protected routes redirect to login and return to the intended page after sign-in.

## Mobile architecture

`apps/mobile` uses Expo Router with a stack navigator wrapped in `AuthProvider` (SecureStore token persistence). Shared theme tokens live in `constants/theme.js`, with reusable `TrailCard` and loading/error/empty states.

Screens:

- `index` — hero, featured routes, auth-aware actions, pull-to-refresh.
- `routes/index` — debounced search, difficulty chips, paginated list with load-more and stale-response protection.
- `routes/[routeId]` — route detail, save/favourite toggle, planning notes, external maps link.
- `login` / `register` — credential forms that redirect authenticated users.
- `dashboard` — aggregate activity summary, saved trails, recent hikes, shared trails, sign-out.

Native map, GPS activity recording, and offline sync remain future work.

## Shared packages

- `@trail-atlas/shared` — difficulty/route-type/feature/waypoint/condition metadata, distance/duration/elevation formatters, `haversineKm`, `relativeTime`, date and initials helpers.
- `@trail-atlas/api-client` — fetch wrapper with JSON/FormData handling and structured `ApiError` (`status`, `details`, `payload`).
- `@trail-atlas/validation` — lightweight cross-platform validators.

## Security and reliability

- Production requires `JWT_SECRET`; auth and API rate limits are applied per IP.
- CORS uses an explicit origin allow-list (`WEB_ORIGIN`, comma-separated).
- Request bodies/params are sanitised against operator injection; all input is schema-validated.
- Mutations verify resource ownership (trail author, review author, report author or trail owner/admin, activity owner).
- Uploads are MIME-restricted, size-limited, uniquely named, and served read-only.
- Graceful shutdown closes the HTTP server and MongoDB connection.

## Testing

`apps/api/test/api.test.js` covers trail filter translation (geospatial radius and feature `$all` matching), coordinate normalisation, waypoint/elevation normalisers, geo-point bounds, slugs, query coercion, trail/report schema rules, auth schema rules, GPX generation, weather parsing/caching, and shared geo/time helpers using `node:test` (18 tests).

## Deployment

- `apps/api/Dockerfile` builds a production API image (non-root `node` user, health check, uploads volume).
- `apps/web/Dockerfile` builds the SPA and serves it with nginx, proxying `/api` and `/uploads` to the API container with SPA fallback and asset caching.
- `docker-compose.yml` wires MongoDB, API, and web with health checks and persistent volumes.
- `.github/workflows/ci.yml` runs tests, lint, web build, and Expo export on pushes and pull requests.

## Next steps

- Mobile map view, GPS activity recording, and offline sync.
- Object storage for uploads and CDN delivery.
- Refresh-token rotation, email verification, and password reset.
- Admin moderation dashboard for trails and condition reports.
- Push notifications for saved-trail updates.
