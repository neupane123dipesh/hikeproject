# TrailAtlas Architecture

## Overview

TrailAtlas is a three-client monorepo: a React/Vite web app, an Expo mobile foundation, and an Express REST API backed by MongoDB. Web and mobile share transport and formatting behavior through workspace packages.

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
- **`validators/`** — Zod schemas for auth, trails, reviews, and activities.
- **`routes/`** — thin HTTP wiring only; every handler is wrapped with `asyncHandler`.
- **`controllers/`** — request/response logic and ownership/permission checks.
- **`services/`** — reusable domain logic:
  - trail filtering, sorting, pagination, facets, creation/update, cascading deletion;
  - rating aggregation recalculation;
  - favourite count recalculation.
- **`models/`** — Mongoose schemas: `User`, `Trail`, `Review`, `Favourite`, `Activity`.

## Data model

### User

`name`, `email` (unique), `passwordHash` (select: false), `avatarUrl`, `bio`, `location`, `role` (`user`/`admin`). Passwords are hashed with bcrypt cost 12 via `setPassword`.

### Trail

Core: `name`, `slug` (unique), `summary`, `description`, `country`, `region`, `difficulty`, `distanceKm`, `elevationGainM`, `maxAltitudeM`, `estimatedDurationMinutes`, `routeType`, `bestSeason`, `permits`, `gettingThere`, `safetyNotes`, `highlights`, `tags`, `coordinates`, `coverImageUrl`, `photos`, `published`, `featured`, `createdBy`.

Derived/maintained: `startLocation` (GeoJSON Point, 2dsphere-indexed), `ratingAverage`, `ratingCount`, `favouriteCount`, `viewCount`, and a `coverImage` virtual.

Indexes: unique slug, text index on name/summary/description/region/country, 2dsphere start location, rating, distance, created date, region, difficulty, tags, published, featured, createdBy.

### Review

`user`, `trail`, `rating` (1–5), `title`, `comment`; unique per `(user, trail)`. Creating/updating/deleting a review recalculates the trail's average and count.

### Favourite

`user`, `trail`; unique per `(user, trail)`, with the trail's `favouriteCount` kept in sync.

### Activity

`user`, optional `trail`, `title`, `notes`, `startedAt`, `endedAt`, `distanceKm`, `elevationGainM`, `durationSeconds`, GPS `coordinates`, and timestamps. Dashboard summaries are computed from the user's activities.

## Web architecture

- `src/pages/` — Home, Explore (`/routes`), Trail detail, Create/Edit trail, Login/Register, Dashboard, Profile, 404.
- `src/components/` — design-system pieces: `TrailCard`, `TrailMap`, `TrailForm`, `FavouriteButton`, `Stars`, `Toast`, `AuthShell`, `EmptyState`, icons, logo.
- `src/hooks/` — `AuthProvider` + `useAuth`, `useToast`.
- `src/services/api.js` — typed API surface built on `@trail-atlas/api-client`; handles tokens, multipart uploads, query strings, and asset URLs.
- `src/index.css` — complete responsive design system (forest/clay/sand palette, Fraunces + Inter typography).

### UX behavior

- Explore filters sync with the URL and debounce search.
- Trail detail shows gallery, map, stats, planning notes, reviews with rating distribution, and owner controls.
- The trail editor provides live card + map preview and coordinate parsing (`lat, lng[, elevation]`).
- Toasts confirm user actions; loaders and empty states cover async paths.
- All protected routes redirect to login and return to the intended page after sign-in.

## Mobile architecture

`apps/mobile` uses Expo Router with a stack shell, SecureStore token persistence, and an API wrapper targeting the same endpoints. It remains a foundation for native map, GPS tracking, and offline features.

## Shared packages

- `@trail-atlas/shared` — difficulty and route-type metadata, distance/duration/elevation formatters, date and initials helpers.
- `@trail-atlas/api-client` — fetch wrapper with JSON/FormData handling and structured `ApiError` (`status`, `details`, `payload`).
- `@trail-atlas/validation` — lightweight cross-platform validators.

## Security and reliability

- Production requires `JWT_SECRET`; auth and API rate limits are applied per IP.
- CORS uses an explicit origin allow-list (`WEB_ORIGIN`, comma-separated).
- Request bodies/params are sanitised against operator injection; all input is schema-validated.
- Mutations verify resource ownership (trail author, review author, activity owner).
- Uploads are MIME-restricted, size-limited, uniquely named, and served read-only.
- Graceful shutdown closes the HTTP server and MongoDB connection.

## Testing

`apps/api/test/api.test.js` covers trail filter translation, coordinate normalisation, geo-point bounds, slugs, query coercion, trail schema rules, and auth schema rules using `node:test`.

## Next steps

- Mobile parity: trail discovery/detail screens, map, GPS recording and offline sync.
- Object storage for uploads and CDN delivery.
- Refresh-token rotation and email verification/password reset.
- Admin moderation tools and trail condition reports.
- Containerisation and CI/CD pipeline.
